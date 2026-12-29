import { corsHeaders, requireAuthenticatedUser } from '../_shared/auth.ts';

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, 'i');
  const m = block.match(re);
  return m ? decodeHtmlEntities(m[1]) : '';
}

function parseDurationSeconds(raw: string): number {
  const clean = raw.trim();
  if (!clean) return 0;
  if (/^\d+$/.test(clean)) return Number(clean);
  const parts = clean.split(':').map((n) => Number(n));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

interface ParsedEpisode {
  guid: string;
  title: string;
  description: string;
  audio_url: string;
  duration_seconds: number;
  published_at: string | null;
  image_url: string;
  transcript_url: string;
}

function normalizeAudioUrl(raw: string): string {
  return raw
    .replace(/&amp;/g, '&')
    .trim()
    .replace(/^http:\/\//i, 'https://')
    .replace(/\/proto\/http\//i, '/proto/https/');
}

const PROMO_TITLE_RE =
  /\b(how this feed works|free features|get our free|ends in \d+ days|stuff of the month|free pdf|trailer|teaser|introducing our podcast|bonus episode|sign up for)\b/i;
const VIDEO_EXT_RE = /\.(?:mp4|m4v|mov|webm)(?:$|\?)/i;

function isPromotionalOrNonAudio(
  title: string,
  audioUrl: string,
  durationSec: number
): boolean {
  if (VIDEO_EXT_RE.test(audioUrl)) return true;
  if (PROMO_TITLE_RE.test(title)) return true;
  if (durationSec > 0 && durationSec < 75) return true;
  return false;
}

function cleanDescription(raw: string): string {
  return raw
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1500);
}

function parseRssEpisodes(xml: string, fallbackCover: string): ParsedEpisode[] {
  const itemMatches = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  const episodes: ParsedEpisode[] = [];
  const fallbackEpisodes: ParsedEpisode[] = [];

  for (const item of itemMatches.slice(0, 30)) {
    const encMatch =
      item.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]*>/i) ||
      item.match(/<media:content[^>]+url=["']([^"']+\.(?:mp3|m4a|ogg|wav)[^"']*)["'][^>]*>/i);
    const audioUrl = encMatch ? normalizeAudioUrl(encMatch[1]) : '';
    if (!audioUrl) continue;

    const title = extractTag(item, 'title') || 'Episódio sem título';
    const rawGuid = extractTag(item, 'guid') || audioUrl;
    const desc = cleanDescription(
      extractTag(item, 'itunes:summary') ||
        extractTag(item, 'description') ||
        extractTag(item, 'content:encoded')
    );
    const pubRaw = extractTag(item, 'pubDate');
    const parsedDate = pubRaw ? new Date(pubRaw) : null;
    const publishedAt =
      parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null;
    const durationSec = parseDurationSeconds(extractTag(item, 'itunes:duration'));
    const imgMatch = item.match(/<itunes:image[^>]+href=["']([^"']+)["']/i);
    const transcriptMatch = item.match(/<podcast:transcript[^>]+url=["']([^"']+)["']/i);

    const parsed: ParsedEpisode = {
      guid: rawGuid.slice(0, 400),
      title: title.slice(0, 300),
      description: desc,
      audio_url: audioUrl,
      duration_seconds: durationSec,
      published_at: publishedAt,
      image_url: imgMatch ? imgMatch[1].replace(/&amp;/g, '&').trim() : fallbackCover,
      transcript_url: transcriptMatch ? transcriptMatch[1].replace(/&amp;/g, '&').trim() : '',
    };

    fallbackEpisodes.push(parsed);
    if (!isPromotionalOrNonAudio(title, audioUrl, durationSec)) {
      episodes.push(parsed);
    }

    if (episodes.length >= 15) break;
  }

  return episodes.length > 0 ? episodes : fallbackEpisodes.slice(0, 15);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const auth = await requireAuthenticatedUser(req);
    if (auth.error || !auth.user || !auth.adminClient) {
      return new Response(JSON.stringify({ error: auth.error }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { adminClient } = auth;
    const body = await req.json();
    const podcastId = typeof body.podcastId === 'string' ? body.podcastId : '';
    const forceRefresh = Boolean(body.forceRefresh);

    if (!podcastId) {
      return new Response(JSON.stringify({ error: 'podcastId is required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: podcast, error: podErr } = await adminClient
      .schema('core_curriculum')
      .from('podcasts')
      .select('id, title, rss_url, cover_url')
      .eq('id', podcastId)
      .single();

    if (podErr || !podcast) {
      return new Response(JSON.stringify({ error: 'Podcast not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Cache de 6 horas no Postgres
    if (!forceRefresh) {
      const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
      const { data: cached } = await adminClient
        .schema('core_curriculum')
        .from('podcast_episodes_cache')
        .select('*')
        .eq('podcast_id', podcastId)
        .gte('fetched_at', sixHoursAgo)
        .order('published_at', { ascending: false, nullsFirst: false })
        .limit(15);

      if (cached && cached.length > 0) {
        const normalized = cached.map((ep) => ({
          ...ep,
          audio_url: normalizeAudioUrl(ep.audio_url || ''),
        }));
        return new Response(JSON.stringify({ episodes: normalized, cached: true }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // Buscar feed RSS server-side (sem CORS)
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    let xml = '';
    try {
      const rssRes = await fetch(podcast.rss_url, {
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; JVXSpeakPodcasts/1.0)',
          Accept: 'application/rss+xml, application/xml, text/xml, */*',
        },
      });
      if (!rssRes.ok) {
        throw new Error(`RSS feed returned HTTP ${rssRes.status}`);
      }
      xml = await rssRes.text();
    } finally {
      clearTimeout(timer);
    }

    const parsed = parseRssEpisodes(xml, podcast.cover_url || '');
    if (parsed.length === 0) {
      // Fallback: devolve cache antigo se existir
      const { data: stale } = await adminClient
        .schema('core_curriculum')
        .from('podcast_episodes_cache')
        .select('*')
        .eq('podcast_id', podcastId)
        .order('published_at', { ascending: false, nullsFirst: false })
        .limit(15);
      const normalizedStale = (stale ?? []).map((ep) => ({
        ...ep,
        audio_url: normalizeAudioUrl(ep.audio_url || ''),
      }));
      return new Response(JSON.stringify({ episodes: normalizedStale, cached: true, warning: 'Sem novos episódios no RSS.' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const nowIso = new Date().toISOString();
    const rowsToUpsert = parsed.map((ep) => ({
      podcast_id: podcastId,
      guid: ep.guid,
      title: ep.title,
      description: ep.description,
      audio_url: ep.audio_url,
      duration_seconds: ep.duration_seconds,
      published_at: ep.published_at,
      image_url: ep.image_url,
      transcript_url: ep.transcript_url,
      fetched_at: nowIso,
    }));

    await adminClient
      .schema('core_curriculum')
      .from('podcast_episodes_cache')
      .upsert(rowsToUpsert, { onConflict: 'podcast_id,guid' });

    const { data: fresh } = await adminClient
      .schema('core_curriculum')
      .from('podcast_episodes_cache')
      .select('*')
      .eq('podcast_id', podcastId)
      .order('published_at', { ascending: false, nullsFirst: false })
      .limit(15);

    const normalizedFresh = (fresh ?? []).map((ep) => ({
      ...ep,
      audio_url: normalizeAudioUrl(ep.audio_url || ''),
    }));
    return new Response(JSON.stringify({ episodes: normalizedFresh, cached: false }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Failed to load RSS feed' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
