import { db } from "@/lib/db";
import { buildLeadVars, renderTemplate } from "@/lib/template";
import { sendSequenceEmail, formatFrom } from "@/lib/email";
import { STOP_SEQUENCE_STATUSES, DEFAULT_DAILY_CAP } from "@/lib/constants";

export type EngineResult = {
  sent: number;
  failed: number;
  stopped: number;
  completed: number;
  capped: boolean;
  dailyCap: number;
  sentEarlierToday: number;
};

function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * The automation engine called by the hourly cron route.
 * For every active campaign it finds enrollments whose next step is due,
 * renders the template variables, sends via Resend, logs everything and
 * schedules the next step. Honors the daily send cap and auto-stops
 * sequences for replied / won / lost / bounced leads and leads without email.
 */
export async function runSequenceEngine(): Promise<EngineResult> {
  const now = new Date();
  const settings = await db.setting.findFirst();
  const dailyCap = settings?.dailyCap ?? DEFAULT_DAILY_CAP;

  const sentEarlierToday = await db.emailLog.count({
    where: { status: "SENT", sentAt: { gte: startOfUtcDay(now) } },
  });
  let budget = Math.max(0, dailyCap - sentEarlierToday);

  const campaigns = await db.campaign.findMany({
    where: { status: "ACTIVE" },
    include: {
      steps: { orderBy: { stepNo: "asc" } },
      enrollments: {
        where: { status: "ACTIVE", nextSendAt: { lte: now } },
        include: { lead: true },
      },
    },
  });

  let sent = 0;
  let failed = 0;
  let stopped = 0;
  let completed = 0;
  let capped = false;

  outer: for (const campaign of campaigns) {
    for (const enrollment of campaign.enrollments) {
      const lead = enrollment.lead;

      // Auto-stop when the lead replied, won, was lost or bounced.
      if (STOP_SEQUENCE_STATUSES.includes(lead.status as never)) {
        await db.campaignEnrollment.update({
          where: { id: enrollment.id },
          data: { status: "STOPPED" },
        });
        stopped++;
        continue;
      }

      // Skip leads with empty (or invalid-looking) email.
      const to = (lead.email ?? "").trim();
      if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) continue;

      if (budget <= 0) {
        capped = true;
        break outer;
      }

      const step = campaign.steps.find((s) => s.stepNo === enrollment.currentStep);
      if (!step) {
        await db.campaignEnrollment.update({
          where: { id: enrollment.id },
          data: { status: "COMPLETED", nextSendAt: null },
        });
        completed++;
        continue;
      }

      const vars = buildLeadVars(lead, campaign.senderName);
      const subject = renderTemplate(step.subject, vars).trim() || "(no subject)";
      const body = renderTemplate(step.body, vars);
      const from = formatFrom(campaign.senderName, campaign.fromEmail);

      const result = await sendSequenceEmail({ from, to, subject, body, senderName: campaign.senderName });
      const sentAt = new Date();

      if (!result.ok) {
        failed++;
        await db.emailLog.create({
          data: {
            leadId: lead.id,
            campaignId: campaign.id,
            stepNo: step.stepNo,
            subject,
            status: "FAILED",
            error: result.error.slice(0, 500),
            sentAt,
          },
        });
        await db.lead.update({
          where: { id: lead.id },
          data: { status: "BOUNCED", bouncedAt: sentAt },
        });
        await db.campaignEnrollment.update({
          where: { id: enrollment.id },
          data: { status: "STOPPED" },
        });
        await db.activity.create({
          data: {
            leadId: lead.id,
            type: "EMAIL_FAILED",
            message: `Email failed — step ${step.stepNo} of "${campaign.name}": ${result.error.slice(0, 140)}`,
          },
        });
        continue;
      }

      sent++;
      budget--;

      await db.emailLog.create({
        data: {
          leadId: lead.id,
          campaignId: campaign.id,
          stepNo: step.stepNo,
          subject,
          status: "SENT",
          sentAt,
        },
      });
      await db.activity.create({
        data: {
          leadId: lead.id,
          type: "EMAIL_SENT",
          message: `Email sent — step ${step.stepNo} of "${campaign.name}": ${subject}`,
        },
      });

      // First successful touch moves a New lead to Contacted.
      if (lead.status === "NEW") {
        await db.lead.update({ where: { id: lead.id }, data: { status: "CONTACTED" } });
        await db.activity.create({
          data: { leadId: lead.id, type: "STATUS_CHANGED", message: "Status changed to Contacted (first email sent)" },
        });
      }

      const nextStep = campaign.steps.find((s) => s.stepNo === step.stepNo + 1);
      if (nextStep) {
        await db.campaignEnrollment.update({
          where: { id: enrollment.id },
          data: {
            currentStep: nextStep.stepNo,
            nextSendAt: new Date(sentAt.getTime() + nextStep.delayDays * 24 * 60 * 60 * 1000),
          },
        });
      } else {
        await db.campaignEnrollment.update({
          where: { id: enrollment.id },
          data: { status: "COMPLETED", nextSendAt: null },
        });
        completed++;
      }
    }
  }

  return { sent, failed, stopped, completed, capped, dailyCap, sentEarlierToday };
}
