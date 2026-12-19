export const setupChecklist = [
  {
    title: "Create your first bot",
    detail: "Set the bot name, website, welcome message, and branding.",
    status: "next",
  },
  {
    title: "Connect your content",
    detail: "Add website pages, FAQs, or files so the assistant has knowledge.",
    status: "queued",
  },
  {
    title: "Install the widget",
    detail: "Copy the embed script and place it on your website or web app.",
    status: "queued",
  },
  {
    title: "Start your free trial",
    detail: "Every new customer gets 7 days before moving to a paid plan.",
    status: "done",
  },
  {
    title: "Track leads and chats",
    detail: "Use the dashboard to monitor captured leads and active conversations.",
    status: "queued",
  },
  {
    title: "Upgrade with Razorpay",
    detail: "Move to a paid plan once the free trial ends.",
    status: "queued",
  },
] as const;

export const overviewMetrics = [
  { label: "Trial status", value: "Day 2 / 7", note: "5 days left in your free trial" },
  { label: "Bots", value: "2", note: "One live bot and one draft bot" },
  { label: "Leads", value: "16", note: "Captured from the current demo workspace" },
  { label: "Conversations", value: "184", note: "Tracked across your active bot sessions" },
] as const;

export const quickActions = [
  {
    title: "Create a new bot",
    description: "Launch a fresh chatbot with its own branding and welcome flow.",
    href: "/dashboard/bots",
  },
  {
    title: "View leads",
    description: "See who contacted you and which conversations produced intent.",
    href: "/dashboard/leads",
  },
  {
    title: "Train knowledge",
    description: "Connect website pages, FAQs, or uploaded files to improve answers.",
    href: "/dashboard/knowledge",
  },
  {
    title: "Review billing",
    description: "Check the 7-day free trial and choose the right plan before expiry.",
    href: "/dashboard/billing",
  },
] as const;

export const customerFeatures = [
  {
    title: "Bot builder",
    description: "Create and brand bots without writing code.",
  },
  {
    title: "Lead inbox",
    description: "Review captured name, email, and buying intent in one place.",
  },
  {
    title: "Knowledge sync",
    description: "Train the assistant using URLs, FAQs, and uploaded docs.",
  },
  {
    title: "Billing and trial",
    description: "Start with a 7-day trial and upgrade through Razorpay.",
  },
] as const;

export const bots = [
  {
    name: "Sales concierge",
    site: "embedease.vercel.app",
    status: "Live",
    conversations: 184,
    leads: 16,
    theme: "Ocean blue",
  },
  {
    name: "Agency starter",
    site: "client-demo.embedease.ai",
    status: "Draft",
    conversations: 0,
    leads: 0,
    theme: "Neutral white-label",
  },
] as const;

export const knowledgeSources = [
  {
    name: "Marketing site crawl",
    type: "URL",
    status: "Pending rebuild",
    note: "Will move from manual prompt to indexed content.",
  },
  {
    name: "FAQ upload",
    type: "Text",
    status: "Planned",
    note: "Used for fast onboarding without website crawling.",
  },
  {
    name: "PDF handbook",
    type: "File",
    status: "Planned",
    note: "Stored in object storage, chunked for retrieval.",
  },
] as const;

export const analyticsHighlights = [
  {
    label: "Resolution rate",
    value: "74%",
    note: "How many conversations were answered without manual help.",
  },
  {
    label: "Lead capture rate",
    value: "8.6%",
    note: "The percentage of chats that produced a usable contact.",
  },
  {
    label: "Top gap",
    value: "Pricing questions",
    note: "The most common topic where more training content is needed.",
  },
] as const;

export const billingPlans = [
  {
    name: "Starter",
    price: "Rs 2,499/mo",
    quota: "500 conversations",
    overage: "Rs 7 / additional conversation",
  },
  {
    name: "Growth",
    price: "Rs 8,499/mo",
    quota: "2,500 conversations",
    overage: "Rs 4 / additional conversation",
  },
  {
    name: "Scale",
    price: "Rs 24,999/mo",
    quota: "10,000 conversations",
    overage: "Rs 2.5 / additional conversation",
  },
] as const;

export const leads = [
  {
    name: "Neha Sharma",
    email: "neha@acme.co",
    source: "Sales concierge",
    status: "Hot",
    note: "Asked about pricing and setup for 3 client sites.",
  },
  {
    name: "Daniel Cruz",
    email: "daniel@orbitapp.io",
    source: "Sales concierge",
    status: "Warm",
    note: "Interested in white-label branding for a SaaS onboarding flow.",
  },
  {
    name: "Pooja Verma",
    email: "pooja@northlane.in",
    source: "Agency starter",
    status: "New",
    note: "Requested a demo and wanted to understand the free trial.",
  },
] as const;
