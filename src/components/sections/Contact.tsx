"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";
import { profile } from "@/content/profile";
import { gsap, initGSAP, revealOnScroll } from "@/lib/animations/gsap";
import { haptic } from "@/lib/haptics";
import styles from "./Contact.module.css";

const { email, linkedin, github } = profile.links;
const gmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}`;
const emptyForm = { name: "", email: "", message: "", company: "" };

function CopyButton({ value, label }: { value: string; label: string }) {
  const [feedback, setFeedback] = useState("");
  const reset = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(reset.current), []);

  async function copy() {
    window.clearTimeout(reset.current);
    try {
      await navigator.clipboard.writeText(value);
      setFeedback("Copied");
      haptic.success();
    } catch {
      setFeedback("Copy failed");
      haptic.error();
    }
    reset.current = window.setTimeout(() => setFeedback(""), 2400);
  }

  return (
    <button type="button" data-haptic="off" className={styles.link} onClick={copy}>
      <span aria-live="polite">{feedback || label}</span>
    </button>
  );
}

export function Contact() {
  const sectionRef = useRef<HTMLElement>(null);
  const confirmation = useRef<HTMLHeadingElement>(null);
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "draft" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  const subject = encodeURIComponent(`[Portfolio Inquiry] From ${form.name}`);
  const draft = `From: ${form.name} <${form.email}>\n\n${form.message}`;
  const body = encodeURIComponent(draft);
  const composeUrl = `${gmail}&su=${subject}&body=${body}`;
  const mailto = `mailto:${email}?subject=${subject}&body=${body}`;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          message: form.message,
          honeypot: form.company,
        }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        setErrorMessage(
          result?.error || "I couldn't receive your message. Please email me directly.",
        );
        setStatus("error");
        haptic.error();
        return;
      }
      setStatus(result.method === "resend" || result.method === "honeypot" ? "sent" : "draft");
      haptic.success();
    } catch {
      haptic.error();
      setStatus("error");
      setErrorMessage(
        "Couldn’t confirm delivery. Please check your connection or email me directly.",
      );
    }
  }

  useEffect(() => {
    confirmation.current?.focus({ preventScroll: true });
  }, [status]);

  useEffect(() => {
    initGSAP();
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const context = gsap.context(() => {
        revealOnScroll([`.${styles.intro}`, `.${styles.panel}`], {
          trigger: sectionRef.current,
          y: 18,
          duration: 0.72,
          stagger: 0.09,
        });
      }, sectionRef);
      return () => context.revert();
    });
    return () => media.revert();
  }, []);

  return (
    <section
      id="contact"
      ref={sectionRef}
      className={styles.section}
      aria-label="Contact Mikul Jain"
    >
      <div className={styles.intro}>
        <p className={styles.label}>04 &nbsp;/&nbsp; Contact</p>
        <h2>Let’s talk.</h2>
        <p className={styles.description}>
          I’m open to internships, full-stack roles and collaborations. Tell me what you’re
          building.
        </p>
        <div className={styles.email}>
          <a href={`mailto:${email}`}>{email}</a>
          <CopyButton value={email} label="Copy email" />
        </div>
        <div className={styles.links}>
          {[
            ["Gmail", gmail],
            ["LinkedIn", linkedin],
            ["GitHub", github],
          ].map(([label, href]) => (
            <a
              key={label}
              className={styles.link}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
            >
              {label}
              <span aria-hidden="true">↗</span>
            </a>
          ))}
        </div>
      </div>

      <div className={styles.panel}>
        {status === "sent" || status === "draft" ? (
          <div className={styles.confirmation}>
            <h3 ref={confirmation} tabIndex={-1}>
              {status === "sent" ? "Message sent." : "Your draft is ready."}
            </h3>
            <p className={styles.description}>
              {status === "sent"
                ? `Thanks for writing, ${form.name}. I’ll reply to ${form.email}.`
                : `Please send your draft to ${email} in Gmail or your usual email app to finish.`}
            </p>
            <div className={styles.links}>
              <a
                className={styles.link}
                href={composeUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open in Gmail <span aria-hidden="true">↗</span>
              </a>
              <a className={styles.link} href={mailto}>
                Open mail app
              </a>
              <CopyButton value={draft} label="Copy message" />
            </div>
            <button
              className={styles.submit}
              type="button"
              onClick={() => {
                if (status === "sent") setForm(emptyForm);
                setStatus("idle");
              }}
            >
              {status === "sent" ? "Send another message" : "Edit draft"}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} aria-busy={status === "sending"}>
            <input
              type="text"
              name="company"
              hidden
              tabIndex={-1}
              autoComplete="off"
              value={form.company}
              onChange={(event) => setForm({ ...form, company: event.target.value })}
            />
            <div className={styles.field}>
              <label htmlFor="name">Your Name</label>
              <input
                required
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                minLength={2}
                maxLength={100}
                placeholder="Alex Turner"
                readOnly={status === "sending"}
                value={form.name}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="email">Your Email Address</label>
              <input
                required
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="alex@company.com"
                readOnly={status === "sending"}
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
              />
            </div>
            <div className={styles.field}>
              <label htmlFor="message">Your Message or Project Brief</label>
              <textarea
                required
                id="message"
                name="message"
                minLength={10}
                maxLength={3000}
                rows={4}
                placeholder="A few details about your idea or role…"
                readOnly={status === "sending"}
                data-lenis-prevent
                value={form.message}
                onChange={(event) => setForm({ ...form, message: event.target.value })}
              />
            </div>
            {status === "error" && (
              <div className={styles.error} role="alert">
                <p>{errorMessage}</p>
                <a
                  className={styles.link}
                  href={composeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open in Gmail directly <span aria-hidden="true">↗</span>
                </a>
              </div>
            )}
            <button type="submit" disabled={status === "sending"} className={styles.submit}>
              {status === "sending" ? "Sending…" : "Send message"}
              <span aria-hidden="true">↗</span>
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
