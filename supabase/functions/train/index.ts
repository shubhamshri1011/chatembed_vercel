import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.0';
import { corsHeaders } from '../_shared/cors.ts';

const jsonHeaders = { ...corsHeaders, 'Content-Type': 'application/json' };
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: jsonHeaders });

const MAX_PAGE_CHARS = 10000;
const CHUNK_SIZE = 1500;
const MAX_CHUNKS = 20;

// Only public http(s) websites may be crawled (no localhost / private networks).
function toSafeUrl(input: string): URL | null {
  try {
    const u = new URL(/^https?:\/\//i.test(input) ? input : `https://${input}`);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    const h = u.hostname.toLowerCase();
    if (!h.includes('.') || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return null;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(h)) {
      const [a, b] = h.split('.').map(Number);
      if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
        return null;
      }
    }
    if (h.startsWith('[')) return null; // IPv6 literals
    return u;
  } catch (_) {
    return null;
  }
}

function htmlToText(html: string): string {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function chunkText(text: string): string[] {
  const chunks: string[] = [];
  const paragraphs = text.split(/\n\n+/).map((p) => p.trim()).filter(Boolean);
  for (const p of paragraphs) {
    if (p.length <= CHUNK_SIZE) {
      chunks.push(p);
    } else {
      for (let i = 0; i < p.length; i += CHUNK_SIZE) chunks.push(p.slice(i, i + CHUNK_SIZE));
    }
  }
  return chunks.filter((c) => c.length > 30).slice(0, MAX_CHUNKS);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Only a signed-in user may train, and only their own bots.
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '').trim();
    const { data: userData, error: userError } = token
      ? await supabase.auth.getUser(token)
      : { data: { user: null }, error: new Error('missing token') };
    if (userError || !userData?.user) {
      return reply({ error: 'Please sign in again to train your bot.' }, 401);
    }

    const body = await req.json();
    const bot_id = body.bot_id;
    const knowledgeText = typeof body.knowledge_text === 'string' ? body.knowledge_text.trim() : '';
    const websiteInput = String(body.website_url || body.url || '').trim();

    if (!bot_id) return reply({ error: 'bot_id required' }, 400);

    const { data: bot, error: botError } = await supabase
      .from('bots')
      .select('id, user_id')
      .eq('id', bot_id)
      .single();
    if (botError || !bot) return reply({ error: 'Bot not found' }, 404);
    if (bot.user_id !== userData.user.id) return reply({ error: 'You do not own this bot.' }, 403);

    // 2. Collect the training text
    let aggregatedContent = knowledgeText;
    let crawlNote = '';

    if (websiteInput) {
      const target = toSafeUrl(websiteInput);
      if (!target) {
        return reply({ error: 'Please enter a valid public website URL (for example https://yourshop.com).' }, 400);
      }
      try {
        const pageRes = await fetch(target.toString(), {
          headers: { 'User-Agent': 'EmbedEase-Crawler/1.0' },
          signal: AbortSignal.timeout(10000),
          redirect: 'follow',
        });
        if (!pageRes.ok) {
          crawlNote = `The website answered with HTTP ${pageRes.status}.`;
        } else {
          const textOnly = htmlToText(await pageRes.text()).slice(0, MAX_PAGE_CHARS);
          if (textOnly.length < 50) {
            crawlNote = 'The page has almost no readable text (it may be built with JavaScript).';
          } else {
            aggregatedContent = `${aggregatedContent}\n\n[Website content from ${target.hostname}]:\n${textOnly}`.trim();
          }
        }
      } catch (e: any) {
        crawlNote = `Could not reach the website (${e?.message || 'network error'}).`;
      }
    }

    // Never wipe an existing knowledge base when there is nothing new to learn.
    if (!aggregatedContent) {
      return reply(
        { error: crawlNote || 'Nothing to train on. Add some business information or a website URL.' },
        400,
      );
    }

    // 3. Save
    const { error: updateError } = await supabase
      .from('bots')
      .update({
        knowledge_base: aggregatedContent,
        training_status: 'trained',
        trained_at: new Date().toISOString(),
      })
      .eq('id', bot.id);
    if (updateError) return reply({ error: updateError.message }, 500);

    // Keep searchable chunks in bot_knowledge (best effort)
    try {
      await supabase.from('bot_knowledge').delete().eq('bot_id', bot.id);
      const rows = chunkText(aggregatedContent).map((content) => ({ bot_id: bot.id, content }));
      if (rows.length) await supabase.from('bot_knowledge').insert(rows);
    } catch (e: any) {
      console.warn('[train] chunk save failed:', e?.message || e);
    }

    return reply({
      success: true,
      message: crawlNote
        ? `Bot trained with the information you provided. ${crawlNote}`
        : 'Knowledge base updated and trained successfully.',
      training_status: 'trained',
      characters: aggregatedContent.length,
    });
  } catch (err: any) {
    console.error('[train] unexpected error:', err);
    return reply({ error: err.message || 'Training failed' }, 500);
  }
});
