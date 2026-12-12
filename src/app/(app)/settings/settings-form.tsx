"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Save, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { saveSettings, sendTestEmail } from "@/actions/settings";

export function SettingsForm({
  userEmail,
  userName,
  initialSettings,
  saved,
}: {
  userEmail: string;
  userName: string;
  initialSettings: { senderName: string; fromEmail: string; dailyCap: number };
  saved: boolean;
}) {
  const router = useRouter();
  const [senderName, setSenderName] = useState(initialSettings.senderName);
  const [fromEmail, setFromEmail] = useState(initialSettings.fromEmail);
  const [dailyCap, setDailyCap] = useState(String(initialSettings.dailyCap));
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [hasSaved, setHasSaved] = useState(saved);

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const result = await saveSettings({
      senderName,
      fromEmail,
      dailyCap: parseInt(dailyCap, 10) || 40,
    });
    setSaving(false);
    if (result.ok) {
      setHasSaved(true);
      toast.success("Settings saved");
      router.refresh();
    } else {
      toast.error(result.error);
    }
  }

  async function onTest() {
    setSending(true);
    const result = await sendTestEmail();
    setSending(false);
    if (result.ok) {
      toast.success(`Test email sent to ${userEmail} — check your inbox`);
    } else {
      toast.error(result.error);
    }
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sender identity</CardTitle>
          <CardDescription>
            Used as the default when creating campaigns. Gmail SMTP mode: use your own Gmail address
            (it must match GMAIL_USER). Resend mode: the address must be on a domain verified in Resend —
            for testing you can use <code className="rounded bg-secondary/60 px-1 py-0.5 text-xs">onboarding@resend.dev</code>,
            which only delivers to your own account email.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSave} className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="s-name">Sender name</Label>
              <Input id="s-name" value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder={userName || "Jane Cooper"} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="s-email">From email</Label>
              <Input id="s-email" type="email" value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} placeholder="you@yourdomain.com" />
            </div>
            <div className="grid gap-1.5 sm:col-span-1">
              <Label htmlFor="s-cap">Daily send cap</Label>
              <Input
                id="s-cap"
                type="number"
                min={1}
                max={2000}
                value={dailyCap}
                onChange={(e) => setDailyCap(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Hard limit across all campaigns per UTC day. Keeps you safe from burning a fresh domain.
              </p>
            </div>
            <div className="flex items-end sm:col-span-1 sm:justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save settings
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Send a test email</CardTitle>
          <CardDescription>
            Sends a one-off email to <span className="font-medium text-foreground">{userEmail}</span> using
            the sender settings above. {!hasSaved && "Save your settings first."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={onTest} disabled={sending || !hasSaved}>
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            {sending ? "Sending…" : "Send test email"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
