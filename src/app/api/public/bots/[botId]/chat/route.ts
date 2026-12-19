import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { hasSupabaseServiceRoleEnv } from "@/lib/env";

export const runtime = "nodejs";

type RouteParams = Promise<{ botId: string }>;
type ChatBody = {
  message?: unknown;
  conversationId?: unknown;
  sessionId?: unknown;
};

const MAX_MESSAGE_LENGTH = 2_000;
const MAX_CONTEXT_CHUNKS = 6;
const MAX_HISTORY_MESSAGES = 12;

function corsHeaders(origin: string | null, allowedOrigin: string | null) {
  const allowOrigin = allowedOrigin || (origin ? "null" : "*");
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function originFromWebsiteUrl(websiteUrl: string | null) {
  if (!websiteUrl) return null;
  try {
    return new URL(websiteUrl).origin;
  } catch {
    return null;
  }
}

function getAllowedOrigin(request: Request, websiteUrl: string | null) {
  const origin = request.headers.get("origin");
  const configuredOrigin = originFromWebsiteUrl(websiteUrl);
  if (!origin) return null;
  if (!configuredOrigin || origin !== configuredOrigin) return null;
  return origin;
}

function json(data: unknown, status: number, request: Request, websiteUrl: string | null) {
  return NextResponse.json(data, {
    status,
    headers: corsHeaders(request.headers.get("origin"), getAllowedOrigin(request, websiteUrl)),
  });
}

function cleanText(value: unknown, maxLength: number) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function extractText(response: { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> }) {
  return response.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim() || "";
}

function termsForSearch(message: string) {
  return message
    .toLowerCase()
    .replace(/[^a-z0-9\s.-]/g, " ")
    .split(/\s+/)
    .filter((term) => term.length > 2)
    .slice(0, 8)
    .join(" & ");
}

async function findProductContext(supabase: any, botId: string, message: string) {
  const search = termsForSearch(message);
  if (!search) return { context: "", products: [] };

  const result = await supabase
    .from("products")
    .select("id,name,description,url,image_url,price,currency,available,attributes")
    .eq("bot_id", botId)
    .eq("available", true)
    .textSearch("search_vector", search, { type: "websearch", config: "simple" })
    .limit(8);

  if (result.error || !result.data?.length) return { context: "", products: [] };

  const products = result.data.map((product: any) => ({
    id: product.id,
    name: product.name,
    description: product.description,
    url: product.url,
    imageUrl: product.image_url,
    price: product.price,
    currency: product.currency,
    attributes: product.attributes || {},
  }));
  const context = products
    .map((product: any) => `${product.name}: ${product.description || ""} | price ${product.price ?? ""} ${product.currency || ""} | attributes ${JSON.stringify(product.attributes)} | url ${product.url || ""}`)
    .join("\n");
  return { context, products };
}

async function generateWithGemini(systemPrompt: string, history: Array<{ role: string; content: string }>, message: string, productContext: string) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const contents = [
    ...history.map((item) => ({ role: item.role === "assistant" ? "model" : "user", parts: [{ text: item.content }] })),
    { role: "user", parts: [{ text: message }] },
  ];
  const prompt = [
    systemPrompt || "You are a helpful website assistant.",
    "Answer briefly and accurately. Never invent prices, policies, or product availability.",
    productContext ? `Matching products (use only when relevant):\n${productContext}` : "",
  ].filter(Boolean).join("\n\n");
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: prompt }] },
      contents,
      generationConfig: { temperature: 0.2, maxOutputTokens: 350 },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Gemini request failed (${response.status}): ${detail.slice(0, 300)}`);
  }
  const data = await response.json();
  const answer = extractText(data);
  if (!answer) throw new Error("Gemini returned an empty response");
  return answer;
}

export async function OPTIONS(request: Request, context: { params: RouteParams }) {
  const { botId } = await context.params;
  if (!hasSupabaseServiceRoleEnv()) return new NextResponse(null, { status: 204 });
  const supabase = createSupabaseServiceClient() as any;
  const { data } = await supabase.from("bots").select("website_url").eq("id", botId).maybeSingle();
  return new NextResponse(null, { status: 204, headers: corsHeaders(request.headers.get("origin"), getAllowedOrigin(request, data?.website_url || null)) });
}

export async function POST(request: Request, context: { params: RouteParams }) {
  const { botId } = await context.params;
  if (!hasSupabaseServiceRoleEnv()) return json({ error: "Chat service is not configured" }, 503, request, null);

  const supabase = createSupabaseServiceClient() as any;
  const { data: bot, error: botError } = await supabase
    .from("bots")
    .select("id,workspace_id,website_url,welcome_message,fallback_message,system_prompt")
    .eq("id", botId)
    .maybeSingle();
  if (botError || !bot) return json({ error: "Bot not found" }, 404, request, null);

  const origin = request.headers.get("origin");
  const allowedOrigin = getAllowedOrigin(request, bot.website_url);
  if (origin && !allowedOrigin) return json({ error: "This website is not allowed to use this bot" }, 403, request, bot.website_url);

  let body: ChatBody;
  try { body = await request.json(); } catch { return json({ error: "Invalid JSON body" }, 400, request, bot.website_url); }
  const message = cleanText(body.message, MAX_MESSAGE_LENGTH);
  if (!message) return json({ error: "Message is required" }, 400, request, bot.website_url);

  const periodStart = new Date();
  periodStart.setUTCDate(1);
  periodStart.setUTCHours(0, 0, 0, 0);
  const [{ data: workspace }, { count: usageCount }] = await Promise.all([
    supabase.from("workspaces").select("monthly_conversation_limit").eq("id", bot.workspace_id).maybeSingle(),
    supabase.from("usage_events").select("id", { count: "exact", head: true }).eq("workspace_id", bot.workspace_id).eq("event_type", "conversation_started").gte("occurred_at", periodStart.toISOString()),
  ]);
  if (workspace && usageCount !== null && usageCount >= workspace.monthly_conversation_limit) {
    return json({ error: "This bot has reached its monthly conversation limit" }, 429, request, bot.website_url);
  }

  const requestedConversationId = cleanText(body.conversationId, 80);
  const sessionId = cleanText(body.sessionId, 120) || crypto.randomUUID();
  let conversationId = requestedConversationId;
  let history: Array<{ role: string; content: string }> = [];
  if (conversationId) {
    const { data: conversation } = await supabase.from("conversations").select("id").eq("id", conversationId).eq("bot_id", botId).maybeSingle();
    if (!conversation) conversationId = "";
  }
  if (conversationId) {
    const { data: messages } = await supabase.from("messages").select("role,content").eq("conversation_id", conversationId).order("created_at", { ascending: false }).limit(MAX_HISTORY_MESSAGES);
    history = (messages || []).reverse();
  } else {
    const { data: conversation, error } = await supabase.from("conversations").insert({ bot_id: botId, workspace_id: bot.workspace_id, session_id: sessionId, source_page: request.headers.get("referer") || null }).select("id").single();
    if (error || !conversation) return json({ error: "Could not start conversation" }, 500, request, bot.website_url);
    conversationId = conversation.id;
    await supabase.from("usage_events").insert({ workspace_id: bot.workspace_id, bot_id: botId, conversation_id: conversationId, event_type: "conversation_started" });
  }

  const { data: chunks } = await supabase.from("knowledge_chunks").select("content").eq("bot_id", botId).order("created_at", { ascending: false }).limit(MAX_CONTEXT_CHUNKS);
  const knowledgeContext = (chunks || []).map((chunk: any) => chunk.content).join("\n\n");
  const { context: productContext, products } = await findProductContext(supabase, botId, message);
  try {
    const answer = await generateWithGemini(bot.system_prompt, history, message, [knowledgeContext, productContext].filter(Boolean).join("\n\n"));
    await supabase.from("messages").insert([{ conversation_id: conversationId, role: "user", content: message }, { conversation_id: conversationId, role: "assistant", content: answer }]);
    await supabase.from("conversations").update({ last_message_at: new Date().toISOString() }).eq("id", conversationId).eq("bot_id", botId);
    return json({ conversationId, message: answer, products }, 200, request, bot.website_url);
  } catch (error) {
    console.error("EmbedEase chat error", error);
    return json({ error: bot.fallback_message || "The assistant is temporarily unavailable. Please try again." }, 502, request, bot.website_url);
  }
}
