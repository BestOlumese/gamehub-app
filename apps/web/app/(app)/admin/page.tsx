import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app/app-header";
import { PageBanner } from "@/components/app/page-banner";
import { ReportCard } from "@/components/admin/report-card";
import { SabiReportCard } from "@/components/admin/sabi-report-card";
import { UserLookup } from "@/components/admin/user-lookup";
import { findUser, openReports, requireAdmin } from "@/server/admin";
import { openSabiReports } from "@/server/sabi-admin";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

type Search = Promise<Record<string, string | string[] | undefined>>;

async function Admin({ searchParams }: { searchParams: Search }) {
  const me = await requireAdmin();
  const sp = await searchParams;
  const query = typeof sp.user === "string" ? sp.user : "";
  const [queue, sabiQueue, found] = await Promise.all([
    openReports(),
    openSabiReports(),
    query ? findUser(query) : null,
  ]);
  // Dates cross to client components as strings.
  const plain = JSON.parse(JSON.stringify(queue)) as Parameters<typeof ReportCard>[0]["r"][];
  const plainSabi = JSON.parse(JSON.stringify(sabiQueue)) as Parameters<
    typeof SabiReportCard
  >[0]["r"][];
  return (
    <>
      <AppHeader user={me} />
      <main className="mx-auto w-full max-w-2xl space-y-5 px-4 pt-6 pb-28 sm:px-8 sm:pt-8 md:pb-16">
        <PageBanner
          title={`Reports · ${queue.length + sabiQueue.length} open`}
          sub="Review flagged chat lines, Sabi trivia suggestions, and manage accounts."
        />
        <UserLookup query={query} found={found ? JSON.parse(JSON.stringify(found)) : null} />
        {plain.length ? (
          <ul className="space-y-3">
            {plain.map((r) => (
              <ReportCard key={r.id} r={r} />
            ))}
          </ul>
        ) : (
          <p className="tile p-4 text-ink-2">No chat reports to review.</p>
        )}
        <section className="space-y-3 pt-2">
          <h2 className="eyebrow">Sabi question reports · {plainSabi.length}</h2>
          {plainSabi.length ? (
            <ul className="space-y-3">
              {plainSabi.map((r) => (
                <SabiReportCard key={r.id} r={r} />
              ))}
            </ul>
          ) : (
            <p className="tile p-4 text-ink-2">No Sabi question reports right now.</p>
          )}
        </section>
      </main>
    </>
  );
}

export default function AdminPage({ searchParams }: { searchParams: Search }) {
  return (
    <div className="min-h-dvh">
      <Suspense fallback={<div className="h-40" aria-busy="true" />}>
        <Admin searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
