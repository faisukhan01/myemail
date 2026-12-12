/**
 * Minimal, quote-aware CSV helpers shared by the bulk-paste importer and the
 * CSV export route. Deliberately dependency-free.
 */

/** Split a single CSV line into fields, handling double-quoted values. */
export function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      fields.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  fields.push(current.trim());
  return fields;
}

const HEADER_ALIASES: Record<string, string> = {
  name: "ownerName",
  owner: "ownerName",
  "owner_name": "ownerName",
  contact: "ownerName",
  business: "businessName",
  business_name: "businessName",
  company: "businessName",
  niche: "niche",
  vertical: "niche",
  city: "city",
  town: "city",
  country: "country",
  email: "email",
  "email_address": "email",
  phone: "phone",
  whatsapp: "phone",
  "phone/whatsapp": "phone",
  website: "website",
  site: "website",
  url: "sourceUrl",
  source_url: "sourceUrl",
  source: "sourceUrl",
};

const POSITIONAL_FIELDS = [
  "ownerName",
  "businessName",
  "niche",
  "city",
  "country",
  "email",
  "phone",
  "website",
  "sourceUrl",
] as const;

export type ParsedLeadRow = {
  ownerName: string;
  businessName: string;
  niche: string;
  city: string;
  country: string;
  email: string;
  phone: string;
  website: string;
  sourceUrl: string;
};

export type RowStatus = "ok" | "warning" | "invalid";

export type PreviewRow = ParsedLeadRow & {
  rowNumber: number;
  status: RowStatus;
  message: string;
};

function normalizeCountry(raw: string): string {
  const v = raw.trim().toLowerCase();
  if (["us", "usa", "u.s.", "u.s.a", "united states", "united states of america", "america"].includes(v)) return "US";
  if (["uk", "u.k.", "united kingdom", "great britain", "britain", "gb", "england", "scotland", "wales"].includes(v)) return "UK";
  return raw.trim().toUpperCase();
}

function looksLikeHeader(fields: string[]): boolean {
  const normalized = fields.map((f) => f.trim().toLowerCase().replace(/\s+/g, "_"));
  return normalized.some((f) => f in HEADER_ALIASES) && normalized.every((f) => f === "" || f in HEADER_ALIASES);
}

function toRow(values: string[]): ParsedLeadRow {
  const [ownerName, businessName, niche, city, country, email, phone, website, sourceUrl] = values;
  return {
    ownerName: ownerName ?? "",
    businessName: businessName ?? "",
    niche: niche ?? "",
    city: city ?? "",
    country: normalizeCountry(country ?? ""),
    email: email ?? "",
    phone: phone ?? "",
    website: website ?? "",
    sourceUrl: sourceUrl ?? "",
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Parse pasted CSV text into preview rows. Tolerates a header row, missing
 * fields, ragged lines and quoted values.
 */
export function parsePastedCsv(text: string): { rows: PreviewRow[]; headerDetected: boolean } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return { rows: [], headerDetected: false };

  let headerDetected = false;
  let firstDataRow = 0;
  const firstFields = parseCsvLine(lines[0]);
  let mapToField: ((fields: string[]) => ParsedLeadRow) | null = null;

  if (looksLikeHeader(firstFields)) {
    headerDetected = true;
    firstDataRow = 1;
    const normalized = firstFields.map((f) => f.trim().toLowerCase().replace(/\s+/g, "_"));
    mapToField = (fields) => {
      const slot: Record<string, string> = {};
      normalized.forEach((name, idx) => {
        const mapped = HEADER_ALIASES[name];
        if (mapped) slot[mapped] = fields[idx] ?? "";
      });
      return toRow(POSITIONAL_FIELDS.map((f) => slot[f] ?? ""));
    };
  }

  const rows: PreviewRow[] = [];
  for (let i = firstDataRow; i < lines.length; i++) {
    const fields = parseCsvLine(lines[i]);
    if (fields.every((f) => f === "")) continue;
    const row = mapToField ? mapToField(fields) : toRow(fields);
    const rowNumber = i + 1;

    let status: RowStatus = "ok";
    let message = "Ready to import";
    if (!row.businessName && !row.ownerName) {
      status = "invalid";
      message = "Skipped — needs at least a business or owner name";
    } else if (!row.email || !EMAIL_RE.test(row.email)) {
      if (row.email) {
        status = "invalid";
        message = "Skipped — invalid email address";
      } else {
        status = "warning";
        message = "No email — imported but skipped by sequences";
      }
    }
    rows.push({ ...row, rowNumber, status, message });
  }
  return { rows, headerDetected };
}

/** Escape a single CSV field (quote-wrapping when needed). */
function csvField(value: string | null | undefined): string {
  const v = (value ?? "").toString();
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

export function leadsToCsv(
  leads: Array<{
    ownerName: string | null;
    businessName: string;
    niche: string | null;
    city: string | null;
    country: string | null;
    email: string | null;
    phone: string | null;
    website: string | null;
    sourceUrl: string | null;
    status: string;
    notes: string | null;
  }>
): string {
  const header = "name,business,niche,city,country,email,phone,website,source_url,status,notes";
  const lines = leads.map((l) =>
    [
      l.ownerName,
      l.businessName,
      l.niche,
      l.city,
      l.country,
      l.email,
      l.phone,
      l.website,
      l.sourceUrl,
      l.status,
      l.notes,
    ]
      .map(csvField)
      .join(",")
  );
  return [header, ...lines].join("\n") + "\n";
}
