import * as THREE from 'three';
import { makeCar, twin, studio, paints } from './car.js';
import { shifter, clock, key, deskModel } from './objects.js';

// Motion is the current name of Framer Motion; this is its build for plain JavaScript.
const { animate, scroll } = window.Motion;
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mix = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;

/* ---------- content: edit here ---------- */
const rims = { nickel: { name: 'Nickel', color: '#a29d99' }, smoke: { name: 'Smoke', color: '#2c2a2c' }, copper: { name: 'Old copper', color: '#94573d' } };
const figures = [['Power', '612', 'hp'], ['Weight, dry', '1,240', 'kg'], ['0 to 100 km/h', '3.3', 's'], ['Top speed', '318', 'km/h'], ['Engine', '4.2', 'litre V8'], ['Redline', '8,600', 'rpm'], ['Gears', '6', 'by hand'], ['Screens', '0', '']];
const pieces = [
  ['shifter', 'Six-speed gate', 'The lever and open gate from the car, mounted for a desk. It clicks properly.', '€1,850'],
  ['clock', 'Dashboard clock', 'The centre dial from the Nocturne in a turned nickel case. Wound once a week.', '€2,400'],
  ['model', 'Nocturne, 1:18', 'Finished in whichever paint you picked above.', '€690'],
  ['key', 'The key', 'Lacquered to match your car. Sold only with one, but worth looking at.', 'With the car'],
];
const events = [['2027-03-19', '19 to 21 March 2027', 'First public showing', 'Turin'], ['2027-05-08', '8 May 2027', 'Night drive and supper', 'Antwerp'], ['2027-06-26', '26 to 27 June 2027', 'Hill climb weekend', 'Graz'], ['2027-09-11', '11 September 2027', 'Atelier open day', 'Antwerp']];

$('figures').innerHTML = figures.map(([k, v, u]) => `<div><dd>${v}<small>${u}</small></dd><dt>${k}</dt></div>`).join('');
$('pieces').innerHTML = pieces.map(([id, n, t, p]) => `<article><canvas data-piece="${id}" width="1040" height="1040" role="img" aria-label="${n}"></canvas><h3>${n}</h3><p>${t}</p><b>${p}</b></article>`).join('');
$('events').innerHTML = events.map(([d, w, n, c]) => `<li><time datetime="${d}">${w}</time><b>${n}</b><span>${c}</span></li>`).join('');
const chip = (g, id, o) => { const c = new THREE.Color(o.color), hi = c.clone().lerp(new THREE.Color('#fff'), .28), lo = c.clone().multiplyScalar(.4); const b = g === 'paint' ? c.clone().multiplyScalar(2.6) : c; return `<label title="${o.name}"><input type="radio" name="${g}" id="${g}-${id}" value="${id}" aria-label="${o.name}"><i style="--c:#${b.getHexString()};--hi:#${hi.getHexString()};--lo:#${lo.getHexString()}"></i></label>`; };
$('paints').innerHTML = Object.entries(paints).map(([k, o]) => chip('paint', k, o)).join('');
$('rims').innerHTML = Object.entries(rims).map(([k, o]) => chip('rim', k, o)).join('');

/* ---------- state that survives a page update ---------- */
const kept = window.claude?.hot?.data ?? {};
const pick = { paint: paints[kept.paint] ? kept.paint : 'garnet', rim: rims[kept.rim] ? kept.rim : 'nickel' };
for (const k of ['name', 'email', 'note']) if (kept[k]) $(k).value = kept[k];
window.claude?.hot?.snapshot?.(() => ({ ...pick, name: $('name').value, email: $('email').value, note: $('note').value }));

/* ---------- scene ---------- */
const stage = $('stage');
const renderer = new THREE.WebGLRenderer({ canvas: stage, alpha: true, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(studio(), 0, .1, 60, { size: 512 }).texture;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
scene.environment = env; scene.environmentIntensity = calm ? 1 : 0;

const phone = innerWidth <= 760;
const car = makeCar(paints[pick.paint], phone ? .7 : 1), { mats, uniforms } = car.userData;
const table = new THREE.Group(), mirror = twin(car); mirror.scale.y = -1; table.add(car, mirror); scene.add(table);
mats.rim.color.set(rims[pick.rim].color);

// Polished floor: a see-through sheet over the mirrored car, with the soft shadow under it and the lamp beams on it.
const floorU = { uLamp: uniforms.uLamp, uTurn: { value: 0 }, uLight: { value: 1 } };
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: floorU,
  vertexShader: 'varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 q; uniform float uLamp,uTurn,uLight;
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }
    void main(){
      float c=cos(uTurn), s=sin(uTurn); vec2 p=vec2(c*q.x-s*q.y, s*q.x+c*q.y);
      vec2 b=max(abs(p)-vec2(1.95,.62),0.); float under=exp(-dot(b,b)*9.);
      float r=length(q*vec2(.8,1.)); float pool=exp(-r*r*.085)*uLight;
      vec3 col=mix(vec3(.047,.035,.043), vec3(.150,.118,.128), pool);
      col=mix(col, vec3(.006,.004,.005), under*.93);
      float beam=0.; for(int i=0;i<2;i++){ vec2 l=vec2(p.x-2.0, p.y-(i==0?.72:-.72)); if(l.x>0.){ float w=.2+l.x*.26; beam+=exp(-l.y*l.y/(w*w))*exp(-l.x*.36)*smoothstep(0.,.9,l.x); } }
      col+=vec3(1.,.93,.83)*beam*.34*uLamp;
      float back=0.; if(p.x<-2.1) back=exp(-(p.x+2.1)*(p.x+2.1)*1.6)*exp(-p.y*p.y*.9); col+=vec3(.5,.01,.015)*back*.34*(.35+uLamp);
      col+=(hash(gl_FragCoord.xy)-.5)/255.*1.6;
      gl_FragColor=vec4(col, mix(.82,1.,smoothstep(1.2,3.,r))*(1.-smoothstep(6.,15.,r)));
    }` }));
scene.add(floor);

// Glow around the lamps once the engine is on.
const halo = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,248,238,1)'); g.addColorStop(.12, 'rgba(255,240,222,.42)'); g.addColorStop(.4, 'rgba(255,225,200,.09)'); g.addColorStop(1, 'rgba(255,220,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
const flares = [1, -1].map(d => { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0, toneMapped: false })); f.position.set(1.93, .73, d * .72); car.add(f); return f; });

/* ---------- camera path: one pose per section, joined by scroll ---------- */
// a: angle round the car in degrees, r: distance, y: height, t: what it looks at, w: width of view, s: where the car sits on screen (right, up)
const poses = {
  hero: { a: 41, r: 6.7, y: 1.05, t: [0, .55, 0], w: 43, s: [0, -.13], p: [0, .07], pw: 40 },
  nose: { a: 33, r: 3.1, y: .85, t: [1.35, .5, .3], w: 54, s: [.25, 0], p: [0, .2] },
  wheel: { a: 80, r: 2.9, y: .5, t: [1.33, .42, .8], w: 46, s: [-.26, 0], p: [0, .2], pw: 34 },
  flank: { a: 90, r: 8.2, y: .85, t: [0, .55, 0], w: 38, s: [0, .03], p: [0, .2], pw: 38 },
  deck: { a: 137, r: 4.3, y: 2.7, t: [-.65, .65, 0], w: 56, s: [-.25, .02], p: [0, .2] },
  tail: { a: 154, r: 4.3, y: 1.1, t: [-1.2, .5, 0], w: 52, s: [.24, 0], p: [0, .2] },
  start: { a: 341, r: 6.6, y: .62, t: [0, .5, 0], w: 49, s: [.2, 0], p: [0, .2], pw: 34, e: .45 },
  build: { a: 402, r: 7.4, y: 1.5, t: [0, .5, 0], w: 54, s: [.16, 0], p: [0, .2], pw: 42 },
};
const stops = [...document.querySelectorAll('.stop')].map(el => ({ el, pose: poses[el.dataset.key] }));
let W = 1, H = 1, small = false, marks = [], end = 0;
function measure() {
  W = innerWidth; H = stage.clientHeight || innerHeight; small = W <= 760;
  renderer.setPixelRatio(Math.min(Math.max(1.5, Math.min(devicePixelRatio, 2.5)), Math.max(1, Math.sqrt(6.5e6 / (W * H)))));
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  marks = stops.map(({ el }) => { const top = el.getBoundingClientRect().top + scrollY; return el.id === 'top' ? 0 : top + (small ? el.offsetHeight - innerHeight : (el.offsetHeight - innerHeight) / 2); });
  end = document.querySelector('.solid').getBoundingClientRect().top + scrollY;
  dirty = true;
}
let dirty = true, target = 0, at = 0, spin = 0, spinTo = 0, glide = 0, sway = 0, swayTo = 0, shake = 0;
function readScroll() {
  const y = scrollY; let i = 0;
  while (i < marks.length - 2 && y > marks[i + 1]) i++;
  const f = clamp((y - marks[i]) / Math.max(1, marks[i + 1] - marks[i]), 0, 1);
  target = i + THREE.MathUtils.smootherstep(f, .1, .9);
  if (calm) target = Math.round(target);
  $('bar').classList.toggle('on', y > end - 70);
  const h = clamp(y / innerHeight, 0, 1);
  $('word').style.opacity = clamp(1 - h * 1.6, 0, 1); $('word').style.transform = calm ? '' : `translateY(${-h * 34}vh)`;
  dirty = true;
}
const eye = new THREE.Vector3(), look = new THREE.Vector3();
function place() {
  const i = Math.min(stops.length - 2, Math.floor(at)), f = at - i, A = stops[i].pose, B = stops[i + 1].pose;
  const v = k => mix(A[k], B[k], f), sA = small ? A.p : A.s, sB = small ? B.p : B.s;
  const a = v('a') * Math.PI / 180, r = v('r'), wide = mix(small && A.pw || A.w, small && B.pw || B.w, f) * Math.PI / 180;
  look.set(...[0, 1, 2].map(k => mix(A.t[k], B.t[k], f)));
  eye.set(look.x + Math.cos(a) * r, v('y'), look.z + Math.sin(a) * r);
  if (shake) eye.y += (Math.random() - .5) * shake;
  camera.position.copy(eye); camera.lookAt(look);
  camera.fov = 2 * Math.atan(Math.tan(wide / 2) / Math.min(camera.aspect, 1.65)) * 180 / Math.PI;
  camera.setViewOffset(W, H, -mix(sA[0], sB[0], f) * W, mix(sA[1], sB[1], f) * H, W, H);
  // the turntable only counts in the last section
  const own = clamp(at - (stops.length - 2), 0, 1);
  table.rotation.y = spin * own; floorU.uTurn.value = -spin * own;
  scene.environmentRotation.y = sway + mix(A.e || 0, B.e || 0, f);
}

/* ---------- paint, wheels, turntable ---------- */
function choose(kind, id, now) {
  pick[kind] = id; $(kind + '-' + id).checked = true;
  $(kind + 'Name').textContent = (kind === 'paint' ? paints : rims)[id].name;
  $('chosen').textContent = `Your build so far: ${paints[pick.paint].name} paint, ${rims[pick.rim].name.toLowerCase()} wheels.`;
  const targets = kind === 'paint' ? [mats.paint, mats.cabin, mats.plain] : [mats.rim], o = (kind === 'paint' ? paints : rims)[id];
  const from = targets[0].color.clone(), to = new THREE.Color(o.color), m0 = targets[0].metalness, r0 = targets[0].roughness;
  const step = v => { for (const m of targets) { m.color.lerpColors(from, to, v); if (o.metal != null) { m.metalness = mix(m0, o.metal, v); m.roughness = mix(r0, o.rough, v); } } dirty = true; };
  if (now || calm) step(1); else animate(0, 1, { duration: .7, ease: 'easeInOut', onUpdate: step, onComplete: () => ['model', 'key'].forEach(id => made[id] && drawPiece(id)) });
}
for (const k of ['paint', 'rim']) { choose(k, pick[k], true); $(k + 's').addEventListener('change', e => choose(k, e.target.value)); }

const turn = $('turn'); let drag = null;
const turned = () => { turn.setAttribute('aria-valuenow', Math.round(((spinTo * 180 / Math.PI) % 360 + 360) % 360)); dirty = true; };
turn.addEventListener('pointerdown', e => { drag = { x: e.clientX }; glide = 0; turn.setPointerCapture(e.pointerId); });
turn.addEventListener('pointermove', e => { if (!drag) return; const d = (e.clientX - drag.x) * .008; drag.x = e.clientX; spinTo += d; glide = d; turned(); });
for (const t of ['pointerup', 'pointercancel']) turn.addEventListener(t, () => { drag = null; if (!calm) spinTo += glide * 9; turned(); });
turn.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) { e.preventDefault(); spinTo += d * .26; turned(); } });
if (!calm) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { swayTo = (e.clientX / innerWidth - .5) * .55; dirty = true; } });

/* ---------- engine ---------- */
let engine = null, running = false, revving = false, rpm = 0;
function sound() {
  const ac = new (window.AudioContext || window.webkitAudioContext)(), out = ac.createGain(), low = ac.createBiquadFilter(), shape = ac.createWaveShaper(), comp = ac.createDynamicsCompressor();
  shape.curve = Float32Array.from({ length: 1024 }, (_, i) => Math.tanh((i / 512 - 1) * 2.6));
  low.type = 'lowpass'; low.Q.value = .8; out.gain.value = 0;
  // Firing frequency of a V8 is four pulses per turn; the rest are its halves and harmonics.
  const osc = [[.5, .5, 'sawtooth'], [1, .55, 'sawtooth'], [1.006, .3, 'square'], [2, .24, 'sawtooth'], [.25, .3, 'triangle'], [3.01, .1, 'sawtooth']].map(([k, g, type]) => { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; v.gain.value = g * .34; o.connect(v).connect(shape); o.start(); return [o, k]; });
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const hiss = ac.createBufferSource(), hv = ac.createGain(); hiss.buffer = buf; hiss.loop = true; hv.gain.value = .09; hiss.connect(hv).connect(shape); hiss.start();
  shape.connect(low).connect(out).connect(comp).connect(ac.destination);
  return { ac, set(r, on) { const t = ac.currentTime, f = r / 60 * 4; for (const [o, k] of osc) o.frequency.setTargetAtTime(Math.max(8, f * k), t, .03); low.frequency.setTargetAtTime(260 + r * .42, t, .05); out.gain.setTargetAtTime(on ? .16 + r / 8600 * .2 : 0, t, on ? .06 : .16); } };
}
let blip = 0;
function ignite(on) {
  running = on;
  document.body.classList.toggle('running', on);
  $('ignite').textContent = on ? 'Switch it off' : 'Start the engine'; $('ignite').setAttribute('aria-pressed', on); $('rev').hidden = !on;
  if (on) { try { engine ??= sound(); engine.ac.resume(); } catch (e) { engine = null; } blip = performance.now() + 520; }
  else hold(false);
  const from = uniforms.uLamp.value, to = on ? 1 : 0;
  if (calm) uniforms.uLamp.value = to;
  else if (on) animate(0, 1, { duration: .9, onUpdate: v => { uniforms.uLamp.value = v < .16 ? v * 4 : v < .3 ? .12 : mix(.12, 1, (v - .3) / .7); dirty = true; } });
  else animate(from, 0, { duration: .8, onUpdate: v => { uniforms.uLamp.value = v; dirty = true; } });
  dirty = true;
}
const hold = v => { revving = v && running; $('rev').classList.toggle('held', revving); };
$('ignite').onclick = () => ignite(!running);
$('rev').addEventListener('pointerdown', e => { $('rev').setPointerCapture(e.pointerId); hold(true); });
for (const t of ['pointerup', 'pointercancel', 'blur', 'keyup']) $('rev').addEventListener(t, () => hold(false));
$('rev').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hold(true); } });
$('rev').addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('visibilitychange', () => { if (document.hidden && running) ignite(false); });

/* ---------- stills: atelier pieces and the side view ---------- */
const still = new THREE.Scene(); still.environment = env;
const pieceCam = new THREE.PerspectiveCamera(24, 1, .1, 50);
const make = { shifter: [shifter, .62, 1.5, 6.6], clock: [clock, .42, .5, 6.4], model: [() => deskModel(car), .6, 1.5, 8.6], key: [() => key(mats.plain), .5, .2, 6.6] }, made = {};
const snap = (w, h, cam, canvas) => {
  // Drawn larger than shown, then scaled down for clean edges.
  renderer.setPixelRatio(Math.min(2, 4000 / w)); renderer.setSize(w, h, false); renderer.render(still, cam);
  const x = canvas.getContext('2d'); x.clearRect(0, 0, w, h); x.imageSmoothingQuality = 'high'; x.drawImage(stage, 0, 0, stage.width, stage.height, 0, 0, w, h);
};
const restore = () => { measure(); if (scrollY < end) frame(); };
function drawPiece(id, swing = 0, keep) {
  const [f, a, y, r] = make[id], g = made[id] ??= f(), c = document.querySelector(`[data-piece=${id}]`);
  still.clear(); still.add(g); still.environmentRotation.y = swing * .5;
  pieceCam.position.set(Math.sin(a) * r, y, Math.cos(a) * r); pieceCam.lookAt(0, -.05, 0); g.rotation.y = swing;
  snap(c.width, c.height, pieceCam, c); if (!keep) restore();
}
function drawProfile() {
  const c = $('profile'), x = c.getContext('2d'), w = small ? 1100 : 2400, h = small ? 520 : 840; c.width = w; c.height = h;
  const px = w * (small ? .86 : .62) / 4.56, cam = new THREE.OrthographicCamera(-w / 2 / px, w / 2 / px, h / px - .62, -.62, .1, 30);
  const g = twin(car); still.clear(); still.add(g); still.environmentRotation.y = 0; cam.position.set(0, 0, 10);
  snap(w, h, cam, c);
  const box = new THREE.Box3().setFromObject(g), X = v => w / 2 + v * px, Y = v => h - (v + .62) * px, fs = small ? 34 : 30;
  x.strokeStyle = '#ffffff70'; x.fillStyle = '#efe7e2'; x.lineWidth = 2; x.font = `400 ${fs}px "Mona Sans", Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  const dim = (a, b, y, t) => { x.beginPath(); x.moveTo(X(a), Y(y)); x.lineTo(X(b), Y(y)); for (const v of [a, b]) { x.moveTo(X(v), Y(y) - 12); x.lineTo(X(v), Y(y) + 12); } x.stroke(); const tw = x.measureText(t).width + 36; x.clearRect(X((a + b) / 2) - tw / 2, Y(y) - fs, tw, fs * 2); x.fillText(t, X((a + b) / 2), Y(y)); };
  const mm = v => (Math.round(v * 200) * 5).toLocaleString('en') + ' mm';
  dim(-1.33, 1.33, -.19, mm(2.66)); dim(box.min.x, box.max.x, -.45, mm(box.max.x - box.min.x));
  if (!small) { const vx = X(box.min.x) - 70; x.beginPath(); x.moveTo(vx, Y(0)); x.lineTo(vx, Y(box.max.y)); for (const v of [0, box.max.y]) { x.moveTo(vx - 12, Y(v)); x.lineTo(vx + 12, Y(v)); } x.stroke(); x.textAlign = 'right'; x.fillText(mm(box.max.y), vx - 26, Y(box.max.y / 2)); }
  x.strokeStyle = '#ffffff30'; x.beginPath(); x.moveTo(0, Y(0)); x.lineTo(w, Y(0)); x.stroke();
}
document.querySelectorAll('[data-piece]').forEach(c => {
  let asked = 0;
  if (!calm) c.addEventListener('pointermove', e => { if (scrollY < end || e.pointerType !== 'mouse' || asked) return; asked = requestAnimationFrame(() => { asked = 0; const b = c.getBoundingClientRect(); drawPiece(c.dataset.piece, ((e.clientX - b.left) / b.width - .5) * 1.5, true); dirty = true; needSize = true; }); });
});
let needSize = false;

const slide = d => $('pieces').scrollBy({ left: d * ($('pieces').children[0].offsetWidth + 4), behavior: calm ? 'auto' : 'smooth' });
$('prev').onclick = () => slide(-1); $('next').onclick = () => slide(1);
$('pieces').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); slide(d); } });
$('form').onsubmit = e => { e.preventDefault(); $('form').reset(); $('sent').textContent = 'This is a sample site, so your enquiry was not sent or saved.'; };

/* ---------- frame loop: draws only when something changed ---------- */
function frame() {
  place();
  const l = uniforms.uLamp.value, facing = camera.position.x > 1 ? 1 : 0;
  flares.forEach(f => { f.material.opacity = l * .6 * facing; f.scale.setScalar(.35 + l * 1.15); });
  floorU.uLight.value = scene.environmentIntensity;
  renderer.render(scene, camera);
}
let last = 0;
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  if (running || rpm > 1) {
    const aim = !running ? 0 : revving ? 8450 + Math.sin(now * .05) * 150 : now < blip ? 3900 : 950 + Math.sin(now * .011) * 28;
    rpm += (aim - rpm) * (1 - Math.exp(-dt * (aim > rpm ? 3.6 : 2.3)));
    engine?.set(rpm, running); $('rpm').textContent = (Math.round(rpm / 10) * 10).toLocaleString('en'); $('needle').style.transform = `scaleX(${clamp(rpm / 8600, 0, 1)})`;
    shake = calm ? 0 : rpm / 8600 * .0055; dirty = true;
    if (!running && rpm < 30) { rpm = 0; shake = 0; $('rpm').textContent = 0; $('needle').style.transform = 'scaleX(0)'; }
    if (running && scrollY > end) ignite(false);
  }
  if (!dirty || scrollY > end) return;
  if (needSize) { needSize = false; measure(); }
  const k = 1 - Math.exp(-dt * 7);
  at = calm ? target : mix(at, target, k); spin = calm ? spinTo : mix(spin, spinTo, k); sway = mix(sway, swayTo, k * .6);
  dirty = Math.abs(at - target) + Math.abs(spin - spinTo) + Math.abs(sway - swayTo) > .0004;
  frame();
}

addEventListener('resize', () => { measure(); readScroll(); });
measure(); readScroll(); at = target;
await renderer.compileAsync(scene, camera).catch(() => {});
frame();
document.body.classList.add('lit');
// The studio lights come up on the car.
if (!calm) animate(0, 1, { duration: 2.4, ease: [.3, 0, .2, 1], onUpdate: v => { scene.environmentIntensity = v; dirty = true; } });
scroll(() => readScroll());
new ResizeObserver(() => { if (!needSize) { measure(); readScroll(); } }).observe(document.querySelector('main'));
requestAnimationFrame(tick);
// Stills are drawn just before they come into view.
document.fonts.ready.then(() => {
  const see = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; see.unobserve(e.target); e.target.id === 'profile' ? (drawProfile(), restore()) : drawPiece(e.target.dataset.piece); }), { rootMargin: '900px' });
  see.observe($('profile')); document.querySelectorAll('[data-piece]').forEach(c => see.observe(c));
});
