import { DashboardShell } from "@/components/dashboard-shell";
import { knowledgeSources } from "@/lib/mock-data";

export default function KnowledgePage() {
  return (
    <DashboardShell
      eyebrow="Module 4 prep"
      title="Knowledge sources"
      description="Knowledge ingestion is where EmbedEase becomes genuinely useful. This screen defines the data sources we will support before building the crawl and chunking pipeline."
    >
      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <article className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">
            Planned sources
          </p>
          <h2 className="mt-3 font-serif text-3xl text-white">
            Ingestion inputs
          </h2>

          <div className="mt-6 space-y-3">
            {knowledgeSources.map((source) => (
              <div
                key={source.name}
                className="rounded-2xl border border-white/10 bg-black/20 p-4"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-lg font-semibold text-white">{source.name}</p>
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-300">
                    {source.type}
                  </span>
                </div>
                <p className="mt-2 text-sm text-cyan-100/75">{source.status}</p>
                <p className="mt-3 text-sm leading-6 text-slate-300">
                  {source.note}
                </p>
              </div>
            ))}
          </div>
        </article>

        <article className="rounded-[2rem] border border-white/10 bg-white/5 p-5">
          <p className="text-xs uppercase tracking-[0.28em] text-cyan-100/70">
            Pipeline
          </p>
          <h2 className="mt-3 font-serif text-3xl text-white">
            Retrieval flow
          </h2>

          <div className="mt-6 space-y-3">
            {[
              "Fetch website pages from the submitted root URL.",
              "Normalize HTML into clean text blocks and metadata.",
              "Chunk content for embeddings and semantic retrieval.",
              "Store raw sources, chunk records, and sync timestamps.",
              "Use the indexed content inside the chat API response flow.",
            ].map((step, index) => (
              <div
                key={step}
                className="flex gap-4 rounded-2xl border border-white/10 bg-black/20 p-4"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cyan-300/30 bg-cyan-300/12 text-sm font-semibold text-white">
                  {index + 1}
                </div>
                <p className="text-sm leading-6 text-slate-200">{step}</p>
              </div>
            ))}
          </div>
        </article>
      </div>
    </DashboardShell>
  );
}
