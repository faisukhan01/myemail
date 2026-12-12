import { Resend } from "resend";
import nodemailer from "nodemailer";
import { render } from "@react-email/render";
import { SequenceEmail } from "@/emails/sequence-email";

export type SendEmailResult = { ok: true } | { ok: false; error: string };

/** Format a provider-compatible From header: "Name <email>". */
export function formatFrom(senderName: string, fromEmail: string): string {
  return `${senderName} <${fromEmail}>`;
}

type EmailParams = {
  from: string;
  to: string;
  subject: string;
  body: string;
  senderName: string;
};

/**
 * Sends through whichever provider is configured:
 *  - Gmail SMTP (GMAIL_USER + GMAIL_APP_PASSWORD) — the $0 option. Sends from
 *    the Gmail account itself (From address should be that account; Gmail
 *    rewrites mismatching From headers to the authenticated account).
 *  - Resend (RESEND_API_KEY) — needs a domain verified in Resend.
 * Resend wins if both are configured.
 */
export async function sendSequenceEmail(params: EmailParams): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (apiKey) return sendViaResend(apiKey, params);

  const gmailUser = process.env.GMAIL_USER;
  const gmailPass = process.env.GMAIL_APP_PASSWORD;
  if (gmailUser && gmailPass) return sendViaGmail(gmailUser, gmailPass, params);

  return {
    ok: false,
    error: "No email provider configured — set GMAIL_USER + GMAIL_APP_PASSWORD (free) or RESEND_API_KEY",
  };
}

async function sendViaResend(apiKey: string, params: EmailParams): Promise<SendEmailResult> {
  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from: params.from,
      to: params.to,
      subject: params.subject,
      react: SequenceEmail({
        preview: params.subject,
        body: params.body,
        senderName: params.senderName,
      }),
    });
    if (error) {
      return { ok: false, error: error.message ?? "Resend rejected the email" };
    }
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email error";
    return { ok: false, error: message };
  }
}

async function sendViaGmail(user: string, appPassword: string, params: EmailParams): Promise<SendEmailResult> {
  try {
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user, pass: appPassword },
    });

    const element = SequenceEmail({
      preview: params.subject,
      body: params.body,
      senderName: params.senderName,
    });
    const html = await render(element);
    const text = await render(element, { plainText: true });

    const info = await transporter.sendMail({
      from: params.from,
      to: params.to,
      subject: params.subject,
      html,
      text,
    });
    if (!info.messageId) {
      return { ok: false, error: "Gmail SMTP did not accept the message" };
    }
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown Gmail SMTP error";
    return { ok: false, error: message };
  }
}
