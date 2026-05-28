"use client";
// components/ContactForm.jsx

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

const SESSION_KEY = "contact_form_submitted";

export default function ContactForm() {
  const [formData, setFormData] = useState({ name: "", email: "", phone: "", message: "" });
  const [status, setStatus] = useState("idle"); // idle | submitting | success | error | already_submitted
  const [errorMsg, setErrorMsg] = useState("");
  const [recaptchaReady, setRecaptchaReady] = useState(false);

  // ── Check session storage on mount ───────────────────────────────────────
  useEffect(() => {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) {
      setStatus("already_submitted");
    }
  }, []);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Guard: already submitted this session
    if (sessionStorage.getItem(SESSION_KEY)) {
      setStatus("already_submitted");
      return;
    }

    if (!window.grecaptcha) {
      setErrorMsg("reCAPTCHA not loaded. Please refresh and try again.");
      setStatus("error");
      return;
    }

    setStatus("submitting");

    try {
      // Get reCAPTCHA token
      const recaptchaToken = await new Promise((resolve, reject) => {
        window.grecaptcha.ready(() => {
          window.grecaptcha
            .execute(process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY, { action: "contact" })
            .then(resolve)
            .catch(reject);
        });
      });

      // Submit to our API route
      const res = await fetch("/api/submit-contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, recaptchaToken }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Submission failed");
      }

      // ── Save to session storage so duplicates are blocked ───────────────
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          name: formData.name,
          email: formData.email,
          submittedAt: new Date().toISOString(),
        })
      );

      setStatus("success");
    } catch (err) {
      setErrorMsg(err.message);
      setStatus("error");
    }
  };

  // ── Already submitted this session ───────────────────────────────────────
  if (status === "already_submitted") {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "{}");
    return (
      <div id="contact-form" className="form-section">
        <div className="already-submitted">
          <div className="check-icon">✓</div>
          <h3>Your details have been captured</h3>
          <p>
            Hi <strong>{saved.name}</strong>, we already received your message
            and will be in touch at <strong>{saved.email}</strong> shortly.
          </p>
        </div>
      </div>
    );
  }

  // ── Success state ─────────────────────────────────────────────────────────
  if (status === "success") {
    return (
      <div id="contact-form" className="form-section">
        <div className="success-message">
          <div className="check-icon">✓</div>
          <h3>Message Sent!</h3>
          <p>Thanks <strong>{formData.name}</strong>, we'll be in touch at <strong>{formData.email}</strong> soon.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* reCAPTCHA v3 script — invisible, no checkbox needed */}
      <Script
        src={`https://www.google.com/recaptcha/api.js?render=${process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}`}
        onLoad={() => setRecaptchaReady(true)}
      />

      <div id="contact-form" className="form-section">
        <h2 className="form-title">Get In Touch</h2>
        <p className="form-subtitle">Fill in the form below and we'll get back to you shortly.</p>

        <form onSubmit={handleSubmit} className="contact-form" noValidate>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="name">Full Name *</label>
              <input
                id="name"
                name="name"
                type="text"
                value={formData.name}
                onChange={handleChange}
                placeholder="John Smith"
                required
                disabled={status === "submitting"}
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email Address *</label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="john@example.com"
                required
                disabled={status === "submitting"}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="phone">Phone Number</label>
            <input
              id="phone"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+91 98765 43210"
              disabled={status === "submitting"}
            />
          </div>

          <div className="form-group">
            <label htmlFor="message">Message *</label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              placeholder="Tell us how we can help..."
              rows={5}
              required
              disabled={status === "submitting"}
            />
          </div>

          {status === "error" && (
            <div className="error-banner">⚠ {errorMsg}</div>
          )}

          <button
            type="submit"
            className="submit-btn"
            disabled={status === "submitting" || !recaptchaReady}
          >
            {status === "submitting" ? "Sending..." : "Send Message"}
          </button>

          <p className="recaptcha-notice">
            Protected by reCAPTCHA.{" "}
            <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Privacy</a>
            {" "}&amp;{" "}
            <a href="https://policies.google.com/terms" target="_blank" rel="noreferrer">Terms</a>
          </p>
        </form>
      </div>
    </>
  );
}

// ── Exported helper — use this on your "Contact Us" nav button ────────────
export function scrollToContactForm() {
  const el = document.getElementById("contact-form");
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}