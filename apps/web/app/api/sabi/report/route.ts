import crypto from "node:crypto";
import { sabiQuestionReport } from "@gamehub/db";
import { z } from "zod";
import { getDb } from "@/server/db";
import { getSession, needsOnboarding } from "@/server/session";

const reportSchema = z.object({
  questionId: z.string().min(2).max(120),
  promptSnapshot: z.string().min(4).max(320),
  kind: z.enum(["bad_question", "wrong_answer", "suggest_alias"]),
  suggestedAlias: z.string().trim().max(120).optional(),
  note: z.string().trim().max(240).optional(),
});

/** Authenticated player submission to flag a Sabi question or suggest a missing alias. */
export async function POST(req: Request) {
  const session = await getSession();
  const user = session?.user;
  if (!user || needsOnboarding(user) || !user.username) {
    return Response.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "BAD_REQUEST" }, { status: 400 });
  }
  const parsed = reportSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "BAD_REQUEST" }, { status: 400 });
  }
  const { questionId, promptSnapshot, kind, suggestedAlias, note } = parsed.data;
  if (kind === "suggest_alias" && !suggestedAlias) {
    return Response.json({ error: "ALIAS_REQUIRED" }, { status: 400 });
  }
  await getDb()
    .insert(sabiQuestionReport)
    .values({
      id: crypto.randomUUID(),
      questionId,
      promptSnapshot,
      reporterId: user.id,
      kind,
      suggestedAlias: suggestedAlias || null,
      note: note || null,
    });
  return Response.json({ ok: true });
}
