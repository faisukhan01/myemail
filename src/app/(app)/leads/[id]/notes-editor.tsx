"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { updateLeadNotes } from "@/actions/leads";

export function NotesEditor({ leadId, initialNotes }: { leadId: string; initialNotes: string }) {
  const router = useRouter();
  const [notes, setNotes] = useState(initialNotes);
  const [saving, setSaving] = useState(false);

  async function onSave() {
    setSaving(true);
    const result = await updateLeadNotes(leadId, notes);
    setSaving(false);
    if (result.ok) {
      toast.success("Notes saved");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <StickyNote className="h-4 w-4 text-muted-foreground" /> Notes
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <Textarea
          rows={12}
          placeholder="Context about this prospect — what you offered, objections, call outcomes…"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="bg-secondary/40"
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">{notes.length}/5000</span>
          <Button onClick={onSave} disabled={saving || notes === initialNotes}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save notes
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
