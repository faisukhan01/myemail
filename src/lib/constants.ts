export const LEAD_STATUSES = [
  "NEW",
  "CONTACTED",
  "REPLIED",
  "INTERESTED",
  "WON",
  "LOST",
  "BOUNCED",
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number];

/** All statuses as a mutable array (for zod validation etc.). */
export const ALL_LEAD_STATUSES: LeadStatus[] = [...LEAD_STATUSES];

export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  REPLIED: "Replied",
  INTERESTED: "Interested",
  WON: "Won",
  LOST: "Lost",
  BOUNCED: "Bounced",
};

/** When a lead lands in one of these states its sequences stop automatically. */
export const STOP_SEQUENCE_STATUSES: LeadStatus[] = [
  "REPLIED",
  "WON",
  "LOST",
  "BOUNCED",
];

export const CAMPAIGN_STATUSES = ["DRAFT", "ACTIVE", "PAUSED"] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];

export const CAMPAIGN_LABELS: Record<CampaignStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  PAUSED: "Paused",
};

export const ENROLLMENT_STATUSES = ["ACTIVE", "COMPLETED", "STOPPED"] as const;

export const COUNTRIES = ["US", "UK"] as const;

export const TEMPLATE_VARIABLES = [
  "first_name",
  "business_name",
  "niche",
  "city",
  "country",
  "website",
  "sender_name",
] as const;

export const DEFAULT_DAILY_CAP = 40;
export const MAX_SEQUENCE_STEPS = 4;
