import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function ReportDialog({ bookingId }: { bookingId: string }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!user || !reason.trim()) return;
    setSaving(true);
    const { error } = await supabase.from("reports_disputes").insert({
      booking_id: bookingId, raised_by: user.id, reason: reason.trim(),
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setOpen(false); setReason("");
    toast.success("Report submitted — our team will review it.");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="ghost">Report</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Report an issue</DialogTitle></DialogHeader>
        <div className="space-y-2">
          <Label>What went wrong?</Label>
          <Textarea rows={5} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Describe the problem with this booking…" />
        </div>
        <DialogFooter>
          <Button onClick={submit} disabled={!reason.trim() || saving}>Submit report</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
