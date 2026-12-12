import { Resend } from "resend";
import { SequenceEmail } from "@/emails/sequence-email";

export type SendEmailResult = { ok: true } | { ok: false; error: string };

/** Format a Resend-compatible From header: "Name <email>". */
export function formatFrom(senderName: string, fromEmail: string): string {
  return `${senderName} <${fromEmail}>`;
}

export async function sendSequenceEmail(params: {
  from: string;
  to: string;
  subject: string;
  body: string;
  senderName: string;
}): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return { ok: false, error: "RESEND_API_KEY is not configured" };
  }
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
