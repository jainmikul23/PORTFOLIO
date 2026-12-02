import { NextResponse } from "next/server";
import { z } from "zod";
import { rateLimit } from "@/lib/rateLimit";

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().email("Please provide a valid email address"),
  message: z.string().min(10, "Message must be at least 10 characters").max(3000),
  honeypot: z.string().optional(),
});

const TARGET_EMAIL = process.env.CONTACT_EMAIL || "mikuljain09@gmail.com";

function hasValidResendKey(): boolean {
  const key = process.env.RESEND_API_KEY?.trim() || "";
  return Boolean(key && !key.includes("placeholder"));
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildContactEmailHtml(params: { name: string; email: string; message: string }): string {
  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.email);
  const safeMessage = escapeHtml(params.message).replaceAll("\n", "<br />");

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #14130f; line-height: 1.6;">
      <h2 style="margin: 0 0 12px; color: #0f3d3e;">New Portfolio Inquiry</h2>
      <p style="margin: 0 0 6px;"><strong>Name:</strong> ${safeName}</p>
      <p style="margin: 0 0 16px;"><strong>Email:</strong> ${safeEmail}</p>
      <div style="padding: 14px 16px; background: #faf8f5; border: 1px solid #e5e0d8; border-radius: 8px;">
        ${safeMessage}
      </div>
    </div>
  `.trim();
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";

    // Rate Limiting (5 requests per hour per IP)
    const rateLimitResult = await rateLimit(ip, 5, 3600000);
    if (!rateLimitResult.success) {
      return NextResponse.json(
        {
          error:
            "Rate limit reached. Maximum 5 messages per hour. Please email directly at mikuljain09@gmail.com or connect on LinkedIn.",
        },
        { status: 429 },
      );
    }

    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }

    const parseResult = contactSchema.safeParse(body);
    if (!parseResult.success) {
      const errorMessage = parseResult.error.errors[0]?.message || "Validation failed";
      return NextResponse.json({ error: errorMessage }, { status: 400 });
    }

    const { name, email, message, honeypot } = parseResult.data;

    // Honeypot silently accepted to neutralize automated spam bots
    if (honeypot) {
      return NextResponse.json({ success: true, method: "honeypot", message: "Message received." });
    }

    // Direct Resend API Delivery (when valid RESEND_API_KEY is configured in Vercel)
    if (hasValidResendKey()) {
      const resendKey = process.env.RESEND_API_KEY!.trim();
      try {
        const { Resend } = await import("resend");
        const resend = new Resend(resendKey);
        const result = await resend.emails.send({
          from: process.env.RESEND_FROM_EMAIL || "Mikul Jain Portfolio <onboarding@resend.dev>",
          to: [TARGET_EMAIL],
          replyTo: email,
          subject: `[Portfolio Inquiry] From ${name}`,
          text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
          html: buildContactEmailHtml({ name, email, message }),
        });

        if (result?.error) {
          console.error("Resend API dispatch rejected:", result.error);
          return NextResponse.json(
            {
              error: `Direct email delivery failed (${result.error.message}). Click "Open in Gmail directly" below or email ${TARGET_EMAIL}.`,
              fallback: "client_compose",
            },
            { status: 502 },
          );
        }

        return NextResponse.json({
          success: true,
          method: "resend",
          id: result?.data?.id,
          message:
            "Message delivered directly to Mikul's inbox. You will receive a response within 24 hours.",
        });
      } catch (emailErr) {
        console.error("Resend API dispatch failed:", emailErr);
        return NextResponse.json(
          {
            error: `Direct email delivery failed. Click "Open in Gmail directly" below or email ${TARGET_EMAIL}.`,
            fallback: "client_compose",
          },
          { status: 502 },
        );
      }
    }

    // Fallback mode when server RESEND_API_KEY is not configured yet
    console.info(`[Contact Message] From ${name} <${email}>: ${message.substring(0, 100)}...`);
    return NextResponse.json({
      success: true,
      method: "client_compose",
      message:
        "Automatic inbox delivery is not configured on the server yet. Use Gmail Web or your email app below to send your drafted message.",
    });
  } catch (error) {
    console.error("Contact API error:", error);
    return NextResponse.json(
      { error: "Unable to process message. Please reach out directly at mikuljain09@gmail.com." },
      { status: 500 },
    );
  }
}

export async function GET() {
  const configured = hasValidResendKey();
  return NextResponse.json(
    {
      status: "ok",
      configured,
      provider: configured ? "resend" : "client_compose",
      message: configured
        ? "Contact API endpoint operational with Resend delivery."
        : "Contact API endpoint operational in client compose fallback mode (RESEND_API_KEY not set).",
    },
    { status: 200 },
  );
}
