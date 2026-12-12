"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Plus,
  Upload,
  Download,
  Trash2,
  Users,
  ChevronRight,
  X,
  Loader2,
  Globe,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { StatusBadge } from "@/components/status-badge";
import { EmptyState } from "@/components/empty-state";
import { LeadFormDialog } from "./lead-form-dialog";
import { ImportDialog } from "./import-dialog";
import { deleteLeads } from "@/actions/leads";
import { LEAD_STATUSES, STATUS_LABELS } from "@/lib/constants";

export type LeadRow = {
  id: string;
  ownerName: string | null;
  businessName: string;
  niche: string | null;
  city: string | null;
  country: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  sourceUrl: string | null;
  notes: string | null;
  status: string;
  createdAt: string;
};

export function LeadsClient({
  leads,
  totalUnfiltered,
  initialQuery,
  initialStatus,
}: {
  leads: LeadRow[];
  totalUnfiltered: number;
  initialQuery: string;
  initialStatus: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [, startTransition] = useTransition();

  // Debounced search — updates the URL, server re-renders the table.
  useEffect(() => {
    if (search === initialQuery) return;
    const timeout = setTimeout(() => {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      if (status) params.set("status", status);
      const qs = params.toString();
      startTransition(() => router.replace(qs ? `/leads?${qs}` : "/leads", { scroll: false }));
    }, 350);
    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  function onStatusChange(value: string) {
    const next = value === "ALL" ? "" : value;
    setStatus(next);
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (next) params.set("status", next);
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `/leads?${qs}` : "/leads", { scroll: false }));
    setSelected(new Set());
  }

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) => (prev.size === leads.length ? new Set() : new Set(leads.map((l) => l.id))));
  }

  async function onDelete() {
    setDeleting(true);
    const result = await deleteLeads(Array.from(selected));
    setDeleting(false);
    setDeleteOpen(false);
    if (result.ok) {
      toast.success(`Deleted ${result.deleted} lead${result.deleted === 1 ? "" : "s"}`);
      setSelected(new Set());
      router.refresh();
    } else {
      toast.error(result.error ?? "Delete failed");
    }
  }

  const filtered = search.trim() !== "" || status !== "";
  const allSelected = leads.length > 0 && selected.size === leads.length;

  return (
    <div>
      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search name, email, city…"
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={status || "ALL"} onValueChange={onStatusChange}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All statuses</SelectItem>
              {LEAD_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <Upload className="h-4 w-4" /> Import
          </Button>
          <Button variant="outline" asChild>
            <a href="/api/leads/export" download>
              <Download className="h-4 w-4" /> Export CSV
            </a>
          </Button>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" /> Add Lead
          </Button>
        </div>
      </div>

      {/* Bulk selection bar */}
      {selected.size > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-primary/30 bg-primary/10 px-4 py-2.5">
          <p className="text-sm">
            <span className="font-medium">{selected.size}</span> selected
          </p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())}>
              <X className="h-4 w-4" /> Clear
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="h-4 w-4" /> Delete
            </Button>
          </div>
        </div>
      )}

      {/* Table / empty state */}
      {leads.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={Search}
            title="No leads match your filters"
            description="Try a different search term or clear the status filter."
            action={
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  onStatusChange("ALL");
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : totalUnfiltered === 0 ? (
          <EmptyState
            icon={Users}
            title="No leads yet"
            description="Add your first lead manually, or paste a batch of CSV lines — LeadPilot parses them for you."
            action={
              <>
                <Button onClick={() => setAddOpen(true)}>
                  <Plus className="h-4 w-4" /> Add Lead
                </Button>
                <Button variant="outline" onClick={() => setImportOpen(true)}>
                  <Upload className="h-4 w-4" /> Bulk paste import
                </Button>
              </>
            }
          />
        ) : (
          <EmptyState icon={Search} title="No leads match your filters" description="Try a different search term or clear the status filter." />
        )
      ) : (
        <div className="rounded-xl border bg-card shadow-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10 pl-4">
                  <input
                    type="checkbox"
                    aria-label="Select all leads"
                    className="h-4 w-4 cursor-pointer accent-[hsl(var(--primary))]"
                    checked={allSelected}
                    onChange={toggleAll}
                  />
                </TableHead>
                <TableHead>Business</TableHead>
                <TableHead className="hidden md:table-cell">Niche</TableHead>
                <TableHead className="hidden md:table-cell">Location</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="hidden sm:table-cell">Email</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {leads.map((lead) => (
                <TableRow key={lead.id}>
                  <TableCell className="pl-4">
                    <input
                      type="checkbox"
                      aria-label={`Select ${lead.businessName}`}
                      className="h-4 w-4 cursor-pointer accent-[hsl(var(--primary))]"
                      checked={selected.has(lead.id)}
                      onChange={() => toggle(lead.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <Link href={`/leads/${lead.id}`} className="group block">
                      <p className="font-medium group-hover:text-primary">{lead.businessName}</p>
                      {lead.ownerName && (
                        <p className="text-xs text-muted-foreground">{lead.ownerName}</p>
                      )}
                    </Link>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {lead.niche || "—"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">
                    {lead.city || lead.country ? (
                      <span className="inline-flex items-center gap-1.5">
                        <Globe className="h-3.5 w-3.5" />
                        {[lead.city, lead.country].filter(Boolean).join(", ")}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={lead.status} />
                  </TableCell>
                  <TableCell className="hidden max-w-[220px] truncate sm:table-cell text-muted-foreground">
                    {lead.email || "—"}
                  </TableCell>
                  <TableCell>
                    <Link
                      href={`/leads/${lead.id}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                      aria-label={`Open ${lead.businessName}`}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="border-t px-4 py-2.5 text-xs text-muted-foreground">
            {leads.length} lead{leads.length === 1 ? "" : "s"}
            {filtered ? " (filtered)" : ""}
          </div>
        </div>
      )}

      {/* Dialogs */}
      <LeadFormDialog open={addOpen} onOpenChange={setAddOpen} />
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {selected.size} lead{selected.size === 1 ? "" : "s"}?</DialogTitle>
            <DialogDescription>
              This permanently removes the selected leads along with their campaign enrollments,
              email history and activity. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={onDelete} disabled={deleting}>
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete {selected.size} lead{selected.size === 1 ? "" : "s"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
