"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

type NavItem = {
  href: string;
  label: string;
  description: string;
};

type DashboardShellProps = {
  title: string;
  eyebrow: string;
  description: string;
  children: React.ReactNode;
};

const navItems: NavItem[] = [
  {
    href: "/dashboard",
    label: "Overview",
    description: "Workspace, onboarding, and launch health.",
  },
  {
    href: "/dashboard/bots",
    label: "Bots",
    description: "Builder, branding, and embed setup.",
  },
  {
    href: "/dashboard/knowledge",
    label: "Knowledge",
    description: "Website training, FAQs, and source sync.",
  },
  {
    href: "/dashboard/leads",
    label: "Leads",
    description: "See captured contacts and buying intent.",
  },
  {
    href: "/dashboard/analytics",
    label: "Analytics",
    description: "Usage, leads, and customer conversations.",
  },
  {
    href: "/dashboard/billing",
    label: "Billing",
    description: "Plans, usage, and Razorpay subscriptions.",
  },
];

function NavLink({
  item,
  pathname,
  onNavigate,
}: {
  item: NavItem;
  pathname: string;
  onNavigate?: () => void;
}) {
  const isActive =
    pathname === item.href ||
    (item.href !== "/dashboard" && pathname.startsWith(item.href));

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      className={`block rounded-2xl border px-4 py-3 transition ${
        isActive
          ? "border-sky-200 bg-sky-50 shadow-[0_12px_30px_rgba(24,86,201,0.10)]"
          : "border-transparent bg-transparent hover:border-slate-200 hover:bg-slate-50"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-950">{item.label}</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {item.description}
          </p>
        </div>
        <span
          className={`mt-1 h-2.5 w-2.5 rounded-full ${
            isActive ? "bg-sky-500" : "bg-transparent"
          }`}
        />
      </div>
    </Link>
  );
}

export function DashboardShell({
  title,
  eyebrow,
  description,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#eef3f8] text-slate-950">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] gap-6 px-4 py-4 lg:px-6 lg:py-6">
        {mobileOpen ? (
          <button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileOpen(false)}
          />
        ) : null}

        <aside
          className={`fixed inset-y-4 left-4 z-40 w-[290px] rounded-[28px] border border-slate-200 bg-[linear-gradient(180deg,#ffffff,#f8fafc)] p-5 shadow-[0_24px_80px_rgba(15,23,42,0.12)] transition-transform duration-300 lg:static lg:flex lg:w-[300px] lg:translate-x-0 lg:flex-col ${
            mobileOpen ? "translate-x-0" : "-translate-x-[120%]"
          }`}
        >
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className="rounded-[24px] border border-slate-200 bg-[#f8fbff] p-5"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.32em] text-sky-700">
                  EmbedEase
                </p>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight text-slate-950">
                  White-label AI chat for modern teams
                </h2>
              </div>
              <div className="hidden h-12 w-12 rounded-2xl bg-[linear-gradient(135deg,#2f7cff,#67e8f9)] md:block" />
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-600">
              A clean command center for launching branded website chat without
              making the product feel like a prototype.
            </p>
          </Link>

          <div className="mt-6">
            <p className="px-2 text-[11px] font-medium uppercase tracking-[0.28em] text-slate-500">
              Workspace
            </p>
            <nav className="mt-3 space-y-2">
              {navItems.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  pathname={pathname}
                  onNavigate={() => setMobileOpen(false)}
                />
              ))}
            </nav>
          </div>

          <div className="mt-6 rounded-[24px] border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-emerald-700">
              Customer trial
            </p>
            <p className="mt-3 text-lg font-semibold text-slate-950">
              7-day free trial is active
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Let customers try bot setup, leads, and analytics first. Billing
              takes over once the trial ends.
            </p>
          </div>

          <div className="mt-auto rounded-[24px] border border-slate-200 bg-[#f8fbff] p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#2f7cff,#5eead4)] text-sm font-semibold text-slate-950">
                ES
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-950">EmbedEase HQ</p>
                <p className="text-xs text-slate-500">
                  Founder workspace
                </p>
              </div>
            </div>
          </div>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col rounded-[32px] border border-slate-200 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.10)]">
          <header className="border-b border-slate-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Open navigation"
                    onClick={() => setMobileOpen(true)}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 lg:hidden"
                  >
                    <span className="flex flex-col gap-1">
                      <span className="block h-0.5 w-4 rounded-full bg-slate-700" />
                      <span className="block h-0.5 w-4 rounded-full bg-slate-700" />
                      <span className="block h-0.5 w-4 rounded-full bg-slate-700" />
                    </span>
                  </button>

                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-sky-700">
                      {eyebrow}
                    </p>
                    <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950 sm:text-3xl">
                      {title}
                    </h1>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="hidden rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700 sm:block">
                    7-day free trial
                  </div>
                  <button
                    type="button"
                    className="hidden rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 sm:inline-flex"
                  >
                    Need help?
                  </button>
                  <div className="flex items-center gap-3 rounded-full border border-slate-200 bg-slate-50 px-2 py-2">
                    <div className="text-right">
                      <p className="text-sm font-medium text-slate-950">Shubham</p>
                      <p className="text-[11px] text-slate-500">Admin</p>
                    </div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(135deg,#2f7cff,#5eead4)] text-sm font-semibold text-slate-950">
                      SS
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
                <p className="max-w-3xl text-sm leading-7 text-slate-600 sm:text-[15px]">
                  {description}
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-slate-200 bg-[#f8fbff] px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">
                      Trial
                    </p>
                    <p className="mt-2 text-lg font-semibold text-slate-950">
                      Day 2 of 7
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Customers can explore the product before paying
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-[#f8fbff] px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500">
                      Focus area
                    </p>
                    <p className="mt-2 text-lg font-semibold text-slate-950">
                      Bots, leads, billing
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      The core actions customers care about most
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </header>

          <div className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>
    </div>
  );
}
