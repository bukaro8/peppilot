import type { Metadata } from "next";

import { InstallApp } from "@/components/pwa/install-app";
import { HomeDashboard } from "@/components/dashboard/home-dashboard";
import { VialySuccess } from "@/components/mascot/vialy-success";
import { CalendarHeader } from "@/components/protocol-calendar/calendar-header";
import { LocalDateRedirect } from "@/components/protocol-calendar/local-date-redirect";
import { FormMessage } from "@/components/ui/form-message";
import { requireActor } from "@/lib/auth/session";
import { dashboardDate, getHomeDashboard } from "@/lib/dashboard/service";
import { getPrivateProfile } from "@/lib/profile/service";

export const metadata: Metadata = { title: "Home" };

export default async function DashboardPage({ searchParams }: {
  searchParams: Promise<{ celebration?: string; date?: string; onboarding?: string; welcome?: string; recorded?: string }>;
}) {
  const actor = await requireActor();
  const query = await searchParams;
  const profile = await getPrivateProfile(actor.userId);
  const date = dashboardDate(new Date(), profile?.timezone, query.date);
  const data = await getHomeDashboard(actor, date);
  const localParams = new URLSearchParams();
  if (query.welcome) localParams.set("welcome", "1");
  if (query.onboarding) localParams.set("onboarding", query.onboarding);
  if (query.recorded) localParams.set("recorded", query.recorded);

  return (
    <main className="min-h-screen bg-secondary/20">
      {!query.date && !profile?.timezone ? <LocalDateRedirect path={`/dashboard?${localParams}`} /> : null}
      <CalendarHeader pendingCount={data.actions.pendingCount} />
      <section className="mx-auto w-full max-w-6xl px-4 pb-24 pt-2 sm:px-8 sm:pt-4 lg:px-10">
        {query.welcome ? <div className="mb-4"><FormMessage tone="success">You&apos;re set up. Your schedules and next actions will appear here automatically.</FormMessage></div> : null}
        {query.onboarding === "skipped" ? <div className="mb-4"><FormMessage tone="success">Your progress is saved. Resume guided setup whenever you are ready.</FormMessage></div> : null}
        {query.recorded ? <div className="mb-4"><VialySuccess celebrationId={query.celebration} label={query.recorded}>Injection recorded. Your schedule is up to date.</VialySuccess></div> : null}
        <InstallApp />
        <HomeDashboard data={data} date={date} timezone={profile?.timezone ?? null} />
      </section>
    </main>
  );
}
