import Link from "next/link";
import { hasSupabaseEnv } from "@/lib/env";
import { signUpAction } from "@/app/auth/actions";

type SearchParams = Promise<{
  error?: string;
}>;

export default async function SignUpPage(props: { searchParams: SearchParams }) {
  const searchParams = await props.searchParams;
  const canUseAuth = hasSupabaseEnv();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(43,119,255,0.18),_transparent_34%),linear-gradient(180deg,_#09111d_0%,_#050913_45%,_#02050b_100%)] px-4 py-10 text-white">
        <div className="w-full max-w-md rounded-[2rem] border border-white/10 bg-black/30 p-6 backdrop-blur">
        <p className="text-xs uppercase tracking-[0.32em] text-cyan-100/70">
          EmbedEase auth
        </p>
        <h1 className="mt-4 font-serif text-4xl text-white">Create account</h1>
        <p className="mt-3 text-sm leading-7 text-slate-300">
          Start your 7-day free trial and create your first chatbot workspace.
          Signup is instant and does not require email verification.
        </p>

        {!canUseAuth ? (
          <div className="mt-6 rounded-2xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm leading-6 text-amber-100">
            Supabase keys are not configured yet. Add them in `.env.local`
            before testing sign-up.
          </div>
        ) : null}

        {searchParams.error ? (
          <div className="mt-6 rounded-2xl border border-rose-300/20 bg-rose-300/10 p-4 text-sm leading-6 text-rose-100">
            {searchParams.error}
          </div>
        ) : null}

        <form action={signUpAction} className="mt-6 space-y-4">
          <label className="block">
            <span className="text-sm text-slate-300">Full name</span>
            <input
              name="full_name"
              type="text"
              className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300/40"
              placeholder="Shubham"
            />
          </label>

          <label className="block">
            <span className="text-sm text-slate-300">Email</span>
            <input
              name="email"
              type="email"
              required
              className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300/40"
              placeholder="founder@embedease.ai"
            />
          </label>

          <label className="block">
            <span className="text-sm text-slate-300">Password</span>
            <input
              name="password"
              type="password"
              required
              className="mt-2 w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-300/40"
              placeholder="Use at least 8 characters"
            />
          </label>

          <button
            type="submit"
            className="w-full rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:-translate-y-0.5"
          >
            Create account
          </button>
        </form>

        <p className="mt-5 text-sm text-slate-300">
          Already have an account?{" "}
          <Link href="/auth/sign-in" className="text-cyan-200 transition hover:text-white">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
