// app/api/submit-contact/route.js
// App Router API route — runs on Vercel serverless, never exposed to browser

import { google } from "googleapis";
import { NextResponse } from "next/server";

export async function POST(request) {
  const body = await request.json();
  const { name, email, phone, message, recaptchaToken } = body;

  // ── 1. Validate required fields ──────────────────────────────────────────
  if (!name || !email || !message || !recaptchaToken) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  // ── 2. Verify reCAPTCHA with Google ──────────────────────────────────────
  const recaptchaRes = await fetch(
    `https://www.google.com/recaptcha/api/siteverify`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${recaptchaToken}`,
    }
  );
  const recaptchaData = await recaptchaRes.json();

  if (!recaptchaData.success) {
    return NextResponse.json(
      { error: "reCAPTCHA verification failed. Please try again." },
      { status: 400 }
    );
  }

  // ── 3. Authenticate with Google Calendar via Service Account ─────────────
  try {
    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        // Vercel stores \n as literal \n — replace them back to real newlines
        private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n"),
      },
      scopes: ["https://www.googleapis.com/auth/calendar"],
    });

    const calendar = google.calendar({ version: "v3", auth });

    // ── 4. Build the calendar event ────────────────────────────────────────
    const now = new Date();
    const oneHourLater = new Date(now.getTime() + 60 * 60 * 1000);

    const event = {
      summary: `Contact Form: ${name}`,
      description: [
        `Name: ${name}`,
        `Email: ${email}`,
        phone ? `Phone: ${phone}` : null,
        ``,
        `Message:`,
        message,
        ``,
        `Submitted: ${now.toLocaleString()}`,
      ]
        .filter((line) => line !== null)
        .join("\n"),
      start: {
        dateTime: now.toISOString(),
        timeZone: "Asia/Kolkata",
      },
      end: {
        dateTime: oneHourLater.toISOString(),
        timeZone: "Asia/Kolkata",
      },
      colorId: "2", // Green
      reminders: {
        useDefault: false,
        overrides: [
          { method: "email", minutes: 0 },
          { method: "popup", minutes: 0 },
        ],
      },
    };

    // ── 5. Insert the event ────────────────────────────────────────────────
    await calendar.events.insert({
      calendarId: process.env.GOOGLE_CALENDAR_ID,
      resource: event,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Calendar API error:", err);
    return NextResponse.json(
      { error: "Failed to save to calendar. Please try again." },
      { status: 500 }
    );
  }
}