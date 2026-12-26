// The four atelier pieces, also built in code. Each returns a group about two units tall, centred on the origin.
import * as THREE from 'three';
import { twin } from './car.js';

const M = (color, metalness, roughness, o = {}) => new THREE.MeshPhysicalMaterial({ color, metalness, roughness, ...o });
const nickel = M('#d8d0c8', 1, .17), satin = M('#8f8b88', 1, .36), black = M('#0a0a0b', .3, .38), lacquer = M('#4a040b', .3, .25, { clearcoat: 1, clearcoatRoughness: .02 });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const lathe = (pts, m, n = 128) => mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), m);
const rrect = (w, h, r, S = THREE.Shape) => { const s = new S(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0); s.lineTo(w / 2, h / 2 - r); s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2); s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI); s.lineTo(-w / 2, -h / 2 + r); s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5); return s; };
const slab = (shape, d, m, b = .012) => mesh(new THREE.ExtrudeGeometry(shape, { depth: d, bevelSize: b, bevelThickness: b, bevelSegments: 4, curveSegments: 32 }), m);
const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

export function shifter() {
  const g = new THREE.Group();
  const base = slab(rrect(1.7, 1.9, .09), .34, black, .02); base.rotation.x = -Math.PI / 2; base.position.y = -.95; g.add(base);
  const top = rrect(1.42, 1.6, .06), gate = new THREE.Path(), w = .062, L = .5, X = [-.36, 0, .36];
  // one connected six-speed gate, traced clockwise
  gate.moveTo(X[0] - w, L);
  gate.lineTo(X[0] - w, -L); gate.lineTo(X[0] + w, -L); gate.lineTo(X[0] + w, -w); gate.lineTo(X[1] - w, -w); gate.lineTo(X[1] - w, -L); gate.lineTo(X[1] + w, -L); gate.lineTo(X[1] + w, -w);
  gate.lineTo(X[2] - w, -w); gate.lineTo(X[2] - w, -L); gate.lineTo(X[2] + w, -L); gate.lineTo(X[2] + w, L); gate.lineTo(X[2] - w, L); gate.lineTo(X[2] - w, w); gate.lineTo(X[1] + w, w); gate.lineTo(X[1] + w, L); gate.lineTo(X[1] - w, L); gate.lineTo(X[1] - w, w);
  gate.lineTo(X[0] + w, w); gate.lineTo(X[0] + w, L); gate.closePath();
  top.holes.push(gate);
  const plate = slab(top, .05, nickel, .008); plate.rotation.x = -Math.PI / 2; plate.position.y = -.5; g.add(plate);
  const pit = mesh(new THREE.PlaneGeometry(1.2, 1.3), new THREE.MeshBasicMaterial({ color: '#020202' }), 0, -.49, 0); pit.rotation.x = -Math.PI / 2; g.add(pit);
  for (const x of [-.62, .62]) for (const z of [-.7, .7]) g.add(mesh(new THREE.CylinderGeometry(.036, .04, .03, 6), satin, x, -.43, z));
  const lever = new THREE.Group(); lever.position.set(0, -.5, 0);
  lever.add(lathe([[0, 0], [.05, 0], [.046, .1], [.034, .9], [.05, .94], [.062, .96], [.062, 1.0], [.05, 1.02], [.05, 1.06]], M('#e6dfd8', 1, .42)));
  const knob = mesh(new THREE.SphereGeometry(.2, 64, 48), lacquer, 0, 1.23, 0); lever.add(knob);
  const cap = mesh(new THREE.CylinderGeometry(.085, .085, .03, 64), nickel, 0, 1.42, 0); lever.add(cap);
  lever.rotation.z = -.05; lever.rotation.x = .07; g.add(lever);
  return g;
}

export function clock() {
  const g = new THREE.Group();
  const dial = paint(1024, 1024, x => {
    x.fillStyle = '#0b090a'; x.fillRect(0, 0, 1024, 1024); x.translate(512, 512);
    for (let i = 0; i < 60; i++) { x.save(); x.rotate(i * Math.PI / 30); x.fillStyle = i % 5 ? '#8f8580' : '#efe6df'; x.fillRect(i % 5 ? -2 : -5, -452, i % 5 ? 4 : 10, i % 5 ? 26 : 62); x.restore(); }
    x.fillStyle = '#efe6df'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '500 84px "Mona Sans", Arial, sans-serif'; x.fontStretch = 'expanded';
    [[12, 0, -330], [3, 330, 6], [6, 0, 336], [9, -330, 6]].forEach(([n, a, b]) => x.fillText(n, a, b));
    x.font = '500 34px "Mona Sans", Arial, sans-serif'; x.letterSpacing = '8px'; x.fillText('CORVANE', 0, -170);
  });
  const c = new THREE.Group();
  const shell = lathe([[0, -.34], [.8, -.34], [.92, -.28], [.96, -.1], [.96, .06], [1.0, .1], [1.0, .19], [.97, .23], [.93, .23], [.885, .14], [.885, .1]], nickel); shell.rotation.x = Math.PI / 2; c.add(shell);
  for (let i = 0; i < 60; i++) { const k = mesh(new THREE.BoxGeometry(.03, .05, .07), nickel); const a = i * Math.PI / 30; k.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, .145); k.rotation.z = a; c.add(k); }
  c.add(mesh(new THREE.CircleGeometry(.89, 96), new THREE.MeshPhysicalMaterial({ map: dial, roughness: .55, specularIntensity: .5 }), 0, 0, .11));
  const hand = (w, l, m, a, z) => { const s = new THREE.Shape(); s.moveTo(-w * .7, -.09); s.lineTo(w * .7, -.09); s.lineTo(w * .35, l); s.lineTo(-w * .35, l); const h = slab(s, .008, m, .003); h.position.z = z; h.rotation.z = -a; c.add(h); };
  const t = Math.PI * 2; hand(.034, .46, nickel, t * (10 + 9 / 60) / 12, .13); hand(.026, .7, nickel, t * 9 / 60, .15); hand(.009, .76, M('#c4101e', .2, .3), t * 36 / 60, .17);
  const pin = mesh(new THREE.CylinderGeometry(.05, .05, .05, 48), nickel, 0, 0, .18); pin.rotation.x = Math.PI / 2; c.add(pin);
  c.rotation.x = -.16; c.position.y = .08; g.add(c);
  const foot = slab(rrect(1.1, .5, .05), .12, lacquer, .015); foot.rotation.x = -Math.PI / 2; foot.position.set(0, -1.08, -.05); g.add(foot);
  return g;
}

export function key(lacquer) {
  const g = new THREE.Group(), k = new THREE.Group();
  const body = slab(rrect(.78, 1.25, .3), .16, lacquer, .05); body.position.z = -.08; k.add(body);
  const ring = rrect(.86, 1.33, .34); ring.holes.push(rrect(.76, 1.23, .29, THREE.Path)); const rim = slab(ring, .1, nickel, .014); rim.position.z = -.05; k.add(rim);
  const seal = lathe([[0, .02], [.17, .02], [.19, .0], [.2, -.03]], nickel, 96); seal.rotation.x = Math.PI / 2; seal.position.set(0, .22, .135); k.add(seal);
  const arc = mesh(new THREE.TorusGeometry(.105, .014, 16, 64, Math.PI * 1.45), black, 0, .22, .157); arc.rotation.z = Math.PI * .28; k.add(arc);
  for (const y of [-.12, -.32]) { const b = slab(rrect(.34, .1, .05), .02, nickel, .008); b.position.set(0, y, .12); k.add(b); }
  const blade = new THREE.Shape(); blade.moveTo(-.1, 0); blade.lineTo(-.1, -.98); blade.lineTo(0, -1.1); blade.lineTo(.09, -1.0);
  for (const [x, y] of [[.05, -.92], [.1, -.84], [.04, -.76], [.09, -.66], [.05, -.56], [.1, -.46], [.06, -.36], [.1, -.26]]) blade.lineTo(x, y); blade.lineTo(.1, 0);
  const steel = slab(blade, .035, satin, .006); steel.position.set(0, -.64, -.02); k.add(steel);
  const groove = mesh(new THREE.BoxGeometry(.02, .8, .06), black, -.035, -1.12, 0); k.add(groove);
  const loop = mesh(new THREE.TorusGeometry(.17, .022, 20, 80), nickel, 0, .78, 0); loop.rotation.y = .5; k.add(loop);
  k.position.y = .32; k.rotation.set(-.1, 0, -.42); g.add(k);
  return g;
}

export function deskModel(car) {
  const g = new THREE.Group(), c = twin(car); c.scale.setScalar(.5); c.position.y = -.42; g.add(c);
  const plinth = slab(rrect(2.75, 1.3, .03), .2, black, .012); plinth.rotation.x = -Math.PI / 2; plinth.position.y = -.645; g.add(plinth);
  const tag = mesh(new THREE.PlaneGeometry(.62, .085), new THREE.MeshPhysicalMaterial({ metalness: .9, roughness: .3, map: paint(1024, 140, x => { x.fillStyle = '#d8d0c8'; x.fillRect(0, 0, 1024, 140); x.fillStyle = '#141012'; x.font = '600 62px "Mona Sans", Arial, sans-serif'; x.letterSpacing = '14px'; x.textAlign = 'center'; x.fillText('NOCTURNE 1:18', 512, 92); }) }), 0, -.545, .664); g.add(tag);
  return g;
}
