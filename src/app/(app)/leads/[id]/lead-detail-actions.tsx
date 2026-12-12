"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { MessageSquare, Bot, Pencil, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { LeadFormDialog } from "../lead-form-dialog";
import { updateLeadStatus, enrollLeadInCampaign } from "@/actions/leads";
import { LEAD_STATUSES, STATUS_LABELS } from "@/lib/constants";
import type { LeadRow } from "../leads-client";

export function LeadDetailActions({
  lead,
  campaigns,
}: {
  lead: LeadRow;
  campaigns: Array<{ id: string; name: string }>;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(lead.status);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [campaignId, setCampaignId] = useState("");
  const [moving, setMoving] = useState(false);

  async function changeStatus(next: string) {
    setStatus(next);
    setUpdatingStatus(true);
    const result = await updateLeadStatus(lead.id, next);
    setUpdatingStatus(false);
    if (result.ok) {
      toast.success(`Status changed to ${STATUS_LABELS[next as keyof typeof STATUS_LABELS]}`);
      if (["REPLIED", "WON", "LOST", "BOUNCED"].includes(next)) {
        toast.info("Running sequences for this lead were stopped");
      }
      router.refresh();
    } else {
      setStatus(lead.status);
      toast.error(result.error);
    }
  }

  async function moveToCampaign() {
    if (!campaignId) {
      toast.error("Pick a campaign first");
      return;
    }
    setMoving(true);
    const result = await enrollLeadInCampaign(lead.id, campaignId);
    setMoving(false);
    setMoveOpen(false);
    if (result.ok) {
      toast.success("Lead moved to campaign — step 1 is due now");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-2">
        <Select value={status} onValueChange={(v) => changeStatus(v)} disabled={updatingStatus}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LEAD_STATUSES.map((s) => (
              <SelectItem key={s} value={s}>
                {STATUS_LABELS[s]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {updatingStatus && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      <Button variant="outline" onClick={() => changeStatus("REPLIED")} disabled={status === "REPLIED"}>
        <MessageSquare className="h-4 w-4" /> Mark Replied
      </Button>

      <Button variant="outline" onClick={() => setMoveOpen(true)}>
        <Bot className="h-4 w-4" /> Move to Campaign
      </Button>

      <Button variant="outline" onClick={() => setEditOpen(true)}>
        <Pencil className="h-4 w-4" /> Edit
      </Button>

      <LeadFormDialog open={editOpen} onOpenChange={setEditOpen} lead={lead} />

      <Dialog open={moveOpen} onOpenChange={setMoveOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Move to campaign</DialogTitle>
            <DialogDescription>
              {lead.email
                ? `Enroll ${lead.businessName} — step 1 will be sent by the next hourly run.`
                : `${lead.businessName} has no email address — sequences will skip this lead until one is set.`}
            </DialogDescription>
          </DialogHeader>
          {campaigns.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No campaigns exist yet. Create one first on the Campaigns page.
            </p>
          ) : (
            <div className="grid gap-1.5">
              <Select value={campaignId} onValueChange={setCampaignId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a campaign" />
                </SelectTrigger>
                <SelectContent>
                  {campaigns.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveOpen(false)}>
              Cancel
            </Button>
            <Button onClick={moveToCampaign} disabled={moving || campaigns.length === 0}>
              {moving && <Loader2 className="h-4 w-4 animate-spin" />}
              Move to Campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
