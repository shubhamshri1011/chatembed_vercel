import { DashboardShell } from "@/components/dashboard-shell";
import { hasSupabaseEnv } from "@/lib/env";
import {
  customerFeatures,
  overviewMetrics,
  quickActions,
  setupChecklist,
} from "@/lib/mock-data";
import Link from "next/link";

export default function DashboardPage() {
  const supabaseConnected = hasSupabaseEnv();

  return (
    <DashboardShell
      eyebrow="Overview"
      title="EmbedEase workspace"
      description="This dashboard is for your customers after they sign up to the platform. It helps them start the 7-day free trial, create bots, view leads, connect knowledge, and then move to a paid plan."
    >
      {!supabaseConnected ? (
        <section className="mb-6 rounded-[24px] border border-amber-200 bg-amber-50 p-5 text-amber-900">
          <p className="text-[11px] uppercase tracking-[0.28em] text-amber-100/80">
            Setup needed
          </p>
          <p className="mt-3 text-sm leading-7 text-amber-900">
            Add your Supabase keys to `.env.local`, then run the SQL in
            `supabase/embedease-schema.sql`. Auth screens and data access are
            already wired to use that connection.
          </p>
        </section>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {overviewMetrics.map((metric) => (
          <article
            key={metric.label}
            className="rounded-[24px] border border-slate-200 bg-[#f8fbff] p-6"
          >
            <p className="text-[11px] uppercase tracking-[0.26em] text-slate-500">
              {metric.label}
            </p>
            <p className="mt-4 text-4xl font-semibold tracking-tight text-slate-950">
              {metric.value}
            </p>
            <p className="mt-3 text-sm leading-7 text-slate-600">{metric.note}</p>
          </article>
        ))}
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.08fr_0.92fr]">
        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-[11px] uppercase tracking-[0.28em] text-sky-700">
            Getting started
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
            What customers should do first
          </h2>
          <div className="mt-6 space-y-3">
            {setupChecklist.map((item) => (
              <div
                key={item.title}
                className="flex gap-4 rounded-[22px] border border-slate-200 bg-[#f8fbff] p-4"
              >
                <div
                  className={`mt-1 h-3 w-3 rounded-full ${
                    item.status === "done"
                      ? "bg-emerald-300"
                      : item.status === "next"
                        ? "bg-cyan-300"
                        : "bg-slate-500"
                  }`}
                />
                <div>
                  <p className="text-base font-semibold text-slate-950">
                    {item.title}
                  </p>
                  <p className="mt-1 text-sm leading-7 text-slate-600">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-[11px] uppercase tracking-[0.28em] text-sky-700">
            Quick actions
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
            Main tasks in the product
          </h2>
          <div className="mt-6 grid gap-3">
            {quickActions.map((action) => (
              <Link
                key={action.title}
                href={action.href}
                className="rounded-[22px] border border-slate-200 bg-[#f8fbff] px-4 py-4 transition hover:border-sky-300 hover:bg-sky-50"
              >
                <p className="text-base font-semibold text-slate-950">{action.title}</p>
                <p className="mt-1 text-sm leading-7 text-slate-600">
                  {action.description}
                </p>
              </Link>
            ))}
          </div>
        </article>
      </section>

      <section className="mt-6 rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-[11px] uppercase tracking-[0.28em] text-sky-700">
          Core features
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
          What the customer can do inside EmbedEase
        </h2>

        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {customerFeatures.map((feature) => (
            <article
              key={feature.title}
              className="rounded-[22px] border border-slate-200 bg-[#f8fbff] p-4"
            >
              <p className="text-lg font-semibold text-slate-950">{feature.title}</p>
              <p className="mt-2 text-sm leading-7 text-slate-600">
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
