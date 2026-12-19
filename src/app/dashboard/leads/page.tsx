import { DashboardShell } from "@/components/dashboard-shell";
import { leads } from "@/lib/mock-data";

export default function LeadsPage() {
  return (
    <DashboardShell
      eyebrow="Leads"
      title="Lead inbox"
      description="This is where customers check the people who contacted them through their chatbot. It should feel simple, readable, and useful even for first-time users."
    >
      <section className="grid gap-4 md:grid-cols-3">
        {[
          { label: "New leads", value: "03", note: "Captured from active chatbot sessions" },
          { label: "Hot intent", value: "01", note: "Ready for immediate follow-up" },
          { label: "Response goal", value: "< 1 hour", note: "Recommended for better conversion" },
        ].map((item) => (
          <article
            key={item.label}
            className="rounded-[24px] border border-white/10 bg-white/5 p-5"
          >
            <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">
              {item.label}
            </p>
            <p className="mt-3 text-3xl font-semibold text-white">{item.value}</p>
            <p className="mt-2 text-sm leading-7 text-slate-300">{item.note}</p>
          </article>
        ))}
      </section>

      <section className="mt-6 rounded-[28px] border border-white/10 bg-white/5 p-6">
        <p className="text-[11px] uppercase tracking-[0.28em] text-cyan-100/70">
          Captured leads
        </p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-white">
          Everyone who contacted your business
        </h2>

        <div className="mt-6 grid gap-4">
          {leads.map((lead) => (
            <article
              key={lead.email}
              className="rounded-[22px] border border-white/10 bg-black/20 p-4"
            >
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <p className="text-lg font-semibold text-white">{lead.name}</p>
                  <p className="mt-1 text-sm text-slate-400">{lead.email}</p>
                </div>
                <div className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-300">
                  {lead.status}
                </div>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-[0.9fr_1.1fr]">
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">
                    Source bot
                  </p>
                  <p className="mt-2 text-sm font-semibold text-white">
                    {lead.source}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-4">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">
                    Lead note
                  </p>
                  <p className="mt-2 text-sm leading-7 text-slate-300">
                    {lead.note}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </DashboardShell>
  );
}
