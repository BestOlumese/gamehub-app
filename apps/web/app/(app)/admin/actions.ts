"use server";

import { requireAdmin } from "@/server/admin";
import { moderate, type ModAction } from "@/server/moderation";
import { resolveSabiReport } from "@/server/sabi-admin";

/** One moderation step from the admin page. */
export async function moderateAction(a: ModAction): Promise<{ ok: true }> {
  const me = await requireAdmin();
  await moderate(me.id, a);
  return { ok: true };
}

/** Resolve a player-submitted Sabi question flag or alias suggestion. */
export async function resolveSabiReportAction(
  reportId: string,
  decision: "approve_alias" | "deactivate_question" | "dismiss",
): Promise<{ ok: true }> {
  const me = await requireAdmin();
  await resolveSabiReport(me.id, reportId, decision);
  return { ok: true };
}
