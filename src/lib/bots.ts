import { cache } from "react";
import {
  getSiteUrl,
  hasSupabaseEnv,
  hasSupabaseServiceRoleEnv,
} from "@/lib/env";
import { bots as mockBots } from "@/lib/mock-data";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export type BotRecord = {
  id: string;
  name: string;
  websiteUrl: string;
  status: string;
  primaryColor: string;
  accentColor: string;
  welcomeMessage: string;
  fallbackMessage: string;
  humanHandoffEmail: string;
  leadCaptureEnabled: boolean;
  showBranding: boolean;
  widgetPosition: string;
  conversations: number;
  leads: number;
};

export type BotsPageData = {
  connected: boolean;
  authenticated: boolean;
  workspaceId: string | null;
  workspaceName: string;
  bots: BotRecord[];
};

export type PublicBotConfig = {
  id: string;
  name: string;
  welcomeMessage: string;
  fallbackMessage: string;
  primaryColor: string;
  accentColor: string;
  humanHandoffEmail: string;
  leadCaptureEnabled: boolean;
  showBranding: boolean;
  widgetPosition: string;
  websiteUrl: string;
};

type PublicBotRow = {
  id: string;
  name: string;
  website_url: string | null;
  primary_color: string | null;
  accent_color: string | null;
  welcome_message: string | null;
  fallback_message: string | null;
  human_handoff_email: string | null;
  lead_capture_enabled: boolean | null;
  show_branding: boolean | null;
  widget_position: string | null;
};

function createMockBotId(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function getEmbedScript(botId: string) {
  const siteUrl = getSiteUrl().replace(/\/$/, "");
  return `<script src="${siteUrl}/widget.js" data-bot-id="${botId}"></script>`;
}

function toBotRecord(input: {
  id: string;
  name: string;
  website_url: string | null;
  widget_state: string | null;
  primary_color: string | null;
  accent_color: string | null;
  welcome_message: string | null;
  fallback_message: string | null;
  human_handoff_email: string | null;
  lead_capture_enabled: boolean | null;
  show_branding: boolean | null;
  widget_position: string | null;
  conversations?: { count: number }[] | null;
  leads?: { count: number }[] | null;
}): BotRecord {
  return {
    id: input.id,
    name: input.name,
    websiteUrl: input.website_url || "",
    status: input.widget_state || "draft",
    primaryColor: input.primary_color || "#2c7bff",
    accentColor: input.accent_color || "#7bdcff",
    welcomeMessage: input.welcome_message || "Hi! How can I help you today?",
    fallbackMessage: input.fallback_message || "",
    humanHandoffEmail: input.human_handoff_email || "",
    leadCaptureEnabled: Boolean(input.lead_capture_enabled),
    showBranding: input.show_branding ?? true,
    widgetPosition: input.widget_position || "right",
    conversations: input.conversations?.[0]?.count || 0,
    leads: input.leads?.[0]?.count || 0,
  };
}

function getMockBots(): BotRecord[] {
  return mockBots.map((bot) => ({
    id: createMockBotId(bot.name),
    name: bot.name,
    websiteUrl: `https://${bot.site}`,
    status: bot.status.toLowerCase(),
    primaryColor: bot.theme === "Ocean blue" ? "#2c7bff" : "#f4f7fb",
    accentColor: bot.theme === "Ocean blue" ? "#7bdcff" : "#d8e1ea",
    welcomeMessage: "Hi! How can I help you today?",
    fallbackMessage: "Leave your email and our team will get back to you.",
    humanHandoffEmail: "hello@embedease.ai",
    leadCaptureEnabled: bot.leads > 0,
    showBranding: true,
    widgetPosition: "right",
    conversations: bot.conversations,
    leads: bot.leads,
  }));
}

function toPublicBotConfig(bot: BotRecord): PublicBotConfig {
  return {
    id: bot.id,
    name: bot.name,
    welcomeMessage: bot.welcomeMessage,
    fallbackMessage: bot.fallbackMessage,
    primaryColor: bot.primaryColor,
    accentColor: bot.accentColor,
    humanHandoffEmail: bot.humanHandoffEmail,
    leadCaptureEnabled: bot.leadCaptureEnabled,
    showBranding: bot.showBranding,
    widgetPosition: bot.widgetPosition,
    websiteUrl: bot.websiteUrl,
  };
}

export async function getPublicBotConfig(botId: string) {
  const mockBot = getMockBots().find((bot) => bot.id === botId);

  if (!hasSupabaseEnv() || !hasSupabaseServiceRoleEnv()) {
    return mockBot ? toPublicBotConfig(mockBot) : null;
  }

  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("bots")
    .select(
      "id, name, website_url, widget_state, primary_color, accent_color, welcome_message, fallback_message, human_handoff_email, lead_capture_enabled, show_branding, widget_position",
    )
    .eq("id", botId)
    .maybeSingle<PublicBotRow>();

  if (error || !data) {
    return mockBot ? toPublicBotConfig(mockBot) : null;
  }

  return {
    id: data.id,
    name: data.name,
    welcomeMessage: data.welcome_message || "Hi! How can I help you today?",
    fallbackMessage: data.fallback_message || "",
    primaryColor: data.primary_color || "#2c7bff",
    accentColor: data.accent_color || "#7bdcff",
    humanHandoffEmail: data.human_handoff_email || "",
    leadCaptureEnabled: Boolean(data.lead_capture_enabled),
    showBranding: data.show_branding ?? true,
    widgetPosition: data.widget_position || "right",
    websiteUrl: data.website_url || "",
  } satisfies PublicBotConfig;
}

export const getBotsPageData = cache(async (): Promise<BotsPageData> => {
  if (!hasSupabaseEnv()) {
    return {
      connected: false,
      authenticated: false,
      workspaceId: null,
      workspaceName: "Demo workspace",
      bots: getMockBots(),
    };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      connected: true,
      authenticated: false,
      workspaceId: null,
      workspaceName: "No workspace",
      bots: [],
    };
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id, name")
    .eq("owner_user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!workspace) {
    return {
      connected: true,
      authenticated: true,
      workspaceId: null,
      workspaceName: "Workspace setup pending",
      bots: [],
    };
  }

  const { data: botRows, error } = await supabase
    .from("bots")
    .select(
      "id, name, website_url, widget_state, primary_color, accent_color, welcome_message, fallback_message, human_handoff_email, lead_capture_enabled, show_branding, widget_position, conversations:conversations(count), leads:leads(count)",
    )
    .eq("workspace_id", workspace.id)
    .order("created_at", { ascending: false });

  if (error) {
    return {
      connected: true,
      authenticated: true,
      workspaceId: workspace.id,
      workspaceName: workspace.name,
      bots: [],
    };
  }

  return {
    connected: true,
    authenticated: true,
    workspaceId: workspace.id,
    workspaceName: workspace.name,
    bots: (botRows || []).map((row) => toBotRecord(row as never)),
  };
});
