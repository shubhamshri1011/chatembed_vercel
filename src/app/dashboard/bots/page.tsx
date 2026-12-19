import Link from "next/link";
import { DashboardShell } from "@/components/dashboard-shell";
import { getEmbedScript, getBotsPageData } from "@/lib/bots";
import { hasSupabaseEnv } from "@/lib/env";
import { saveBotAction } from "./actions";

type SearchParams = Promise<{
  selected?: string;
  message?: string;
  error?: string;
}>;

const defaultBotForm = {
  id: "",
  name: "",
  websiteUrl: "",
  status: "draft",
  primaryColor: "#2c7bff",
  accentColor: "#7bdcff",
  welcomeMessage: "Hi! How can I help you today?",
  fallbackMessage: "Leave your email and our team will get back to you.",
  humanHandoffEmail: "",
  leadCaptureEnabled: true,
  showBranding: true,
  widgetPosition: "right",
  conversations: 0,
  leads: 0,
};

export default async function BotsPage(props: { searchParams: SearchParams }) {
  const searchParams = await props.searchParams;
  const data = await getBotsPageData();
  const selectedBot =
    data.bots.find((bot) => bot.id === searchParams.selected) ||
    data.bots[0] ||
    defaultBotForm;
  const canSave = hasSupabaseEnv() && data.authenticated && data.workspaceId;
  const embedSnippet = selectedBot.id ? getEmbedScript(selectedBot.id) : "";

  return (
    <DashboardShell
      eyebrow="Bots"
      title="Bots and branding"
      description="A cleaner builder for creating, editing, and previewing branded bots. All existing bot save and preview logic stays intact; this pass improves the layout, hierarchy, and responsiveness."
    >
      {!data.connected ? (
        <section className="mb-6 rounded-[24px] border border-amber-200 bg-amber-50 p-5 text-amber-900">
          <p className="text-[11px] uppercase tracking-[0.28em] text-amber-700">
            Demo mode
          </p>
          <p className="mt-3 text-sm leading-7 text-amber-900">
            Connect Supabase in `.env.local` to save real bots. Until then, this
            page shows a fully wired demo flow using mock records.
          </p>
        </section>
      ) : null}

      {data.connected && !data.authenticated ? (
        <section className="mb-6 rounded-[24px] border border-sky-200 bg-sky-50 p-5 text-sky-900">
          <p className="text-[11px] uppercase tracking-[0.28em] text-sky-700">
            Sign in required
          </p>
          <p className="mt-3 text-sm leading-7 text-sky-900">
            Supabase is connected, but this workspace is not signed in yet.{" "}
            <Link href="/auth/sign-in" className="underline underline-offset-4">
              Sign in to manage live bots
            </Link>
            .
          </p>
        </section>
      ) : null}

      {searchParams.error ? (
        <section className="mb-6 rounded-[24px] border border-rose-200 bg-rose-50 p-5 text-rose-900">
          <p className="text-sm leading-7 text-rose-900">{searchParams.error}</p>
        </section>
      ) : null}

      {searchParams.message ? (
        <section className="mb-6 rounded-[24px] border border-emerald-200 bg-emerald-50 p-5 text-emerald-900">
          <p className="text-sm leading-7 text-emerald-900">{searchParams.message}</p>
        </section>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.28em] text-sky-700">
                Bot inventory
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
                {data.workspaceName}
              </h2>
            </div>
            <Link
              href="/dashboard/bots"
              className="rounded-full bg-[#1769ff] px-4 py-2 text-sm font-semibold text-white"
            >
              New bot
            </Link>
          </div>

          <div className="mt-6 space-y-3">
            {data.bots.length === 0 ? (
              <div className="rounded-[22px] border border-dashed border-slate-300 bg-[#f8fbff] p-6 text-sm leading-7 text-slate-600">
                No bots yet. Create your first bot from the form on the right.
              </div>
            ) : null}

            {data.bots.map((bot) => {
              const isSelected = bot.id === selectedBot.id;
              return (
                <Link
                  key={bot.id}
                  href={`/dashboard/bots?selected=${encodeURIComponent(bot.id)}`}
                  className={`block rounded-[22px] border p-4 transition ${
                    isSelected
                      ? "border-sky-300 bg-sky-50 shadow-[0_16px_36px_rgba(16,73,180,0.10)]"
                      : "border-slate-200 bg-[#f8fbff] hover:border-slate-300"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-lg font-semibold text-slate-950">{bot.name}</p>
                      <p className="mt-1 text-sm text-slate-500">
                        {bot.websiteUrl || "No website connected yet"}
                      </p>
                    </div>
                    <div className="rounded-full border border-slate-200 px-3 py-1 text-xs uppercase tracking-[0.2em] text-slate-600">
                      {bot.status}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                      <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">
                        Theme
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <span
                          className="h-4 w-4 rounded-full border border-slate-200"
                          style={{ backgroundColor: bot.primaryColor }}
                        />
                        <span className="text-sm font-semibold text-slate-950">
                          {bot.primaryColor}
                        </span>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                      <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">
                        Conversations
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-950">
                        {bot.conversations}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white px-3 py-3">
                      <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">
                        Leads
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-950">
                        {bot.leads}
                      </p>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </article>

        <article className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-[11px] uppercase tracking-[0.28em] text-sky-700">
            Bot builder
          </p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">
            {selectedBot.id ? "Edit selected bot" : "Create a new bot"}
          </h2>

          <form action={saveBotAction} className="mt-6 space-y-4">
            <input type="hidden" name="bot_id" value={selectedBot.id} />

            <section className="rounded-[24px] border border-slate-200 bg-[#f8fbff] p-4 sm:p-5">
              <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">
                Basics
              </p>
              <div className="mt-4 grid gap-4">
                <label className="block">
                  <span className="text-sm text-slate-700">Bot name</span>
                  <input
                    name="name"
                    defaultValue={selectedBot.name}
                    required
                    disabled={!canSave}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="Support assistant"
                  />
                </label>

                <label className="block">
                  <span className="text-sm text-slate-700">Website URL</span>
                  <input
                    name="website_url"
                    type="url"
                    defaultValue={selectedBot.websiteUrl}
                    disabled={!canSave}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="https://yourcompany.com"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-[24px] border border-slate-200 bg-[#f8fbff] p-4 sm:p-5">
              <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">
                Visual style
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm text-slate-700">Primary color</span>
                  <input
                    name="primary_color"
                    type="color"
                    defaultValue={selectedBot.primaryColor}
                    disabled={!canSave}
                    className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-white px-2 py-2 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>

                <label className="block">
                  <span className="text-sm text-slate-700">Accent color</span>
                  <input
                    name="accent_color"
                    type="color"
                    defaultValue={selectedBot.accentColor}
                    disabled={!canSave}
                    className="mt-2 h-12 w-full rounded-2xl border border-slate-200 bg-white px-2 py-2 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-[24px] border border-slate-200 bg-[#f8fbff] p-4 sm:p-5">
              <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">
                Conversation experience
              </p>
              <div className="mt-4 grid gap-4">
                <label className="block">
                  <span className="text-sm text-slate-700">Welcome message</span>
                  <textarea
                    name="welcome_message"
                    defaultValue={selectedBot.welcomeMessage}
                    rows={3}
                    disabled={!canSave}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>

                <label className="block">
                  <span className="text-sm text-slate-700">Fallback message</span>
                  <textarea
                    name="fallback_message"
                    defaultValue={selectedBot.fallbackMessage}
                    rows={3}
                    disabled={!canSave}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
                  />
                </label>
              </div>
            </section>

            <section className="rounded-[24px] border border-slate-200 bg-[#f8fbff] p-4 sm:p-5">
              <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">
                Routing and capture
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-sm text-slate-700">Handoff email</span>
                  <input
                    name="human_handoff_email"
                    type="email"
                    defaultValue={selectedBot.humanHandoffEmail}
                    disabled={!canSave}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
                    placeholder="support@yourcompany.com"
                  />
                </label>

                <label className="block">
                  <span className="text-sm text-slate-700">Widget position</span>
                  <select
                    name="widget_position"
                    defaultValue={selectedBot.widgetPosition}
                    disabled={!canSave}
                    className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-950 outline-none transition focus:border-sky-300 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <option value="right">Right</option>
                    <option value="left">Left</option>
                  </select>
                </label>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-700">
                  <input
                    name="lead_capture_enabled"
                    type="checkbox"
                    defaultChecked={selectedBot.leadCaptureEnabled}
                    disabled={!canSave}
                    className="mt-1"
                  />
                  <span>Enable lead capture during the conversation</span>
                </label>

                <label className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 text-sm text-slate-700">
                  <input
                    name="show_branding"
                    type="checkbox"
                    defaultChecked={selectedBot.showBranding}
                    disabled={!canSave}
                    className="mt-1"
                  />
                  <span>Show EmbedEase branding in the widget footer</span>
                </label>
              </div>
            </section>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={!canSave}
                className="rounded-full bg-[#1769ff] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0f5ae6] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {selectedBot.id ? "Save bot settings" : "Create bot"}
              </button>
              {!canSave ? (
                <Link
                  href={data.connected ? "/auth/sign-in" : "/dashboard"}
                  className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  {data.connected ? "Sign in to save" : "Connect Supabase first"}
                </Link>
              ) : null}
            </div>

          </form>

          <div className="mt-6 rounded-[24px] border border-slate-200 bg-[#f8fbff] p-5">
            <p className="text-[11px] uppercase tracking-[0.28em] text-sky-700">
              Embed code
            </p>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              Generated per bot so each site gets the right widget identity and
              saved configuration.
            </p>

            <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4">
              <code className="block whitespace-pre-wrap break-all text-sm leading-7 text-slate-700">
                {embedSnippet || "Create or select a bot to generate the embed snippet."}
              </code>
            </div>

            {selectedBot.id ? (
              <div className="mt-4">
                <Link
                  href={`/widget-preview/${encodeURIComponent(selectedBot.id)}`}
                  className="inline-flex rounded-full bg-[#1769ff] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#0f5ae6]"
                >
                  Open widget preview
                </Link>
              </div>
            ) : null}
          </div>
        </article>
      </div>
    </DashboardShell>
  );
}
