import Link from "next/link";
import { Megaphone, Plus, Mail, Users, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/page-header";
import { EmptyState } from "@/components/empty-state";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CampaignStatusBadge } from "@/components/status-badge";
import { CampaignActions } from "./[id]/campaign-actions";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const campaigns = await db.campaign.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { enrollments: true, steps: true } },
      emailLogs: { where: { status: "SENT" }, select: { id: true } },
    },
  });

  return (
    <>
      <PageHeader title="Campaigns" description="Sequences that send your cold emails automatically.">
        <Button asChild>
          <Link href="/campaigns/new">
            <Plus className="h-4 w-4" /> New Campaign
          </Link>
        </Button>
      </PageHeader>

      {campaigns.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No campaigns yet"
          description="Create your first campaign: pick leads by filter, write the initial email, and add follow-up steps."
          action={
            <Button asChild>
              <Link href="/campaigns/new">
                <Plus className="h-4 w-4" /> New Campaign
              </Link>
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4">
          {campaigns.map((campaign) => (
            <Card key={campaign.id} className="p-5 transition-colors hover:border-primary/30">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href={`/campaigns/${campaign.id}`} className="text-base font-semibold hover:text-primary">
                      {campaign.name}
                    </Link>
                    <CampaignStatusBadge status={campaign.status} />
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    from {campaign.senderName} &lt;{campaign.fromEmail}&gt;
                  </p>
                </div>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-4 w-4" /> {campaign._count.steps} step{campaign._count.steps === 1 ? "" : "s"}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4" /> {campaign._count.enrollments} lead{campaign._count.enrollments === 1 ? "" : "s"}
                  </span>
                  <span className="hidden sm:inline">· {campaign.emailLogs.length} sent</span>
                  <CampaignActions campaignId={campaign.id} status={campaign.status} compact />
                  <Link
                    href={`/campaigns/${campaign.id}`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                    aria-label={`Open ${campaign.name}`}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
