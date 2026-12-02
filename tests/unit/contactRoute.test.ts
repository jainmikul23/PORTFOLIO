import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { resetRateLimitForTesting } from "@/lib/rateLimit";

const sendMock = vi.fn();

vi.mock("resend", () => ({
  Resend: vi.fn().mockImplementation(() => ({
    emails: {
      send: sendMock,
    },
  })),
}));

import { GET, POST } from "@/app/api/contact/route";

describe("/api/contact route handler", () => {
  const originalKey = process.env.RESEND_API_KEY;

  beforeEach(() => {
    resetRateLimitForTesting();
    sendMock.mockReset();
    delete process.env.RESEND_API_KEY;
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.RESEND_API_KEY;
    } else {
      process.env.RESEND_API_KEY = originalKey;
    }
  });

  it("reports configured=false when RESEND_API_KEY is missing or placeholder", async () => {
    process.env.RESEND_API_KEY = "re_placeholder_key_change_me";
    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.configured).toBe(false);
    expect(json.provider).toBe("client_compose");
  });

  it("reports configured=true when a non-placeholder RESEND_API_KEY is present", async () => {
    process.env.RESEND_API_KEY = "re_live_example_key";
    const res = await GET();
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.configured).toBe(true);
    expect(json.provider).toBe("resend");
  });

  it("validates request payload and rejects short messages", async () => {
    const req = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Alex", email: "alex@example.com", message: "Hi" }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("returns client_compose fallback when RESEND_API_KEY is unconfigured", async () => {
    process.env.RESEND_API_KEY = "re_placeholder_key_change_me";
    const req = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alex Turner",
        email: "alex@example.com",
        message: "Interested in discussing an internship project.",
      }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.method).toBe("client_compose");
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("delivers via Resend with escaped HTML when RESEND_API_KEY is valid", async () => {
    process.env.RESEND_API_KEY = "re_live_example_key";
    sendMock.mockResolvedValueOnce({ data: { id: "msg_123" }, error: null });

    const req = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alex <script>",
        email: "alex@example.com",
        message: "Hello Mikul, let's collaborate on an engineering role!",
      }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.method).toBe("resend");
    expect(json.id).toBe("msg_123");
    expect(sendMock).toHaveBeenCalledTimes(1);
    const sentPayload = sendMock.mock.calls[0]?.[0];
    expect(sentPayload.replyTo).toBe("alex@example.com");
    expect(sentPayload.html).toContain("&lt;script&gt;");
    expect(sentPayload.html).not.toContain("<script>");
  });

  it("returns 502 instead of false success when Resend returns an API error object", async () => {
    process.env.RESEND_API_KEY = "re_live_example_key";
    sendMock.mockResolvedValueOnce({
      data: null,
      error: { name: "validation_error", message: "API key is invalid" },
    });

    const req = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alex Turner",
        email: "alex@example.com",
        message: "Interested in discussing an internship project.",
      }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(502);
    expect(json.error).toContain("API key is invalid");
    expect(json.fallback).toBe("client_compose");
  });
});
