"use server";

import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { setupSchema } from "@/lib/validators";

export async function setupAccount(input: { name: string; email: string; password: string }) {
  try {
    // First-run only: if any user already exists, refuse.
    const userCount = await db.user.count();
    if (userCount > 0) {
      return { ok: false as const, error: "Setup is locked — an account already exists." };
    }

    const parsed = setupSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Invalid input" };
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      return { ok: false as const, error: "That email is already taken." };
    }

    const user = await db.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash: await hashPassword(parsed.data.password),
        setting: {
          create: {
            senderName: parsed.data.name,
            fromEmail: email,
            dailyCap: 40,
          },
        },
      },
    });

    return { ok: true as const, userId: user.id };
  } catch (error) {
    console.error("[setup] failed:", error);
    return { ok: false as const, error: "Could not create the account. Check your database settings." };
  }
}
