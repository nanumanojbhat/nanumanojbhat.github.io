// The digital CV: filter, map, blackboard, visitor count and clock.
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const mem = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

// ---------- what do you need ----------
const jobs = [...$('#experience ol').children], chips = $$('.chip'); let pick = null;
const filter = () => { const on = pick ? pick.dataset.r.split(' ').map(Number) : null; jobs.forEach((li, i) => { li.hidden = !!on && !on.includes(i); }); chips.forEach(c => c.setAttribute('aria-pressed', c === pick)); $('#found').textContent = !on ? '' : `${pick.textContent}: ${on.length} ${on.length > 1 ? 'places' : 'place'}. Tap again to see everything.`; dispatchEvent(new Event('scroll')); };
chips.forEach(c => { c.onclick = () => { pick = pick === c ? null : c; filter(); }; });

// ---------- map ----------
const map = $('#map'), shots = $$('.shot'); new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { map.classList.add('on'); o.disconnect(); } }), { threshold: .3 }).observe(map);
map.querySelectorAll('button').forEach(b => { const g = map.querySelector(`g[data-i="${b.dataset.i}"]`), hot = v => () => g.classList.toggle('hot', v); b.onpointerenter = b.onfocus = hot(true); b.onpointerleave = b.onblur = hot(false); b.onclick = () => { window.stepTo?.(+b.dataset.s); }; });

// ---------- share ----------
const URL_ = 'https://nanumanojbhat.github.io/', share = $('#share');
share.onclick = async () => { if (navigator.share) { try { await navigator.share({ title: 'Manoj Bhat', url: URL_ }); } catch (e) {} return; } try { await navigator.clipboard.writeText(URL_); share.textContent = 'Link copied'; } catch (e) { share.textContent = 'nanumanojbhat.github.io'; } setTimeout(() => { share.textContent = 'Share this page'; }, 2500); };

// ---------- counting: one free outside counter, asked only on the real address ----------
const real = location.hostname === 'nanumanojbhat.github.io', count = async (key, add) => { if (!real) return window.fakeCount || 0; try { const r = await fetch(`https://abacus.jasoncameron.dev/${add ? 'hit' : 'get'}/nanumanojbhat.github.io/${key}`, { signal: AbortSignal.timeout?.(9000) }); return r.ok ? +(await r.json()).value || 0 : 0; } catch (e) { return 0; } };
const seen = $('#seen'); let N = 0, back = !!mem.get('mb-seen');
const say = () => { if (!N) return; const n = `<b>${N.toLocaleString('en-IN')}</b>`; seen.innerHTML = back ? `Welcome back. This page has had ${n} ${N > 1 ? 'visitors' : 'visitor'} so far.` : `Thank you for coming. You are visitor ${n}.`; };
count('visitors', !back).then(n => { N = n; if (n && real) mem.set('mb-seen', '1'); say(); });

new IntersectionObserver(es => document.documentElement.classList.toggle('ending', es[0].isIntersecting)).observe($('#foot'));

// ---------- clock ----------
const clock = $('#clock'), tick = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', weekday: 'short', day: '2-digit', month: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value])), h = +p.hour % 24, t = `${h % 12 || 12}:${p.minute}`, wk = /Sat|Sun/.test(p.weekday) || /^(25-12|26-01|15-08|02-10|01-05|01-11)$/.test(p.day + '-' + p.month), i = h >= 23 || h < 6 ? 0 : !wk && h >= 10 && h < 18 ? 1 : 2;
  clock.textContent = `It is ${t} ${h < 12 ? 'am' : 'pm'} in Bengaluru. ${['I am probably asleep, unless something I built has broken.', 'I am probably at the office now.', 'I am probably at home, building something or writing.'][i]}`; };
tick(); setInterval(tick, 20000);

// ---------- your turn to draw the plant ----------
const slate = $('#slate'), cv = slate.querySelector('canvas'), c = cv.getContext('2d'), done = $('#done'), wipe = $('#wipe'), keep = $('#keep'), mark = $('#mark'); let strokes = [], cur = null, sent = 0, W = 0, H = 0, D = 1;
const rnd = s => { const x = Math.sin(s * 12.9898) * 43758.5453; return x - Math.floor(x); };
const chalkTo = (a, b, s) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.1)); for (let i = 1; i <= n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; for (let k = 0; k < 4; k++) { const q = s + i * 7 + k; c.globalAlpha = .25 + rnd(q) * .55; c.fillRect(x + (rnd(q + .3) - .5) * 5, y + (rnd(q + .7) - .5) * 5, 1.5, 1.5); } } c.globalAlpha = 1; };
const tick_ = () => { c.strokeStyle = '#e2473b'; c.lineWidth = 7; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(W - 92, 48); c.lineTo(W - 70, 72); c.lineTo(W - 28, 22); c.stroke(); };
const paint = () => { c.setTransform(D, 0, 0, D, 0, 0); c.fillStyle = '#101a16'; c.fillRect(0, 0, W, H); c.fillStyle = '#f3f1ea'; strokes.forEach((s, j) => { for (let i = 1; i < s.length; i++) chalkTo([s[i - 1][0] * W, s[i - 1][1] * H], [s[i][0] * W, s[i][1] * H], j * 997 + i * 31); if (s.length === 1) chalkTo([s[0][0] * W, s[0][1] * H], [s[0][0] * W + 2, s[0][1] * H], j * 997); }); if (sent) tick_(); };
const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || w === W && h === H) return; W = w; H = h; D = Math.min(2, devicePixelRatio || 1); cv.width = W * D; cv.height = H * D; paint(); }; new ResizeObserver(fit).observe(cv); fit();
let planted = false; const grade = () => { mark.textContent = !sent ? '' : `Full marks. You did better than I did that day.${planted ? ' Your plant is now growing at the bottom of this page.' : ''}${sent > 1 ? ` ${sent.toLocaleString('en-IN')} plants have been drawn here so far.` : ''}`; };
$('#pick').onclick = () => { slate.classList.add('live'); wipe.hidden = done.hidden = false; };
const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
cv.onpointerdown = e => { if (!slate.classList.contains('live') || sent || !e.isPrimary) return; cv.setPointerCapture(e.pointerId); cur = [at(e)]; strokes.push(cur); c.fillStyle = '#f3f1ea'; chalkTo([cur[0][0] * W, cur[0][1] * H], [cur[0][0] * W + 2, cur[0][1] * H], strokes.length * 997); };
cv.onpointermove = e => { if (!cur) return; for (const q of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = at(q), a = cur[cur.length - 1]; if (Math.hypot((p[0] - a[0]) * W, (p[1] - a[1]) * H) < 1.5) continue; cur.push(p); chalkTo([a[0] * W, a[1] * H], [p[0] * W, p[1] * H], strokes.length * 997 + cur.length * 31); } window.scratch?.(.014); };
cv.onpointerup = cv.onpointercancel = () => { cur = null; window.scratch?.(0); };
wipe.onclick = () => { strokes = []; sent = 0; paint(); grade(); done.hidden = false; keep.hidden = true; };
done.onclick = async () => { if (strokes.reduce((n, s) => n + s.length, 0) < 12) { mark.textContent = 'The board is still almost empty. Draw a little more, and then submit it.'; return; } sent = 1; done.hidden = true; keep.hidden = false; paint(); grade(); { let s = strokes.map(l => l.map(p => [+p[0].toFixed(3), +p[1].toFixed(3)])); while (s.reduce((n, l) => n + l.length, 0) > 1500) s = s.map(l => l.filter((p, i) => i % 2 === 0 || i === l.length - 1)); mem.set('mb-plant', JSON.stringify({ r: W / H, s })); planted = !!mem.get('mb-plant'); grade(); dispatchEvent(new Event('planted')); } const n = await count('plants', true); if (n && sent) { sent = n; grade(); } };
keep.onclick = () => { const o = document.createElement('canvas'), p = 70 * D; o.width = cv.width; o.height = cv.height + p; const x = o.getContext('2d'); x.fillStyle = '#101a16'; x.fillRect(0, 0, o.width, o.height); x.drawImage(cv, 0, 0); x.fillStyle = '#f3f1ea'; x.font = `600 ${20 * D}px "Anek Latin","Anek Kannada",sans-serif`; x.fillText('nanumanojbhat.github.io', 20 * D, o.height - 26 * D); o.toBlob(async b => { const f = new File([b], 'my-plant.png', { type: 'image/png' }); if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) {} return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-plant.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); };

if (mem.get('mb-plant')) { const k = $('#kept'); k.textContent = 'The plant you drew is still here, where you left it.'; }
