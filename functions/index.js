/* Početna stranica: odabir jezika. Radi samo za "/" (vidi _routes.json).
   Redoslijed: 1) posjetiteljev odabir iz kolačića bl-lang, 2) tražilice i pregledi poveznica dobivaju hrvatsku,
   3) država prema Cloudflareu ili jezik preglednika. Sve ostalo ide na /en/. */

const HR_COUNTRIES = ['HR', 'BA', 'RS', 'ME'];
const HR_LANGUAGES = /(^|,)\s*(hr|bs|sr|sh)\b/i;
const BOTS = /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse|pagespeed/i;

export function pickLanguage(request) {
  const cookie = /(?:^|;\s*)bl-lang=(hr|en)\b/.exec(request.headers.get('cookie') || '');
  if (cookie) return cookie[1];
  if (BOTS.test(request.headers.get('user-agent') || '')) return 'hr';
  const country = request.cf && request.cf.country;
  if (HR_COUNTRIES.includes(country)) return 'hr';
  if (HR_LANGUAGES.test(request.headers.get('accept-language') || '')) return 'hr';
  return country || request.headers.get('accept-language') ? 'en' : 'hr';
}

export async function onRequestGet({ request, next }) {
  if (pickLanguage(request) !== 'en') return next();
  const url = new URL(request.url);
  return new Response(null, {
    status: 302,
    headers: { location: '/en/' + url.search, 'cache-control': 'no-store', vary: 'cookie, accept-language' }
  });
}
