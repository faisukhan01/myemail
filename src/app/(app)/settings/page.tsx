import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { SettingsForm } from "./settings-form";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) return null;

  const [settings, user] = await Promise.all([
    db.setting.findUnique({ where: { userId: session.user.id } }),
    db.user.findUnique({ where: { id: session.user.id }, select: { name: true, email: true } }),
  ]);

  return (
    <>
      <PageHeader
        title="Settings"
        description="Sender identity, send limits and email checks."
      />
      <SettingsForm
        userEmail={user?.email ?? session.user.email ?? ""}
        userName={user?.name ?? ""}
        initialSettings={
          settings
            ? { senderName: settings.senderName, fromEmail: settings.fromEmail, dailyCap: settings.dailyCap }
            : { senderName: user?.name ?? "", fromEmail: session.user.email ?? "", dailyCap: 40 }
        }
        saved={!!settings}
      />
    </>
  );
}
