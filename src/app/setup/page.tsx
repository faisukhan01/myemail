import { Lock, Send } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { db } from "@/lib/db";
import { SetupForm } from "./setup-form";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
  const userCount = await db.user.count();
  const locked = userCount > 0;

  return (
    <div className="relative flex min-h-svh items-center justify-center bg-background px-4">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.12),transparent_55%)]" />
      <div className="relative w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/15 text-primary">
            <Send className="h-5 w-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">LeadPilot</span>
        </div>

        {locked ? (
          <div className="rounded-xl border bg-card p-6 text-center shadow-card">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full border border-border bg-secondary/50 text-muted-foreground">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="mt-4 text-lg font-semibold tracking-tight">Setup is locked</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              An admin account already exists for this LeadPilot instance. Sign in instead — the setup
              page can only be used once.
            </p>
            <Button className="mt-6 w-full" asChild>
              <Link href="/signin">Go to sign in</Link>
            </Button>
          </div>
        ) : (
          <SetupForm />
        )}
      </div>
    </div>
  );
}
