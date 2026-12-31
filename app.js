{
const B = window.BOOT, $ = id => document.getElementById(id), K = B.keywords;
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c.filter(x => x != null)); return e; };
const svg = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', d); s.append(p); return s; };
const next = 'M9 6l6 6-6 6';
function store2(k, v) { try { return v === undefined ? sessionStorage.getItem(k) : sessionStorage.setItem(k, v); } catch { return null; } }
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const S = B.sources || {}, qs = new URLSearchParams(location.search), tag = qs.get('s') || qs.get('utm_source');
if (!window.API) B.source = S[tag] || store2('src') || (() => { let h = ''; try { h = new URL(document.referrer).hostname; } catch {} if (!h || h === location.hostname) return 'Direct'; for (const [re, n] of [[/instagram/, 'Instagram'], [/tiktok/, 'TikTok'], [/youtu/, 'YouTube'], [/pin(terest|\.it)/, 'Pinterest'], [/facebook|fb\./, 'Facebook'], [/google|bing|duckduck/, 'Search']]) if (re.test(h)) return n; return 'Other sites'; })();
if (!window.API) store2('src', B.source);
const uid = () => crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2);
// B.api is the address of the website helper (supabase/functions/site/index.ts). It keeps visits, answers and emails.
const send_ = (p, b, o) => fetch(B.api, { method: 'POST', body: JSON.stringify({ p, b }), ...o });                 // sent as plain text on purpose, so browsers do not ask first
// Bookings go straight to Cal.com, which makes the Google Meet call and sends the emails.
const cal = (p, v, o) => fetch('https://api.cal.com/v2/' + p, { ...o, headers: { 'cal-api-version': v, ...(o && { 'content-type': 'application/json' }) } }).then(async r => ({ code: r.status, ...await r.json().catch(() => ({})) }));
const CAL = {
  async slots() {
    const now = Date.now(), off = ask('off', {}, 4000).catch(() => ({})), r = await cal(`slots?eventTypeId=${B.cal}&start=${new Date(now).toISOString()}&end=${new Date(now + 31 * 864e5).toISOString()}`, '2024-09-04');
    const no = new Set((await off).off || []);                              // days off chosen in My Office
    return r.status === 'success' ? { ok: true, slots: Object.values(r.data).flat().map(x => Date.parse(x.start)).filter(t => !no.has(new Date(t + 36e5).toISOString().slice(0, 10))).sort((a, b) => a - b) } : { ok: false };
  },
  async book({ slot }) {
    const t = v => String(v || '').trim(), r = await cal('bookings', '2024-08-13', { method: 'POST', body: JSON.stringify({ eventTypeId: B.cal, start: new Date(slot).toISOString(), attendee: { name: t(A.name), email: t(A.email), timeZone: tz, language: 'en' },
      bookingFieldsResponses: { 'phone-number': t(A.phone), business: t(A.business), place: A.place === 'Nigeria' ? 'Nigeria' : 'Outside Nigeria', need: A.need, source: B.source }, ...(lead && { metadata: { lead } }) }) });
    if (r.status === 'success') return { ok: true, meet: [r.data.location, r.data.meetingUrl].find(x => /^https:\/\/meet\.google\.com\//.test(x)) };
    const why = JSON.stringify(r.error || ''); return { ok: false, error: r.code === 409 || /already|not available|no.?available|out of bounds|conflict/i.test(why) ? 'taken' : /email/i.test(why) ? 'email' : '' };
  },
};
const ask = async (p, b = {}, wait = 12000) => { const c = new AbortController(), t = setTimeout(() => c.abort(), wait); try { const j = await (await send_(p, b, { signal: c.signal })).json().catch(() => ({ error: '' })); return { ok: !('error' in j), ...j }; } finally { clearTimeout(t); } };
const api = window.API || (async (p, b) => CAL[p] ? CAL[p](b || {}) : ask(p, b));

// ---------- counting visits: a random number, no names, no cookies
let visitor = store('v'); if (!visitor) store('v', visitor = uid());
const session = uid(), t0 = Date.now();
let queue = [], qT;
const flush = () => { clearTimeout(qT); qT = 0; if (!queue.length || !B.api) return; const list = queue; queue = []; send_('e', { visitor, session, source: B.source, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, list }, { keepalive: true }).catch(() => {}); };
const track = (type, target, value) => {                                   // saved up and sent together, so the page stays quick
  if (window.API || (navigator.webdriver && !window.COUNT)) return; queue.push({ type, target, value, ts: Date.now() }); qT ||= setTimeout(flush, type === 'view' ? 1500 : 6000);
};
let deep = 0;
const depth = () => { if ($('home').hidden) return; const h = document.documentElement, d = Math.min(100, Math.floor((scrollY + innerHeight + 4) / h.scrollHeight * 4) * 25); while (deep < d) track('scroll', '', deep += 25); };
addEventListener('scroll', depth, { passive: true });
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') track('leave', '', Math.min(3600, Math.round((Date.now() - t0) / 1000))), flush(); });
addEventListener('pagehide', flush);

// ---------- motion
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sky = document.body.appendChild(el('div', { id: 'sky', ariaHidden: 'true' }));
function beans(from, n = 16) {                                            // coffee beans fly out of whatever was tapped
  if (calm || !from?.animate) return; const r = from.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  for (let i = 0; i < n; i++) {
    const b = sky.appendChild(el('i', { className: 'bean' })), a = Math.random() * 6.3, d = 60 + Math.random() * 130, dx = Math.cos(a) * d, dy = Math.sin(a) * d - 70, s = .7 + Math.random() * .7, k = (Math.random() - .5) * 900;
    b.animate([{ transform: `translate(${x}px,${y}px) scale(0)`, opacity: 1 }, { transform: `translate(${x + dx}px,${y + dy}px) scale(${s}) rotate(${k / 2}deg)`, opacity: 1, offset: .4, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: `translate(${x + dx * 1.4}px,${y + dy + 330}px) scale(${s}) rotate(${k}deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => b.remove();
  }
}
function shake(e) { e.classList.remove('shake'); e.offsetWidth; e.classList.add('shake'); }
const SOFT = '.btn,.pill,.opt,.round,.card,.times button,.grid button,#kform button,#social a';
addEventListener('pointerdown', e => {                                    // light spreads under the finger, the way iOS buttons answer a touch
  const b = e.target.closest?.(SOFT); if (!b || b.disabled || calm || !b.animate) return;
  const r = b.getBoundingClientRect();
  if (!b.matches('#social a')) { const g = b.appendChild(el('i', { className: 'glow', style: `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px` })); g.animate([{ transform: 'scale(.2)', opacity: 1 }, { transform: `scale(${Math.max(1, r.width / 130)})`, opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = () => g.remove(); }
}, { passive: true });
let lines = ['Hey bestie!', 'You found me', 'Happy you came', 'Now go tap something'], li = 0, hiT;
function hi() { $('hi').textContent = lines[li++ % lines.length]; $('hi').classList.add('on'); clearTimeout(hiT); hiT = setTimeout(() => $('hi').classList.remove('on'), 2200); }
$('me').onclick = () => { hi(); beans($('me'), 14); track('click', 'My photo'); };
function enter() {                                                         // cards spring in one after another, the lower ones as you reach them
  const all = [...document.querySelectorAll('header h1,header p,#social a,#home .pill,.word,#home .card')]; all.forEach((e, i) => e.style.setProperty('--i', Math.min(i, 9)));
  if (calm || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); x.target.style.setProperty('--i', 0); x.target.classList.remove('wait'); setTimeout(() => x.target.classList.add('still'), 1000); } }), { rootMargin: '0px 0px -30px' });
  for (const e of all) if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('wait'); io.observe(e); }
}
(function type() {                                                         // the box types its own examples until someone uses it
  const box = $('kword'), words = Object.keys(K).map(w => w.toUpperCase()); let w = 0, n = 0, d = 1; if (calm) return;
  const t = setInterval(() => { if (document.activeElement === box || box.value) { clearInterval(t); box.placeholder = 'Your keyword'; return; } n += d; if (n > words[w].length + 6) { d = -1; n = words[w].length; } if (n < 0) { d = 1; n = 0; w = (w + 1) % words.length; } box.placeholder = 'Type ' + words[w].slice(0, n); }, 150);
})();

// ---------- open YouTube in its app, or in the browser when there is no app
function youtube(e, id) {
  const ua = navigator.userAgent, web = 'https://www.youtube.com/watch?v=' + id;
  if (window.API) return;
  if (/Android/i.test(ua) && /musical_ly|Bytedance|TikTok|trill/i.test(ua)) {   // TikTok shows an error page for app links, so try quietly, then use the browser
    e.preventDefault(); const f = document.body.appendChild(el('iframe', { hidden: true, src: 'vnd.youtube:' + id })); setTimeout(() => { f.remove(); if (!document.hidden) location.href = web; }, 1000);
  } else if (/Android/i.test(ua)) { e.preventDefault(); location.href = `intent://www.youtube.com/watch?v=${id}#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=${encodeURIComponent(web)};end`; }
  else if (/iPhone|iPad/i.test(ua)) { e.preventDefault(); const t = setTimeout(() => { if (!document.hidden) location.href = web; }, 1200); addEventListener('pagehide', () => clearTimeout(t), { once: true }); location.href = 'youtube://www.youtube.com/watch?v=' + id; }
}

// ---------- link in bio
const ICON = {
  Instagram: ['https://www.instagram.com/thegloriarichardd', 'M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.300.1 1.600.1 4.800s0 3.600-.1 4.800c-.1 3.200-1.700 4.800-4.900 4.900-1.300.1-1.600.1-4.800.1s-3.600 0-4.800-.1c-3.300-.1-4.800-1.700-4.900-4.900C2.200 15.600 2.200 15.200 2.200 12s0-3.600.1-4.800C2.400 3.900 4 2.400 7.200 2.300 8.400 2.200 8.800 2.200 12 2.200zm0 4.700a5.100 5.100 0 1 0 0 10.200 5.100 5.100 0 0 0 0-10.200zm0 8.400a3.300 3.300 0 1 1 0-6.600 3.300 3.300 0 0 1 0 6.600zm5.300-9.800a1.200 1.200 0 1 0 0 2.400 1.200 1.200 0 0 0 0-2.400z'],
  TikTok: ['https://www.tiktok.com/@thegloriarichard', 'M16.500 2h-3.400v13.400a2.900 2.900 0 1 1-2.900-2.900c.3 0 .6 0 .9.1V9.100a6.400 6.400 0 1 0 5.400 6.300V8.700a7.900 7.900 0 0 0 4.500 1.400V6.700a4.600 4.600 0 0 1-4.500-4.700z'],
  YouTube: ['https://www.youtube.com/@thegloriarichard', 'M22.500 6.900a2.800 2.800 0 0 0-2-2C18.800 4.500 12 4.500 12 4.500s-6.800 0-8.500.4a2.800 2.800 0 0 0-2 2C1.100 8.600 1.100 12 1.100 12s0 3.400.4 5.100a2.800 2.800 0 0 0 2 2c1.700.4 8.500.4 8.500.4s6.800 0 8.500-.4a2.800 2.800 0 0 0 2-2c.4-1.700.4-5.100.4-5.100s0-3.400-.4-5.100zM9.800 15.200V8.800l5.700 3.200z'],
  Pinterest: ['https://www.pinterest.com/heyisgloria/', 'M12 1.800A10.200 10.200 0 0 0 8.300 21.500c-.1-.8-.2-2.100 0-3l1.200-5s-.3-.6-.3-1.500c0-1.400.8-2.500 1.900-2.500.9 0 1.300.7 1.300 1.500 0 .9-.6 2.200-.9 3.400-.2 1 .5 1.900 1.500 1.900 1.800 0 3.200-1.900 3.200-4.700 0-2.500-1.800-4.200-4.300-4.200-2.900 0-4.700 2.200-4.700 4.500 0 .9.3 1.800.8 2.400v.3l-.3 1.200c0 .2-.2.3-.4.2-1.300-.6-2.100-2.500-2.100-4 0-3.300 2.400-6.300 6.900-6.300 3.600 0 6.400 2.600 6.400 6 0 3.600-2.300 6.500-5.400 6.500-1.100 0-2.100-.5-2.400-1.200l-.7 2.500c-.2.900-.9 2.100-1.300 2.800A10.200 10.200 0 1 0 12 1.800z'],
  Email: ['mailto:heyisgloria@gmail.com', 'M3.500 5h17A1.500 1.500 0 0 1 22 6.500v.4l-10 6-10-6v-.4A1.500 1.500 0 0 1 3.500 5zM2 9v8.500A1.500 1.500 0 0 0 3.500 19h17a1.500 1.500 0 0 0 1.500-1.500V9l-10 6z'],
};
for (const [n, [href, d]] of Object.entries(ICON)) { const a = el('a', { href, ariaLabel: n, onclick: () => track('click', n) }, svg(d)); if (n !== 'Email') { a.target = '_blank'; a.rel = 'noopener'; } $('social').append(a); }
function newest(v) {
  $('video').hidden = false; $('vtitle').textContent = v.title; $('vthumb').src = v.thumb || `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  $('video').href = 'https://www.youtube.com/watch?v=' + v.id; $('video').onclick = e => { track('click', 'Latest video'); youtube(e, v.id); };
}
if (B.video) newest(B.video);
if (B.api && !window.API) api('video').then(v => { if (v.id && v.id !== B.video?.id) newest(v); }).catch(() => {});
$('course').href = K.ads.url; $('course').onclick = () => track('click', 'Ad Academy');
$('collab').onclick = () => {                                            // some apps block email links, so the address is copied too
  track('click', 'Collab with me'); const m = 'heyisgloria@gmail.com';
  navigator.clipboard?.writeText(m).then(() => $('csub').textContent = m + ' (copied)', () => $('csub').textContent = m);
};
// Android: open WhatsApp itself. TikTok blocks app links, and iPhones open WhatsApp from the normal link.
$('camera').onclick = e => {
  track('click', 'Camera waitlist'); const ua = navigator.userAgent, web = $('camera').href;
  if (/Android/i.test(ua) && !/musical_ly|Bytedance|TikTok|trill/i.test(ua)) { e.preventDefault(); location.href = `intent://${web.replace('https://', '')}#Intent;scheme=https;package=com.whatsapp;S.browser_fallback_url=${encodeURIComponent(web)};end`; }
};
$('work').onclick = e => { e.preventDefault(); track('click', 'Work with me'); show('book', true); };
$('share').onclick = async () => {
  track('click', 'Share'); const url = location.origin + '/';
  try { if (navigator.share) return await navigator.share({ title: 'Gloria Richard', url }); await navigator.clipboard.writeText(url); $('share').replaceChildren(svg('M5 12.5l4.500 4.500L19 7.500')); setTimeout(() => $('share').replaceChildren(svg('M12 15V4M8 7.500 12 3.500l4 4M6 11v8.500h12V11')), 1800); } catch {}
};
function open(w) {
  const k = K[w], out = $('kout'); $('kall').hidden = false; $('kall').textContent = 'See everything'; $('kall').setAttribute('aria-expanded', 'false');
  const act = (label, p) => el(p.href ? 'a' : 'button', { className: 'btn', textContent: label, ...p });
  let b = null, more = null;
  if (k.type === 'book') b = act('Tell me about your business', { type: 'button', onclick: () => { track('click', 'Work with me'); show('book', true); } });
  if (k.type === 'link') b = act(k.button, { href: k.url, onclick: () => track('click', w === 'ads' ? 'Ad Academy' : k.title) });
  if (k.type === 'freebie') {
    if (k.file) b = act('Open my freebie', { type: 'button', onclick: () => { track('click', k.title); reader(w, true); } });
    else if (k.url) b = act('Open my freebie', { href: k.url, onclick: () => track('click', k.title) });
    const nm = el('input', { id: 'subname', placeholder: 'First name', autocomplete: 'given-name', maxLength: 40, ariaLabel: 'First name' }), inp = el('input', { type: 'email', id: 'subemail', placeholder: 'Your email', autocomplete: 'email', ariaLabel: 'Your email' }), msg = el('p', { textContent: k.file || k.url ? 'Want the next one too? Leave your name and email.' : 'This one is almost ready. Leave your name and email and I\'ll send it to you.' });
    const f = el('form', { noValidate: true, onsubmit: async e => { e.preventDefault(); const r = await api('subscribe', { name: nm.value, email: inp.value, keyword: w, source: B.source }).catch(() => ({})); if (r.ok) { track('click', 'Joined email list'); f.remove(); msg.textContent = "You're in. Thank you!"; } else msg.textContent = r.error || 'That did not work. Please try again.'; } }, nm, inp, el('button', { className: 'btn', textContent: 'Send' }));
    more = el('div', { className: 'more' }, msg, f);
  }
  out.replaceChildren(el('div', { className: 'res' }, el('h3', { textContent: k.title }), el('p', { textContent: k.text }), b, more));
  setTimeout(() => beans(out.querySelector('h3'), 18), 120);
}
$('kform').onsubmit = e => {
  e.preventDefault(); const raw = $('kword').value.toLowerCase().replace(/[^a-z0-9]/g, ''); if (!raw) return $('kword').focus();
  const w = K[raw] ? raw : Object.keys(K).find(k => raw.startsWith(k)); track('keyword', w ? w.toUpperCase() : 'Not found: ' + raw.slice(0, 20));
  if (w) { $('kword').blur(); open(w); } else shake($('kform')), $('kout').replaceChildren(el('div', { className: 'res' }, el('h3', { textContent: "I don't have that one" }), el('p', { textContent: 'Check the spelling, or see everything below.' })));
};
$('kall').onclick = () => {
  if ($('kall').getAttribute('aria-expanded') === 'true') { $('kout').replaceChildren(); $('kall').textContent = "I don't have a keyword"; return $('kall').setAttribute('aria-expanded', 'false'); }
  track('click', 'See everything'); $('kall').setAttribute('aria-expanded', 'true'); $('kall').textContent = 'Close';
  $('kout').replaceChildren(el('ul', { className: 'list' }, ...Object.entries(K).map(([w, k], i) => el('li', { style: '--i:' + i }, el('button', { type: 'button', onclick: () => { track('keyword', w.toUpperCase()); open(w); } }, k.title, svg(next))))));
};

// ---------- booking
const A = (() => { try { return JSON.parse(sessionStorage.getItem('a')) || {}; } catch { return {}; } })();
const save = () => { try { sessionStorage.setItem('a', JSON.stringify(A)); } catch {} };
const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Lagos';
// The phone's clock decides the price: Lagos time sees Naira, everyone else sees dollars with about how much that is in their own money.
const home = tz === 'Africa/Lagos'; A.place = home ? 'Nigeria' : 'International'; const cost = B.prices[A.place];
const coin = home ? null : Object.keys(B.money).find(c => B.money[c].split(';').some(g => { const i = g.indexOf('/'); return g.slice(i + 1).split(',').some(z => g.slice(0, i + 1) + z === tz); }));
let rate = 0; const rates = () => { if (!coin || rate) return; fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json').then(r => r.json()).then(j => { rate = +j.usd[coin.toLowerCase()] || 0; }).catch(() => {}); };
const about = v => { if (!rate) return ''; const n = v.replace(/\D/g, '') * rate, u = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 1); return ` (about ${new Intl.NumberFormat('en-US', { style: 'currency', currency: coin, maximumFractionDigits: 0 }).format(Math.round(n / u) * u)})`; };
let step = 0, lead = null;
const STEPS = ['Contact details', 'Business', 'Need', 'Price', 'Sure', 'Pick a time', 'Booked'];
const head = (t, p) => [el('h2', { textContent: t, tabIndex: -1 }), p ? el('p', { textContent: p }) : null];
const go = (t = 'Continue') => el('button', { className: 'btn go', textContent: t });
const field = (id, label, p) => el('label', { htmlFor: id, textContent: label }, el('input', { id, name: id, value: A[id] || '', oninput: e => { A[id] = e.target.value; save(); }, ...p }));
const opts = (list, pick) => el('div', { className: 'opts' }, ...list.map((o, i) => el('button', { type: 'button', className: 'opt', style: '--i:' + i, onclick: e => {
  const b = e.currentTarget, box = b.parentNode; if (box.dataset.done) return; box.dataset.done = 1; b.classList.add('picked'); b.lastChild.replaceWith(svg('M5 12.500l4.500 4.500L19 7.500')); setTimeout(() => pick(o), calm ? 0 : 260);
} }, o, svg(next))));
const warn = t => { let e = $('err'); if (!e) $('q').append(e = el('p', { id: 'err', className: 'err' })); e.setAttribute('role', 'alert'); e.textContent = t; shake(e); };
const soon = () => [...head('Booking opens very soon', 'For now, send me an email and tell me about your business.'), el('a', { className: 'btn go', textContent: 'Email me', href: 'mailto:heyisgloria@gmail.com?subject=Working%20with%20Gloria', onclick: () => track('click', 'Email') })];
const line = (t, v, s) => el('p', { className: 'price' }, t ? el('small', { className: 'for', textContent: t }) : '', v, el('small', { textContent: (s || '') + about(v) }));
const swap = (...v) => { $('q').replaceChildren(...v.flat().filter(Boolean)); $('q').className = ''; $('q').offsetWidth; $('q').className = 'fwd'; scrollTo(0, 0); $('q').querySelector('h2')?.focus({ preventScroll: true }); };
// Too high for done-for-you: show the version they can carry out themselves.
const offer = () => { track('step', 'Strategy offer'); swap(head("There's another way", 'You can still have my help for a lot less.'), el('div', { className: 'note' }, el('b', { textContent: 'Done-for-you' }), 'I plan, write, edit and post everything for you, every month.'),
  el('div', { className: 'note' }, el('b', { textContent: 'Content strategy' }), 'I do the research and build your whole plan: who to talk to, what to post, your hooks, and how to turn views into customers. Then you make the content yourself, with my plan in your hands.'),
  line('Content strategy starts at', cost.strategy), opts(['Yes, I want the strategy', 'No, thank you'], o => { if (o[0] === 'N') return send(false); A.note = `${A.note || ''}. Took the strategy instead of ${A.need === 'Done-for-you content' ? 'done-for-you' : 'both'}`.replace(/^\. /, ''); A.need = 'Content strategy'; save(); to(4); })); };
const tell = () => swap(head('What is it?', "Tell me in your own words. I read every one."), el('textarea', { id: 'note', ariaLabel: 'What is it?', maxLength: 500, value: '', oninput: e => { A.note = e.target.value; save(); } }), el('button', { type: 'button', className: 'btn go', textContent: 'Send', onclick: () => {
  if ((A.note || '').trim().length < 3) return warn('Please write a few words.'); keep(); track('step', 'Something else'); A.need === 'Content strategy' ? send(false) : offer(); } }));
const VIEW = [
  () => !window.API && !B.cal ? soon() : [...head("Let's talk about your content", 'A few quick questions, then you pick a time.'),
    field('name', 'Your name', { autocomplete: 'name', maxLength: 100 }), field('email', 'Email', { type: 'email', autocomplete: 'email', maxLength: 200 }), field('phone', 'WhatsApp number', { type: 'tel', autocomplete: 'tel', placeholder: home ? '+234' : 'With your country code, like +44', maxLength: 40 }),
    el('input', { className: 'hp', id: 'website', name: 'website', tabIndex: -1, autocomplete: 'off', ariaHidden: 'true' }), go(), el('p', { textContent: 'I only use this to talk to you about working together.' })],
  () => [...head('What is your business about?'),
    el('textarea', { id: 'business', ariaLabel: 'What is your business about?', placeholder: 'What you sell, and who you sell it to', maxLength: 1000, value: A.business || '', oninput: e => { A.business = e.target.value; save(); } }),
    el('div', { className: 'note', textContent: "I work with service businesses, coaches, digital creators, and hair or body care brands. I don't take on clothes, shoes or bags." }), go()],
  () => [...head('What do you need the most help with?'), opts(['Done-for-you content', 'Content strategy', "I'm not sure yet"], o => { A.need = o; A.note = ''; to(3); })],
  () => { const strat = A.need === 'Content strategy', both = !strat && A.need !== 'Done-for-you content';
    return [...head(both ? 'My prices start at' : strat ? 'Content strategy starts at' : 'Done-for-you content starts at'), strat || both ? line(both && 'Content strategy', cost.strategy) : null, strat ? null : line(both && 'Done-for-you content', cost.done, ' a month'),
      el('p', { textContent: 'Are you ready to pay for this?' }), opts(["Yes, I'm ready", "It's too high for me", 'Not right now', 'Something else'], o => { if (o[0] === 'Y') return to(4); if (o === 'Something else') return tell(); A.note = o; save(); keep(); track('step', o); o[0] === 'I' && !strat ? offer() : send(false); }),
      el('p', { className: 'tiny', textContent: "Please don't book a call if you can't pay this right now. That way we both save our time." })]; },
  () => [...head('One last check', "I keep my calls for people who are serious, so I don't waste your time and you don't waste mine. If we're a good fit, are you willing to pay for this?"), line(A.need === 'Content strategy' ? 'Content strategy' : A.need === 'Done-for-you content' ? 'Done-for-you content' : 'Starts at', A.need === 'Done-for-you content' ? cost.done : cost.strategy, A.need === 'Done-for-you content' ? ' a month' : ''),
    opts(["Yes, I'm serious", 'No, not yet'], o => { if (o[0] === 'N') { A.note ||= 'Said yes to the price, then no at the last check'; save(); } send(o[0] === 'Y'); })],
  () => times(),
  () => done(),
];
// Saved as soon as they tap Continue, so nobody who leaves halfway is lost.
let saving = Promise.resolve();
const keep = () => { if (window.API || !B.api) return; const b = { ...A, unfinished: true, visitor, tz, source: B.source, website: '' }; saving = saving.then(() => ask('lead', { ...b, id: lead })).then(r => { lead = r.id || lead; }).catch(() => {}); };
async function send(ready) {
  A.ready = ready; document.querySelectorAll('.opt').forEach(b => b.disabled = true);
  await Promise.race([saving, new Promise(r => setTimeout(r, 4000))]);
  const r = await api('lead', { ...A, id: lead, visitor, tz, source: B.source, website: '' }).catch(() => ({}));
  if (!r.ok && /missing|Too many/.test(r.error)) { document.querySelectorAll('.opt').forEach(b => { b.disabled = false; b.classList.remove('picked'); }); delete document.querySelector('.opts')?.dataset.done; return warn(r.error || 'That did not go through. Please check your internet and try again.'); }
  lead = r.id || lead; if (ready)                                         // if saving failed, booking still works: Cal.com carries the answers too
     return to(5);
  track('step', 'Not ready'); $('bar').hidden = true;
  $('q').replaceChildren(...head("That's okay", 'Thank you for being honest with me. You can still start for free, or learn to run your own ads until you are ready.'), el('button', { type: 'button', className: 'btn go', textContent: 'See my freebies', onclick: () => { show('home', true); $('kall').click(); } }), el('a', { className: 'btn go soft', textContent: 'See the Ad Academy', href: K.ads.url, onclick: () => track('click', 'Ad Academy') })); $('q').firstChild.focus();
}
const fmt = (t, o) => new Intl.DateTimeFormat('en-GB', { timeZone: tz, ...o }).format(t);
const clock = t => new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' }).format(t);
let slot = null, meet = null;
async function times(msg) {
  slot = null; $('q').replaceChildren(...head('Pick a time', 'Loading my free times…'));
  const r = await api('slots').catch(() => ({}));
  if (!r.ok) { $('q').replaceChildren(...head('Pick a time', 'I could not load my free times.'), el('button', { type: 'button', className: 'btn go', textContent: 'Try again', onclick: () => times() })); return []; }
  const days = {}; for (const t of r.slots) (days[fmt(t, { year: 'numeric', month: '2-digit', day: '2-digit' })] ??= []).push(t);
  const box = el('div'), ok = el('button', { type: 'button', className: 'btn go', textContent: 'Choose a time', disabled: true, onclick: book });
  // a normal month calendar: free days are white, the rest are faded
  const keys = Object.keys(days), ym = k => k.slice(6) + k.slice(3, 5), months = [...new Set(keys.map(ym))]; let mi = 0, on = keys[0];
  const row = el('div', { className: 'cal' });
  const arrow = (d, label, by) => el('button', { type: 'button', className: 'nav', ariaLabel: label, disabled: !months[mi + by], onclick: () => { mi += by; draw(); } }, svg(d));
  function draw() {
    const y = +months[mi].slice(0, 4), m = +months[mi].slice(4), p2 = n => String(n).padStart(2, '0');
    row.replaceChildren(el('div', { className: 'mon' }, arrow('M15 6l-6 6 6 6', 'Previous month', -1), el('b', { textContent: new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(Date.UTC(y, m - 1)), ariaLive: 'polite' }), arrow('M9 6l6 6-6 6', 'Next month', 1)),
      el('div', { className: 'grid' }, ...['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => el('i', { textContent: d })), ...Array.from({ length: new Date(Date.UTC(y, m - 1)).getUTCDay() }, () => el('span')),
        ...Array.from({ length: new Date(Date.UTC(y, m, 0)).getUTCDate() }, (_, i) => { const k = `${p2(i + 1)}/${p2(m)}/${y}`, ts = days[k]; return ts ? el('button', { type: 'button', ariaPressed: String(k === on), ariaLabel: fmt(ts[0], { weekday: 'long', day: 'numeric', month: 'long' }), textContent: i + 1, onclick: () => pick(k) }) : el('span', { textContent: i + 1 }); })));
  }
  function pick(k) {
    const ts = days[k]; on = k; draw(); slot = null; ok.disabled = true; ok.textContent = 'Choose a time';
    const g = { Morning: [], Afternoon: [], Evening: [] }; for (const t of ts) { const h = +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hourCycle: 'h23' }).format(t); g[h < 12 ? 'Morning' : h < 17 ? 'Afternoon' : 'Evening'].push(t); }
    box.replaceChildren(...Object.entries(g).filter(x => x[1].length).flatMap(([n, l]) => [el('h3', { textContent: n }), el('div', { className: 'times' }, ...l.map((t, i) => { const c = el('button', { type: 'button', style: '--i:' + i, ariaPressed: 'false', textContent: clock(t), onclick: () => { slot = t; for (const x of box.querySelectorAll('button')) x.ariaPressed = x === c; ok.disabled = false; ok.textContent = `Book ${fmt(t, { weekday: 'short' })} at ${clock(t)}`; } }); return c; }))]));
  }
  $('q').replaceChildren(...head('Pick a time', `A ${B.minutes}-minute call. Times are in your time zone (${tz.split('/').pop().replace(/_/g, ' ')}).`), row, box, ok);
  if (msg) warn(msg); if (on) pick(on); else ok.replaceWith(el('p', { textContent: B.cal ? 'I am fully booked for now. Please email me at heyisgloria@gmail.com.' : 'I am fully booked for now. I have your details and will message you.' }));
  async function book() {
    ok.disabled = true; ok.textContent = 'Booking…'; const s = slot, r = await api('book', { id: lead, slot: s }).catch(() => ({}));
    if (r.ok) { slot = s; meet = r.meet; return to(6); }
    if (r.error === 'taken') return times('Someone just took that time. Please pick another.');
    ok.disabled = false; ok.textContent = 'Try again'; warn(r.error === 'email' ? 'That email address did not work. Please go back and check it.' : r.error === 'expired' ? 'This page was open for too long. Please go back and answer the last question again.' : 'That did not go through. Please try again.');
  }
}
function done() {
  const first = (A.name || '').trim().split(/\s+/)[0]; $('back').hidden = $('bar').hidden = true;
  const day = fmt(slot, { weekday: 'long', day: 'numeric', month: 'long' });
  const link = meet, sent = (A.email || '').trim();
  setTimeout(() => beans(document.querySelector('.tick'), 34), 450);
  const out = [el('div', { className: 'tick' }, svg('M5 12.500l4.500 4.500L19 7.500')), ...head(`You're booked${first ? ', ' + first : ''}`, `We'll talk on Google Meet. The link ${meet ? 'was sent' : 'will be sent'} to ${sent}. Check spam if you don't see it.`), el('div', { className: 'sum' }, el('b', { textContent: day }), el('span', { textContent: `${clock(slot)}, ${B.minutes} minutes` }), meet ? el('a', { className: 'meet', href: meet, target: '_blank', rel: 'noopener', textContent: meet.replace('https://', '') }) : ''), meet ? el('button', { type: 'button', className: 'btn go', textContent: 'Copy call link', onclick: e => { const b = e.currentTarget; navigator.clipboard?.writeText(link).then(() => b.textContent = 'Copied', () => 0); } }) : '', el('button', { type: 'button', className: 'btn go soft', textContent: 'Back to my page', onclick: () => show('home', true) })];
  for (const k in A) delete A[k]; A.place = home ? 'Nigeria' : 'International'; save(); lead = null; return out;
}
function to(n) {
  const back = n < step; step = n; if (!back && n > 0 && n < 5) keep(); if (!n) rates(); $('back').hidden = $('bar').hidden = false; $('bar').ariaValueNow = n; $('bar').firstChild.style.width = Math.max(6, n / 6 * 100) + '%';
  const v = VIEW[n](); if (Array.isArray(v)) $('q').replaceChildren(...v.filter(Boolean));
  $('q').className = ''; $('q').offsetWidth; $('q').className = back ? 'bwd' : 'fwd'; scrollTo(0, 0); track('step', STEPS[n]); $('q').querySelector('h2')?.focus({ preventScroll: true });
}
$('q').onsubmit = e => {
  e.preventDefault();
  if (step === 0) {
    if (!(A.name || '').trim()) return warn('Please add your name.'), $('name').focus();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((A.email || '').trim())) return warn('Please check your email address.'), $('email').focus();
    if ((A.phone || '').replace(/\D/g, '').length < 7) return warn('Please check your WhatsApp number.'), $('phone').focus();
    if (!home && !/^\s*(\+|00)/.test(A.phone)) return warn('Please start your number with your country code, like +44.'), $('phone').focus();
    if ($('website').value) return; to(1);
  } else if (step === 1) { if ((A.business || '').trim().length < 3) return warn('Please tell me a little about your business.'), $('business').focus(); to(2); }
};
$('back').onclick = () => step === 0 || !$('q').querySelector('#err,.opt,input,textarea,.cal') ? show('home', true) : to(step - 1);

// ---------- guide reader: works inside TikTok and Instagram, where PDFs often will not open
function reader(w, push) {
  const k = K[w], src = (window.PAGES?.[w]) || Array.from({ length: k.pages }, (_, i) => `/files/${w}-${i + 1}.webp`);
  $('rtitle').textContent = k.title; $('rsave').href = k.file; $('rsave').download = ''; $('rsave').onclick = e => { track('click', 'Saved PDF: ' + k.title); if (window.API) { e.preventDefault(); $('rsave').textContent = 'Works when live'; } };
  $('pages').className = ''; $('zoom').textContent = 'Tap a page to make it bigger';
  $('pages').replaceChildren(...src.map((s, i) => el('div', { className: 'pg' }, el('img', { src: s, alt: `${k.title}, page ${i + 1} of ${k.pages}`, loading: i ? 'lazy' : 'eager' }), ...k.links.filter(l => l[0] === i + 1).map(l => el('a', { href: l[5] || K.ads.url, ariaLabel: l[5] ? 'Open ' + new URL(l[5]).hostname.replace('www.', '') : 'Six Figure Ad Academy', target: '_blank', rel: 'noopener', style: `left:${l[1]}%;top:${l[2]}%;width:${l[3]}%;height:${l[4]}%`, onclick: () => track('click', l[5] ? 'Guide link: ' + new URL(l[5]).hostname.replace('www.', '') : 'Ad Academy from guide') })))));
  show('read'); if (push && !window.API) history.pushState({}, '', '/read/' + w + '/');
}
$('rback').onclick = $('rhome').onclick = () => show('home', true);

$('pages').onclick = e => {                                                // tap to zoom where you tapped, swipe sideways to read
  const g = e.target.closest('.pg'); if (!g || e.target.closest('a')) return;
  const r = g.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height, big = $('pages').classList.toggle('big'), box = $('pages'), n = g.getBoundingClientRect();
  $('zoom').textContent = big ? 'Tap again to make it smaller' : 'Tap a page to make it bigger';
  box.scrollLeft = x < .5 ? n.width * .06 : n.width; scrollBy({ top: n.top + y * n.height - innerHeight / 2, behavior: 'instant' });
};
function show(v, push) {
  $('read').hidden = v !== 'read'; $('home').hidden = v !== 'home'; $('book').hidden = v !== 'book'; scrollTo(0, 0);
  if (push && !window.API) history.pushState({}, '', v === 'book' ? '/book' : '/');
  if (v === 'book') to(0); else depth();
}
const route = () => { const g = location.pathname.match(/^\/read\/([a-z]+)/)?.[1]; g && K[g]?.pages ? reader(g) : show(location.pathname.startsWith('/book') ? 'book' : 'home'); };
addEventListener('popstate', route);
track('view', B.view); if (B.view === 'read') reader(B.read); else show(B.view);
if (B.view === 'home') { enter(); setTimeout(() => document.querySelectorAll('header h1,header p,#social a,.word,#home .card,#home .pill,#me').forEach(e => e.classList.contains('wait') ? 0 : e.classList.add('still')), 1800); setTimeout(hi, 1100); }
}
