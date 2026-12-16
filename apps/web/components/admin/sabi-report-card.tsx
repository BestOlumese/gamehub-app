"use client";

import { Button } from "@gamehub/ui/forms/button";
import { useState, useTransition } from "react";
import { resolveSabiReportAction } from "@/app/(app)/admin/actions";

type ReportItem = {
  id: string;
  questionId: string;
  promptSnapshot: string;
  kind: "bad_question" | "wrong_answer" | "suggest_alias";
  suggestedAlias: string | null;
  note: string | null;
  reporterName: string | null;
  createdAt: string;
};

const KIND_LABEL: Record<ReportItem["kind"], string> = {
  bad_question: "Bad question",
  wrong_answer: "Wrong answer",
  suggest_alias: "Missing alias",
};

/** Admin moderation card for player-submitted Sabi trivia flags and alias suggestions. */
export function SabiReportCard({ r }: { r: ReportItem }) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  if (done) return null;

  const act = (decision: "approve_alias" | "deactivate_question" | "dismiss") =>
    start(async () => {
      await resolveSabiReportAction(r.id, decision);
      setDone(true);
    });

  return (
    <li className="tile space-y-2.5 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="rounded-full bg-brand-soft px-2.5 py-0.5 font-bold text-brand-strong">
          {KIND_LABEL[r.kind]}
        </span>
        <span className="text-ink-2">
          {r.reporterName ? `@${r.reporterName}` : "Player"} · {r.questionId}
        </span>
      </div>
      <p className="text-sm font-semibold text-ink">{r.promptSnapshot}</p>
      {r.suggestedAlias ? (
        <p className="text-sm text-brand-strong">
          Suggested alias: <strong>{r.suggestedAlias}</strong>
        </p>
      ) : null}
      {r.note ? <p className="text-xs text-ink-2">{r.note}</p> : null}
      <div className="flex flex-wrap gap-2 pt-1">
        {r.suggestedAlias ? (
          <Button size="md" disabled={pending} onClick={() => act("approve_alias")}>
            Add alias to bank
          </Button>
        ) : null}
        <Button
          size="md"
          variant="danger"
          disabled={pending}
          onClick={() => act("deactivate_question")}
        >
          Disable question
        </Button>
        <Button size="md" variant="secondary" disabled={pending} onClick={() => act("dismiss")}>
          Dismiss
        </Button>
      </div>
    </li>
  );
}
