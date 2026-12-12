import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Mail,
  Phone,
  Globe,
  Link2,
  MapPin,
  User,
  Briefcase,
  History,
  StickyNote,
  Bot,
} from "lucide-react";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge, CampaignStatusBadge } from "@/components/status-badge";
import { LeadDetailActions } from "./lead-detail-actions";
import { NotesEditor } from "./notes-editor";
import { formatDateTime, timeAgo } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const lead = await db.lead.findUnique({
    where: { id },
    include: {
      emailLogs: { orderBy: { sentAt: "desc" } },
      activities: { orderBy: { createdAt: "desc" } },
      enrollments: { include: { campaign: { select: { name: true, status: true } } } },
    },
  });
  if (!lead) notFound();

  const campaigns = await db.campaign.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, name: true } });

  type TimelineItem = {
    key: string;
    at: Date;
    icon: "email-sent" | "email-failed" | "activity";
    title: string;
    detail?: string | null;
  };
  const timeline: TimelineItem[] = [
    ...lead.emailLogs.map((log) => ({
      key: `log-${log.id}`,
      at: log.sentAt,
      icon: log.status === "SENT" ? ("email-sent" as const) : ("email-failed" as const),
      title:
        log.status === "SENT"
          ? `Email sent${log.stepNo ? ` — step ${log.stepNo}` : ""}`
          : `Email failed${log.stepNo ? ` — step ${log.stepNo}` : ""}`,
      detail: log.status === "SENT" ? log.subject : `${log.subject}${log.error ? ` — ${log.error}` : ""}`,
    })),
    ...lead.activities.map((activity) => ({
      key: `act-${activity.id}`,
      at: activity.createdAt,
      icon: "activity" as const,
      title: activity.message,
      detail: null as string | null,
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  const meta = [
    { icon: User, label: "Owner", value: lead.ownerName },
    { icon: Briefcase, label: "Niche", value: lead.niche },
    {
      icon: MapPin,
      label: "Location",
      value: [lead.city, lead.country].filter(Boolean).join(", ") || null,
    },
    {
      icon: Mail,
      label: "Email",
      value: lead.email,
      href: lead.email ? `mailto:${lead.email}` : undefined,
    },
    { icon: Phone, label: "Phone / WhatsApp", value: lead.phone },
    {
      icon: Globe,
      label: "Website",
      value: lead.website,
      href: lead.website
        ? lead.website.startsWith("http")
          ? lead.website
          : `https://${lead.website}`
        : undefined,
    },
    {
      icon: Link2,
      label: "Source",
      value: lead.sourceUrl,
      href: lead.sourceUrl
        ? lead.sourceUrl.startsWith("http")
          ? lead.sourceUrl
          : `https://${lead.sourceUrl}`
        : undefined,
    },
  ];

  return (
    <>
      <Link
        href="/leads"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to leads
      </Link>

      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <CardTitle className="text-xl">{lead.businessName}</CardTitle>
              <StatusBadge status={lead.status} />
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Added {formatDateTime(lead.createdAt)}
              {lead.bouncedAt ? ` · bounced ${formatDateTime(lead.bouncedAt)}` : ""}
            </p>
          </div>
          <LeadDetailActions
            lead={{
              id: lead.id,
              ownerName: lead.ownerName,
              businessName: lead.businessName,
              niche: lead.niche,
              city: lead.city,
              country: lead.country,
              email: lead.email,
              phone: lead.phone,
              website: lead.website,
              sourceUrl: lead.sourceUrl,
              notes: lead.notes,
              status: lead.status,
              createdAt: lead.createdAt.toISOString(),
            }}
            campaigns={campaigns}
          />
        </CardHeader>
        <CardContent className="border-t pt-4">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 lg:grid-cols-4">
            {meta.map((item) => (
              <div key={item.label} className="flex items-start gap-2.5">
                <item.icon className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{item.label}</dt>
                  <dd className="truncate text-sm">
                    {item.href && item.value ? (
                      <a href={item.href} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                        {item.value}
                      </a>
                    ) : (
                      item.value || "—"
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      {/* Campaign enrollments */}
      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bot className="h-4 w-4 text-muted-foreground" /> Campaigns
          </CardTitle>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {lead.enrollments.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-muted-foreground">
              Not enrolled in any campaign yet — use “Move to Campaign” above.
            </p>
          ) : (
            <ul className="divide-y">
              {lead.enrollments.map((enrollment) => (
                <li key={enrollment.id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3">
                  <Link href={`/campaigns/${enrollment.campaignId}`} className="text-sm font-medium hover:text-primary">
                    {enrollment.campaign.name}
                  </Link>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <CampaignStatusBadge status={enrollment.campaign.status} />
                    <span>Step {enrollment.currentStep}</span>
                    <span>
                      {enrollment.nextSendAt
                        ? `next send ${formatDateTime(enrollment.nextSendAt)}`
                        : "no email scheduled"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Timeline */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <History className="h-4 w-4 text-muted-foreground" /> Timeline
            </CardTitle>
            <span className="text-xs text-muted-foreground">newest first</span>
          </CardHeader>
          <CardContent className="px-0 pb-0">
            {timeline.length === 0 ? (
              <p className="px-6 pb-6 text-sm text-muted-foreground">
                Nothing yet — activity and sent emails will appear here.
              </p>
            ) : (
              <ol className="relative px-6 pb-6">
                {timeline.map((item, index) => (
                  <li key={item.key} className="relative flex gap-3 pb-5 last:pb-0">
                    {index !== timeline.length - 1 && (
                      <span className="absolute left-[13px] top-7 h-full w-px bg-border" aria-hidden />
                    )}
                    <span
                      className={
                        "z-10 mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border " +
                        (item.icon === "email-sent"
                          ? "border-primary/30 bg-primary/10 text-primary"
                          : item.icon === "email-failed"
                            ? "border-red-500/30 bg-red-500/10 text-red-300"
                            : "border-border bg-secondary/50 text-muted-foreground")
                      }
                    >
                      {item.icon === "email-sent" ? <Mail className="h-3.5 w-3.5" /> : <StickyNote className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1 pt-1">
                      <p className="text-sm">{item.title}</p>
                      {item.detail ? (
                        <p className="mt-0.5 break-words text-xs text-muted-foreground">{item.detail}</p>
                      ) : null}
                      <p className="mt-0.5 text-xs text-muted-foreground/70">{timeAgo(item.at)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>

        {/* Notes */}
        <NotesEditor leadId={lead.id} initialNotes={lead.notes ?? ""} />
      </div>
    </>
  );
}
