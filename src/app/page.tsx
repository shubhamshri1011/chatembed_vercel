import Link from "next/link";

const features = [
  {
    title: "Train on your website",
    description:
      "Pull in product pages, help docs, and FAQs so your assistant answers with real business context.",
  },
  {
    title: "White-label branding",
    description:
      "Control colors, copy, handoff flows, and footer treatment for every workspace or agency client.",
  },
  {
    title: "Instant embed script",
    description:
      "Copy one script tag, drop it into any website, and launch without rebuilding the frontend.",
  },
  {
    title: "Real-time conversations",
    description:
      "Monitor live conversations, surface lead intent, and turn after-hours traffic into usable pipeline.",
  },
  {
    title: "Analytics dashboard",
    description:
      "Track usage, lead capture, and unanswered questions from a single clean command center.",
  },
];

const steps = [
  {
    title: "Create bot",
    description:
      "Set up the workspace, define the bot name, colors, and handoff behavior in one place.",
  },
  {
    title: "Train content",
    description:
      "Sync pages, docs, and FAQs so the assistant answers with product-specific context instead of generic copy.",
  },
  {
    title: "Embed on site",
    description:
      "Paste one lightweight script and launch the widget anywhere from marketing pages to product dashboards.",
  },
];

const testimonials = [
  {
    quote:
      "EmbedEase gave us a client-ready chatbot offer without forcing us into someone else's branding. It feels like a real product we can sell.",
    name: "Aarav Mehta",
    role: "Founder, Northlane Studio",
  },
  {
    quote:
      "The setup flow is simple enough for operations teams, but the UI still feels premium when we show it to customers.",
    name: "Nina Carter",
    role: "Head of Growth, Atlas CRM",
  },
  {
    quote:
      "We wanted something between a no-code demo and enterprise support software. This hits that middle ground extremely well.",
    name: "Rhea Kapoor",
    role: "Product Lead, Flowbase",
  },
];

const pricingPlans = [
  {
    name: "Starter",
    price: "Rs 2,499/mo",
    blurb: "For freelancers and early-stage teams launching their first AI assistant.",
    features: ["500 conversations", "1 website", "Basic analytics"],
    featured: false,
  },
  {
    name: "Growth",
    price: "Rs 8,499/mo",
    blurb: "For SaaS teams and agencies that need polished branding and lead capture.",
    features: ["2,500 conversations", "3 websites", "Lead capture + white-label controls"],
    featured: true,
  },
  {
    name: "Scale",
    price: "Rs 24,999/mo",
    blurb: "For teams managing multiple client bots or higher-traffic workspaces.",
    features: ["10,000 conversations", "10 websites", "Priority support"],
    featured: false,
  },
];

function SectionHeading({
  label,
  title,
  description,
}: {
  label: string;
  title: string;
  description: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-700">
        {label}
      </p>
      <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      <p className="mt-4 text-base leading-8 text-slate-600">{description}</p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#f5f7fb] text-slate-950">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/88 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-4 lg:px-6">
          <Link href="/" className="text-xl font-semibold tracking-tight text-slate-950">
            EmbedEase
          </Link>

          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="transition hover:text-slate-950">
              Features
            </a>
            <a href="#pricing" className="transition hover:text-slate-950">
              Pricing
            </a>
            <a href="#footer" className="transition hover:text-slate-950">
              Docs
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/auth/sign-in"
              className="inline-flex rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
            >
              Login
            </Link>
            <Link
              href="/auth/sign-up"
              className="inline-flex rounded-full bg-[#1769ff] px-4 py-2 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(23,105,255,0.22)] transition hover:bg-[#0f5ae6]"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-7xl gap-14 px-4 py-14 lg:grid-cols-[1.08fr_0.92fr] lg:items-center lg:px-6 lg:py-24">
        <div>
          <div className="inline-flex rounded-full border border-sky-200 bg-sky-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-sky-700">
            White-label AI chat for agencies and SaaS teams
          </div>
          <h1 className="mt-6 max-w-4xl text-4xl font-semibold leading-[1.02] tracking-tight text-slate-950 sm:text-5xl lg:text-6xl">
            Deploy AI Chatbots on Your Website in Minutes
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-slate-600 sm:text-lg">
            EmbedEase helps modern teams launch branded AI chat with a cleaner
            workflow, better visual polish, and a setup flow that feels like a
            real SaaS product from the first visit.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/auth/sign-up"
              className="inline-flex rounded-full bg-[#1769ff] px-5 py-3 text-sm font-semibold text-white shadow-[0_12px_28px_rgba(23,105,255,0.22)] transition hover:bg-[#0f5ae6]"
            >
              Get Started
            </Link>
            <Link
              href="/widget-preview/sales-concierge"
              className="inline-flex rounded-full border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
            >
              View Demo
            </Link>
          </div>

          <div className="mt-10 grid gap-3 sm:grid-cols-3">
            {[
              { label: "Setup time", value: "< 10 min" },
              { label: "Embed flow", value: "1 script" },
              { label: "Best for", value: "Agencies + SaaS" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm"
              >
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                  {item.label}
                </p>
                <p className="mt-2 text-lg font-semibold text-slate-950">
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-0 rounded-[32px] bg-[radial-gradient(circle_at_top,_rgba(23,105,255,0.14),_transparent_60%)]" />
          <div className="relative rounded-[32px] border border-slate-200 bg-white p-4 shadow-[0_24px_70px_rgba(15,23,42,0.10)] sm:p-6">
            <div className="rounded-[28px] border border-slate-200 bg-[#f8fafc] p-5">
              <div className="flex items-center justify-between gap-4 border-b border-slate-200 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#1769ff,#0ea5e9)] text-sm font-semibold text-white">
                    EE
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-950">
                      EmbedEase Assistant
                    </p>
                    <p className="text-xs text-slate-500">Live widget preview</p>
                  </div>
                </div>
                <div className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  Online
                </div>
              </div>

              <div className="space-y-4 pt-5">
                <div className="max-w-[82%] rounded-[20px] rounded-bl-md bg-white px-4 py-3 text-sm leading-7 text-slate-700 shadow-sm ring-1 ring-slate-200">
                  Hi there. I can answer product questions, collect leads, and
                  guide visitors through setup in real time.
                </div>
                <div className="ml-auto max-w-[78%] rounded-[20px] rounded-br-md bg-[#1769ff] px-4 py-3 text-sm leading-7 text-white">
                  Can I brand this for my agency clients?
                </div>
                <div className="max-w-[82%] rounded-[20px] rounded-bl-md bg-white px-4 py-3 text-sm leading-7 text-slate-700 shadow-sm ring-1 ring-slate-200">
                  Yes. Change colors, welcome copy, handoff email, and widget
                  placement, then ship one script per client site.
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Builder
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-950">
                    Branding, prompts, and embed code
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white px-4 py-4 shadow-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                    Analytics
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-950">
                    Conversations, leads, and usage
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-slate-500">
                  Embed script
                </p>
                <code className="mt-2 block overflow-x-auto whitespace-pre-wrap break-all text-sm leading-7 text-slate-700">
                  {`<script src="https://app.embedease.ai/widget.js" data-bot-id="sales-concierge"></script>`}
                </code>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="border-t border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-18 lg:px-6 lg:py-20">
          <SectionHeading
            label="Features"
            title="Everything you need for a polished chatbot SaaS"
            description="The product experience now leans more credible, more structured, and more like a tool companies would actually buy."
          />

          <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.title}
                className="rounded-[24px] border border-slate-200 bg-[#fbfcfe] p-6 shadow-sm"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sm font-semibold text-sky-700">
                  EE
                </div>
                <h3 className="mt-5 text-xl font-semibold text-slate-950">
                  {feature.title}
                </h3>
                <p className="mt-3 text-sm leading-7 text-slate-600">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-[#f8fafc]">
        <div className="mx-auto w-full max-w-7xl px-4 py-18 lg:px-6 lg:py-20">
          <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
            <SectionHeading
              label="How it works"
              title="Three steps from idea to live chat"
              description="The flow is intentionally simple so the product can sell to small businesses without feeling under-designed."
            />

            <div className="grid gap-4 md:grid-cols-3">
              {steps.map((step, index) => (
                <article
                  key={step.title}
                  className="rounded-[24px] border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-50 text-sm font-semibold text-sky-700">
                    {index + 1}
                  </div>
                  <h3 className="mt-5 text-xl font-semibold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-slate-600">
                    {step.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-7xl px-4 py-18 lg:px-6 lg:py-20">
          <SectionHeading
            label="Social proof"
            title="Teams want software that feels product-ready from day one"
            description="A cleaner theme makes the product feel more trustworthy, especially in demos and early customer conversations."
          />

          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {testimonials.map((testimonial) => (
              <article
                key={testimonial.name}
                className="rounded-[24px] border border-slate-200 bg-[#fbfcfe] p-6 shadow-sm"
              >
                <p className="text-base leading-8 text-slate-700">
                  &ldquo;{testimonial.quote}&rdquo;
                </p>
                <div className="mt-6 border-t border-slate-200 pt-4">
                  <p className="font-semibold text-slate-950">{testimonial.name}</p>
                  <p className="text-sm text-slate-500">{testimonial.role}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="border-t border-slate-200 bg-[#f8fafc]">
        <div className="mx-auto w-full max-w-7xl px-4 py-18 lg:px-6 lg:py-20">
          <SectionHeading
            label="Pricing"
            title="Straightforward plans built around conversation volume"
            description="Clear plans, clearer contrast, and a highlighted growth tier that looks intentional rather than template-generated."
          />

          <div className="mt-10 grid gap-4 lg:grid-cols-3">
            {pricingPlans.map((plan) => (
              <article
                key={plan.name}
                className={`rounded-[28px] border p-6 shadow-sm ${
                  plan.featured
                    ? "border-sky-200 bg-[#1769ff] text-white shadow-[0_20px_50px_rgba(23,105,255,0.20)]"
                    : "border-slate-200 bg-white"
                }`}
              >
                {plan.featured ? (
                  <div className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.24em] text-white">
                    Most popular
                  </div>
                ) : null}
                <h3
                  className={`mt-4 text-2xl font-semibold ${
                    plan.featured ? "text-white" : "text-slate-950"
                  }`}
                >
                  {plan.name}
                </h3>
                <p
                  className={`mt-2 text-3xl font-semibold tracking-tight ${
                    plan.featured ? "text-white" : "text-slate-950"
                  }`}
                >
                  {plan.price}
                </p>
                <p
                  className={`mt-4 text-sm leading-7 ${
                    plan.featured ? "text-blue-50" : "text-slate-600"
                  }`}
                >
                  {plan.blurb}
                </p>

                <ul className="mt-6 space-y-3">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className={`rounded-2xl border px-4 py-3 text-sm ${
                        plan.featured
                          ? "border-white/15 bg-white/8 text-white"
                          : "border-slate-200 bg-[#fbfcfe] text-slate-700"
                      }`}
                    >
                      {feature}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto w-full max-w-5xl px-4 py-18 text-center lg:px-6 lg:py-20">
          <div className="rounded-[32px] border border-slate-200 bg-[#0f172a] px-6 py-12 shadow-[0_24px_70px_rgba(15,23,42,0.16)] sm:px-10">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-sky-200">
              Ready to launch
            </p>
            <h2 className="mt-4 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              Start building your AI chatbot today
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-slate-300">
              Better contrast, cleaner structure, and a more believable SaaS
              aesthetic without changing the product logic underneath.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/auth/sign-up"
                className="inline-flex rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
              >
                Get Started
              </Link>
              <Link
                href="/dashboard"
                className="inline-flex rounded-full border border-white/15 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/6"
              >
                Open Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer id="footer" className="border-t border-slate-200 bg-[#f8fafc]">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-4 py-10 lg:flex-row lg:items-end lg:justify-between lg:px-6">
          <div>
            <p className="text-lg font-semibold text-slate-950">EmbedEase</p>
            <p className="mt-3 max-w-md text-sm leading-7 text-slate-600">
              Deploy AI chatbots on your website in minutes with a cleaner
              product experience for agencies and modern SaaS teams.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm font-medium text-slate-500">
            <a href="#features" className="transition hover:text-slate-950">
              Docs
            </a>
            <a href="#" className="transition hover:text-slate-950">
              Privacy
            </a>
            <a href="#" className="transition hover:text-slate-950">
              Terms
            </a>
          </div>
        </div>
        <div className="border-t border-slate-200 px-4 py-4 text-center text-xs text-slate-500 lg:px-6">
          © 2026 EmbedEase. All rights reserved.
        </div>
      </footer>
    </main>
  );
}
