"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { hasSupabaseEnv } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safeValue(formData: FormData, key: string) {
  return String(formData.get(key) || "").trim();
}

function boolValue(formData: FormData, key: string) {
  return formData.get(key) === "on";
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

export async function saveBotAction(formData: FormData) {
  if (!hasSupabaseEnv()) {
    redirect("/dashboard/bots?error=Connect%20Supabase%20to%20save%20real%20bots");
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/sign-in?message=Sign%20in%20to%20save%20your%20bots");
  }

  const { data: workspace } = await supabase
    .from("workspaces")
    .select("id")
    .eq("owner_user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!workspace) {
    redirect("/dashboard/bots?error=Workspace%20not%20found%20for%20this%20account");
  }

  const botId = safeValue(formData, "bot_id");
  const name = safeValue(formData, "name");
  const websiteUrl = safeValue(formData, "website_url");
  const welcomeMessage = safeValue(formData, "welcome_message");
  const fallbackMessage = safeValue(formData, "fallback_message");
  const primaryColor = safeValue(formData, "primary_color") || "#2c7bff";
  const accentColor = safeValue(formData, "accent_color") || "#7bdcff";
  const humanHandoffEmail = safeValue(formData, "human_handoff_email");
  const widgetPosition = safeValue(formData, "widget_position") || "right";
  const leadCaptureEnabled = boolValue(formData, "lead_capture_enabled");
  const showBranding = boolValue(formData, "show_branding");

  if (!name) {
    redirect("/dashboard/bots?error=Bot%20name%20is%20required");
  }

  const payload = {
    workspace_id: workspace.id,
    name,
    slug: slugify(name),
    website_url: websiteUrl || null,
    welcome_message: welcomeMessage || "Hi! How can I help you today?",
    fallback_message: fallbackMessage || null,
    primary_color: primaryColor,
    accent_color: accentColor,
    human_handoff_email: humanHandoffEmail || null,
    widget_position: widgetPosition,
    lead_capture_enabled: leadCaptureEnabled,
    show_branding: showBranding,
    widget_state: websiteUrl ? "live" : "draft",
  };

  let savedBotId = botId;

  if (botId) {
    const { error } = await supabase
      .from("bots")
      .update(payload)
      .eq("id", botId)
      .eq("workspace_id", workspace.id);

    if (error) {
      redirect(
        `/dashboard/bots?error=${encodeURIComponent(error.message)}&selected=${encodeURIComponent(botId)}`,
      );
    }
  } else {
    const { data, error } = await supabase
      .from("bots")
      .insert(payload)
      .select("id")
      .single();

    if (error || !data) {
      redirect(
        `/dashboard/bots?error=${encodeURIComponent(error?.message || "Could not create bot")}`,
      );
    }

    savedBotId = data.id;
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/bots");
  redirect(
    `/dashboard/bots?selected=${encodeURIComponent(savedBotId)}&message=${encodeURIComponent("Bot saved successfully")}`,
  );
}
