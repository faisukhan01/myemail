import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Clock, Mail, Users, Send } from "lucide-react";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CampaignStatusBadge, StatusBadge } from "@/components/status-badge";
import { CampaignActions } from "./campaign-actions";
import { PageHeader } from "@/components/page-header";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CampaignDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await db.campaign.findUnique({
    where: { id },
    include: {
      steps: { orderBy: { stepNo: "asc" } },
      enrollments: { orderBy: { createdAt: "desc" }, include: { lead: { select: { id: true, businessName: true, email: true, status: true } } } },
      emailLogs: { where: { status: "SENT" }, select: { id: true } },
    },
  });
  if (!campaign) notFound();

  const sent = campaign.emailLogs.length;

  return (
    <>
      <Link
        href="/campaigns"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to campaigns
      </Link>

      <PageHeader
        title={campaign.name}
        description={`from ${campaign.senderName} <${campaign.fromEmail}>`}
      >
        <CampaignStatusBadge status={campaign.status} />
        <CampaignActions campaignId={campaign.id} status={campaign.status} />
      </PageHeader>

      <div className="grid grid-cols-3 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Steps</p>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums">{campaign.steps.length}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Enrolled</p>
            <Users className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums">{campaign.enrollments.length}</p>
        </Card>
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Emails sent</p>
            <Send className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="mt-3 text-3xl font-semibold tabular-nums">{sent}</p>
        </Card>
      </div>

      {/* Sequence steps */}
      <Card className="mt-8">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Mail className="h-4 w-4 text-muted-foreground" /> Sequence
          </CardTitle>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          <ol className="divide-y">
            {campaign.steps.map((step) => (
              <li key={step.id} className="px-6 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    Step {step.stepNo}
                  </span>
                  {step.stepNo > 0 && (
                    <span className="text-xs text-muted-foreground">
                      {step.stepNo === 1 ? "sends when active" : `sends ${step.delayDays} day${step.delayDays === 1 ? "" : "s"} after step ${step.stepNo - 1}`}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm font-medium">{step.subject}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>

      {/* Enrolled leads */}
      <Card className="mt-8">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4 text-muted-foreground" /> Enrolled leads
          </CardTitle>
          <CardDescription>Where every lead is in this sequence.</CardDescription>
        </CardHeader>
        <CardContent className="px-0 pb-0">
          {campaign.enrollments.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-muted-foreground">No leads enrolled yet.</p>
          ) : (
            <ul className="divide-y">
              {campaign.enrollments.map((enrollment) => (
                <li key={enrollment.id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3">
                  <Link href={`/leads/${enrollment.lead.id}`} className="text-sm font-medium hover:text-primary">
                    {enrollment.lead.businessName}
                  </Link>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <StatusBadge status={enrollment.lead.status} />
                    <span className="rounded-md border border-border bg-secondary/40 px-2 py-0.5">
                      step {enrollment.currentStep}/{campaign.steps.length}
                    </span>
                    <span>
                      {enrollment.status === "ACTIVE"
                        ? enrollment.nextSendAt
                          ? `next: ${formatDateTime(enrollment.nextSendAt)}`
                          : "starts on activation"
                        : enrollment.status === "COMPLETED"
                          ? "completed"
                          : "stopped"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </>
  );
}
