"use client";
// app/page.tsx

import ContactForm, { scrollToContactForm } from "./components/ContactForm";
import "./contact-form.css";

export default function Home() {
  return (
    <div>
      {/* ── Nav with Contact Us button ────────────────────────────── */}
      <nav style={{
        padding: "16px 32px",
        background: "#fff",
        borderBottom: "1px solid #eee",
        position: "sticky",
        top: 0,
        zIndex: 100,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center"
      }}>
        <strong>My Site</strong>
        <button
          onClick={scrollToContactForm}
          style={{
            padding: "8px 20px",
            background: "#2563eb",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Contact Us
        </button>
      </nav>

      {/* ── Hero section ──────────────────────────────────────────── */}
      <main style={{ padding: "80px 24px", textAlign: "center" }}>
        <h1>Welcome to My Site</h1>
        <p style={{ color: "#666", marginTop: 12 }}>
          Scroll down or click Contact Us to get in touch.
        </p>
      </main>

      {/* ── Contact Form ──────────────────────────────────────────── */}
      <ContactForm />
    </div>
  );
}