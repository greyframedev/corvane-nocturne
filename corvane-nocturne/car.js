// The whole car is built here in code: no model files. Units are metres, +x is the nose, y is up.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- smooth surfaces from a grid of control points ---------- */
const basis = t => { const u = 1 - t; return [u * u * u / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6, t * t * t / 6]; };
const clampEnds = a => [a[0], a[0], ...a, a.at(-1), a.at(-1)];

// rows run tail to nose; each row runs from the sill up to the centre line and is mirrored here.
function surface(rows, nu, nv) {
  const net = clampEnds(rows.map(r => clampEnds([...r.map(([x, y, z]) => [x, y, z]), ...r.slice(0, -1).reverse().map(([x, y, z]) => [x, y, -z])])));
  const su = net.length - 3, sv = net[0].length - 3, pos = [], uv = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const a = Math.min(i / nu * su, su - 1e-6), b = Math.min(j / nv * sv, sv - 1e-6), ia = a | 0, ib = b | 0, A = basis(a - ia), B = basis(b - ib);
    let x = 0, y = 0, z = 0;
    for (let k = 0; k < 4; k++) for (let l = 0; l < 4; l++) { const w = A[k] * B[l], p = net[ia + k][ib + l]; x += w * p[0]; y += w * p[1]; z += w * p[2]; }
    pos.push(x, y, z); uv.push(i / nu, 1 - Math.abs(j / nv * 2 - 1));
    if (i < nu && j < nv) { const q = i * (nv + 1) + j; idx.push(q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const flat = (x, ...yz) => yz.map(([y, z]) => [x, y, z]);

const WHEELS = { f: { x: 1.33, r: .362, w: .27, z: .82 }, r: { x: -1.33, r: .38, w: .34, z: .815 } };

//              sill        low side    mid side    shoulder    crest       inner       centre
const bodyNet = [
  [[-2.02, .2, .8], [-2.05, .2, .79], [-2.08, .2, .77], [-2.1, .2, .72], [-2.12, .2, .58], [-2.14, .2, .3], [-2.14, .2, 0]],
  [[-2.02, .2, .86], [-2.07, .3, .87], [-2.11, .42, .87], [-2.14, .5, .82], [-2.17, .5, .62], [-2.19, .48, .3], [-2.2, .48, 0]],
  [[-1.98, .18, .9], [-2.04, .32, .93], [-2.1, .55, .94], [-2.18, .76, .88], [-2.25, .82, .66], [-2.28, .81, .32], [-2.29, .81, 0]],
  flat(-1.9, [.17, .92], [.34, .97], [.6, 1.0], [.84, .97], [.93, .74], [.89, .34], [.88, 0]),
  flat(-1.62, [.15, .93], [.34, 1.0], [.62, 1.04], [.9, 1.02], [1.0, .78], [.9, .42], [.91, 0]),
  flat(-1.3, [.14, .93], [.32, 1.01], [.62, 1.05], [.93, 1.04], [1.04, .79], [.9, .46], [.92, 0]),
  flat(-.95, [.13, .93], [.28, 1.0], [.56, 1.0], [.88, 1.01], [1.0, .77], [.88, .46], [.9, 0]),
  flat(-.55, [.13, .93], [.25, .96], [.48, .86], [.8, .95], [.88, .76], [.84, .46], [.86, 0]),
  flat(-.1, [.13, .93], [.24, .94], [.46, .82], [.75, .92], [.82, .76], [.8, .46], [.8, 0]),
  flat(.4, [.13, .92], [.24, .93], [.46, .83], [.74, .92], [.8, .76], [.76, .46], [.78, 0]),
  flat(.85, [.13, .91], [.26, .93], [.5, .92], [.78, .95], [.86, .77], [.74, .44], [.76, 0]),
  flat(1.2, [.13, .9], [.3, .95], [.56, .99], [.83, .98], [.94, .76], [.7, .42], [.71, 0]),
  flat(1.52, [.13, .89], [.3, .94], [.54, .97], [.78, .95], [.87, .74], [.63, .4], [.63, 0]),
  [[1.8, .13, .88], [1.82, .26, .91], [1.84, .46, .93], [1.86, .66, .9], [1.88, .72, .7], [1.88, .54, .38], [1.9, .54, 0]],
  [[1.92, .13, .86], [1.96, .22, .88], [2.0, .38, .88], [2.04, .54, .84], [2.12, .56, .66], [2.2, .46, .36], [2.24, .47, 0]],
  [[1.94, .13, .85], [1.98, .18, .86], [2.03, .27, .86], [2.08, .36, .82], [2.18, .36, .64], [2.28, .34, .34], [2.32, .35, 0]],
  [[1.92, .13, .84], [1.96, .13, .84], [2.0, .13, .83], [2.05, .13, .78], [2.13, .13, .6], [2.21, .13, .32], [2.24, .13, 0]],
];
//              base        side glass  rail        roof        centre
const cabinNet = [
  flat(-1.98, [.7, .42], [.76, .4], [.82, .34], [.84, .18], [.84, 0]),
  flat(-1.6, [.72, .56], [.84, .52], [.93, .42], [.98, .22], [.98, 0]),
  flat(-1.1, [.74, .7], [.92, .66], [1.06, .53], [1.13, .28], [1.13, 0]),
  flat(-.6, [.74, .79], [.96, .73], [1.13, .59], [1.21, .32], [1.215, 0]),
  flat(-.15, [.72, .82], [.95, .76], [1.14, .62], [1.225, .34], [1.235, 0]),
  flat(.22, [.7, .82], [.92, .76], [1.09, .62], [1.18, .36], [1.2, 0]),
  [[.62, .66, .79], [.6, .84, .73], [.6, .97, .6], [.64, 1.05, .36], [.67, 1.07, 0]],
  [[.95, .62, .73], [.94, .73, .68], [.96, .82, .56], [1.02, .88, .34], [1.06, .9, 0]],
  [[1.2, .56, .62], [1.2, .62, .58], [1.24, .67, .48], [1.32, .7, .3], [1.36, .71, 0]],
];

/* ---------- body shader: openings, shut lines, lamps and trim are drawn by distance, so they stay sharp up close ---------- */
const shapes = `
varying vec3 vP; varying vec3 vO; varying vec2 vQ;
uniform float uLamp; uniform float uCut;
float rbox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec2 turn(vec2 p, float a){ float c=cos(a), s=sin(a); return vec2(c*p.x+s*p.y, -s*p.x+c*p.y); }
float aa(float d){ float w=max(fwidth(d),1e-5); return 1.-smoothstep(-.6*w,.6*w,d); }
float stroke(float d, float w){ return aa(abs(d)-w); }
float arches(vec3 p){ float d=min(length(p.xy-vec2(${WHEELS.f.x},.362))-.4, length(p.xy-vec2(${WHEELS.r.x},.38))-.42); return max(d, .5-abs(p.z)); }
float grille(vec3 p){ float z=abs(p.z), a=rbox(vec2(z, p.y-.295-z*z*.12), vec2(.47,.085-z*.05), .05); return max(a, 1.8-p.x); }
float sideIn(vec3 p){ vec2 q=turn(p.xy-vec2(-.7,.575), -.5); float a=rbox(q, vec2(.085+q.y*.2,.19), .05); return max(a, .6-abs(p.z)); }
float rearOut(vec3 p){ float a=rbox(vec2(p.z,p.y-.53), vec2(.66,.055), .03); return max(a, p.x+1.8); }
`;
function hookShader(m, uniforms, body) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vO; varying vec2 vQ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position; vO=normal; vQ=uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + shapes)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 P=vP, N=normalize(vO); float az=abs(P.z);
        float kBlack=0., kMetal=0., kGloss=0., kDeep=0.; vec3 glow=vec3(0.); float keep=1.;
        ${body}
        diffuseColor.a*=keep; if(diffuseColor.a<.01) discard;
        diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.006), max(kBlack,kGloss));
        diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.78,.74,.7), kMetal);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(mix(roughnessFactor,.62,kBlack),.05,kGloss),.16,kMetal);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(mix(metalnessFactor,0.,max(kBlack,kGloss)),1.,kMetal);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glow;')
      .replace('#include <opaque_fragment>', 'if(!gl_FrontFacing) kDeep=1.;\noutgoingLight*=1.-.93*clamp(kDeep,0.,1.);\n#include <opaque_fragment>')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-max(kBlack,kMetal);\n#endif');
  };
  return m;
}

const bodyShader = `
  float hole=min(min(arches(P),grille(P)),min(sideIn(P),rearOut(P)));
  keep=1.-aa(hole);
  float g2=min(min(grille(P),sideIn(P)),rearOut(P));
  kMetal=max(kMetal, aa(g2-.007)*step(.0,g2+.004));
  // black sill, front lip and diffuser
  float low=P.y-(.185+.2*smoothstep(-1.85,-2.05,P.x)*(1.-smoothstep(.55,.75,az)));
  kBlack=max(kBlack, aa(low));
  // doors
  vec2 dq=P.xy-vec2(.06,.56); dq.x+=dq.y*.22*step(dq.x,0.)-dq.y*.1*step(0.,dq.x);
  float door=rbox(dq, vec2(.6,.33), .09);
  float sideOn=smoothstep(.55,.62,az);
  float cut=stroke(door,.003)*sideOn;
  // bonnet, engine cover, bumper joins
  float up=smoothstep(.25,.4,N.y);
  float bon=rbox(vec2(P.x-1.42, az), vec2(.47,.53-.25*(P.x-1.42)*(P.x-1.42)-.1*(P.x-1.42)), .1);
  cut=max(cut, stroke(bon,.0028)*up*step(P.x,2.05));
  float eng=rbox(vec2(P.x+1.42, az), vec2(.55,.5), .08);
  cut=max(cut, stroke(eng,.0028)*up*step(P.x,-.8));
  cut=max(cut, stroke(P.x+1.86+.08*(P.y-.5),.0028)*step(.7,az)*step(.36,P.y));
  // flush door handle
  vec2 hq=turn(P.xy-vec2(-.33,.7),.04); kMetal=max(kMetal, aa(rbox(hq,vec2(.075,.007),.007))*sideOn);
  // bonnet vents
  for(int i=0;i<3;i++){ vec2 v=vec2(P.x-1.4-float(i)*.062, az-.27); v.x+=v.y*.35; kDeep=max(kDeep, aa(rbox(v,vec2(.014,.125),.014))*up*step(.5,P.x)); }
  // engine louvres either side of the spine
  if(P.x<-1.4&&P.x>-2.05){ float k=mod(P.x+2.05,.062)-.031; float l=max(abs(k)-.016, abs(az-.27)-.17+.1*(-1.45-P.x)); kDeep=max(kDeep, aa(l)*up); }
  // headlamps: a black glass blade along each front wing with a fine light line
  vec2 h=turn(vec2(P.x-1.83, az-.735), -.42); float hl=rbox(h, vec2(.185,.036+.05*(h.x+.18)), .034);
  hl=max(hl,.45-P.y); float front=step(1.5,P.x)*step(.1,N.y+N.x);
  kMetal=max(kMetal, aa(hl-.005)*front); kMetal*=1.-aa(hl)*front; kGloss=max(kGloss, aa(hl)*front);
  float drl=rbox(h-vec2(.0,.022+.03*(h.x+.18)), vec2(.155,.0045), .0045);
  glow+=vec3(1.,.95,.88)*(aa(drl)*(1.2+5.*uLamp))*front;
  for(int i=0;i<3;i++){ float e=length((h-vec2(-.045+float(i)*.066,-.014))*vec2(1.,1.))-.0165; glow+=vec3(1.,.97,.92)*aa(e)*(.12+4.*uLamp)*front; kMetal=max(kMetal,stroke(e-.003,.0018)*front); }
  // tail lamp: one thin line across the whole tail
  float back=step(P.x,-1.95);
  float tl=rbox(vec2(az,P.y-.715+az*az*.02), vec2(.8,.03), .028); kGloss=max(kGloss, aa(tl)*back); 
  float tr=rbox(vec2(az,P.y-.715+az*az*.02), vec2(.775,.0065), .006); glow+=vec3(1.,.008,.006)*aa(tr)*(.9+1.3*uLamp)*back;
  kDeep=max(kDeep,cut);
`;
const cabinShader = `
  float a=vQ.y, u=vQ.x;
  float ws=rbox(vec2((u-.86)*2.2,(a-.74)), vec2(.42+.07*(1.-a),.27), .06);
  if(a>.75) ws=max(-9., rbox(vec2((u-.86)*2.2,0.), vec2(.42+.07*(1.-a),.27), .06));
  float sw=rbox(vec2((u-.565-.12*(a-.25))*2.2,a-.255), vec2(.44-.55*max(a-.2,0.),.165), .07);
  float rw=rbox(vec2((u-.17)*2.2,0.), vec2(.25,.27), .06); rw=max(rw,(.52-a));
  float gl=min(ws,min(sw,rw));
  kBlack=aa(gl-.012); kGloss=aa(gl); kBlack*=1.-kGloss;
  kMetal=stroke(sw-.018,.004);
  float b=stroke((u-.5)*2.2,.003)*step(a,.42); kBlack=max(kBlack,b);
  // slats over the engine window
  float k=mod(u*2.2,.052)-.026; kBlack=max(kBlack, aa(max(abs(k)-.012,rw+.02))); 
`;

/* ---------- wheels ---------- */
const lathe = (pts, n = 96) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); g.rotateX(Math.PI / 2); return g; };
function wheel({ r, w }, mats) {
  const g = new THREE.Group(), h = w / 2, rim = r - .075;
  const add = (geo, m) => { const o = new THREE.Mesh(geo, m); g.add(o); return o; };
  const T = [[rim - .004, -h + .02], [rim + .02, -h], [r - .025, -h + .002], [r - .006, -h + .02], [r, -h + .045]];
  for (const z of [-.3, -.1, .1, .3]) T.push([r, (z - .03) * w], [r - .009, (z - .022) * w], [r - .009, (z + .022) * w], [r, (z + .03) * w]);
  T.push([r, h - .045], [r - .006, h - .02], [r - .025, h - .002], [rim + .034, h + .001], [rim + .03, h + .004], [rim + .012, h + .002], [rim - .004, h - .012]);
  add(lathe(T, 128), mats.tyre);
  add(lathe([[rim + .001, h - .004], [rim + .005, h + .003], [rim - .004, h + .005], [rim - .012, h - .002], [rim - .02, h - .03], [rim - .03, h - .06], [rim - .035, -h + .02]], 128), mats.rim);
  // twelve blades, each dished toward the hub
  const s = new THREE.Shape(); s.moveTo(.036, -.017); s.quadraticCurveTo(.12, -.008, rim - .012, -.034); s.lineTo(rim - .012, .012); s.quadraticCurveTo(.12, .008, .036, .017);
  const blade = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelSize: .0035, bevelThickness: .0045, bevelSegments: 3, curveSegments: 14 });
  const p = blade.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = x / rim; p.setZ(i, p.getZ(i) + h - .085 + .066 * t * t + p.getY(i) * .55 * t); }
  blade.computeVertexNormals();
  add(mergeGeometries(Array.from({ length: 12 }, (_, i) => blade.clone().rotateZ(i / 12 * Math.PI * 2))), mats.rim);
  add(lathe([[0, h - .046], [.03, h - .046], [.034, h - .05], [.036, h - .07], [.056, h - .076], [.06, h - .095], [.06, h - .13]]), mats.rim);
  const nut = add(new THREE.CylinderGeometry(.026, .029, .022, 6), mats.metal); nut.rotation.x = Math.PI / 2; nut.position.z = h - .036;
  add(lathe([[.07, h - .15], [.192, h - .15], [.194, h - .153], [.194, h - .175], [.07, h - .175]]), mats.disc);
  const cal = new THREE.Shape(); cal.absarc(0, 0, .215, -.5, .5); cal.absarc(0, 0, .135, .5, -.5, true);
  const c = add(new THREE.ExtrudeGeometry(cal, { depth: .06, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 24 }), mats.caliper);
  c.position.z = h - .185; c.name = 'caliper';
  return g;
}

/* ---------- assembly ---------- */
export const paints = {
  garnet: { name: 'Garnet', color: '#3d0309', metal: .55, rough: .3 },
  petrol: { name: 'Petrol', color: '#03242b', metal: .6, rough: .3 },
  plum: { name: 'Black plum', color: '#1b0620', metal: .6, rough: .28 },
  lead: { name: 'Raw lead', color: '#4a4b4e', metal: .9, rough: .34 },
  soot: { name: 'Soot', color: '#050506', metal: .2, rough: .3 },
};
export function makeCar(paint = paints.garnet, fine = 1) {
  const car = new THREE.Group(), uniforms = { uLamp: { value: 0 }, uCut: { value: 0 } };
  const M = o => new THREE.MeshPhysicalMaterial(o);
  const coat = { color: paint.color, metalness: paint.metal, roughness: paint.rough, clearcoat: 1, clearcoatRoughness: .015, alphaToCoverage: true };
  const mats = {
    paint: hookShader(M({ ...coat, side: THREE.DoubleSide }), uniforms, bodyShader),
    cabin: hookShader(M(coat), uniforms, cabinShader),
    plain: M({ ...coat, alphaToCoverage: false }),
    tyre: M({ color: '#0b0b0c', roughness: .78 }),
    rim: M({ color: '#8d8a88', metalness: 1, roughness: .24 }),
    metal: M({ color: '#cfc6bd', metalness: 1, roughness: .16 }),
    disc: M({ color: '#3a3a3c', metalness: .9, roughness: .42 }),
    caliper: M({ color: '#6d0c12', roughness: .3, clearcoat: 1 }),
    black: M({ color: '#050506', roughness: .7, specularIntensity: .25 }),
    void: new THREE.MeshBasicMaterial({ color: '#020202', side: THREE.DoubleSide }),
  };
  // Behind every opening sits an inner skin finished as fine metal mesh.
  mats.liner = hookShader(M({ color: '#0a0a0b', metalness: .4, roughness: .5, side: THREE.DoubleSide, alphaToCoverage: true }), uniforms, `
    keep=1.-aa(arches(P)-.09);
    vec2 q=(P.x>1.6||P.x<-1.8)?P.zy:P.xy; q*=46.; q=turn(q,.7854);
    vec2 c=abs(fract(q)-.5); float wire=aa(.41-max(c.x,c.y));
    if(P.x>1.6){ float v=abs(fract(P.z*30.+.5)-.5); wire=aa(v-.13); }
    kMetal=wire*.7; kDeep=1.-wire;
  `);
  for (const k of ['paint', 'cabin', 'liner']) mats[k].customProgramCacheKey = () => k;

  const bodyGeo = surface(bodyNet, Math.round(260 * fine), Math.round(200 * fine));
  const body = new THREE.Mesh(bodyGeo, mats.paint);
  const inner = bodyGeo.clone(), ip = inner.attributes.position, n = inner.attributes.normal;
  for (let i = 0; i < ip.count; i++) ip.setXYZ(i, ip.getX(i) - n.getX(i) * .03, ip.getY(i) - n.getY(i) * .03, ip.getZ(i) - n.getZ(i) * .03);
  car.add(body, new THREE.Mesh(inner, mats.liner), new THREE.Mesh(surface(cabinNet, Math.round(160 * fine), Math.round(120 * fine)), mats.cabin));

  // flat floor whose edge shows as the front splitter and side blade
  const b = bodyGeo.attributes.position, nv = Math.round(200 * fine) + 1, nu = b.count / nv, side = [];
  const last = [], first = [];
  for (let j = 0; j < nv; j++) { const q = (nu - 1) * nv + j; last.push([b.getX(q), b.getZ(q)]); first.push([b.getX(j), b.getZ(j)]); }
  for (let i = 0; i < nu; i++) side.push([b.getX(i * nv), b.getZ(i * nv)]);
  const notch = ([x, z]) => (Math.abs(x - WHEELS.f.x) < .36 || Math.abs(x - WHEELS.r.x) < .37) ? [x, Math.sign(z) * .5] : [x > 1.8 ? x + .035 : x < -1.8 ? x + .07 : x, z * (x < -1.7 ? .92 : 1.012)];
  const ring = [...side, ...last, ...side.map(([x, z]) => [x, -z]).reverse(), ...first.reverse()].map(notch);
  const plan = new THREE.Shape(ring.map(([x, z]) => new THREE.Vector2(x, z)));
  const floor = new THREE.Mesh(new THREE.ExtrudeGeometry(plan, { depth: .018, bevelEnabled: false }), mats.black);
  floor.rotation.x = Math.PI / 2; floor.position.y = .138; car.add(floor);

  const wheels = [];
  for (const k of ['f', 'r']) for (const d of [1, -1]) {
    const W = WHEELS[k], o = wheel(W, mats), hub = new THREE.Group();
    hub.position.set(W.x, W.r, d * W.z); if (d < 0) hub.rotation.y = Math.PI;
    const cal = o.getObjectByName('caliper'); hub.add(cal); cal.rotation.z = k === 'f' ? Math.PI : 0;
    hub.add(o); car.add(hub); wheels.push(o);
    const R = k === 'f' ? .404 : .424, well = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .47, 64, 1, true, .75, Math.PI * 2 - 1.5), mats.void); well.rotation.x = Math.PI / 2; well.position.set(W.x, W.r, d * .705);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(R, 64, -Math.PI / 2 + .75, Math.PI * 2 - 1.5), mats.void); cap.position.set(W.x, W.r, d * .5);
    car.add(well, cap);
  }
  // mirrors, exhausts, diffuser fins
  for (const d of [1, -1]) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mats.plain); m.scale.set(.075, .05, .115); m.position.set(.6, .905, d * .93); m.rotation.y = d * .12;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.011, .2, 6, 16), mats.black); arm.position.set(.585, .85, d * .835); arm.rotation.x = d * 1.05;
    const pipe = new THREE.Mesh(new THREE.LatheGeometry([[.05, -.2], [.05, .06], [.056, .066], [.062, .06], [.062, -.2]].map(p => new THREE.Vector2(...p)), 64), mats.metal);
    pipe.rotation.z = Math.PI / 2; pipe.position.set(-2.13, .35, d * .085);
    const plug = new THREE.Mesh(new THREE.CircleGeometry(.05, 40), mats.void); plug.rotation.y = -Math.PI / 2; plug.position.set(-2.11, .35, d * .085);
    car.add(m, arm, pipe, plug);
    for (const z of [.24, .42, .6]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.26, .13, .008), mats.black); f.position.set(-2.03 + z * z * .08, .185, d * z); car.add(f); }
  }
  car.userData = { mats, wheels, uniforms };
  car.traverse(o => { if (o.isMesh) o.castShadow = false; });
  return car;
}
// A second copy that shares geometry and materials: used for the floor reflection and the desk model.
export function twin(o) {
  const c = o.isMesh ? new THREE.Mesh(o.geometry, o.material) : new THREE.Group();
  c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale);
  for (const k of o.children) c.add(twin(k));
  return c;
}
export function setPaint(car, p) { const { mats } = car.userData; for (const k of ['paint', 'cabin', 'plain']) { mats[k].metalness = p.metal; mats[k].roughness = p.rough; } }

/* ---------- a dark studio with long soft lights, used only for reflections ---------- */
export function studio() {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: '#0b0a0c', side: THREE.BackSide })));
  const box = (w, h, p, x, y, z, c = '#ffffff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(p), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, .5, 0); s.add(m); };
  box(16, 1.5, 9, 0, 9, 2.6); box(16, 1.1, 5, 0, 9, -3.4);
  box(18, .9, 6, 0, 3.4, 11, '#fff1e6'); box(18, .9, 5, 0, 3.4, -11, '#fff1e6');
  box(.9, 6, 7, 12, 4, 5); box(.9, 6, 6, 12, 4, -5); box(1.2, 5, 6, -12, 4, 4); box(1.2, 5, 6, -12, 4, -4);
  const f = new THREE.Mesh(new THREE.CircleGeometry(26, 48), new THREE.MeshBasicMaterial({ color: '#060506' })); f.rotation.x = -Math.PI / 2; f.position.y = -.5; s.add(f);
  return s;
}
