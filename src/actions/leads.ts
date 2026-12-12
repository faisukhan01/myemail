"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { leadSchema, leadImportRowSchema } from "@/lib/validators";
import { STOP_SEQUENCE_STATUSES, ALL_LEAD_STATUSES } from "@/lib/constants";

type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

async function requireSession() {
  const session = await auth();
  return session?.user ? true : false;
}

function revalidateLeadPaths(leadId?: string) {
  revalidatePath("/dashboard");
  revalidatePath("/leads");
  if (leadId) revalidatePath(`/leads/${leadId}`);
}

export async function createLead(input: unknown): Promise<ActionResult> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid lead data" };
  const data = parsed.data;
  try {
    const lead = await db.lead.create({
      data: {
        ownerName: data.ownerName || null,
        businessName: data.businessName,
        niche: data.niche || null,
        city: data.city || null,
        country: data.country || null,
        email: data.email || null,
        phone: data.phone || null,
        website: data.website || null,
        sourceUrl: data.sourceUrl || null,
        notes: data.notes || null,
        status: data.status ?? "NEW",
      },
    });
    await db.activity.create({
      data: { leadId: lead.id, type: "CREATED", message: `Lead created: ${lead.businessName}` },
    });
    revalidateLeadPaths(lead.id);
    return { ok: true, id: lead.id };
  } catch (error) {
    console.error("[createLead]", error);
    return { ok: false, error: "Could not create the lead." };
  }
}

export async function updateLead(id: string, input: unknown): Promise<ActionResult> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  const parsed = leadSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid lead data" };
  const data = parsed.data;
  try {
    const lead = await db.lead.update({
      where: { id },
      data: {
        ownerName: data.ownerName || null,
        businessName: data.businessName,
        niche: data.niche || null,
        city: data.city || null,
        country: data.country || null,
        email: data.email || null,
        phone: data.phone || null,
        website: data.website || null,
        sourceUrl: data.sourceUrl || null,
        notes: data.notes || null,
        ...(data.status ? { status: data.status } : {}),
      },
    });
    revalidateLeadPaths(lead.id);
    return { ok: true, id: lead.id };
  } catch (error) {
    console.error("[updateLead]", error);
    return { ok: false, error: "Could not update the lead." };
  }
}

export async function deleteLeads(ids: string[]): Promise<{ ok: boolean; deleted?: number; error?: string }> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  if (!Array.isArray(ids) || ids.length === 0) return { ok: false, error: "No leads selected" };
  try {
    const result = await db.lead.deleteMany({ where: { id: { in: ids } } });
    revalidateLeadPaths();
    return { ok: true, deleted: result.count };
  } catch (error) {
    console.error("[deleteLeads]", error);
    return { ok: false, error: "Could not delete the selected leads." };
  }
}

export async function importLeads(
  rows: unknown
): Promise<{ ok: boolean; imported?: number; skipped?: number; error?: string }> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  if (!Array.isArray(rows) || rows.length === 0) return { ok: false, error: "No rows to import" };
  if (rows.length > 2000) return { ok: false, error: "Import is limited to 2000 rows at a time" };

  const valid = [];
  for (const row of rows) {
    const parsed = leadImportRowSchema.safeParse(row);
    if (parsed.success) valid.push(parsed.data);
  }

  let imported = 0;
  try {
    for (const row of valid) {
      const lead = await db.lead.create({
        data: {
          ownerName: row.ownerName || null,
          businessName: row.businessName,
          niche: row.niche || null,
          city: row.city || null,
          country: row.country || null,
          email: row.email || null,
          phone: row.phone || null,
          website: row.website || null,
          sourceUrl: row.sourceUrl || null,
        },
      });
      await db.activity.create({
        data: { leadId: lead.id, type: "IMPORTED", message: `Lead imported (bulk paste): ${lead.businessName}` },
      });
      imported++;
    }
    revalidateLeadPaths();
    return { ok: true, imported, skipped: rows.length - imported };
  } catch (error) {
    console.error("[importLeads]", error);
    return { ok: false, error: `Import failed after ${imported} leads. ${imported} were saved.` };
  }
}

export async function updateLeadStatus(id: string, status: string): Promise<ActionResult> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  const validStatus = ALL_LEAD_STATUSES.find((s) => s === status);
  if (!validStatus) return { ok: false, error: "Unknown status" };
  try {
    const lead = await db.lead.update({
      where: { id },
      data: { status: validStatus, ...(validStatus === "BOUNCED" ? { bouncedAt: new Date() } : {}) },
    });
    await db.activity.create({
      data: {
        leadId: id,
        type: "STATUS_CHANGED",
        message: `Status changed to ${validStatus.charAt(0) + validStatus.slice(1).toLowerCase()}`,
      },
    });
    // Auto-stop running sequences when a lead replies, wins, is lost or bounces.
    if (STOP_SEQUENCE_STATUSES.includes(validStatus)) {
      await db.campaignEnrollment.updateMany({
        where: { leadId: id, status: "ACTIVE" },
        data: { status: "STOPPED" },
      });
    }
    revalidateLeadPaths(id);
    return { ok: true };
  } catch (error) {
    console.error("[updateLeadStatus]", error);
    return { ok: false, error: "Could not update the lead status." };
  }
}

export async function updateLeadNotes(id: string, notes: string): Promise<ActionResult> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  if (typeof notes !== "string" || notes.length > 5000) return { ok: false, error: "Notes are too long (max 5000 chars)" };
  try {
    await db.lead.update({ where: { id }, data: { notes } });
    await db.activity.create({
      data: { leadId: id, type: "NOTE", message: "Notes updated" },
    });
    revalidateLeadPaths(id);
    return { ok: true };
  } catch (error) {
    console.error("[updateLeadNotes]", error);
    return { ok: false, error: "Could not save notes." };
  }
}

export async function enrollLeadInCampaign(leadId: string, campaignId: string): Promise<ActionResult> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  try {
    const lead = await db.lead.findUnique({ where: { id: leadId } });
    const campaign = await db.campaign.findUnique({ where: { id: campaignId } });
    if (!lead || !campaign) return { ok: false, error: "Lead or campaign not found" };

    const existing = await db.campaignEnrollment.findUnique({
      where: { leadId_campaignId: { leadId, campaignId } },
    });
    if (existing) {
      if (existing.status === "ACTIVE") {
        return { ok: false, error: "This lead is already active in that campaign." };
      }
      await db.campaignEnrollment.update({
        where: { id: existing.id },
        data: { status: "ACTIVE", currentStep: 1, nextSendAt: new Date() },
      });
    } else {
      await db.campaignEnrollment.create({
        data: { leadId, campaignId, currentStep: 1, nextSendAt: new Date(), status: "ACTIVE" },
      });
    }

    await db.activity.create({
      data: { leadId, type: "ENROLLED", message: `Enrolled in campaign "${campaign.name}" — step 1 due now` },
    });
    revalidateLeadPaths(leadId);
    revalidatePath(`/campaigns/${campaignId}`);
    return { ok: true };
  } catch (error) {
    console.error("[enrollLeadInCampaign]", error);
    return { ok: false, error: "Could not move the lead to the campaign." };
  }
}
