// Every scene is a photograph plus a depth map. The camera, the light, the weather and the focus are computed live.
// p / w: zoom centre on tall and wide screens. f: rain, dust, lamp flicker, light rays. sun: where the rays come from.
// water: first water line on tall / wide pictures (2 = none). petals: 1 yellow, 2 pink. mist: drifting haze. white: bright page.
const D = { p: [.5, .5], w: [.6, .5], f: [0, 0, 0, 0], sun: [.8, -.1], water: [2, 2], petals: 0, mist: 0, white: 0, real: 0, snd: {} };
const S = [
  { n: '1field', p: [.48, .6], w: [.6, .6], f: [.28, 0, 0, 0], water: [.835, .84], mist: .35, snd: { rain: .5, birds: .5 } },
  { n: '0real', p: [.56, .05], w: [.53, .4], real: 1, snd: { birds: 1 } },
  { n: '2school', p: [.5, .55], w: [.65, .55], snd: { rain: .8 } },
  { n: '3plant', p: [.62, .5], snd: { birds: .7 } },
  { n: '4hostel', f: [0, 0, .6, 0], snd: { crickets: 1 } },
  { n: '5college', p: [.44, .05], w: [.42, .4], real: 1, snd: { birds: 1 } },
  { n: '5coast', snd: { water: 1, wind: .5 } },
  { n: '6camp', f: [0, 0, .4, 0], snd: { rain: 1, wind: .4 } },
  { n: '7podium', p: [.55, .4], w: [.43, .4], real: 1, snd: { hum: .5 } },
  { n: '8factory', snd: { hum: 1 } },
  { n: '9drone', p: [.57, .5], mist: .3, ink: 'p', snd: { drone: 1, birds: .5 } },
  { n: '10files', f: [0, 0, .6, 0], snd: { rain: .5, hum: .25 } },
  { n: '11suit', p: [.5, .6], w: [.66, .4], white: 1, real: 1, snd: { hum: .15 } },
  { n: '12night', snd: { rain: .6, hum: .2 }, hold: 1 },
  { n: '13now', p: [.5, .55], w: [.5, .55], mist: .5, white: 1, real: 1, snd: { birds: 1, wind: .5 }, hold: 1 }].map(s => ({ ...D, ...s }));
document.documentElement.classList.remove('nojs'); const $ = s => document.querySelector(s); let cv = $('#film'), gl = cv.getContext('webgl', { antialias: false, alpha: false }); const secs = [...document.querySelectorAll('.shot')], says = secs.map(s => s.firstElementChild), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt = () => innerWidth / innerHeight < 1 ? 'p' : 'w'; let F = fmt();
const fs = (`precision highp float;varying vec2 v;uniform sampler2D A,B,a,b,N;uniform vec4 ca,cb,fa,fb,ga,gb;uniform vec2 za,zb,sa,sb,ptr,res;uniform float t,time,name;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+9.)*.15;}
// g: progress, water line, petals, mist (negative = white scene)
vec3 shot(sampler2D I,sampler2D d,vec4 c,vec2 z,vec4 f,vec4 g,vec2 sun,float nm,out float dep){
 vec2 u=v*c.xy+c.zw,p=z+(u-z)/(1.03+g.x*.07),dir=(z-u)*g.x*.115+ptr*.016,q=p;for(int i=0;i<12;i++){float e=texture2D(d,q).r;q=mix(q,p+dir*(e-.45),.6);}
 float w=smoothstep(g.y,g.y+.05,q.y);if(w>0.){w*=1.-smoothstep(.72,.86,texture2D(d,q).r)*step(.6,g.y)*step(g.y,.7);float y=(q.y-g.y)/(1.-g.y+.001);q.x+=w*sin(q.y*(150.-70.*y)+time*1.7+n(vec2(q.x*9.,time*.5))*4.)*.0022*(1.+y*1.6);q.y+=w*sin(q.x*46.+time*1.3)*.0011;}
 q=clamp(q,.002,.998);dep=texture2D(d,q).r;vec3 k=texture2D(I,q).rgb;
 float blur=clamp(.22-g.x,0.,.22)*2.6*smoothstep(.0,.5,abs(dep-mix(.1,.75,smoothstep(.0,.2,g.x))));       // focus travels from the background to him
 if(blur>.03){vec3 s=k;for(int i=0;i<10;i++){float j=float(i),r=sqrt((j+.5)/10.)*blur*.02;s+=texture2D(I,clamp(q+vec2(cos(j*2.4),sin(j*2.4)*res.x/res.y*.6)*r,.002,.998)).rgb;}k=s/11.;}
 if(nm>0.){float m=texture2D(N,v).a*nm*smoothstep(.37,.25,dep);k=mix(k,vec3(1.,.99,.95),m*.96);}                 // his name stands behind him
 float asp=res.x/res.y,mist=abs(g.w),white=step(g.w,-.001);vec2 s=vec2(v.x*asp,v.y);
 if(f.w>0.){vec2 r=vec2((v.x-sun.x)*asp,v.y-sun.y);float an=atan(r.y,r.x),l=length(r);float ray=n(vec2(an*9.+time*.05,time*.07))*n(vec2(an*23.-time*.04,3.))*1.9;k+=vec3(1.,.88,.62)*ray*f.w*exp(-l*1.15)*(1.1-dep*.8);}
 if(mist>.01){float m=fbm(vec2(s.x*1.5-time*.035,s.y*3.+time*.01));vec3 mc=white>.5?vec3(.97,.975,.96):mix(vec3(.86,.89,.89),vec3(1.,.9,.74),step(.01,f.w));k=mix(k,mc,smoothstep(.55,.0,dep)*smoothstep(.35,.85,m)*mist);}
 if(f.x>0.)for(int i=0;i<3;i++){float l=float(i);vec2 r=s*vec2(46.-l*12.,2.2-l*.4);r.x+=s.y*(3.+l);r.y-=time*(3.4+l*.8);vec2 id=floor(r);k+=step(.955,h(id+l*17.))*smoothstep(.09,.0,abs(fract(r.x)-.5))*smoothstep(0.,.5,fract(r.y))*smoothstep(1.,.7,fract(r.y))*.26*f.x;}
 if(f.y>0.)for(int i=0;i<3;i++){float l=float(i);vec2 r=s*(7.+l*5.)+vec2(time*.04*(l+1.),-time*.03)+ptr*l*.3;vec2 id=floor(r),o=vec2(h(id),h(id+7.))*.6+.2;k+=vec3(1.,.93,.78)*smoothstep(.05,.0,length(fract(r)-o))*step(.72,h(id+3.))*(.5+.5*sin(time*.8+h(id)*30.))*.42*f.y*dot(k,vec3(.4));}
 if(g.z>0.)for(int i=0;i<3;i++){float l=float(i);vec2 r=s*(3.2+l*2.2)-vec2(sin(time*.5+l)*.25+time*.05,time*(.42-l*.08));r-=ptr*(.5-l*.15);vec2 id=floor(r);float hh=h(id+l*31.);if(hh>.62){vec2 o=fract(r)-.5-vec2(h(id+2.)-.5,h(id+5.)-.5)*.5;float an=time*(1.+hh)+hh*40.;o=mat2(cos(an),sin(an),-sin(an),cos(an))*o;o.y/=.35+.65*abs(sin(an*.8));float m=smoothstep(.06-l*.008,.045-l*.008,length(o*vec2(1.,1.7)));k=mix(k,(g.z<1.5?vec3(.98,.79,.12):vec3(.95,.62,.76))*(.72+.4*hh),m*.92);}}
 if(f.z>0.)k*=1.+f.z*(n(vec2(time*2.2,1.))-.5)*.12;
 vec2 m=v-.5;k*=1.-dot(m,m)*mix(.42,.05,white);return k;}
void main(){float da,db;vec3 k=shot(A,a,ca,za,fa,ga,sa,name,da);if(t>0.){vec3 m=shot(B,b,cb,zb,fb,gb,sb,0.,db);float r=(1.-da)*.5+fbm(v*vec2(3.,4.))*.5,e=smoothstep(r-.16,r+.16,t*1.36-.18);k=mix(k,m,e);}
 k+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*.035;gl_FragColor=vec4(k,1.);}`).replace(/smoothstep/g, 'ss').replace('float h(vec2', 'float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\nfloat h(vec2');
const vs = 'attribute vec2 q;varying vec2 v;void main(){v=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0,1);}';
let U = {}, nameTex, nameKey = '';
const boot = () => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; }, P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(P, 'q'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); U = {}; for (const k of 'A B a b N ca cb fa fb ga gb za zb sa sb ptr res t time name'.split(' ')) U[k] = gl.getUniformLocation(P, k); ['A', 'a', 'B', 'b', 'N'].forEach((k, i) => gl.uniform1i(U[k], i)); nameKey = ''; return gl.getProgramParameter(P, gl.LINK_STATUS) || gl.isContextLost(); };
const T = {}, tex = (src, f = gl.RGB) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, src); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const pic = s => new Promise((r, j) => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => r(i), () => r(i)); i.onerror = j; i.src = s; });
const need = i => { if (!S[i]) return; const k = S[i].n + '_' + F; if (T[k]) return T[k]; const me = T[k] = { ok: false, i }; Promise.all([pic(`img/${k}.jpg`), pic(`img/${k}_d.jpg`)]).then(([c, d]) => { if (T[k] !== me) return; Object.assign(me, { ok: true, c: tex(c), d: tex(d), w: c.width, h: c.height }); wake(); }).catch(() => { setTimeout(() => { if (T[k] === me) { delete T[k]; wake(); } }, 4000); }); return me; };
const drop = k => { if (T[k].ok) { gl.deleteTexture(T[k].c); gl.deleteTexture(T[k].d); } delete T[k]; }, tidy = i => { for (const k in T) if (Math.abs(T[k].i - i) > 3) drop(k); };
let mx = 0, my = 0, px = 0, py = 0, pos = 0, last = 0, clock = 0, on = false, sp = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
if (!still && typeof DeviceOrientationEvent !== 'undefined' && !DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', e => { if (e.gamma == null) return; mx = Math.max(-1, Math.min(1, e.gamma / 28)); my = Math.max(-1, Math.min(1, (e.beta - 45) / 32)); });
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, topOf = e => e.getBoundingClientRect().top + scrollY;
const goal = () => { for (let i = secs.length - 1; i >= 0; i--) { const r = secs[i].getBoundingClientRect(); if (r.top <= (i === secs.length - 1 ? innerHeight * 1.65 : 1)) return i + Math.max(0, Math.min(.9999, -r.top / r.height)); } return 0; };
const cover = (t, z) => { const s = cv.clientWidth / cv.clientHeight, i = t.w / t.h; let x = 1, y = 1; s > i ? y = i / s : x = s / i; return [x, y, Math.max(0, Math.min(1 - x, z[0] - x / 2)), Math.max(0, Math.min(1 - y, z[1] - y / 2))]; };
const title = (t, z) => {
  const W = cv.width, H = cv.height, key = W + 'x' + H + F; if (key === nameKey) return; nameKey = key; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), k = cover(t, z), at = iy => (z[1] + (iy - z[1]) * 1.04 - k[3]) / k[1] * H, lines = F === 'p' ? ['Manoj', 'Bhat'] : ['Manoj Bhat'];
  const set = q => { g.font = `760 ${q}px "Anek Latin"`; if ('fontStretch' in g) g.fontStretch = 'semi-condensed'; }; g.fillStyle = '#fff'; g.textAlign = 'center'; set(100); const wide = Math.max(...lines.map(l => g.measureText(l).width)); let px = Math.min(100 * W * (F === 'p' ? .84 : .9) / wide, H * (F === 'p' ? .2 : .34)); set(px);
  const last = F === 'p' ? Math.max(at(.462), px * 1.75 + 60 * W / innerWidth) : Math.max(at(.475), px * .78 + 14); const up = at(.385), r = W / innerWidth; if (F === 'w' && up - px * .72 < 60 * r) { const m = g.measureText('Manoj').width / px; px = Math.min(px, W * .396 / (m + .3)); set(px); const gap = px * .6, head = (z[0] + (.442 - z[0]) * 1.04 - k[2]) / k[0] * W, mid = Math.max(head, W * .04 + g.measureText('Manoj').width + gap / 2); g.textAlign = 'right'; g.fillText('Manoj', mid - gap / 2, last); g.textAlign = 'left'; g.fillText('Bhat', mid + gap / 2, last); } else lines.forEach((l, n) => g.fillText(l, W / 2, F === 'w' ? up : last - (lines.length - 1 - n) * px * .84)); if (nameTex) gl.deleteTexture(nameTex); nameTex = tex(c, gl.RGBA); document.body.classList.add('gl');
};
const kind = $('#kind'), road = $('#road'), hoop = $('#hoop'), story = $('#story'); let roadW = 1;
const draw = () => {
  const i = Math.min(S.length - 1, Math.floor(pos)), f = pos - i, hold = S[i].hold, t = hold ? 0 : sm(.66, 1, f);
  says.forEach((e, k) => { const g = pos - k, end = k === S.length - 1, o = Math.abs(g) > 1.2 ? 0 : (k && !end ? sm(-.02, .1, g) : 1) * (end ? (g >= -.001 ? sm(innerHeight * .1, 0, secs[k].getBoundingClientRect().top) : 0) : 1 - sm(.5, .64, g)); e.style.setProperty('--o', o.toFixed(3)); e.style.setProperty('--y', ((1 - (k ? sm(-.02, .16, g) : 1)) * 26).toFixed(1)); e.classList.toggle('hid', o < .01); });
  const done = Math.min(1, pos / (S.length - 1 - .35)); hoop.style.transform = `translateX(${done * roadW}px) rotate(${done * roadW / 13}rad)`; const rd = S[t >= .5 ? i + 1 : i]; road.classList.toggle('dark', !!rd.white && !(F === 'p' && rd.n === '11suit')); { const j = t >= .5 ? i + 1 : i; const kt = S[j].real ? 'Photograph' : 'Recreated with AI'; if (kind.textContent !== kt) kind.textContent = kt; kind.classList.toggle('dark', !!S[j].white || S[j].ink === F); kind.classList.toggle('off', Math.abs(t - .5) < .3 || (S[i].n === '12night' && story.getBoundingClientRect().bottom < innerHeight * 1.02)); } const gap = $('#work').getBoundingClientRect().top < innerHeight * .1 && $('#last').getBoundingClientRect().top > innerHeight * .2; $('#top').classList.toggle('off', gap); if (gap) kind.classList.add('off'); road.classList.toggle('off', story.getBoundingClientRect().bottom < innerHeight * 1.02);
  const A = need(i); if (A?.ok) { need(i + 1); need(i + 2); } tidy(i); if (!A?.ok) return; const B = t > 0 ? need(i + 1) : null, tt = B?.ok ? t : 0;
  const R = Math.min(devicePixelRatio || 1, innerWidth > 900 ? 1.25 : 1.75) * Q, w = Math.round(cv.clientWidth * R), h = Math.round(cv.clientHeight * R); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  const put = (T, s, u, k, g) => { const z = s[F]; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, T.c); gl.activeTexture(gl.TEXTURE1 + u); gl.bindTexture(gl.TEXTURE_2D, T.d); gl.uniform4f(U['c' + k], ...cover(T, z)); gl.uniform2f(U['z' + k], ...z); gl.uniform4f(U['f' + k], ...s.f); gl.uniform4f(U['g' + k], g, s.water[F === 'p' ? 0 : 1], s.petals, s.white ? -Math.max(s.mist, .005) : s.mist); gl.uniform2f(U['s' + k], ...s.sun); };
  put(A, S[i], 0, 'a', still ? .5 : i ? .02 + f : .25 + f * .8); if (tt) put(B, S[i + 1], 2, 'b', still ? .5 : .02); if (!i && fontsOk) { title(A, S[0][F]); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, nameTex); }
  gl.uniform1f(U.name, !i && fontsOk ? 1 - sm(.5, .66, f) : 0); gl.uniform1f(U.t, tt); gl.uniform1f(U.time, clock % 900); gl.uniform2f(U.ptr, px, py); gl.uniform2f(U.res, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); mixSound(i, t);
};
// if a phone struggles, draw fewer pixels instead of dropping frames
let Q = 1, slow = 0, fontsOk = false; const covered = () => { const w = $('#work').getBoundingClientRect(), l = $('#fade').getBoundingClientRect(); return w.top < -innerHeight * .35 && l.top > innerHeight; };
const park = () => { quiet(); [road, kind, $('#top')].forEach(e => e.classList.add('off')); if (gl) need(S.length - 1); };
const loop = now => { if (document.hidden) { on = false; return; } if (covered()) { on = false; park(); return; } if (now - moved > 4000 && now - last < 30) { requestAnimationFrame(loop); return; } const raw = (now - last) / 1000, d = Math.min(.05, raw); last = now; clock += d; slow = slow * .95 + Math.min(raw, .1) * .05; if (slow > .042 && Q > .55 && clock > 2) { Q -= .12; slow = .016; } const g = goal(); if (g >= S.length - 1 && pos < S.length - 1) pos = S.length - 1; pos += (g - pos) * (Math.abs(g - pos) > 1.5 ? 1 : Math.min(1, d * 7)); px += (mx - px) * Math.min(1, d * 3); py += (my - py) * Math.min(1, d * 3); draw(); requestAnimationFrame(loop); };
let moved = 0; const wake = () => { if (document.hidden) return; moved = performance.now(); if (!on && covered()) return park(); if (still) { pos = goal(); draw(); return; } if (!on && !document.hidden) { on = true; last = performance.now(); slow = .016; requestAnimationFrame(loop); } };

// ---------- sound, made in the browser, only when asked for ----------
let ac, bus = {}, master; const btn = $('#sound'); let loud = false;
const noise = () => { const b = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
const start = () => {
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination); const nb = noise(), ch = n => { const g = ac.createGain(); g.gain.value = 0; g.connect(master); return bus[n] = g; }, flt = (type, f, q, to, gain = 1) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = ac.createGain(); g.gain.value = gain; b.connect(g).connect(to); return [b, g]; }, src = to => { const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; s.connect(to); s.start(0, Math.random() * 3); }, lfo = (f, amt, p) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = amt; o.connect(g).connect(p); o.start(); }, osc = (type, f, to, gain) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.value = gain; o.connect(g).connect(to); o.start(); return [o, g]; };
  { const r = ch('rain'); src(flt('highpass', 1800, .3, r, .1)[0]); src(flt('bandpass', 620, .5, r, .13)[0]); } { const w = ch('wind'), [b] = flt('bandpass', 380, 1.2, w, .3); src(b); lfo(.13, 170, b.frequency); } { const w = ch('water'), [b, g] = flt('lowpass', 520, .6, w, .22); src(b); lfo(.21, .12, g.gain); } { const h = ch('hum'); src(flt('lowpass', 210, .7, h, .4)[0]); osc('sine', 98, h, .03); }
  { const d = ch('drone'), f = flt('lowpass', 1300, .7, d, .06)[0]; for (const q of [176, 181, 187, 193]) { const [o] = osc('sawtooth', q, f, .3); lfo(.3 + q / 900, 3, o.frequency); } } { const c = ch('crickets'), g = ac.createGain(); g.gain.value = 0; g.connect(c); osc('sine', 4300, g, .028); osc('sine', 4520, g, .018); lfo(17, .5, g.gain); lfo(.9, .4, g.gain); }
  { const s = ch('street'); src(flt('lowpass', 260, .5, s, .5)[0]); const [f, g] = flt('bandpass', 900, .8, s, .1); src(f); lfo(.35, .06, g.gain); lfo(.11, 300, f.frequency); } const b = ch('birds'); const sing = () => { if (!loud || document.hidden) return setTimeout(sing, 1500); const t = ac.currentTime + .05, base = 2300 + Math.random() * 1700, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), s = t + i * (.13 + Math.random() * .07); o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.15 + Math.random() * .4), s + .06); o.frequency.exponentialRampToValueAtTime(base * .9, s + .12); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.035, s + .02); g.gain.linearRampToValueAtTime(0, s + .12); o.connect(g).connect(b); o.start(s); o.stop(s + .14); } setTimeout(sing, 900 + Math.random() * 3400); }; sing();
};
const mixSound = (i, t) => { if (!ac || !loud) return; clearTimeout(napping); if (ac.state !== 'running') ac.resume(); const a = S[i].snd, b = t ? S[i + 1].snd : {}; for (const k in bus) bus[k].gain.setTargetAtTime((a[k] || 0) * (1 - t) + (b[k] || 0) * t, ac.currentTime, .25); master.gain.setTargetAtTime(loud ? .9 : 0, ac.currentTime, .3); };
let napping; const quiet = now => { if (!ac) return; master.gain.setTargetAtTime(0, ac.currentTime, now ? .05 : .6); clearTimeout(napping); napping = setTimeout(() => ac.suspend(), now ? 400 : 3000); };
document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(1); else if (loud && (still || !gl)) mixSound(Math.min(S.length - 1, Math.floor(pos)), 0); });
btn.onclick = () => { loud = !loud; if (loud && !ac) start(); ac?.resume?.(); btn.textContent = loud ? 'Sound off' : 'Sound'; btn.setAttribute('aria-pressed', loud); if (!loud) quiet(1); else if (!on) mixSound(Math.min(S.length - 1, Math.floor(pos)), 0); };

// ---------- the hoop is also a way to travel ----------
const jump = e => { const r = road.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (S.length - 1.35), i = Math.min(S.length - 2, Math.round(k)); scrollTo({ top: topOf(secs[i]) + (i ? secs[i].offsetHeight * .14 : 0), behavior: 'auto' }); }; road.addEventListener('click', jump);
$('#last .btn').addEventListener('focus', e => { if (e.target.matches(':focus-visible')) scrollTo({ top: topOf(secs[S.length - 1]) + 2, behavior: 'auto' }); });
const measure = () => { roadW = road.clientWidth; }; measure();

// ---------- turning the phone keeps the reader at the same line ----------
{
  const parts = [...document.querySelectorAll('.shot,#work,#block li,#experience,#experience li,#words,#fade')]; let map = [], y = scrollY, wide = innerWidth, spot = null, tm;
  const chart = () => { map = parts.map(e => [e, topOf(e), e.offsetHeight]); }, put = () => { if (spot) scrollTo({ top: topOf(spot[0]) + spot[1] * spot[0].offsetHeight, behavior: 'instant' }); };
  chart(); new ResizeObserver(() => { if (!spot) chart(); }).observe($('main')); addEventListener('scroll', () => { if (!spot && innerWidth === wide) y = scrollY; }, { passive: true });
  addEventListener('resize', () => { if (innerWidth === wide && !spot) return; wide = innerWidth; if (!spot && y > 4) for (const [e, t, h] of map) if (t <= y + 2) spot = [e, (y - t) / h]; if (!spot) return; put(); requestAnimationFrame(() => requestAnimationFrame(put)); clearTimeout(tm); tm = setTimeout(() => { put(); spot = null; y = scrollY; chart(); }, 300); });
}

// ---------- the plant he could not draw in 8th standard draws itself as you read ----------
if (!still) {
  const box = $('#words'), beats = [...box.querySelectorAll('.beat')], lines = [...box.querySelectorAll('#plant path[data-b]')].map(e => [e, +e.dataset.b, +e.dataset.l, -1]), labs = [...box.querySelectorAll('.lab')], end = $('#still'), pl = $('#plant'), N = beats.length; let at = -1, run = false, then = 0, stir = 0;
  const want = () => { const r = box.getBoundingClientRect(), h = $('#stage').offsetHeight; return Math.max(0, -r.top / (h * .78)); }, near = () => { const r = box.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  const calm = w => { if (w >= 11.90) return w < (11.90 + 12.62) / 2 ? 11.90 : Math.max(w, 12.62); const k = Math.floor(w), f = w - k; return k < N - 1 && f > .83 ? (f < .93 ? k + .83 : k + 1.13) : k && k < N && f < .13 ? k + .13 : w; }; // never rest where one line has gone and the next has not come
  const show = b => {
    for (const l of lines) { const v = Math.max(0, Math.min(1, (b - l[1]) / l[2])); if (v !== l[3]) { l[3] = v; l[0].style.strokeDashoffset = 1.02 * (1 - v); l[0].style.visibility = v ? 'visible' : 'hidden'; } }
    pl.style.setProperty('--r', sm(10.15, 10.75, b).toFixed(3)); labs.forEach(e => { e.style.opacity = sm(+e.dataset.b, +e.dataset.b + .15, b); });
    beats.forEach((e, k) => { const o = (k ? sm(k - .04, k + .12, b) : 1) * (1 - sm(k === N - 1 ? 11.95 : k + .84, k === N - 1 ? 12.15 : k + .96, b)); e.style.opacity = o.toFixed(3); e.style.transform = `translateY(${((k ? 1 - sm(k - .04, k + .2, b) : 0) * 16).toFixed(1)}px)`; });
    const z = sm(12.2, 12.6, b); end.style.opacity = z; end.style.transform = `translateY(${((1 - z) * 14).toFixed(1)}px)`;
  };
  const go = now => { if (!near() || document.hidden) { run = false; return; } const d = Math.min(.05, (now - then) / 1000), idle = now - stir > 180, w = idle ? calm(want()) : want(); then = now; at = at < 0 || Math.abs(w - at) > 2.5 ? w : at + (w - at) * Math.min(1, d * 6); show(at); if (idle && Math.abs(w - at) < .001) { run = false; return; } requestAnimationFrame(go); };
  const kick = () => { stir = performance.now(); if (!run && near()) { run = true; then = performance.now(); requestAnimationFrame(go); } }; addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); document.addEventListener('visibilitychange', kick); show(0); kick();
}

// ---------- software demos light up as they arrive ----------
document.querySelectorAll('.pane').forEach(p => { if (still) ['role', 'tabindex', 'aria-label'].forEach(a => p.removeAttribute(a)); else p.setAttribute('aria-label', 'Play the drawing again: ' + p.nextElementSibling.textContent); });
const tiles = [...document.querySelectorAll('#block li')], replay = e => { e.classList.remove('off', 'on'); void e.offsetWidth; if (!still) e.classList.add('on'); };
if (!still) { tiles.forEach(e => e.classList.add('off')); const w = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { replay(e.target); w.unobserve(e.target); } }), { threshold: .35 }); tiles.forEach(e => { w.observe(e); let t = 0; const go = () => { if (Date.now() - t > 1500) { t = Date.now(); replay(e); } }; e.addEventListener('click', go); e.addEventListener('keydown', k => { if (k.key === 'Enter' || k.key === ' ') { k.preventDefault(); go(); } }); }); }

if (gl && boot()) {
  cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { for (const k in T) delete T[k]; nameTex = null; boot(); wake(); });
  document.fonts.load('740 100px "Anek Latin"', 'Manoj Bhat').catch(() => {}).then(() => { fontsOk = true; wake(); });
  addEventListener('scroll', wake, { passive: true }); document.addEventListener('visibilitychange', wake); addEventListener('resize', () => { const n = fmt(); if (n !== F) { F = n; Object.keys(T).forEach(drop); nameKey = ''; } measure(); wake(); }); pos = goal(); need(Math.floor(pos)); wake();
} else {
  if (gl) { const n = cv.cloneNode(); cv.replaceWith(n); cv = n; gl = null; }
  const f = () => { if (covered()) return park(); pos = goal(); const i = Math.min(S.length - 1, Math.floor(pos)), s = S[i], x = Math.min(1, pos / (S.length - 1.35)) * roadW, end = story.getBoundingClientRect().bottom < innerHeight * 1.02;
    cv.style.backgroundImage = `url(img/${s.n}_${fmt()}.jpg)`; kind.textContent = s.real ? 'Photograph' : 'Recreated with AI'; kind.classList.toggle('dark', !!s.white || s.ink === fmt()); kind.classList.toggle('off', end && s.n === '12night'); $('#top').classList.remove('off'); road.classList.toggle('off', end); road.classList.toggle('dark', !!s.white); hoop.style.transform = `translateX(${x}px) rotate(${x / 13}rad)`; says.forEach((e, k) => e.style.setProperty('--o', i === k ? 1 : 0)); mixSound(i, 0); };
  addEventListener('scroll', f, { passive: true }); addEventListener('resize', () => { measure(); f(); }); f(); }
