import Script from "next/script";

type RouteParams = Promise<{
  botId: string;
}>;

export default async function WidgetPreviewPage(props: {
  params: RouteParams;
}) {
  const { botId } = await props.params;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(43,119,255,0.18),_transparent_34%),linear-gradient(180deg,_#09111d_0%,_#050913_45%,_#02050b_100%)] px-4 py-10 text-white">
      <div className="mx-auto max-w-5xl rounded-[2rem] border border-white/10 bg-black/30 p-6 backdrop-blur">
        <p className="text-xs uppercase tracking-[0.32em] text-cyan-100/70">
          Widget preview
        </p>
        <h1 className="mt-4 font-serif text-4xl text-white">
          Embedded bot preview for {botId}
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-300">
          This page uses the same script your customers will copy into their
          site. If the bot exists, the widget loads its saved branding and
          messaging from the public config endpoint.
        </p>

        <div className="mt-8 rounded-[1.5rem] border border-white/10 bg-white/5 p-5">
          <p className="text-sm leading-7 text-slate-200">
            Open the floating widget in the lower corner to verify the embed
            contract. Chat replies are still placeholder-only until the chat API
            module is wired.
          </p>
        </div>
      </div>

      <Script src="/widget.js" data-bot-id={botId} strategy="afterInteractive" />
    </main>
  );
}
