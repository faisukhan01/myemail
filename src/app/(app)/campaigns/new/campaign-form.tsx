"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  Zap,
  CheckSquare,
  Square,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatusBadge } from "@/components/status-badge";
import { createCampaign, findMatchingLeads } from "@/actions/campaigns";
import { COUNTRIES, LEAD_STATUSES, STATUS_LABELS, TEMPLATE_VARIABLES, MAX_SEQUENCE_STEPS } from "@/lib/constants";
import { cn } from "@/lib/utils";

type MatchedLead = {
  id: string;
  ownerName: string | null;
  businessName: string;
  niche: string | null;
  city: string | null;
  country: string | null;
  email: string | null;
  status: string;
};

type Step = { delayDays: string; subject: string; body: string };

const EMPTY_STEP: Step = { delayDays: "3", subject: "", body: "" };

export function CampaignForm({
  defaultSenderName,
  defaultFromEmail,
  defaultDailyCap,
  niches,
  cities,
}: {
  defaultSenderName: string;
  defaultFromEmail: string;
  defaultDailyCap: number;
  niches: string[];
  cities: string[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [senderName, setSenderName] = useState(defaultSenderName);
  const [fromEmail, setFromEmail] = useState(defaultFromEmail);
  const [filters, setFilters] = useState({ niche: "", city: "", country: "", status: "" });
  const [leads, setLeads] = useState<MatchedLead[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [steps, setSteps] = useState<Step[]>([{ ...EMPTY_STEP, delayDays: "0", subject: "", body: "" }]);
  const [activate, setActivate] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadLeads = useCallback(
    async (f: typeof filters) => {
      setLoadingLeads(true);
      const result = await findMatchingLeads({
        niche: f.niche || undefined,
        city: f.city || undefined,
        country: f.country || undefined,
        status: f.status || undefined,
      });
      setLoadingLeads(false);
      if (result.ok && result.leads) {
        setLeads(result.leads);
        setSelected(new Set(result.leads.map((l) => l.id)));
      } else {
        toast.error(result.error ?? "Could not load leads");
      }
    },
    []
  );

  useEffect(() => {
    loadLeads({ niche: "", city: "", country: "", status: "" });
  }, [loadLeads]);

  function toggleLead(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function updateStep(index: number, patch: Partial<Step>) {
    setSteps((prev) => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  }

  function addStep() {
    if (steps.length >= MAX_SEQUENCE_STEPS) return;
    setSteps((prev) => [...prev, { ...EMPTY_STEP }]);
  }

  function removeStep(index: number) {
    if (index === 0) return;
    setSteps((prev) => prev.filter((_, i) => i !== index));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return toast.error("Campaign name is required");
    if (!senderName.trim()) return toast.error("Sender name is required");
    if (!fromEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fromEmail.trim()))
      return toast.error("A valid from email is required");
    if (selected.size === 0) return toast.error("Select at least one lead");
    for (const step of steps) {
      if (!step.subject.trim()) return toast.error("Every step needs a subject");
      if (!step.body.trim()) return toast.error("Every step needs an email body");
    }

    setSubmitting(true);
    const result = await createCampaign({
      name,
      senderName,
      fromEmail,
      leadIds: Array.from(selected),
      steps: steps.map((s, i) => ({
        stepNo: i + 1,
        delayDays: i === 0 ? 0 : Math.max(0, parseInt(s.delayDays, 10) || 0),
        subject: s.subject,
        body: s.body,
      })),
      activate,
    });
    setSubmitting(false);

    if (result.ok && result.id) {
      toast.success(activate ? "Campaign created and activated" : "Campaign saved as draft");
      router.push(`/campaigns/${result.id}`);
      router.refresh();
    } else {
      toast.error(result.ok ? "Something went wrong" : result.error);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-6">
      <Link
        href="/campaigns"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> Back to campaigns
      </Link>

      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">New campaign</h1>
        <p className="text-sm text-muted-foreground">
          Details → leads → sequence. Activating makes step 1 due immediately; the hourly run sends it.
        </p>
      </div>

      {/* 1 — Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">1 · Campaign details</CardTitle>
          <CardDescription>Who these emails come from.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="grid gap-1.5">
            <Label htmlFor="c-name">Campaign name *</Label>
            <Input id="c-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="US Medspas — Jan outreach" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="c-sender">Sender name *</Label>
            <Input id="c-sender" value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="Jane Cooper" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="c-from">From email *</Label>
            <Input id="c-from" type="email" value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} placeholder="you@gmail.com" />
            <p className="text-xs text-muted-foreground">Gmail SMTP mode: use your own Gmail address. Resend mode: use an address on a domain verified in Resend.</p>
          </div>
        </CardContent>
      </Card>

      {/* 2 — Leads */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">2 · Select leads</CardTitle>
            <CardDescription>Filter by niche, city, country or status — or leave empty for everyone.</CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => loadLeads(filters)}
            disabled={loadingLeads}
          >
            {loadingLeads ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            Apply filters
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="grid gap-1.5">
              <Label htmlFor="f-niche">Niche</Label>
              <Input id="f-niche" list="niche-options" value={filters.niche} onChange={(e) => setFilters({ ...filters, niche: e.target.value })} placeholder="Medspa" />
              <datalist id="niche-options">
                {niches.map((n) => <option key={n} value={n} />)}
              </datalist>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="f-city">City</Label>
              <Input id="f-city" list="city-options" value={filters.city} onChange={(e) => setFilters({ ...filters, city: e.target.value })} placeholder="Austin" />
              <datalist id="city-options">
                {cities.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
            <div className="grid gap-1.5">
              <Label>Country</Label>
              <Select value={filters.country || "ANY"} onValueChange={(v) => setFilters({ ...filters, country: v === "ANY" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ANY">Any</SelectItem>
                  {COUNTRIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Status</Label>
              <Select value={filters.status || "ANY"} onValueChange={(v) => setFilters({ ...filters, status: v === "ANY" ? "" : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ANY">Any</SelectItem>
                  {LEAD_STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="rounded-lg border">
            <div className="flex items-center justify-between border-b px-3 py-2">
              <p className="text-xs text-muted-foreground">
                {loadingLeads ? "Loading…" : `${leads.length} matching · ${selected.size} selected`}
              </p>
              {leads.length > 0 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => setSelected(new Set(leads.map((l) => l.id)))}
                  >
                    <CheckSquare className="h-3.5 w-3.5" /> all
                  </button>
                  <button
                    type="button"
                    className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => setSelected(new Set())}
                  >
                    <Square className="h-3.5 w-3.5" /> none
                  </button>
                </div>
              )}
            </div>
            <div className="max-h-56 overflow-y-auto p-1">
              {loadingLeads ? (
                <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading leads…
                </div>
              ) : leads.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10 text-center">
                  <Users className="h-6 w-6 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">No leads match these filters.</p>
                </div>
              ) : (
                leads.map((lead) => (
                  <label
                    key={lead.id}
                    className="flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors hover:bg-secondary/50"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-[hsl(var(--primary))]"
                      checked={selected.has(lead.id)}
                      onChange={() => toggleLead(lead.id)}
                    />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-medium">{lead.businessName}</span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {[lead.niche, lead.city, lead.country].filter(Boolean).join(" · ") || "—"}
                      </span>
                    </span>
                    <StatusBadge status={lead.status} />
                    {!lead.email && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-300">
                        no email
                      </span>
                    )}
                  </label>
                ))
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3 — Sequence */}
      <Card>
        <CardHeader className="flex-row items-start justify-between gap-3">
          <div>
            <CardTitle className="text-base">3 · Sequence</CardTitle>
            <CardDescription>
              Step 1 sends when the campaign is active. Steps 2+ send N days after the previous one.
            </CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={addStep} disabled={steps.length >= MAX_SEQUENCE_STEPS}>
            <Plus className="h-4 w-4" /> Add step
          </Button>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border/80 bg-secondary/20 px-3 py-2.5">
            <span className="text-xs font-medium text-muted-foreground">Variables:</span>
            {TEMPLATE_VARIABLES.map((v) => (
              <code key={v} className="rounded-md border border-border bg-secondary/60 px-1.5 py-0.5 text-xs text-primary">{`{{${v}}}`}</code>
            ))}
          </div>

          {steps.map((step, index) => (
            <div key={index} className={cn("rounded-lg border p-4", index === 0 && "border-primary/25")}>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium">
                  Step {index + 1}
                  {index === 0 ? " — initial email" : " — follow-up"}
                </p>
                <div className="flex items-center gap-2">
                  {index > 0 && (
                    <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      send after
                      <Input
                        type="number"
                        min={0}
                        max={90}
                        className="h-7 w-16 bg-secondary/40"
                        value={step.delayDays}
                        onChange={(e) => updateStep(index, { delayDays: e.target.value })}
                      />
                      days
                    </label>
                  )}
                  {index > 0 && (
                    <Button type="button" variant="ghost" size="icon" onClick={() => removeStep(index)} aria-label={`Remove step ${index + 1}`}>
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="grid gap-3">
                <Input
                  placeholder="Subject — e.g. Quick idea for {{business_name}}"
                  value={step.subject}
                  onChange={(e) => updateStep(index, { subject: e.target.value })}
                />
                <Textarea
                  rows={5}
                  placeholder={"Hi {{first_name}},\n\nI had a quick idea for {{business_name}}…\n\n— {{sender_name}}"}
                  value={step.body}
                  onChange={(e) => updateStep(index, { body: e.target.value })}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Submit */}
      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[hsl(var(--primary))]"
              checked={activate}
              onChange={(e) => setActivate(e.target.checked)}
            />
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-primary" />
              Activate immediately <span className="text-muted-foreground">({defaultDailyCap} emails/day cap)</span>
            </span>
          </label>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" onClick={() => router.push("/campaigns")} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? "Creating…" : activate ? "Create & activate campaign" : "Create draft campaign"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {steps.length >= MAX_SEQUENCE_STEPS && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Trash2 className="h-3.5 w-3.5" /> Maximum of {MAX_SEQUENCE_STEPS} steps reached.
        </p>
      )}
    </form>
  );
}
