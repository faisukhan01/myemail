"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pause, Play, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { activateCampaign, pauseCampaign, deleteCampaign } from "@/actions/campaigns";

export function CampaignActions({
  campaignId,
  status,
  compact = false,
}: {
  campaignId: string;
  status: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function onActivate() {
    setBusy("activate");
    const result = await activateCampaign(campaignId);
    setBusy(null);
    if (result.ok) {
      toast.success("Campaign active — due emails go out on the next hourly run");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function onPause() {
    setBusy("pause");
    const result = await pauseCampaign(campaignId);
    setBusy(null);
    if (result.ok) {
      toast.success("Campaign paused");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function onDelete() {
    setDeleting(true);
    const result = await deleteCampaign(campaignId);
    setDeleting(false);
    if (result.ok) {
      toast.success("Campaign deleted");
      setDeleteOpen(false);
      if (!compact) router.push("/campaigns");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  if (compact) {
    return status === "ACTIVE" ? (
      <Button
        variant="ghost"
        size="sm"
        onClick={onPause}
        disabled={busy !== null}
        className="h-8 gap-1.5 text-xs text-muted-foreground"
      >
        {busy === "pause" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Pause className="h-3.5 w-3.5" />}
        Pause
      </Button>
    ) : (
      <Button
        variant="ghost"
        size="sm"
        onClick={onActivate}
        disabled={busy !== null}
        className="h-8 gap-1.5 text-xs text-emerald-300"
      >
        {busy === "activate" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
        {status === "PAUSED" ? "Resume" : "Activate"}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {status === "ACTIVE" ? (
        <Button variant="outline" onClick={onPause} disabled={busy !== null}>
          {busy === "pause" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pause className="h-4 w-4" />}
          Pause
        </Button>
      ) : (
        <Button onClick={onActivate} disabled={busy !== null}>
          {busy === "activate" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          {status === "PAUSED" ? "Resume" : "Activate"}
        </Button>
      )}
      <Button variant="outline" className="text-red-300 hover:bg-red-500/10" onClick={() => setDeleteOpen(true)}>
        <Trash2 className="h-4 w-4" /> Delete
      </Button>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this campaign?</DialogTitle>
            <DialogDescription>
              Removes the campaign, its sequence steps and enrollments. Email history on lead timelines
              is kept. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={onDelete} disabled={deleting}>
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
