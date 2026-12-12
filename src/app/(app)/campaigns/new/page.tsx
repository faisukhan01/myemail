import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEFAULT_DAILY_CAP } from "@/lib/constants";
import { CampaignForm } from "./campaign-form";

export const dynamic = "force-dynamic";

export default async function NewCampaignPage() {
  const session = await auth();
  const userId = session?.user?.id;
  const email = session?.user?.email ?? "";
  const [settings, user, distinct] = await Promise.all([
    userId ? db.setting.findUnique({ where: { userId } }) : Promise.resolve(null),
    email ? db.user.findUnique({ where: { email }, select: { name: true } }) : Promise.resolve(null),
    db.lead.findMany({ select: { niche: true, city: true }, distinct: ["niche", "city"] }),
  ]);

  const niches = Array.from(new Set(distinct.map((d) => d.niche).filter((n): n is string => !!n)));
  const cities = Array.from(new Set(distinct.map((d) => d.city).filter((c): c is string => !!c)));

  return (
    <CampaignForm
      defaultSenderName={settings?.senderName ?? user?.name ?? ""}
      defaultFromEmail={settings?.fromEmail ?? email}
      defaultDailyCap={settings?.dailyCap ?? DEFAULT_DAILY_CAP}
      niches={niches}
      cities={cities}
    />
  );
}
