**Borealis web**

Web stranica obrta Borealis: https://borealis.hr

Statična stranica u čistom HTML-u, CSS-u i JavaScriptu, bez koraka izgradnje. Hrvatska i engleska verzija, svijetla i tamna tema, kontakt forma koja šalje upit e-poštom.

**Struktura**

| Putanja | Sadržaj |
| --- | --- |
| `index.html` | Početna stranica na hrvatskom |
| `en/index.html` | Početna stranica na engleskom |
| `privatnost/index.html` | Zaštita privatnosti na hrvatskom |
| `en/privacy/index.html` | Zaštita privatnosti na engleskom |
| `tokens.css`, `components.css` | Borealis dizajn sustav (boje, tipografija, komponente `bl-*`) |
| `site.css` | Raspored i stilovi ove stranice |
| `main.js` | Tema, mobilni izbornik, izbornik jezika, kontakt forma |
| `functions/index.js` | Odabir jezika na početnoj adresi |
| `functions/api/contact.js` | Slanje upita s kontakt forme |
| `_routes.json` | Određuje da se funkcije pokreću samo za `/` i `/api/*` |
| `assets/` | Logotipi i ikone |

**Lokalni pregled**

```sh
python3 -m http.server 8765
```

Stranica je tada na http://127.0.0.1:8765/. Funkcije iz mape `functions/` lokalno se ne izvršavaju, pa odabir jezika prema državi i slanje forme ne rade; forma se tada vraća na otvaranje programa za e-poštu.

Za lokalni rad s funkcijama može se koristiti `npx wrangler pages dev .`.

**Objava**

Stranica je na Cloudflare Pagesu, projekt `borealis-web`. Bez naredbe za izgradnju, izlazna mapa je korijen repozitorija.

- Svaki push na granu `main` objavljuje se na `borealis.hr` i `www.borealis.hr`.
- Svaka druga grana dobiva pretpregled na `https://<ime-grane>.borealis-web.pages.dev`.

**Jezici**

Hrvatska verzija je na `/`, engleska na `/en/`. Kad se mijenja tekst, treba ga promijeniti u obje verzije.

Funkcija `functions/index.js` odlučuje koju verziju dobiva posjetitelj početne adrese, ovim redom:

1. Odabir iz izbornika jezika (kolačić `bl-lang`, traje godinu dana).
2. Tražilice i pregledi poveznica uvijek dobivaju hrvatsku verziju.
3. Posjetitelj iz Hrvatske, BiH, Srbije ili Crne Gore, ili s preglednikom na hrvatskom, bosanskom ili srpskom, dobiva hrvatsku.
4. Svi ostali se preusmjeravaju na `/en/`.

Državu posjetitelja daje Cloudflare (`request.cf.country`). Popis država je u konstanti `HR_COUNTRIES`.

**Kontakt forma**

Forma šalje podatke na `/api/contact`. Funkcija provjerava porijeklo zahtjeva i polja, odbacuje botove preko skrivenog polja i šalje poruku preko Brevo API-ja na `info@borealis.hr`, s adresom posjetitelja u polju Reply-To.

Brevo API ključ nije u repozitoriju. Sprema se kao tajna varijabla `BREVO_API_KEY` u Cloudflare Pagesu (Settings > Variables and Secrets). Promjena varijable vrijedi tek od sljedeće objave.

Formu od botova štiti Cloudflare Turnstile. Javni ključ (site key) je u atributu `data-turnstile` na formi u obje jezične verzije; tajni ključ je varijabla `TURNSTILE_SECRET_KEY` u Cloudflare Pagesu. Bez javnog ključa provjera se ne prikazuje, a bez tajnog je funkcija ne zahtijeva.

Vrijednosti polja "Područje" su na hrvatskom u obje jezične verzije jer ih funkcija provjerava prema popisu `PODRUCJA`.

**Privatnost**

Stranica ne postavlja kolačiće za analitiku ni praćenje. U pregledniku se sprema samo odabir jezika (kolačić `bl-lang`) i teme (`bl-theme` u lokalnoj pohrani). Kontakt forma učitava Cloudflare Turnstile. Posjećenost se mjeri uslugom Cloudflare Web Analytics, koja ne koristi kolačiće; skriptu ubacuje Cloudflare, nije u ovom repozitoriju.

Ako se doda bilo što što sprema podatke ili učitava sadržaj trećih strana, treba ažurirati obje stranice o zaštiti privatnosti.

**Pravila sadržaja**

- U biografiji se ne navode klijenti bez njihova dopuštenja.
- U podnožju je MBO obrta; OIB se ne objavljuje.
