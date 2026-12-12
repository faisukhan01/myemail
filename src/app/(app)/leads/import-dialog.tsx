"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Upload, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { parsePastedCsv, type PreviewRow } from "@/lib/csv";
import { importLeads } from "@/actions/leads";
import { cn } from "@/lib/utils";

const EXAMPLE = `name,business,niche,city,country,email,phone,website,source_url
Jane Cooper,Bright Smile Dental,Dental clinic,Austin,US,jane@brightsmile.com,+1 555 010 1234,https://brightsmile.com,https://maps.google.com/…
Sam Whitmore,HVAC Pros Austin,HVAC,Austin,US,sam@hvacpros.com,+1 555 010 9876,,`;

export function ImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const router = useRouter();
  const [raw, setRaw] = useState("");
  const [rows, setRows] = useState<PreviewRow[] | null>(null);
  const [headerDetected, setHeaderDetected] = useState(false);
  const [importing, setImporting] = useState(false);

  const parsed = useMemo(() => {
    if (!rows) return null;
    return {
      ok: rows.filter((r) => r.status !== "invalid"),
      invalid: rows.filter((r) => r.status === "invalid"),
    };
  }, [rows]);

  function onParse() {
    const { rows: parsedRows, headerDetected: hd } = parsePastedCsv(raw);
    setRows(parsedRows);
    setHeaderDetected(hd);
    if (parsedRows.length === 0) {
      toast.error("Nothing to parse — paste at least one CSV line");
    }
  }

  async function onImport() {
    if (!parsed || parsed.ok.length === 0) return;
    setImporting(true);
    const result = await importLeads(parsed.ok);
    setImporting(false);
    if (result.ok) {
      toast.success(`Imported ${result.imported} lead${result.imported === 1 ? "" : "s"}`);
      setRaw("");
      setRows(null);
      onOpenChange(false);
      router.refresh();
    } else {
      toast.error(result.error ?? "Import failed");
    }
  }

  function reset() {
    setRaw("");
    setRows(null);
    setImporting(false);
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) reset(); onOpenChange(v); }}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Bulk paste import</DialogTitle>
          <DialogDescription>
            Paste CSV lines — one lead per line, comma-separated. Missing fields are fine; a header
            row is detected automatically.
          </DialogDescription>
        </DialogHeader>

        {!rows ? (
          <div className="grid gap-3">
            <Textarea
              rows={10}
              className="font-mono text-xs bg-secondary/40"
              placeholder={EXAMPLE}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
            />
            <div className="flex items-center justify-between">
              <button
                type="button"
                className="text-xs text-muted-foreground underline-offset-4 hover:underline"
                onClick={() => setRaw(EXAMPLE)}
              >
                Insert example format
              </button>
              <Button onClick={onParse} disabled={!raw.trim()}>
                Parse preview
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span>{rows.length} row{rows.length === 1 ? "" : "s"} parsed</span>
              <span className="text-emerald-400">{parsed?.ok.length ?? 0} ready</span>
              <span className="text-red-400">{parsed?.invalid.length ?? 0} skipped</span>
              {headerDetected && <span>header row detected</span>}
            </div>
            <div className="max-h-72 overflow-y-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Business</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden sm:table-cell">Niche</TableHead>
                    <TableHead className="hidden sm:table-cell">City</TableHead>
                    <TableHead>Country</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.rowNumber} className={cn(row.status === "invalid" && "opacity-50")}>
                      <TableCell className="font-medium">{row.businessName || <span className="text-muted-foreground">—</span>}</TableCell>
                      <TableCell className="text-muted-foreground">{row.ownerName || "—"}</TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground">{row.niche || "—"}</TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground">{row.city || "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{row.country || "—"}</TableCell>
                      <TableCell className="max-w-[180px] truncate text-muted-foreground">{row.email || "—"}</TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px]",
                            row.status === "ok" && "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
                            row.status === "warning" && "border-amber-500/30 bg-amber-500/10 text-amber-300",
                            row.status === "invalid" && "border-red-500/30 bg-red-500/10 text-red-300"
                          )}
                        >
                          {row.status === "invalid" && <TriangleAlert className="h-3 w-3" />}
                          {row.message}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex items-center justify-between">
              <Button variant="ghost" onClick={() => setRows(null)} disabled={importing}>
                Back to editing
              </Button>
              <Button onClick={onImport} disabled={importing || (parsed?.ok.length ?? 0) === 0}>
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                Import {parsed?.ok.length ?? 0} lead{(parsed?.ok.length ?? 0) === 1 ? "" : "s"}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
