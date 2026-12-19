import { DashboardShell } from "@/components/dashboard-shell";
import { analyticsHighlights } from "@/lib/mock-data";

export default function AnalyticsPage() {
  return (
    <DashboardShell
      eyebrow="Module 5 prep"
      title="Analytics and lead insights"
      description="The analytics module will give customers clear proof of value: conversation volume, lead capture, answered questions, and knowledge gaps."
    >
      <div className="grid gap-4 lg:grid-cols-3">
        {analyticsHighlights.map((item) => (
          <article
            key={item.label}
            className="rounded-[2rem] border border-white/10 bg-white/5 p-5"
          >
            <p className="text-xs uppercase tracking-[0.26em] text-slate-400">
              {item.label}
            </p>
            <p className="mt-3 font-serif text-4xl text-white">{item.value}</p>
            <p className="mt-3 text-sm leading-6 text-slate-300">{item.note}</p>
          </article>
        ))}
      </div>

      <article className="mt-6 rounded-[2rem] border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">
          Metrics backlog
        </p>
        <h2 className="mt-3 font-serif text-3xl text-white">
          What we will instrument next
        </h2>

        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {[
            "Conversation starts, completions, and inactivity resets",
            "Message volume per bot and per source page",
            "Lead capture events and conversion funnel",
            "Unanswered questions that need new content",
            "Peak traffic windows for quota planning",
            "Workspace-level plan usage against purchased limits",
          ].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-white/10 bg-black/20 px-4 py-4 text-sm leading-6 text-slate-200"
            >
              {item}
            </div>
          ))}
        </div>
      </article>
    </DashboardShell>
  );
}
