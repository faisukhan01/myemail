import Link from "next/link";
import {
  Users,
  Mail,
  MessageSquare,
  Star,
  Send,
  Inbox,
  UserPlus,
  Megaphone,
  FileText,
  ArrowRightCircle,
  MailWarning,
  PencilLine,
  Download,
  Bot,
} from "lucide-react";
import { db } from "@/lib/db";
import { StatCard } from "@/components/stat-card";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { timeAgo } from "@/lib/utils";
import { type LucideIcon } from "lucide-react";

export const dynamic = "force-dynamic";

const ACTIVITY_ICONS: Record<string, LucideIcon> = {
  CREATED: UserPlus,
  IMPORTED: Download,
  STATUS_CHANGED: ArrowRightCircle,
  EMAIL_SENT: Send,
  EMAIL_FAILED: MailWarning,
  NOTE: PencilLine,
  ENROLLED: Bot,
};

function startOfUtcDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export default async function DashboardPage() {
  const now = new Date();
  const [totalLeads, sentLogLeads, replied, interested, won, emailsToday, activities] = await Promise.all([
    db.lead.count(),
    db.emailLog.findMany({ where: { status: "SENT" }, distinct: ["leadId"], select: { leadId: true } }),
    db.lead.count({ where: { status: "REPLIED" } }),
    db.lead.count({ where: { status: "INTERESTED" } }),
    db.lead.count({ where: { status: "WON" } }),
    db.emailLog.count({ where: { status: "SENT", sentAt: { gte: startOfUtcDay(now) } } }),
    db.activity.findMany({
      orderBy: { createdAt: "desc" },
      take: 12,
      include: { lead: { select: { businessName: true } } },
    }),
  ]);

  const contacted = sentLogLeads.length;

  return (
    <>
      <PageHeader title="Dashboard" description="Your outreach pipeline at a glance." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Total Leads" value={totalLeads} icon={Users} />
        <StatCard label="Contacted" value={contacted} icon={Mail} />
        <StatCard label="Replied" value={replied} icon={MessageSquare} />
        <StatCard label="Interested / Won" value={interested + won} icon={Star} hint={`${interested} interested · ${won} won`} />
        <StatCard label="Emails Sent Today" value={emailsToday} icon={Send} hint="UTC day, all campaigns" />
      </div>

      <Card className="mt-8">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Recent activity</CardTitle>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {activities.length === 0 ? (
            <div className="px-6 pb-6">
              <EmptyState
                icon={Inbox}
                title="No activity yet"
                description="Everything you do — importing leads, sending emails, changing statuses — shows up here."
                action={
                  <>
                    <Button asChild>
                      <Link href="/leads">
                        <Users className="h-4 w-4" /> Add your first lead
                      </Link>
                    </Button>
                    <Button variant="outline" asChild>
                      <Link href="/campaigns">
                        <Megaphone className="h-4 w-4" /> Create a campaign
                      </Link>
                    </Button>
                  </>
                }
                className="border-0 bg-transparent"
              />
            </div>
          ) : (
            <ul className="divide-y">
              {activities.map((activity) => {
                const Icon = ACTIVITY_ICONS[activity.type] ?? FileText;
                return (
                  <li key={activity.id}>
                    <Link
                      href={`/leads/${activity.leadId}`}
                      className="flex items-start gap-3 px-6 py-3 transition-colors hover:bg-secondary/30"
                    >
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border bg-secondary/50 text-muted-foreground">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm">{activity.message}</p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {activity.lead.businessName} · {timeAgo(activity.createdAt)}
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
