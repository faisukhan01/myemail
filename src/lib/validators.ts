import { z } from "zod";
import { LEAD_STATUSES, COUNTRIES, MAX_SEQUENCE_STEPS } from "@/lib/constants";

const optionalString = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .or(z.literal(""))
    .transform((v) => (v === "" ? undefined : v));

const emailOrEmpty = z
  .string()
  .trim()
  .max(320)
  .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
    message: "Invalid email address",
  });

export const leadSchema = z.object({
  ownerName: z.string().trim().max(120),
  businessName: z.string().trim().min(1, "Business name is required").max(160),
  niche: z.string().trim().max(80),
  city: z.string().trim().max(80),
  country: z.enum(["", ...COUNTRIES]).optional().default(""),
  email: emailOrEmpty,
  phone: z.string().trim().max(60),
  website: z.string().trim().max(300),
  sourceUrl: z.string().trim().max(300),
  notes: z.string().trim().max(5000),
  status: z.enum(LEAD_STATUSES).optional(),
});

export const leadImportRowSchema = z.object({
  ownerName: z.string().trim().max(120).optional().default(""),
  businessName: z.string().trim().min(1, "Business name is required").max(160),
  niche: z.string().trim().max(80).optional().default(""),
  city: z.string().trim().max(80).optional().default(""),
  country: z.string().trim().max(60).optional().default(""),
  email: z.string().trim().max(320).optional().default(""),
  phone: z.string().trim().max(60).optional().default(""),
  website: z.string().trim().max(300).optional().default(""),
  sourceUrl: z.string().trim().max(300).optional().default(""),
});

export const sequenceStepSchema = z.object({
  stepNo: z.number().int().min(1).max(MAX_SEQUENCE_STEPS),
  delayDays: z.number().int().min(0).max(90),
  subject: z.string().trim().min(1, "Subject is required").max(200),
  body: z.string().trim().min(1, "Email body is required").max(10000),
});

export const campaignSchema = z.object({
  name: z.string().trim().min(1, "Campaign name is required").max(120),
  senderName: z.string().trim().min(1, "Sender name is required").max(120),
  fromEmail: z.string().trim().email("A valid from email is required").max(320),
  leadIds: z.array(z.string().min(1)).min(1, "Select at least one lead"),
  steps: z.array(sequenceStepSchema).min(1, "Add at least one step").max(MAX_SEQUENCE_STEPS),
  activate: z.boolean().optional().default(false),
});

export const settingsSchema = z.object({
  senderName: z.string().trim().min(1, "Sender name is required").max(120),
  fromEmail: z.string().trim().email("A valid from email is required").max(320),
  dailyCap: z.number().int().min(1, "Daily cap must be at least 1").max(2000),
});

export const setupSchema = z.object({
  name: z.string().trim().min(1, "Your name is required").max(120),
  email: z.string().trim().email("A valid email is required").max(320),
  password: z.string().min(8, "Password must be at least 8 characters").max(200),
});

export type LeadInput = z.infer<typeof leadSchema>;
export type CampaignInput = z.infer<typeof campaignSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
export type SequenceStepInput = z.infer<typeof sequenceStepSchema>;
