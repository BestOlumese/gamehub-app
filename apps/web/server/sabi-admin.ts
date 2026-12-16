import "server-only";
import { sabiQuestion, sabiQuestionReport, user } from "@gamehub/db";
import { desc, eq, sql } from "drizzle-orm";
import { getDb } from "./db";

export type OpenSabiReport = {
  id: string;
  questionId: string;
  promptSnapshot: string;
  kind: "bad_question" | "wrong_answer" | "suggest_alias";
  suggestedAlias: string | null;
  note: string | null;
  reporterName: string | null;
  createdAt: Date;
};

export async function openSabiReports(): Promise<OpenSabiReport[]> {
  try {
    const rows = await getDb()
      .select({
        id: sabiQuestionReport.id,
        questionId: sabiQuestionReport.questionId,
        promptSnapshot: sabiQuestionReport.promptSnapshot,
        kind: sabiQuestionReport.kind,
        suggestedAlias: sabiQuestionReport.suggestedAlias,
        note: sabiQuestionReport.note,
        reporterName: user.username,
        createdAt: sabiQuestionReport.createdAt,
      })
      .from(sabiQuestionReport)
      .leftJoin(user, eq(sabiQuestionReport.reporterId, user.id))
      .where(eq(sabiQuestionReport.status, "open"))
      .orderBy(desc(sabiQuestionReport.createdAt))
      .limit(50);
    return rows;
  } catch {
    return [];
  }
}

export async function resolveSabiReport(
  adminId: string,
  reportId: string,
  decision: "approve_alias" | "deactivate_question" | "dismiss",
): Promise<void> {
  const db = getDb();
  const [rep] = await db
    .select()
    .from(sabiQuestionReport)
    .where(eq(sabiQuestionReport.id, reportId))
    .limit(1);
  if (!rep) return;

  if (decision === "approve_alias" && rep.suggestedAlias) {
    await db
      .update(sabiQuestion)
      .set({
        aliases: sql`array_append(${sabiQuestion.aliases}, ${rep.suggestedAlias})`,
      })
      .where(eq(sabiQuestion.id, rep.questionId));
  } else if (decision === "deactivate_question") {
    await db.update(sabiQuestion).set({ active: false }).where(eq(sabiQuestion.id, rep.questionId));
  }

  await db
    .update(sabiQuestionReport)
    .set({
      status: decision === "dismiss" ? "dismissed" : "approved",
      reviewedBy: adminId,
      reviewedAt: new Date(),
    })
    .where(eq(sabiQuestionReport.id, reportId));
}
