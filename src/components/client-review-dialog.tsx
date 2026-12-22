import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { ResponsiveSheet } from "@/components/responsive-sheet";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Star, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Key = "overall" | "punctuality" | "instructions" | "respect";
const ROWS: { key: Key; label: string; hint: string }[] = [
  { key: "overall", label: "Overall", hint: "How was working with this client?" },
  { key: "punctuality", label: "Punctuality", hint: "Ready and available at the agreed time" },
  { key: "instructions", label: "Clear instructions", hint: "The job matched what was requested" },
  { key: "respect", label: "Respectful environment", hint: "Safe, polite and fair" },
];

function Stars({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex" role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" role="radio" aria-checked={n === value} aria-label={`${n} star${n === 1 ? "" : "s"}`} onClick={() => onChange(n)} className="grid size-11 place-items-center sm:size-9">
          <Star className={"size-6 " + (n <= value ? "fill-warning text-warning" : "text-border")} />
        </button>
      ))}
    </div>
  );
}

/** A service provider rates the client after a completed booking. */
export function ClientReviewDialog({
  bookingId, clientId, clientName, onSubmitted,
}: { bookingId: string; clientId: string; clientName: string; onSubmitted?: () => void }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [ratings, setRatings] = useState<Record<Key, number>>({ overall: 5, punctuality: 5, instructions: 5, respect: 5 });
  const [comment, setComment] = useState("");

  const submit = async () => {
    if (!user) return;
    setSaving(true);
    const { error } = await supabase.from("client_reviews").insert({
      booking_id: bookingId, worker_id: user.id, client_id: clientId,
      rating_overall: ratings.overall,
      rating_punctuality: ratings.punctuality,
      rating_instructions: ratings.instructions,
      rating_respect: ratings.respect,
      comment: comment.trim().slice(0, 1000) || null,
    });
    setSaving(false);
    if (error) { toast.error(error.code === "23505" ? "You've already rated this booking." : "Your rating couldn't be saved. Please try again."); return; }
    toast.success("Thanks. Your rating helps other service providers.");
    setOpen(false);
    onSubmitted?.();
  };

  return (
    <>
      <Button size="sm" variant="outline" onClick={() => setOpen(true)}><Star className="size-4" /> Rate client</Button>
      <ResponsiveSheet
        open={open}
        onOpenChange={setOpen}
        title={`Rate ${clientName}`}
        description="Other service providers see the average when this client sends a request. Your comment stays private to BlueLink."
        footer={<Button className="w-full" onClick={submit} disabled={saving}>{saving && <Loader2 className="size-4 animate-spin" />}Submit rating</Button>}
      >
        <div className="space-y-3">
          {ROWS.map((r) => (
            <div key={r.key} className="flex items-center justify-between gap-3 border-b pb-3 last:border-0">
              <div className="min-w-0">
                <div className="text-sm font-medium">{r.label}</div>
                <div className="text-xs text-muted-foreground">{r.hint}</div>
              </div>
              <Stars label={r.label} value={ratings[r.key]} onChange={(v) => setRatings({ ...ratings, [r.key]: v })} />
            </div>
          ))}
          <div>
            <Label htmlFor="client-review-comment">Comment <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="client-review-comment" className="mt-1.5 text-base sm:text-sm" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder="Anything BlueLink should know about this booking" />
          </div>
        </div>
      </ResponsiveSheet>
    </>
  );
}
