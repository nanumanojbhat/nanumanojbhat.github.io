// Every scene is a photograph plus a depth map. The camera, the light, the weather and the focus are computed live.
// p / w: zoom centre on tall and wide screens. f: rain, dust, lamp flicker, light rays. sun: where the rays come from.
// water: first water line on tall / wide pictures (2 = none). petals: 1 yellow, 2 pink. mist: drifting haze. white: bright page.
const D = { p: [.5, .5], w: [.6, .5], f: [0, 0, 0, 0], sun: [.8, -.1], water: [2, 2], petals: 0, mist: 0, white: 0, real: 0, snd: {} };
const S = [
  { n: '1field', p: [.48, .6], w: [.6, .6], f: [.28, 0, 0, 0], water: [.835, .84], mist: .35, snd: { rain: .55, birds: .55 }, m: [1, 0, 0] },
  { n: '0real', p: [.56, .05], w: [.53, .4], real: 1, snd: { birds: .9 }, m: [1, .4, 0] },
  { n: '2school', p: [.5, .55], w: [.65, .55], snd: { roof: .5 }, m: [.8, .6, 0] },
  { n: '3plant', p: [.62, .5], snd: { birds: .45, room: .7 }, m: [0, 1, .3] },
  { n: '4hostel', f: [0, 0, .6, 0], snd: { night: .8 }, m: [0, .8, .5] },
  { n: '5college', p: [.44, .05], w: [.42, .4], real: 1, snd: { birds: .7 }, m: [.6, .8, .35] },
  { n: '5coast', snd: { waves: .55 }, m: [.9, .4, .5] },
  { n: '6camp', f: [0, 0, .4, 0], snd: { roof: .6 }, m: [0, .6, .9] },
  { n: '7podium', p: [.55, .4], w: [.43, .4], real: 1, snd: { room: .9 }, m: [0, 1, .6] },
  { n: '8factory', snd: { works: .7 }, m: [0, .9, .5] },
  { n: '9drone', p: [.57, .5], mist: .3, ink: 'p', snd: { drone: .7, birds: .5 }, m: [.8, .6, .6] },
  { n: '10files', f: [0, 0, .6, 0], snd: { pen: 1, pane: .4 }, m: [0, .9, .5] },
  { n: '11suit', p: [.5, .6], w: [.66, .4], white: 1, real: 1, snd: { room: .5 }, m: [.7, .85, .6] },
  { n: '12writer', p: [.5, .55], w: [.6, .5], f: [0, 0, .5, 0], snd: { rain: .5, night: .4, pen: .45 }, m: [1, .4, .35] },
  { n: '12night', snd: { keys: 1, pane: .5 }, m: [0, .9, .5], hold: 1 },
  { n: '13now', p: [.5, .55], w: [.5, .55], mist: .5, white: 1, real: 1, snd: { birds: .6, trees: .4 }, m: [1, .9, .8], hold: 1 }].map(s => ({ ...D, ...s }));
document.documentElement.classList.remove('nojs'); const $ = s => document.querySelector(s); let cv = $('#film'), gl = cv.getContext('webgl', { antialias: false, alpha: false }); const secs = [...document.querySelectorAll('.shot')], says = secs.map(s => s.firstElementChild), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt = () => innerWidth / innerHeight < 1 ? 'p' : 'w'; let F = fmt();
const fs = (`precision highp float;varying vec2 v;uniform sampler2D A,B,a,b,N;uniform vec4 ca,cb,fa,fb,ga,gb;uniform vec2 za,zb,sa,sb,ptr,res;uniform float t,time,name;uniform vec3 ring;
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
void main(){float da,db;vec3 k=shot(A,a,ca,za,fa,ga,sa,name,da);if(t>0.){vec3 m=shot(B,b,cb,zb,fb,gb,sb,0.,db);float r=(1.-da)*.5+fbm(v*vec2(3.,4.))*.5,e=smoothstep(r-.16,r+.16,t*1.36-.18);if(ring.z>0.){vec2 u=v*ca.xy+ca.zw,p=za+(u-za)/(1.03+ga.x*.07);vec2 q=(p-ring.xy)*vec2(res.x/res.y*ca.y/ca.x,1.);float d=length(q),R=ring.z+1.9*pow(max(t-.12,0.)/.88,2.);e=smoothstep(R+.003,R-.003,d)*smoothstep(0.,.14,t);k=mix(k,vec3(.075,.08,.085)+.05*fbm(q*40.),smoothstep(.012,.008,abs(d-R-.004))*smoothstep(0.,.1,t));}k=mix(k,m,e);}
 k+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*.035*(1.-.75*smoothstep(.55,.95,dot(k,vec3(.333))));gl_FragColor=vec4(k,1.);}`).replace(/smoothstep/g, 'ss').replace('float h(vec2', 'float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}\nfloat h(vec2');
const vs = 'attribute vec2 q;varying vec2 v;void main(){v=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0,1);}';
let U = {}, nameTex, nameKey = '';
const boot = () => { const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; }, P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(P); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(P, 'q'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); U = {}; for (const k of 'A B a b N ca cb fa fb ga gb za zb sa sb ptr res t time name ring'.split(' ')) U[k] = gl.getUniformLocation(P, k); ['A', 'a', 'B', 'b', 'N'].forEach((k, i) => gl.uniform1i(U[k], i)); nameKey = ''; return gl.getProgramParameter(P, gl.LINK_STATUS) || gl.isContextLost(); };
const T = {}, tex = (src, f = gl.RGB) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f, f, gl.UNSIGNED_BYTE, src); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const pic = s => new Promise((r, j) => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => r(i), () => r(i)); i.onerror = j; i.src = s; });
const need = i => { if (!S[i]) return; const k = S[i].n + '_' + F; if (T[k]) return T[k]; const me = T[k] = { ok: false, i }; Promise.all([pic(`img/${k}.jpg`), pic(`img/${k}_d.jpg`)]).then(([c, d]) => { if (T[k] !== me) return; Object.assign(me, { ok: true, c: tex(c), d: tex(d), w: c.width, h: c.height }); wake(); }).catch(() => { setTimeout(() => { if (T[k] === me) { delete T[k]; wake(); } }, 4000); }); return me; };
const drop = k => { if (T[k].ok) { gl.deleteTexture(T[k].c); gl.deleteTexture(T[k].d); } delete T[k]; }, tidy = i => { for (const k in T) if (Math.abs(T[k].i - i) > 3) drop(k); };
let mx = 0, my = 0, px = 0, py = 0, pos = 0, last = 0, clock = 0, on = false, sp = 0;
addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
if (!still && typeof DeviceOrientationEvent !== 'undefined' && !DeviceOrientationEvent.requestPermission) addEventListener('deviceorientation', e => { if (e.gamma == null) return; mx = Math.max(-1, Math.min(1, e.gamma / 28)); my = Math.max(-1, Math.min(1, (e.beta - 45) / 32)); });
const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, topOf = e => e.getBoundingClientRect().top + scrollY;
const goal = () => { for (let i = secs.length - 1; i >= 0; i--) { const r = secs[i].getBoundingClientRect(); if (r.top <= (i === secs.length - 1 ? innerHeight * 1.65 : 1)) return i + Math.max(0, Math.min(i === secs.length - 1 ? .3333 : .9999, -r.top / r.height)); } return 0; };
const cover = (t, z) => { const s = cv.clientWidth / cv.clientHeight, i = t.w / t.h; let x = 1, y = 1; s > i ? y = i / s : x = s / i; return [x, y, Math.max(0, Math.min(1 - x, z[0] - x / 2)), Math.max(0, Math.min(1 - y, z[1] - y / 2))]; };
const title = (t, z) => {
  const W = cv.width, H = cv.height, key = W + 'x' + H + F; if (key === nameKey) return; nameKey = key; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), k = cover(t, z), at = iy => (z[1] + (iy - z[1]) * 1.04 - k[3]) / k[1] * H, lines = F === 'p' ? ['Manoj', 'Bhat'] : ['Manoj Bhat'];
  const set = q => { g.font = `760 ${q}px "Anek Latin"`; if ('fontStretch' in g) g.fontStretch = 'semi-condensed'; }; g.fillStyle = '#fff'; g.textAlign = 'center'; set(100); const wide = Math.max(...lines.map(l => g.measureText(l).width)); let px = Math.min(100 * W * (F === 'p' ? .84 : .9) / wide, H * (F === 'p' ? .2 : .34)); set(px);
  const last = F === 'p' ? Math.max(at(.478), px * 1.75 + 60 * W / innerWidth) : Math.max(at(.475), px * .78 + 14); const up = at(.385), r = W / innerWidth; if (F === 'w' && up - px * .72 < 60 * r) { const m = g.measureText('Manoj').width / px; px = Math.min(px, W * .396 / (m + .3)); set(px); const gap = px * .6, head = (z[0] + (.442 - z[0]) * 1.04 - k[2]) / k[0] * W, mid = Math.max(head, W * .04 + g.measureText('Manoj').width + gap / 2); g.textAlign = 'right'; g.fillText('Manoj', mid - gap / 2, last); g.textAlign = 'left'; g.fillText('Bhat', mid + gap / 2, last); } else lines.forEach((l, n) => g.fillText(l, W / 2, F === 'w' ? up : last - (lines.length - 1 - n) * px * .84)); if (nameTex) gl.deleteTexture(nameTex); nameTex = tex(c, gl.RGBA); document.body.classList.add('gl');
};
const kind = $('#kind'), road = $('#road'), hoop = $('#hoop'), story = $('#story'); let roadW = 1;
const draw = () => {
  const i = Math.min(S.length - 1, Math.floor(pos)), f = pos - i, hold = S[i].hold, t = hold ? 0 : sm(.66, 1, f);
  says.forEach((e, k) => { const g = pos - k, end = k === S.length - 1, o = Math.abs(g) > 1.2 ? 0 : (k && !end ? sm(-.02, .1, g) : 1) * (end ? (g >= -.001 ? sm(innerHeight * .1, 0, secs[k].getBoundingClientRect().top) : 0) : 1 - sm(.5, .64, g)); e.style.setProperty('--o', o.toFixed(3)); e.style.setProperty('--y', ((1 - (k ? sm(-.02, .16, g) : 1)) * 26).toFixed(1)); e.classList.toggle('hid', o < .01); });
  const done = Math.min(1, pos / (S.length - 1 - .35)); hoop.style.transform = `translateX(${done * roadW}px)`; window.walk = { x: done * roadW, w: roadW, i: t >= .5 ? i + 1 : i }; const rd = S[t >= .5 ? i + 1 : i]; road.classList.toggle('dark', !!rd.white && !(F === 'p' && rd.n === '11suit')); { const j = t >= .5 ? i + 1 : i; const kt = S[j].real ? 'Photograph' : 'Recreated with AI'; if (kind.dataset.en !== kt) { kind.dataset.en = kt; kind.textContent = kt; } kind.classList.toggle('dark', !!S[j].white || S[j].ink === F); kind.classList.toggle('off', Math.abs(t - .5) < .3 || (S[i].n === '12night' && story.getBoundingClientRect().bottom < innerHeight * 1.02)); } const gap = $('#work').getBoundingClientRect().top < innerHeight * .1 && $('#last').getBoundingClientRect().top > innerHeight * .2; $('#top').classList.toggle('off', gap); if (gap) kind.classList.add('off'); road.classList.toggle('off', story.getBoundingClientRect().bottom < innerHeight * 1.02);
  const A = need(i); if (A?.ok) { need(i + 1); need(i + 2); } tidy(i); if (!A?.ok) return; const B = t > 0 ? need(i + 1) : null, tt = B?.ok ? t : 0;
  const R = Math.min(devicePixelRatio || 1, innerWidth > 900 ? 1.25 : 1.75) * Q, w = Math.round(cv.clientWidth * R), h = Math.round(cv.clientHeight * R); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
  const put = (T, s, u, k, g) => { const z = s[F]; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, T.c); gl.activeTexture(gl.TEXTURE1 + u); gl.bindTexture(gl.TEXTURE_2D, T.d); gl.uniform4f(U['c' + k], ...cover(T, z)); gl.uniform2f(U['z' + k], ...z); gl.uniform4f(U['f' + k], ...s.f); gl.uniform4f(U['g' + k], g, s.water[F === 'p' ? 0 : 1], s.petals, s.white ? -Math.max(s.mist, .005) : s.mist); gl.uniform2f(U['s' + k], ...s.sun); };
  put(A, S[i], 0, 'a', still ? .5 : i === S.length - 1 ? .22 + f * .9 : i ? .02 + f : .25 + f * .8); if (tt) put(B, S[i + 1], 2, 'b', still ? .5 : i ? .02 : .22); gl.uniform3f(U.ring, ...(i ? [0, 0, 0] : F === 'p' ? [.671, .673, .0975] : [.6205, .661, .1146])); if (!i && fontsOk) { title(A, S[0][F]); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, nameTex); }
  gl.uniform1f(U.name, !i && fontsOk ? 1 - sm(.5, .66, f) : 0); gl.uniform1f(U.t, tt); gl.uniform1f(U.time, clock % 900); gl.uniform2f(U.ptr, px, py); gl.uniform2f(U.res, w, h); gl.drawArrays(gl.TRIANGLES, 0, 3); mixSound(i, t);
};
// if a phone struggles, draw fewer pixels instead of dropping frames
let Q = 1, slow = 0, fontsOk = false; const covered = () => { const w = $('#work').getBoundingClientRect(), l = $('#fade').getBoundingClientRect(); return w.top < -innerHeight * .35 && l.top > innerHeight; };
const park = () => { if (loud) listen(); [road, kind, $('#top')].forEach(e => e.classList.add('off')); if (gl) need(S.length - 1); };
const loop = now => { if (document.hidden) { on = false; return; } if (covered()) { on = false; park(); return; } if (now - moved > 4000 && now - last < 30) { requestAnimationFrame(loop); return; } const raw = (now - last) / 1000, d = Math.min(.05, raw); last = now; clock += d; slow = slow * .95 + Math.min(raw, .1) * .05; if (slow > .042 && Q > .55 && clock > 2) { Q -= .12; slow = .016; } const g = goal(); if (g >= S.length - 1 && pos < S.length - 1) pos = S.length - 1; pos += (g - pos) * (Math.abs(g - pos) > 1.5 ? 1 : Math.min(1, d * (Math.max(pos, g) < 1.2 ? 3.4 : 6))); px += (mx - px) * Math.min(1, d * 3); py += (my - py) * Math.min(1, d * 3); draw(); requestAnimationFrame(loop); };
let moved = 0; const wake = () => { if (document.hidden) return; moved = performance.now(); if (!on && covered()) return park(); if (still) { pos = goal(); draw(); return; } if (!on && !document.hidden) { on = true; last = performance.now(); slow = .016; requestAnimationFrame(loop); } };

// ---------- sound: field recordings and one small tune in Mohana that grows up with him. Loaded only when asked for ----------
const LEN = { flute: 96, piano: 96, cello: 96, rain: 20, roof: 20, pane: 18, birds: 30, night: 22, waves: 26, trees: 22, works: 20, room: 18, keys: 9.2, pen: 13, drone: 20 }, TUNE = ['flute', 'piano', 'cello'];
const CALM = { keys: .28, pen: .4, works: .28, drone: .3, pane: .55, roof: .5, rain: .65, waves: .65, night: .65, room: .55, birds: .55, trees: .75 }; // the scene stays behind the music
const btn = $('#sound'); let ac, master, wild, loud = false, napping, beat = 0, chalk; const V = {};
let t0 = 0; const tune = () => { if (!TUNE.every(k => V[k]?.ready || V[k]?.bad)) return; const t = ac.currentTime + .1; t0 ||= t; TUNE.forEach(k => { const v = V[k]; if (!v.ready || v.play) return; v.play = true; v.s.start(t, .121 + (t - t0) % LEN[k]); v.g.gain.setTargetAtTime(v.to * .8, t, 2.2); }); }; // a part that arrives late joins in step; a part that fails does not silence the others
const voice = async (n, turn = 0) => { // each file carries a little of its own end and start around the loop, so the join is never heard
  if (V[n] && !turn) return; const v = V[n] ||= { g: ac.createGain(), to: 0, seen: performance.now() }; if (!turn) { v.g.gain.value = 0; v.g.connect(TUNE.includes(n) ? master : wild); }
  try { const r = await fetch(`snd/${n}.mp3`, { signal: AbortSignal.timeout?.(45000) }); if (!r.ok) throw r.status; const raw = await r.arrayBuffer(), buf = await new Promise((y, z) => { ac.decodeAudioData(raw, y, z)?.catch?.(() => {}); }); if (V[n] !== v) return; const q = v.s = ac.createBufferSource(); q.buffer = buf; q.loop = true; q.loopStart = .121; q.loopEnd = .121 + LEN[n]; q.connect(v.g); v.ready = true; if (TUNE.includes(n)) tune(); else { q.start(0, .121 + Math.random() * (LEN[n] - 1)); v.g.gain.setTargetAtTime(v.to, ac.currentTime, 1.4); } }
  catch (e) { if (V[n] !== v) return; v.bad = true; if (TUNE.includes(n)) tune(); setTimeout(() => { if (V[n] !== v) return; if (loud) voice(n, turn + 1); else { v.g.disconnect(); delete V[n]; } }, Math.min(60000, 5000 * 2 ** turn)); }
};
const start = () => {
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0; const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; c.attack.value = .01; c.release.value = .3; master.connect(c).connect(ac.destination); wild = ac.createBiquadFilter(); wild.type = 'lowpass'; wild.frequency.value = 3600; wild.Q.value = .4; wild.connect(master); TUNE.forEach(n => voice(n));
  const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0, k = 1; i < d.length; i++) { if (!(i % 90)) k = .35 + Math.random() * .65; d[i] = (Math.random() * 2 - 1) * k; } const q = ac.createBufferSource(), f = ac.createBiquadFilter(); q.buffer = b; q.loop = true; f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = .8; chalk = ac.createGain(); chalk.gain.value = 0; q.connect(f).connect(chalk).connect(master); q.start();
};
const hear = (mix, tc) => { for (const n in mix) if (mix[n] > .01 || TUNE.includes(n)) voice(n); const now = performance.now(); for (const n in V) { const v = V[n], to = (mix[n] || 0) * (CALM[n] || 1); if (to > .01) v.seen = now; else if (!TUNE.includes(n) && v.ready && now - v.seen > 20000) { try { v.s.stop(); } catch (e) {} v.g.disconnect(); delete V[n]; continue; } if (Math.abs(to - v.to) < .004) continue; v.to = to; if (v.ready) v.g.gain.setTargetAtTime(to * (TUNE.includes(n) ? .8 : 1), ac.currentTime, tc); } master.gain.setTargetAtTime(loud ? 1.15 : 0, ac.currentTime, .9); };
const inside = e => { const r = $(e).getBoundingClientRect(); return r.top < innerHeight * .55 && r.bottom > innerHeight * .45; };
const zone = () => { if (inside('#words')) { const r = $('#words').getBoundingClientRect(), b = still ? Math.max(0, innerHeight * .55 - r.top) / r.height * 12 : beat, up = sm(10, 11, b); return { piano: .75 + .2 * sm(2, 8, b), cello: .3 + .5 * sm(4, 9, b), flute: up, birds: .6 * up }; } if (['#cv', '#experience', '#more', '#board'].some(inside)) return { piano: .85, cello: .4 }; if (inside('#work')) return { keys: .35, piano: .85, cello: .4 }; };
const mixSound = (i, t) => { if (!ac || !loud) return; clearTimeout(napping); if (ac.state !== 'running') ac.resume(); const z = zone(); if (z) return hear(z, 1.8); const m = {}, add = (s, k) => { for (const n in s.snd) m[n] = (m[n] || 0) + s.snd[n] * k; TUNE.forEach((n, q) => { m[n] = (m[n] || 0) + (s.m?.[q] || 0) * k; }); }; add(S[i], 1 - t); if (t) add(S[i + 1], t); hear(m, 1.4); };
window.scratch = v => { if (chalk && loud) chalk.gain.setTargetAtTime(v, ac.currentTime, .04); };
const quiet = now => { if (!ac) return; master.gain.setTargetAtTime(0, ac.currentTime, now ? .16 : .6); clearTimeout(napping); napping = setTimeout(() => ac.suspend(), now ? 900 : 3000); };
const listen = () => mixSound(Math.min(S.length - 1, Math.floor(pos)), 0); let heard = 0; addEventListener('scroll', () => { const n = performance.now(); if (loud && !on && n - heard > 120) { heard = n; listen(); } }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(1); else if (loud) listen(); });
btn.onclick = () => { loud = !loud; if (loud && !ac) start(); ac?.resume?.(); btn.textContent = loud ? 'Mute' : 'Sound'; btn.classList.toggle('on', loud); try { navigator.audioSession.type = loud ? 'playback' : 'auto'; } catch (e) {} loud ? listen() : quiet(1); };

// ---------- the hoop is also a way to travel ----------
const jump = e => { const r = road.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (S.length - 1.35), i = Math.min(S.length - 2, Math.round(k)); scrollTo({ top: topOf(secs[i]) + (i ? secs[i].offsetHeight * .14 : 0), behavior: 'auto' }); }; road.addEventListener('click', jump);
$('#last .btn').addEventListener('focus', e => { if (e.target.matches(':focus-visible')) scrollTo({ top: topOf(secs[S.length - 1]) + 2, behavior: 'auto' }); });
// ---------- one swipe, one turn of the wheel, one tap or one key moves one scene, and the film never rests between two ----------
{
  const END = S.length - 2, rest = i => topOf(secs[i]) + (i ? secs[i].offsetHeight * .14 : 0), raw = () => { const g = goal(); return Math.min(g, END + .9999); }; let home = 0, held = false, tm, mine = 0;
  const put = i => { home = i; mine = performance.now(); scrollTo({ top: rest(i), behavior: 'instant' }); }, inStory = () => scrollY <= rest(END) + 4;
  const settle = () => { if (held || document.hidden) return; if (!inStory()) { home = END; const f = (scrollY - topOf(secs[END])) / secs[END].offsetHeight, w = topOf($('#work')) + innerHeight * .3; if (way < 0 && f < .8) put(END); else if (way > 0 && scrollY < w - 4) scrollTo({ top: w, behavior: still ? 'instant' : 'smooth' }); return; } const d = raw() - home - (home ? .14 : 0), n = Math.abs(d) < .1 ? 0 : Math.sign(d) * Math.max(1, Math.floor(Math.abs(d) + .25)), i = Math.max(0, Math.min(END, home + n)); if (Math.abs(rest(i) - scrollY) > 2) put(i); else home = i; };
  const later = () => { clearTimeout(tm); tm = setTimeout(settle, 130); }; let way = 0, y0 = scrollY; addEventListener('scroll', () => { if (scrollY !== y0) way = scrollY > y0 ? 1 : -1; y0 = scrollY; if (scrollY > 30) $('#hint').classList.add('gone'); if (performance.now() - mine > 60) later(); }, { passive: true });
  addEventListener('touchstart', () => { held = true; clearTimeout(tm); }, { passive: true }); for (const e of ['touchend', 'touchcancel']) addEventListener(e, () => { held = false; later(); }, { passive: true });
  const step = v => { if (!inStory()) return false; if (v > 0 && home >= END) { scrollTo({ top: topOf($('#work')) + innerHeight * .3, behavior: still ? 'instant' : 'smooth' }); return true; } if (v < 0 && !home) return false; put(home + v); return true; };
  story.addEventListener('click', e => { if (!e.target.closest('a,button') && !String(getSelection())) step(e.clientX < innerWidth * .28 ? -1 : 1); });
  addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.key === ' ' && e.target.closest?.('a,button,[role=button],summary')) return; const v = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (v && step(v)) e.preventDefault(); });
  window.settle = () => home; setTimeout(() => { home = Math.min(END, Math.round(raw())); later(); }, 700);
}
const measure = () => { roadW = road.clientWidth; }; measure();

// ---------- turning the phone keeps the reader at the same line ----------
{
  const parts = [...document.querySelectorAll('.shot,#work,#block li,#cv,#experience,#experience li,#more,#words,#board,#fade,#foot')]; let map = [], y = scrollY, wide = innerWidth, spot = null, tm;
  const chart = () => { map = parts.map(e => [e, topOf(e), e.offsetHeight]); }, put = () => { if (spot) scrollTo({ top: topOf(spot[0]) + spot[1] * spot[0].offsetHeight, behavior: 'instant' }); };
  chart(); new ResizeObserver(() => { if (!spot) chart(); }).observe($('main')); addEventListener('scroll', () => { if (!spot && innerWidth === wide) y = scrollY; }, { passive: true });
  addEventListener('resize', () => { if (innerWidth === wide && !spot) return; wide = innerWidth; if (!spot && y > 4) for (const [e, t, h] of map) if (t <= y + 2) spot = [e, (y - t) / h]; if (!spot) return; put(); requestAnimationFrame(() => requestAnimationFrame(put)); clearTimeout(tm); tm = setTimeout(() => { put(); spot = null; y = scrollY; chart(); }, 300); });
}

// ---------- the plant he could not draw in 8th standard draws itself as you read ----------
if (!still) {
  const box = $('#words'), beats = [...box.querySelectorAll('.beat')], lines = [...box.querySelectorAll('#plant path[data-b]')].map(e => [e, +e.dataset.b, +e.dataset.l, -1]), labs = [...box.querySelectorAll('.lab')], end = $('#still'), pl = $('#plant'), N = beats.length; let at = -1, run = false, then = 0, stir = 0;
  const want = () => { const r = box.getBoundingClientRect(), h = $('#stage').offsetHeight; return Math.max(0, -r.top / (h * .46)); }, near = () => { const r = box.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; };
  const calm = w => { if (w >= 11.90) return w < (11.90 + 12.62) / 2 ? 11.90 : Math.max(w, 12.62); const k = Math.floor(w), f = w - k; return k < N - 1 && f > .83 ? (f < .93 ? k + .83 : k + 1.13) : k && k < N && f < .13 ? k + .13 : w; }; // never rest where one line has gone and the next has not come
  const show = b => {
    for (const l of lines) { const v = Math.max(0, Math.min(1, (b - l[1]) / l[2])); if (v !== l[3]) { l[3] = v; l[0].style.strokeDashoffset = 1.02 * (1 - v); l[0].style.visibility = v ? 'visible' : 'hidden'; } }
    pl.style.setProperty('--r', sm(10.15, 10.75, b).toFixed(3)); labs.forEach(e => { e.style.opacity = sm(+e.dataset.b, +e.dataset.b + .15, b); });
    beats.forEach((e, k) => { const o = (k ? sm(k - .04, k + .12, b) : 1) * (1 - sm(k === N - 1 ? 11.95 : k + .84, k === N - 1 ? 12.15 : k + .96, b)); e.style.opacity = o.toFixed(3); e.style.transform = `translateY(${((k ? 1 - sm(k - .04, k + .2, b) : 0) * 16).toFixed(1)}px)`; });
    const z = sm(12.2, 12.6, b); end.style.opacity = z; end.style.transform = `translateY(${((1 - z) * 14).toFixed(1)}px)`;
  };
  const go = now => { if (!near() || document.hidden) { if (chalk) chalk.gain.setTargetAtTime(0, ac.currentTime, .05); run = false; return; } const d = Math.min(.05, (now - then) / 1000), idle = now - stir > 180, w = idle ? calm(want()) : want(), was = at; then = now; at = at < 0 || Math.abs(w - at) > 2.5 ? w : at + Math.max(-2.4 * d, Math.min(1.7 * d, (w - at) * Math.min(1, d * 6))); show(at); beat = window.beatNow = at; if (loud && chalk) { const v = Math.abs(at - was) / Math.max(d, .004), f = at % 1; chalk.gain.setTargetAtTime(f < .9 && (at < 7.7 || at > 10 && at < 11.2) ? Math.min(.014, v * .01) : 0, ac.currentTime, .04); listen(); } if (idle && Math.abs(w - at) < .001) { if (chalk) chalk.gain.setTargetAtTime(0, ac.currentTime, .05); run = false; return; } requestAnimationFrame(go); };
  const kick = () => { stir = performance.now(); if (!run && near()) { run = true; then = performance.now(); requestAnimationFrame(go); } }; addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); document.addEventListener('visibilitychange', kick); show(0); kick();
}

// ---------- the message turns one line at a time as well ----------
if (!still) {
  const box = $('#words'), R = [.35, 1.55, 2.55, 3.55, 4.55, 5.55, 6.55, 7.55, 8.55, 9.55, 11.4, 13.1], unit = () => $('#stage').offsetHeight * .46, y = k => topOf(box) + R[k] * unit(), inside = () => { const r = box.getBoundingClientRect(); return r.top <= 1 && r.bottom > innerHeight * 1.02; }; let home = -1, held = false, tm, mine = 0, way = 0, y0 = scrollY;
  const near = () => { const b = (scrollY - topOf(box)) / unit(); let k = 0; R.forEach((v, i) => { if (Math.abs(v - b) < Math.abs(R[k] - b)) k = i; }); return k; }, put = k => { home = k; mine = performance.now(); scrollTo({ top: y(k), behavior: 'instant' }); };
  const settle = () => { if (held || document.hidden) return; if (!inside()) { home = -1; return; } if (home < 0) return put(way < 0 ? near() : Math.min(near(), 1) && 0); const d = (scrollY - y(home)) / unit(); if (Math.abs(d) < .12) return Math.abs(d) > .01 ? put(home) : 0; if (d > 0 && home === R.length - 1) return scrollTo({ top: topOf($('#board')) - 10, behavior: 'smooth' }); if (d < 0 && !home) return; put(Math.max(0, Math.min(R.length - 1, home + Math.sign(d) * Math.max(1, Math.floor(Math.abs(d) / 3.4))))); };
  const later = () => { clearTimeout(tm); tm = setTimeout(settle, 130); }; addEventListener('scroll', () => { if (scrollY !== y0) way = scrollY > y0 ? 1 : -1; y0 = scrollY; if (performance.now() - mine > 60) later(); }, { passive: true });
  addEventListener('touchstart', () => { held = true; clearTimeout(tm); }, { passive: true }); for (const e of ['touchend', 'touchcancel']) addEventListener(e, () => { held = false; later(); }, { passive: true });
  const step = v => { if (!inside()) return false; const k = (home < 0 ? near() : home) + v; if (k < 0) return false; if (k >= R.length) { scrollTo({ top: topOf($('#board')) - 10, behavior: 'smooth' }); return true; } put(k); return true; };
  $('#stage').style.cursor = 'pointer'; $('#stage').addEventListener('click', e => { if (!String(getSelection())) step(e.clientX < innerWidth * .28 ? -1 : 1); });
  addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; const v = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ' ': e.shiftKey ? -1 : 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (v && step(v)) e.preventDefault(); });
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
    cv.style.backgroundImage = `url(img/${s.n}_${fmt()}.jpg)`; kind.dataset.en = s.real ? 'Photograph' : 'Recreated with AI'; kind.textContent = kind.dataset.en; kind.classList.toggle('dark', !!s.white || s.ink === fmt()); kind.classList.toggle('off', end && s.n === '12night'); $('#top').classList.remove('off'); road.classList.toggle('off', end); road.classList.toggle('dark', !!s.white); hoop.style.transform = `translateX(${x}px)`; window.walk = { x, w: roadW, i }; says.forEach((e, k) => e.style.setProperty('--o', i === k ? 1 : 0)); mixSound(i, 0); };
  addEventListener('scroll', f, { passive: true }); addEventListener('resize', () => { measure(); f(); }); f(); }
