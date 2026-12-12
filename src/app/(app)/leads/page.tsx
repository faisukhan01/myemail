import { db } from "@/lib/db";
import { LEAD_STATUSES, type LeadStatus } from "@/lib/constants";
import { PageHeader } from "@/components/page-header";
import { LeadsClient } from "./leads-client";

export const dynamic = "force-dynamic";

export type LeadsSearch = { q?: string; status?: string };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<LeadsSearch> }) {
  const { q = "", status = "" } = await searchParams;
  const validStatus = LEAD_STATUSES.find((s) => s === status) as LeadStatus | undefined;

  const where: Record<string, unknown> = {};
  if (q.trim()) {
    where.OR = [
      { businessName: { contains: q.trim() } },
      { ownerName: { contains: q.trim() } },
      { email: { contains: q.trim() } },
      { city: { contains: q.trim() } },
      { niche: { contains: q.trim() } },
    ];
  }
  if (validStatus) where.status = validStatus;

  const [leads, totalUnfiltered] = await Promise.all([
    db.lead.findMany({ where, orderBy: { createdAt: "desc" } }),
    db.lead.count(),
  ]);

  const serialized = leads.map((lead) => ({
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
  }));

  return (
    <>
      <PageHeader title="Leads" description="Every prospect you're tracking, in one table." />
      <LeadsClient
        leads={serialized}
        totalUnfiltered={totalUnfiltered}
        initialQuery={q}
        initialStatus={validStatus ?? ""}
      />
    </>
  );
}
