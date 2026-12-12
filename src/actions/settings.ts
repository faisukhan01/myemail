"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { settingsSchema } from "@/lib/validators";
import { sendSequenceEmail, formatFrom } from "@/lib/email";

type ActionResult = { ok: true } | { ok: false; error: string };

async function getSessionUser() {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return null;
  return { id: session.user.id, email: session.user.email, name: session.user.name ?? "" };
}

export async function saveSettings(input: unknown): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid settings" };

  try {
    const existing = await db.setting.findUnique({ where: { userId: user.id } });
    if (existing) {
      await db.setting.update({ where: { userId: user.id }, data: parsed.data });
    } else {
      await db.setting.create({ data: { userId: user.id, ...parsed.data } });
    }
    revalidatePath("/settings");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    console.error("[saveSettings]", error);
    return { ok: false, error: "Could not save settings." };
  }
}

export async function sendTestEmail(): Promise<ActionResult> {
  const user = await getSessionUser();
  if (!user) return { ok: false, error: "Not signed in" };

  const settings = await db.setting.findUnique({ where: { userId: user.id } });
  if (!settings) {
    return { ok: false, error: "Save your sender settings first, then send a test email." };
  }

  const result = await sendSequenceEmail({
    from: formatFrom(settings.senderName, settings.fromEmail),
    to: user.email,
    subject: "LeadPilot test email",
    body:
      `Hi ${user.name || "there"},\n\nThis is a test email from LeadPilot. If you are reading this in your inbox, your sender settings work.\n\n— ${settings.senderName}`,
    senderName: settings.senderName,
  });

  if (!result.ok) return { ok: false, error: result.error };

  revalidatePath("/settings");
  return { ok: true };
}
