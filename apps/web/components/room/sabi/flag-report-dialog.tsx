"use client";

import { Alert } from "@gamehub/ui/forms/alert";
import { Button } from "@gamehub/ui/forms/button";
import { Dialog } from "@gamehub/ui/overlays/dialog";
import { useState } from "react";

type Reason = "alias" | "wrong_answer" | "typo" | "duplicate" | "inappropriate";

const REASONS: ReadonlyArray<{ value: Reason; label: string }> = [
  { value: "alias", label: "My answer should be accepted (suggest alias)" },
  { value: "wrong_answer", label: "The official answer is wrong" },
  { value: "typo", label: "Typo or unclear wording" },
  { value: "duplicate", label: "Duplicate question" },
  { value: "inappropriate", label: "Inappropriate content" },
];

export function FlagReportDialog({
  open,
  onClose,
  questionId,
  prompt,
  answer,
}: {
  open: boolean;
  onClose: () => void;
  questionId: string;
  prompt: string;
  answer: string;
}) {
  const [reason, setReason] = useState<Reason>("alias");
  const [suggestedAlias, setSuggestedAlias] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    onClose();
    setDone(false);
    setError(null);
    setSuggestedAlias("");
    setNote("");
  }

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/sabi/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId,
          reason,
          suggestedAlias: suggestedAlias.trim() || undefined,
          note: note.trim() || undefined,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error ?? "Could not send report. Try again.");
      } else {
        setDone(true);
      }
    } catch {
      setError("Network error while sending report.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onClose={close} title="Flag question or suggest alias">
      <div className="space-y-4">
        <div className="rounded-control border border-line bg-surface-2 px-3.5 py-2.5 text-xs">
          <p className="font-semibold text-ink">{prompt}</p>
          <p className="mt-1 text-ink-2">
            Official answer: <span className="font-bold text-ink">{answer}</span>
          </p>
        </div>

        {done ? (
          <div className="space-y-3">
            <p className="rounded-control border border-brand/25 bg-brand-soft px-3.5 py-3 text-sm font-semibold text-brand-strong">
              Thanks! Sent to our moderators for review.
            </p>
            <Button block onClick={close}>
              Back to game
            </Button>
          </div>
        ) : (
          <>
            <fieldset className="space-y-1.5">
              <legend className="mb-1.5 text-sm font-semibold text-ink">What&apos;s wrong?</legend>
              {REASONS.map((r) => (
                <label
                  key={r.value}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-control border px-3 py-2 text-sm transition-colors ${
                    reason === r.value
                      ? "border-(--g) bg-(--g-soft)/70 font-semibold text-ink"
                      : "border-line bg-surface text-ink-2 hover:border-line-edge"
                  }`}
                >
                  <input
                    type="radio"
                    name="sabi-flag-reason"
                    checked={reason === r.value}
                    onChange={() => setReason(r.value)}
                    className="accent-(--g)"
                  />
                  <span>{r.label}</span>
                </label>
              ))}
            </fieldset>

            {reason === "alias" ? (
              <div>
                <label
                  htmlFor="sabi-alias-input"
                  className="mb-1 block text-xs font-semibold text-ink"
                >
                  Suggested accepted answer
                </label>
                <input
                  id="sabi-alias-input"
                  type="text"
                  maxLength={80}
                  value={suggestedAlias}
                  onChange={(e) => setSuggestedAlias(e.target.value)}
                  placeholder="e.g. Burna, FCT, etc."
                  className="h-11 w-full rounded-control border border-line-edge bg-surface px-3 text-sm text-ink outline-none focus:border-(--g)"
                />
              </div>
            ) : null}

            <div>
              <label
                htmlFor="sabi-note-input"
                className="mb-1 block text-xs font-semibold text-ink"
              >
                Optional note
              </label>
              <textarea
                id="sabi-note-input"
                rows={2}
                maxLength={240}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Any extra context for reviewers…"
                className="w-full rounded-control border border-line-edge bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-(--g)"
              />
            </div>

            {error ? <Alert>{error}</Alert> : null}

            <div className="flex gap-2">
              <Button variant="secondary" onClick={close} disabled={busy}>
                Cancel
              </Button>
              <Button className="flex-1" onClick={submit} disabled={busy}>
                {busy ? "Sending…" : "Send report"}
              </Button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
