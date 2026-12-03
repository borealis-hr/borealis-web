/* Kontakt forma: prima upit i šalje ga preko Brevo API-ja na info@borealis.hr.
   Ključ je u Cloudflare Pages varijabli BREVO_API_KEY (Settings > Variables and Secrets), nikad u kodu.
   Ako postoji varijabla TURNSTILE_SECRET_KEY, prije slanja se provjerava Cloudflare Turnstile token. */

const TO = { email: 'info@borealis.hr', name: 'Borealis' };
const FROM = { email: 'info@borealis.hr', name: 'Borealis web' };
const PODRUCJA = ['Web razvoj', 'Poslovni sustav', 'AI integracija', 'Savjetovanje'];
const ALLOWED_HOSTS = ['borealis.hr', 'www.borealis.hr'];

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

function clean(value, max) {
  return String(value == null ? '' : value).replace(/\r/g, '').trim().slice(0, max);
}

function allowedOrigin(request) {
  const origin = request.headers.get('origin');
  if (!origin) return false;
  try {
    const host = new URL(origin).hostname;
    return ALLOWED_HOSTS.includes(host) || host.endsWith('.borealis-web.pages.dev') || host === 'borealis-web.pages.dev';
  } catch (e) {
    return false;
  }
}

async function turnstileOk(token, request, env) {
  if (!token) return false;
  const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) body.set('remoteip', ip);
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: body });
    return (await res.json()).success === true;
  } catch (e) {
    return false;
  }
}

export async function onRequestPost({ request, env }) {
  if (!allowedOrigin(request)) return json({ ok: false, error: 'origin' }, 403);
  if (!env.BREVO_API_KEY) return json({ ok: false, error: 'config' }, 503);

  let data;
  try {
    data = await request.json();
  } catch (e) {
    return json({ ok: false, error: 'format' }, 400);
  }

  /* Zamka za botove: skriveno polje koje čovjek ne ispunjava. Botu vraćamo uspjeh. */
  if (clean(data.web, 200)) return json({ ok: true }, 200);

  const ime = clean(data.ime, 120).replace(/\n/g, ' ');
  const email = clean(data.email, 200);
  const poruka = clean(data.poruka, 5000);
  const podrucje = PODRUCJA.includes(data.podrucje) ? data.podrucje : 'Upit';

  if (ime.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !poruka) {
    return json({ ok: false, error: 'validation' }, 400);
  }

  if (env.TURNSTILE_SECRET_KEY && !(await turnstileOk(clean(data.token, 4096), request, env))) {
    return json({ ok: false, error: 'captcha' }, 403);
  }

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: FROM,
      to: [TO],
      replyTo: { email: email, name: ime },
      subject: 'Upit s weba: ' + podrucje,
      textContent: poruka + '\n\n' + ime + '\n' + email + '\nPodručje: ' + podrucje + '\nJezik stranice: ' + (data.jezik === 'en' ? 'engleski' : 'hrvatski')
    })
  });

  if (!res.ok) {
    console.log('Brevo', res.status, (await res.text()).slice(0, 300));
    return json({ ok: false, error: 'send' }, 502);
  }
  return json({ ok: true }, 200);
}

export function onRequest() {
  return json({ ok: false, error: 'method' }, 405);
}
