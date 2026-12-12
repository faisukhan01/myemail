"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { campaignSchema } from "@/lib/validators";
import { STOP_SEQUENCE_STATUSES, ALL_LEAD_STATUSES } from "@/lib/constants";

type ActionResult = { ok: true; id?: string } | { ok: false; error: string };

async function requireSession() {
  const session = await auth();
  return session?.user ? true : false;
}

export async function createCampaign(input: unknown): Promise<ActionResult> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  const parsed = campaignSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid campaign data" };
  const data = parsed.data;

  try {
    // Verify the selected leads exist.
    const leads = await db.lead.findMany({ where: { id: { in: data.leadIds } }, select: { id: true } });
    if (leads.length === 0) return { ok: false, error: "None of the selected leads exist anymore." };

    // Step 1 always sends immediately when the campaign activates.
    const steps = data.steps
      .map((step, index) => ({ ...step, stepNo: index + 1, delayDays: index === 0 ? 0 : step.delayDays }))
      .sort((a, b) => a.stepNo - b.stepNo);

    const campaign = await db.campaign.create({
      data: {
        name: data.name,
        senderName: data.senderName,
        fromEmail: data.fromEmail,
        status: data.activate ? "ACTIVE" : "DRAFT",
        steps: { create: steps },
      },
    });

    const nextSendAt = data.activate ? new Date() : null;
    for (const lead of leads) {
      await db.campaignEnrollment.create({
        data: { leadId: lead.id, campaignId: campaign.id, currentStep: 1, nextSendAt, status: "ACTIVE" },
      });
      await db.activity.create({
        data: {
          leadId: lead.id,
          type: "ENROLLED",
          message: data.activate
            ? `Enrolled in campaign "${campaign.name}" — step 1 due now`
            : `Enrolled in campaign "${campaign.name}" (draft)`,
        },
      });
    }

    revalidatePath("/dashboard");
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${campaign.id}`);
    return { ok: true, id: campaign.id };
  } catch (error) {
    console.error("[createCampaign]", error);
    return { ok: false, error: "Could not create the campaign." };
  }
}

export async function activateCampaign(id: string): Promise<ActionResult> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  try {
    await db.campaign.update({ where: { id }, data: { status: "ACTIVE" } });
    // Step 1 becomes due for enrollments that never started. Paused sequences
    // keep their original schedule.
    await db.campaignEnrollment.updateMany({
      where: { campaignId: id, status: "ACTIVE", nextSendAt: null },
      data: { nextSendAt: new Date() },
    });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    return { ok: true };
  } catch (error) {
    console.error("[activateCampaign]", error);
    return { ok: false, error: "Could not activate the campaign." };
  }
}

export async function pauseCampaign(id: string): Promise<ActionResult> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  try {
    await db.campaign.update({ where: { id }, data: { status: "PAUSED" } });
    revalidatePath("/campaigns");
    revalidatePath(`/campaigns/${id}`);
    return { ok: true };
  } catch (error) {
    console.error("[pauseCampaign]", error);
    return { ok: false, error: "Could not pause the campaign." };
  }
}

export async function deleteCampaign(id: string): Promise<ActionResult> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };
  try {
    await db.campaign.delete({ where: { id } });
    revalidatePath("/dashboard");
    revalidatePath("/campaigns");
    revalidatePath("/leads");
    return { ok: true };
  } catch (error) {
    console.error("[deleteCampaign]", error);
    return { ok: false, error: "Could not delete the campaign." };
  }
}

/** Used by the new-campaign form's lead picker. */
export async function findMatchingLeads(filters: {
  niche?: string;
  city?: string;
  country?: string;
  status?: string;
}): Promise<{ ok: boolean; leads?: Array<{ id: string; ownerName: string | null; businessName: string; niche: string | null; city: string | null; country: string | null; email: string | null; status: string }>; error?: string }> {
  if (!(await requireSession())) return { ok: false, error: "Not signed in" };

  const where: Record<string, unknown> = {};
  if (filters.niche) where.niche = { contains: filters.niche };
  if (filters.city) where.city = { contains: filters.city };
  if (filters.country) where.country = filters.country;
  if (filters.status && typeof filters.status === "string") {
    const valid = ALL_LEAD_STATUSES.find((s) => s === filters.status);
    if (!valid) return { ok: false, error: "Unknown status filter" };
    where.status = valid;
  }

  try {
    const leads = await db.lead.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 500,
      select: {
        id: true,
        ownerName: true,
        businessName: true,
        niche: true,
        city: true,
        country: true,
        email: true,
        status: true,
      },
    });
    return { ok: true, leads };
  } catch (error) {
    console.error("[findMatchingLeads]", error);
    return { ok: false, error: "Could not load leads." };
  }
}
