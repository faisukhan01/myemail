import { TEMPLATE_VARIABLES } from "@/lib/constants";

export type LeadTemplateFields = {
  ownerName?: string | null;
  businessName?: string | null;
  niche?: string | null;
  city?: string | null;
  country?: string | null;
  website?: string | null;
};

export type TemplateVars = Record<(typeof TEMPLATE_VARIABLES)[number], string>;

/** Build the replacement map for a lead. `first_name` falls back to "there". */
export function buildLeadVars(lead: LeadTemplateFields, senderName: string): TemplateVars {
  const firstWord = (lead.ownerName ?? "").trim().split(/\s+/)[0] ?? "";
  const firstName = firstWord
    ? firstWord.charAt(0).toUpperCase() + firstWord.slice(1)
    : "there";
  return {
    first_name: firstName,
    business_name: (lead.businessName ?? "").trim(),
    niche: (lead.niche ?? "").trim(),
    city: (lead.city ?? "").trim(),
    country: (lead.country ?? "").trim(),
    website: (lead.website ?? "").trim(),
    sender_name: (senderName ?? "").trim(),
  };
}

/** Replace {{variable}} placeholders. Known variables resolve; unknown ones are removed. */
export function renderTemplate(template: string, vars: TemplateVars): string {
  return template.replace(/\{\{\s*([a-zA-Z_]+)\s*\}\}/g, (_match, key: string) => {
    return key in vars ? vars[key as keyof TemplateVars] : "";
  });
}
