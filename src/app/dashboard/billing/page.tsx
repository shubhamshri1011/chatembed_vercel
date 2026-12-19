import { DashboardShell } from "@/components/dashboard-shell";
import { billingPlans } from "@/lib/mock-data";

export default function BillingPage() {
  return (
    <DashboardShell
      eyebrow="Billing"
      title="Billing and conversation usage"
      description="Customers start with a 7-day free trial. After that, they can choose a paid plan and continue using bots, leads, and analytics without interruption."
    >
      <section className="mb-6 rounded-[28px] border border-emerald-300/20 bg-emerald-300/10 p-6 text-emerald-100">
        <p className="text-[11px] uppercase tracking-[0.28em] text-emerald-100/80">
          Trial status
        </p>
        <p className="mt-3 text-2xl font-semibold text-white">
          7-day free trial active
        </p>
        <p className="mt-2 text-sm leading-7 text-slate-200">
          Let customers explore the platform first. Billing starts only after
          the trial ends and they choose a paid plan.
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {billingPlans.map((plan) => (
          <article
            key={plan.name}
            className="rounded-[2rem] border border-white/10 bg-white/5 p-5"
          >
            <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">
              {plan.name}
            </p>
            <h2 className="mt-3 font-serif text-3xl text-white">{plan.price}</h2>
            <p className="mt-3 text-sm text-slate-300">{plan.quota}</p>
            <p className="mt-4 rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm leading-6 text-slate-200">
              {plan.overage}
            </p>
          </article>
        ))}
      </div>

      <article className="mt-6 rounded-[2rem] border border-white/10 bg-white/5 p-5">
        <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">
          Razorpay integration scope
        </p>
        <h2 className="mt-3 font-serif text-3xl text-white">
          Billing pieces we will implement
        </h2>

        <div className="mt-6 grid gap-3 md:grid-cols-2">
          {[
            "Plan catalog and checkout session creation",
            "Subscription records mapped to workspaces and bots",
            "Webhook verification for payment and renewal events",
            "Conversation counters with monthly reset rules",
            "Overage charging logic and invoice history",
            "Upgrade and downgrade guardrails for active usage",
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
