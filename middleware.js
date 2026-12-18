/**
 * Vercel Routing Middleware: per-invitation link previews.
 *
 * Facebook, Telegram, X and other link previewers don't run the Angular app; they only read the
 * HTML the server sends. This middleware runs before the static files on invitation links, looks
 * the event up in Firestore (plans and guests are publicly readable for invitations), and returns
 * the normal index.html with the title, description and image swapped for that event. Browsers
 * get the same page as before, so the app boots as usual.
 *
 * Handled links:
 *   /plans/{planId}/invitation[?gid=…]   (current link format)
 *   /?gid={guestId}  and  /invitation?gid={guestId}   (older links; the event comes from the guest)
 *
 * Any failure (Firestore down, unknown event) falls through to the normal page, with HawKar's
 * site-wide preview.
 */

const PROJECT_ID = 'hl-engagement-2026';
const FIRESTORE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
/** Event used by links created before events had their own address. */
const LEGACY_PLAN_ID = 'plan_hl_engagement_2026';
const SITE_NAME = 'ហៅការ HawKar';
const FALLBACK_IMAGE = '/og-image.png';

export const config = {
  matcher: ['/', '/invitation', '/plans/:planId/invitation']
};

export default async function middleware(request) {
  try {
    const url = new URL(request.url);
    const gid = url.searchParams.get('gid');
    const match = url.pathname.match(/^\/plans\/([^/]+)\/invitation\/?$/);

    let planId = match ? decodeURIComponent(match[1]) : null;
    if (!planId) {
      // "/" and "/invitation" only describe an event when they carry a guest id.
      if (!gid) return;
      const guest = await getDocument(`guests/${encodeURIComponent(gid)}`);
      planId = (guest && guest.planId) || LEGACY_PLAN_ID;
    }

    const [plan, page] = await Promise.all([
      getDocument(`plans/${encodeURIComponent(planId)}`),
      fetch(new URL('/index.html', url), { headers: { accept: 'text/html' } })
    ]);
    if (!plan || !page.ok) return;

    const html = withEventPreview(await page.text(), plan, url);
    return new Response(html, {
      status: 200,
      headers: {
        'content-type': 'text/html; charset=utf-8',
        // Previews are fetched once per share; a short CDN cache keeps edits to the event visible quickly.
        'cache-control': 'public, max-age=0, s-maxage=300, stale-while-revalidate=600'
      }
    });
  } catch {
    return; // fall through to the normal page
  }
}

// ---------------------------------------------------------------- preview text

const EVENT_TYPES_KM = {
  engagement: 'ពិធីភ្ជាប់ពាក្យ',
  wedding: 'ពិធីមង្គលការ',
  anniversary: 'ខួបអាពាហ៍ពិពាហ៍',
  ceremony: 'កម្មវិធី'
};
const KHMER_DIGITS = '០១២៣៤៥៦៧៨៩';
const KHMER_MONTHS = ['មករា', 'កុម្ភៈ', 'មីនា', 'មេសា', 'ឧសភា', 'មិថុនា', 'កក្កដា', 'សីហា', 'កញ្ញា', 'តុលា', 'វិច្ឆិកា', 'ធ្នូ'];

export function withEventPreview(html, plan, url) {
  const couple = [plan.groomName, plan.brideName].filter(Boolean).join(' & ');
  const eventName = plan.title || [EVENT_TYPES_KM[plan.eventType] || EVENT_TYPES_KM.ceremony, couple].filter(Boolean).join(' ');
  const title = couple && !eventName.includes(plan.groomName || '\u0000') ? `${eventName} · ${couple}` : eventName;

  const when = [khmerDate(plan.date), toKhmerDigits(plan.time || '')].filter(Boolean).join(' ម៉ោង ');
  const description = [
    'សូមគោរពអញ្ជើញចូលរួម' + (eventName ? ` ${eventName}` : ''),
    when && `នៅថ្ងៃទី ${when}`,
    plan.location && `នៅ ${plan.location}`
  ].filter(Boolean).join(' ') + '។';

  const gallery = plan.customization && Array.isArray(plan.customization.galleryPhotos) ? plan.customization.galleryPhotos : [];
  const photo = gallery.find(p => typeof p === 'string' && /^https:\/\//.test(p));
  const image = photo || new URL(FALLBACK_IMAGE, url).href;
  const usesFallback = !photo;
  const pageUrl = url.href;

  let out = html;
  out = replaceTag(out, /<title>[\s\S]*?<\/title>/, `<title>${esc(title)} | ${esc(SITE_NAME)}</title>`);
  out = setMeta(out, 'name', 'description', description);
  out = setMeta(out, 'property', 'og:type', 'article');
  out = setMeta(out, 'property', 'og:url', pageUrl);
  out = setMeta(out, 'property', 'og:title', title);
  out = setMeta(out, 'property', 'og:description', description);
  out = setMeta(out, 'property', 'og:image', image);
  out = setMeta(out, 'property', 'og:image:alt', title);
  out = setMeta(out, 'name', 'twitter:title', title);
  out = setMeta(out, 'name', 'twitter:description', description);
  out = setMeta(out, 'name', 'twitter:image', image);
  out = setMeta(out, 'name', 'twitter:image:alt', title);
  if (!usesFallback) {
    // The size/type tags describe HawKar's own image; drop them for an event photo of unknown size.
    out = out.replace(/\s*<meta property="og:image:(?:width|height|type)"[^>]*>/g, '');
  }
  return out;
}

function toKhmerDigits(s) {
  return String(s).replace(/\d/g, d => KHMER_DIGITS[+d]);
}

function khmerDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
  if (!m) return iso || '';
  return `${toKhmerDigits(String(+m[3]))} ${KHMER_MONTHS[+m[2] - 1] || ''} ${toKhmerDigits(m[1])}`;
}

function setMeta(html, attr, key, value) {
  const re = new RegExp(`<meta ${attr}="${key.replace(/[.:]/g, '\\$&')}" content="[^"]*">`);
  const tag = `<meta ${attr}="${key}" content="${esc(value)}">`;
  return re.test(html) ? html.replace(re, () => tag) : html.replace('</head>', `  ${tag}\n</head>`);
}

function replaceTag(html, re, tag) {
  return html.replace(re, () => tag);
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// ---------------------------------------------------------------- Firestore REST

async function getDocument(path) {
  const res = await fetch(`${FIRESTORE}/${path}`, { headers: { accept: 'application/json' } });
  if (!res.ok) return null;
  const doc = await res.json();
  return doc && doc.fields ? decodeFields(doc.fields) : null;
}

function decodeFields(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) out[k] = decodeValue(v);
  return out;
}

function decodeValue(v) {
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('mapValue' in v) return decodeFields(v.mapValue.fields || {});
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decodeValue);
  return null;
}
