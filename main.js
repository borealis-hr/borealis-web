(function () {
  /* Tema */
  var root = document.documentElement;
  var themeBtn = document.getElementById('theme');
  var themeMeta = document.querySelector('meta[name=theme-color]');
  function syncTheme() {
    var dark = root.getAttribute('data-theme') === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
    themeMeta.setAttribute('content', dark ? '#0B1720' : '#F4F8FA');
  }
  themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('bl-theme', next); } catch (e) {}
    syncTheme();
  });
  syncTheme();

  /* Jezik: tekstovi skripte i pamćenje odabira (kolačić čita functions/index.js) */
  var en = root.lang === 'en';
  var T = en ? {
    subject: 'Enquiry: ',
    verify: 'Please complete the verification above the button first.',
    fallback: 'Sending from this page did not work just now. The message is ready in your email program, please send it from there.',
    sending: 'Sending your message...',
    sent: 'Thank you, your message has been sent. We will get back to you within two business days.'
  } : {
    subject: 'Upit: ',
    verify: 'Najprije dovršite provjeru iznad gumba.',
    fallback: 'Slanje s ove stranice trenutačno nije uspjelo. Poruka je pripremljena u vašem programu za e-poštu, pošaljite je odande.',
    sending: 'Šaljemo poruku...',
    sent: 'Hvala, poruka je poslana. Javit ćemo se u roku od dva radna dana.'
  };
  Array.prototype.forEach.call(document.querySelectorAll('.lang a'), function (a) {
    a.addEventListener('click', function () {
      document.cookie = 'bl-lang=' + a.getAttribute('data-lang') + ';path=/;max-age=31536000;SameSite=Lax';
    });
  });

  /* Mobilni izbornik */
  var menuBtn = document.getElementById('menu');
  var nav = document.getElementById('nav');
  var mq = matchMedia('(max-width: 899px)');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    nav.setAttribute('data-closed', String(!open && mq.matches));
  }
  menuBtn.addEventListener('click', function () { setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a') && mq.matches) setMenu(false); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') { setMenu(false); menuBtn.focus(); }
  });
  (mq.addEventListener ? mq.addEventListener.bind(mq, 'change') : mq.addListener.bind(mq))(function () { setMenu(false); });
  setMenu(false);

  /* Aktivna stavka navigacije */
  var links = Array.prototype.slice.call(nav.querySelectorAll('a[href^="#"]:not(.bl-button)'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          if (a.getAttribute('href') === '#' + en.target.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    links.forEach(function (a) { var s = document.querySelector(a.getAttribute('href')); if (s) io.observe(s); });
  }

  /* Kontakt: provjera i slanje preko /api/contact; ako slanje ne uspije, priprema se e-poruka */
  var form = document.getElementById('contact-form');
  if (!form) return;

  /* Cloudflare Turnstile: učitava se tek kad posjetitelj dođe do forme; bez ključa u data-turnstile je isključen */
  var siteKey = form.dataset.turnstile, widget = null, token = '', tsRequested = false;
  function renderTurnstile() {
    if (!window.turnstile) return;
    if (widget !== null) { window.turnstile.remove(widget); token = ''; }
    widget = window.turnstile.render('#turnstile', {
      sitekey: siteKey, language: en ? 'en' : 'hr', size: 'flexible',
      theme: root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light',
      callback: function (t) { token = t; },
      'expired-callback': function () { token = ''; },
      'error-callback': function () { token = ''; }
    });
  }
  function loadTurnstile() {
    if (!siteKey || tsRequested) return;
    tsRequested = true;
    window.blTurnstileReady = renderTurnstile;
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=blTurnstileReady';
    s.async = true;
    document.head.appendChild(s);
  }
  if (siteKey) {
    form.addEventListener('focusin', loadTurnstile);
    if ('IntersectionObserver' in window) {
      var tio = new IntersectionObserver(function (entries) { if (entries[0].isIntersecting) { loadTurnstile(); tio.disconnect(); } }, { rootMargin: '200px' });
      tio.observe(form);
    } else loadTurnstile();
    themeBtn.addEventListener('click', function () { if (widget !== null) renderTurnstile(); });
  }
  var status = document.getElementById('form-status');
  function check(id, valid) {
    document.getElementById(id).setAttribute('aria-invalid', String(!valid));
    document.getElementById(id + '-error').hidden = valid;
    return valid;
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var ime = form.ime.value.trim(), email = form.email.value.trim(), poruka = form.poruka.value.trim();
    var ok = [check('ime', ime.length > 1), check('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)), check('poruka', poruka.length > 0)];
    var bad = ['ime', 'email', 'poruka'][ok.indexOf(false)];
    if (bad) { document.getElementById(bad).focus(); status.textContent = ''; status.className = 'span-2'; return; }
    var podrucje = (form.querySelector('input[name=podrucje]:checked') || {}).value || '';
    var button = form.querySelector('button[type=submit]');
    function show(kind, text) { status.className = 'span-2 bl-alert bl-' + kind; status.textContent = text; }
    function viaMail() {
      window.location.href = 'mailto:' + form.dataset.mailto +
        '?subject=' + encodeURIComponent(T.subject + podrucje) +
        '&body=' + encodeURIComponent(poruka + '\n\n' + ime + '\n' + email);
      show('warning', T.fallback);
    }
    /* Ako se provjera učitala, čekamo token; ako je blokirana, poslužitelj odbija pa vrijedi rezerva preko e-pošte */
    if (siteKey && window.turnstile && widget !== null && !token) { show('warning', T.verify); return; }
    button.disabled = true;
    show('info', T.sending);
    fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ime: ime, email: email, podrucje: podrucje, poruka: poruka, jezik: en ? 'en' : 'hr', token: token, web: form.web.value })
    }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      show('success', T.sent);
    }).catch(viaMail).then(function () {
      button.disabled = false;
      if (widget !== null && window.turnstile) { token = ''; window.turnstile.reset(widget); }
    });
  });
})();
