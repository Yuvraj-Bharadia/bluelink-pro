import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star, Loader2 } from "lucide-react";
import { toast } from "sonner";

type RatingKey = "overall" | "cleanliness" | "professionalism" | "punctuality" | "communication";

function Stars({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} aria-label={`${n} stars`}>
          <Star className={"size-6 " + (n <= value ? "fill-warning text-warning" : "text-muted-foreground")} />
        </button>
      ))}
    </div>
  );
}

export function ReviewDialog({
  bookingId, workerId, onSubmitted,
}: { bookingId: string; workerId: string; onSubmitted?: () => void }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ratings, setRatings] = useState<Record<RatingKey, number>>({
    overall: 5, cleanliness: 5, professionalism: 5, punctuality: 5, communication: 5,
  });
  const [comment, setComment] = useState("");

  const submit = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("reviews").insert({
      booking_id: bookingId, client_id: user.id, worker_id: workerId,
      rating_overall: ratings.overall,
      rating_cleanliness: ratings.cleanliness,
      rating_professionalism: ratings.professionalism,
      rating_punctuality: ratings.punctuality,
      rating_communication: ratings.communication,
      comment: comment.trim() || null,
    });
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    await supabase.from("notifications").insert({
      user_id: workerId, type: "review_received",
      title: "You received a new review",
      related_entity_type: "booking", related_entity_id: bookingId,
    });
    toast.success("Review submitted");
    setOpen(false);
    onSubmitted?.();
  };

  const rows: { key: RatingKey; label: string }[] = [
    { key: "overall", label: "Overall" },
    { key: "cleanliness", label: "Cleanliness" },
    { key: "professionalism", label: "Professionalism" },
    { key: "punctuality", label: "Punctuality" },
    { key: "communication", label: "Communication" },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">Leave review</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Rate your experience</DialogTitle></DialogHeader>
        <div className="space-y-4">
          {rows.map((r) => (
            <div key={r.key} className="flex items-center justify-between">
              <Label>{r.label}</Label>
              <Stars value={ratings[r.key]} onChange={(v) => setRatings({ ...ratings, [r.key]: v })} />
            </div>
          ))}
          <div>
            <Label>Comment (optional)</Label>
            <Textarea rows={4} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Tell others about your experience…" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={submit} disabled={saving}>{saving && <Loader2 className="me-2 size-4 animate-spin" />}Submit</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
