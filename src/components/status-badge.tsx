import { STATUS_LABELS, type LeadStatus } from "@/lib/constants";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<LeadStatus, string> = {
  NEW: "border-sky-500/25 bg-sky-500/10 text-sky-300 [&_.dot]:bg-sky-400",
  CONTACTED: "border-amber-500/25 bg-amber-500/10 text-amber-300 [&_.dot]:bg-amber-400",
  REPLIED: "border-violet-500/25 bg-violet-500/10 text-violet-300 [&_.dot]:bg-violet-400",
  INTERESTED: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300 [&_.dot]:bg-emerald-400",
  WON: "border-emerald-400/40 bg-emerald-500/15 text-emerald-200 [&_.dot]:bg-emerald-300",
  LOST: "border-zinc-500/25 bg-zinc-500/10 text-zinc-300 [&_.dot]:bg-zinc-400",
  BOUNCED: "border-rose-500/25 bg-rose-500/10 text-rose-300 [&_.dot]:bg-rose-400",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style = STATUS_STYLES[status as LeadStatus] ?? STATUS_STYLES.NEW;
  const label = STATUS_LABELS[status as LeadStatus] ?? status;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        style,
        className
      )}
    >
      <span className="dot h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

const CAMPAIGN_STYLES: Record<string, string> = {
  DRAFT: "border-zinc-500/25 bg-zinc-500/10 text-zinc-300 [&_.dot]:bg-zinc-400",
  ACTIVE: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300 [&_.dot]:bg-emerald-400",
  PAUSED: "border-amber-500/25 bg-amber-500/10 text-amber-300 [&_.dot]:bg-amber-400",
};

const CAMPAIGN_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  PAUSED: "Paused",
};

export function CampaignStatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        CAMPAIGN_STYLES[status] ?? CAMPAIGN_STYLES.DRAFT,
        className
      )}
    >
      <span className="dot h-1.5 w-1.5 rounded-full bg-current" />
      {CAMPAIGN_LABELS[status] ?? status}
    </span>
  );
}
