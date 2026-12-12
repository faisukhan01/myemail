"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createLead, updateLead } from "@/actions/leads";
import { COUNTRIES, LEAD_STATUSES, STATUS_LABELS } from "@/lib/constants";
import type { LeadRow } from "./leads-client";

export function LeadFormDialog({
  open,
  onOpenChange,
  lead,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lead?: LeadRow; // when provided the dialog edits an existing lead
}) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => ({
    ownerName: lead?.ownerName ?? "",
    businessName: lead?.businessName ?? "",
    niche: lead?.niche ?? "",
    city: lead?.city ?? "",
    country: lead?.country ?? "",
    email: lead?.email ?? "",
    phone: lead?.phone ?? "",
    website: lead?.website ?? "",
    sourceUrl: lead?.sourceUrl ?? "",
    notes: lead?.notes ?? "",
    status: lead?.status ?? "NEW",
  }));

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.businessName.trim()) {
      toast.error("Business name is required");
      return;
    }
    setSaving(true);
    const result = lead
      ? await updateLead(lead.id, form)
      : await createLead(form);
    setSaving(false);
    if (result.ok) {
      toast.success(lead ? "Lead updated" : "Lead added");
      onOpenChange(false);
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  const field = "grid gap-1.5";
  const input = "bg-secondary/40";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{lead ? "Edit lead" : "Add lead"}</DialogTitle>
          <DialogDescription>
            {lead
              ? "Update the details of this prospect."
              : "Fill in whatever you know — only the business name is required."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={field}>
              <Label htmlFor="businessName">Business name *</Label>
              <Input id="businessName" className={input} value={form.businessName} onChange={(e) => set("businessName", e.target.value)} required placeholder="Bright Smile Dental" />
            </div>
            <div className={field}>
              <Label htmlFor="ownerName">Owner name</Label>
              <Input id="ownerName" className={input} value={form.ownerName} onChange={(e) => set("ownerName", e.target.value)} placeholder="Jane Cooper" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className={field}>
              <Label htmlFor="niche">Niche</Label>
              <Input id="niche" className={input} value={form.niche} onChange={(e) => set("niche", e.target.value)} placeholder="Dental clinic" />
            </div>
            <div className={field}>
              <Label htmlFor="city">City</Label>
              <Input id="city" className={input} value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="Austin" />
            </div>
            <div className={field}>
              <Label>Country</Label>
              <Select value={form.country || "NONE"} onValueChange={(v) => set("country", v === "NONE" ? "" : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">—</SelectItem>
                  {COUNTRIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className={field}>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" className={input} value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="owner@business.com" />
            </div>
            <div className={field}>
              <Label htmlFor="phone">Phone / WhatsApp</Label>
              <Input id="phone" className={input} value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+1 555 010 1234" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className={field}>
              <Label htmlFor="website">Website</Label>
              <Input id="website" className={input} value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="https://…" />
            </div>
            <div className={field}>
              <Label htmlFor="sourceUrl">Source URL</Label>
              <Input id="sourceUrl" className={input} value={form.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} placeholder="Where you found this lead" />
            </div>
          </div>

          <div className={field}>
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" rows={3} className={input} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder="Context, last conversation, objections…" />
          </div>

          {lead && (
            <div className={field}>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => set("status", v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LEAD_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>{STATUS_LABELS[s]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {lead ? "Save changes" : "Add lead"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
