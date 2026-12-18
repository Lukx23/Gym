/* Exercise guides: hand-made stick-figure animations (side or front view) + German how-to text.
   Angles in degrees: 0 = pointing down, 90 = forward (right), 180 = up, -90 = backward (left). */

const L = { T: 44, N: 5, HR: 8, UA: 24, FA: 22, TH: 36, SH: 34, FT: 11 };
const rad = a => a * Math.PI / 180;
const dv = a => [Math.sin(rad(a)), Math.cos(rad(a))];
const add = (p, a, len) => { const d = dv(a); return [p[0] + d[0] * len, p[1] + d[1] * len]; };
const fx = n => Math.round(n * 10) / 10;

/* ---------- svg helpers for props ---------- */
const ln = (a, b, c = 'eq', w) => `<line class="${c}" x1="${fx(a[0])}" y1="${fx(a[1])}" x2="${fx(b[0])}" y2="${fx(b[1])}"${w ? ` stroke-width="${w}"` : ''}/>`;
const ci = (p, r, c = 'wt') => `<circle class="${c}" cx="${fx(p[0])}" cy="${fx(p[1])}" r="${r}"/>`;
const rc = (x, y, w, h, c = 'eqf') => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="2"/>`;
const cable = (from, to) => ln(from, to, 'cb') + ci(from, 3, 'eqd');
const seat = (x = 70, y = 120, w = 44) => rc(x, y, w, 5) + ln([x + w / 2, y + 5], [x + w / 2, 150]);
const backrest = (x1, y1, x2, y2) => ln([x1, y1], [x2, y2], 'eq', 5);
const bench = (x, y, w) => rc(x, y, w, 5) + ln([x + 6, y + 5], [x + 6, 150]) + ln([x + w - 6, y + 5], [x + w - 6, 150]);
const bar = (p) => ci(p, 7, 'wt') + ci(p, 2.2, 'wtc');
const db = (p) => ci(p, 4.5, 'wt');
const handle = (p) => ci(p, 3.5, 'wt');

/* ---------- poses ---------- */
const sit = o => ({ p: [92, 116], t: 180, th: 90, sh: 0, ...o });
const stand = o => ({ an: [100, 150], t: 180, th: 0, sh: 0, ...o });

const DEFS = {
  chestpress: { a: sit({ t: 182, ua: -75, fa: 92 }), b: sit({ t: 182, ua: 88, fa: 90 }), props: J => seat() + backrest(85, 120, 82, 68) + handle(J.w) },
  inclinechestpress: { a: sit({ t: 186, ua: -80, fa: 112 }), b: sit({ t: 186, ua: 122, fa: 120 }), props: J => seat() + backrest(85, 120, 80, 66) + handle(J.w) },
  shoulderpress: { a: sit({ ua: 18, fa: 172 }), b: sit({ ua: 174, fa: 178 }), props: J => seat() + backrest(85, 120, 84, 60) + handle(J.w) },
  dbpress: { a: sit({ ua: 18, fa: 172 }), b: sit({ ua: 174, fa: 178 }), props: J => seat() + backrest(85, 120, 84, 60) + db(J.w) },
  bench: { a: { p: [112, 110], t: -90, th: 78, sh: 0, ua: 4, fa: 178 }, b: { p: [112, 110], t: -90, th: 78, sh: 0, ua: 180, fa: 180 }, props: J => bench(48, 114, 74) + bar(J.w) },
  smithincline: { a: { p: [104, 114], t: -128, th: 96, sh: 0, ua: -28, fa: 152 }, b: { p: [104, 114], t: -128, th: 96, sh: 0, ua: 150, fa: 150 }, props: J => ln([108, 120], [64, 85], 'eq', 5) + ln([104, 122], [104, 150]) + ln([J.w[0], 8], [J.w[0], 150], 'rail') + bar(J.w) },
  inclinedb: { a: { p: [104, 114], t: -128, th: 96, sh: 0, ua: -28, fa: 152 }, b: { p: [104, 114], t: -128, th: 96, sh: 0, ua: 150, fa: 150 }, props: J => ln([108, 120], [64, 85], 'eq', 5) + ln([104, 122], [104, 150]) + db(J.w) },
  dips: { a: { p: [100, 92], t: 172, th: 20, sh: -40, ua: -3, fa: 0 }, b: { p: [96, 110], t: 160, th: 20, sh: -40, ua: -70, fa: 47 }, props: () => ln([88, 96], [126, 96], 'eq', 4) + ln([122, 96], [122, 150]) },
  tridipm: { a: sit({ ua: -60, fa: 62 }), b: sit({ ua: -6, fa: -2 }), props: J => seat() + backrest(85, 120, 84, 62) + handle(J.w) },
  latpd: { a: sit({ t: 188, ua: 172, fa: 176 }), b: sit({ t: 192, ua: -25, fa: 150 }), props: J => seat() + rc(112, 104, 20, 6) + cable([J.w[0], 4], J.w) + ln([J.w[0] - 16, J.w[1]], [J.w[0] + 16, J.w[1]], 'wt', 4) },
  latpdclose: { a: sit({ t: 188, ua: 170, fa: 174 }), b: sit({ t: 192, ua: -18, fa: 156 }), props: J => seat() + rc(112, 104, 20, 6) + cable([J.w[0], 4], J.w) + handle(J.w) },
  pullover: { a: stand({ t: 165, ua: 150, fa: 150 }), b: stand({ t: 165, ua: -6, fa: -6 }), props: J => cable([176, 8], J.w) + ln([J.w[0] - 10, J.w[1]], [J.w[0] + 10, J.w[1]], 'wt', 4) },
  pullup: { a: { p: [100, 100], t: 180, th: 6, sh: -35, ua: 178, fa: 180 }, b: { p: [100, 60], t: 176, th: 6, sh: -35, ua: -30, fa: 152 }, props: () => ln([70, 9], [140, 9], 'eq', 4), nofloor: true },
  csrow: { a: sit({ t: 178, ua: 88, fa: 90 }), b: sit({ t: 178, ua: -75, fa: 82 }), props: J => seat() + rc(102, 74, 6, 28) + handle(J.w) },
  seatedrowm: { a: sit({ t: 178, ua: 88, fa: 90 }), b: sit({ t: 178, ua: -75, fa: 82 }), props: J => seat() + rc(102, 74, 6, 28) + handle(J.w) },
  lowrowm: { a: sit({ t: 178, ua: 88, fa: 90 }), b: sit({ t: 178, ua: -80, fa: 80 }), props: J => seat() + rc(102, 74, 6, 28) + handle(J.w) },
  cablerow: { a: { p: [62, 128], t: 150, th: 76, sh: 96, ua: 82, fa: 84 }, b: { p: [62, 128], t: 184, th: 76, sh: 96, ua: -70, fa: 86 }, props: J => rc(44, 132, 40, 5) + ln([134, 108], [134, 150], 'eq', 4) + cable([190, 118], J.w) + handle(J.w) },
  tbar: { a: stand({ th: 12, sh: -8, t: 120, ua: 0, fa: 0 }), b: stand({ th: 12, sh: -8, t: 120, ua: -120, fa: 10 }), props: J => ln([J.w[0] - 40, 148], J.w, 'eq', 3) + bar(J.w) },
  dbrow: { a: stand({ th: 12, sh: -8, t: 112, ua: 0, fa: 0 }), b: stand({ th: 12, sh: -8, t: 112, ua: -118, fa: 12 }), props: J => db(J.w) },
  shoulderpress_: null,
  latraisem: { front: true, seated: true, a: { ua: 8, fa: 6 }, b: { ua: 88, fa: 90 }, props: (J, F) => F.seat + F.pads },
  cablelatraise: { front: true, a: { ua: 8, fa: 6 }, b: { ua: 88, fa: 92 }, props: (J, F) => cable([24, 146], J.wr) + handle(J.wr) },
  latraise: { front: true, a: { ua: 8, fa: 6 }, b: { ua: 88, fa: 92 }, props: (J, F) => db(J.wr) + db(J.wl) },
  reversefly: { a: sit({ t: 178, ua: 90, fa: 90 }), b: sit({ t: 178, ua: -78, fa: -82 }), props: J => seat() + rc(102, 74, 6, 28) + handle(J.w) },
  facepull: { a: stand({ t: 176, ua: 95, fa: 96 }), b: stand({ t: 182, ua: -95, fa: 160 }), props: J => cable([190, 36], J.w) + handle(J.w) },
  curlm: { a: sit({ ua: 55, fa: 55 }), b: sit({ ua: 55, fa: 168 }), props: J => seat() + ln([J.s[0] + 4, J.s[1] + 8], [J.e[0] + 2, J.e[1] + 7], 'eq', 6) + handle(J.w) },
  preacher: { a: sit({ ua: 50, fa: 52 }), b: sit({ ua: 50, fa: 165 }), props: J => seat() + ln([J.s[0] + 4, J.s[1] + 8], [J.e[0] + 2, J.e[1] + 7], 'eq', 6) + handle(J.w) },
  cablecurl: { a: stand({ ua: 6, fa: 10 }), b: stand({ ua: 6, fa: 158 }), props: J => cable([150, 146], J.w) + handle(J.w) },
  ezcurl: { a: stand({ ua: 4, fa: 8 }), b: stand({ ua: 4, fa: 160 }), props: J => bar(J.w) },
  hammer: { a: stand({ ua: 4, fa: 6 }), b: stand({ ua: 4, fa: 158 }), props: J => db(J.w) },
  inclinecurl: { a: sit({ t: 205, ua: -8, fa: -8 }), b: sit({ t: 205, ua: -8, fa: 140 }), props: J => seat() + backrest(86, 120, 66, 74) + db(J.w) },
  pushdown: { a: stand({ t: 172, ua: -6, fa: 150 }), b: stand({ t: 172, ua: -6, fa: 6 }), props: J => cable([126, 4], J.w) + handle(J.w) },
  ohtri: { a: stand({ t: 150, th: 6, ua: 158, fa: -20 }), b: stand({ t: 150, th: 6, ua: 158, fa: 158 }), props: J => cable([40, 30], J.w) + handle(J.w) },
  triextm: { a: sit({ ua: 104, fa: 200 }), b: sit({ ua: 104, fa: 106 }), props: J => seat() + ln([J.s[0] + 2, J.s[1] + 8], [J.e[0], J.e[1] + 7], 'eq', 6) + handle(J.w) },
  skull: { a: { p: [112, 110], t: -90, th: 78, sh: 0, ua: -165, fa: -100 }, b: { p: [112, 110], t: -90, th: 78, sh: 0, ua: -165, fa: -172 }, props: J => bench(48, 114, 74) + bar(J.w) },
  legpress: { a: { p: [72, 118], t: -140, th: 165, sh: 60, ua: 10, fa: 60 }, b: { p: [72, 118], t: -140, th: 122, sh: 118, ua: 10, fa: 60 }, props: J => backrest(66, 122, 36, 86) + rc(48, 122, 40, 5) + ln([68, 127], [68, 150]) + ln(add(J.toe, 31, 16), add(J.toe, 211, 16), 'wt', 5) },
  legpresscalf: { a: { p: [72, 118], t: -140, th: 122, sh: 118, ft: 30, ua: 10, fa: 60 }, b: { p: [72, 118], t: -140, th: 122, sh: 118, ft: 70, ua: 10, fa: 60 }, props: J => backrest(66, 122, 36, 86) + rc(48, 122, 40, 5) + ln([68, 127], [68, 150]) + ln(add(J.toe, 31, 16), add(J.toe, 211, 16), 'wt', 5) },
  hack: { a: { an: [104, 150], t: 196, th: -6, sh: 0, ua: 0, fa: 150 }, b: { an: [104, 150], t: 200, th: 80, sh: -40, ua: 0, fa: 150 }, props: J => ln([96, 150], [40, 8], 'rail') + ci(J.s, 4, 'eqd') },
  pendulum: { a: { an: [104, 150], t: 192, th: -4, sh: 0, ua: 0, fa: 150 }, b: { an: [104, 150], t: 188, th: 84, sh: -42, ua: 0, fa: 150 }, props: J => ci(J.s, 4, 'eqd') + ln([J.s[0] - 6, J.s[1]], [60, 6], 'rail') },
  smithsquat: { a: stand({ an: [104, 150], ua: -38, fa: 150 }), b: stand({ an: [104, 150], t: 150, th: 82, sh: -35, ua: -38, fa: 150 }), props: J => ln([J.s[0] - 4, 8], [J.s[0] - 4, 150], 'rail') + bar([J.s[0] - 4, J.s[1] + 2]) },
  squat: { a: stand({ an: [104, 150], ua: -38, fa: 150 }), b: stand({ an: [104, 150], t: 148, th: 84, sh: -36, ua: -38, fa: 150 }), props: J => bar([J.s[0] - 4, J.s[1] + 2]) },
  bulgarian: { a: { an: [125, 150], t: 180, th: 10, sh: -5, th2: -25, sh2: -92, ua: 0, fa: 0 }, b: { an: [125, 150], t: 170, th: 78, sh: -25, th2: 5, sh2: -143, ua: 0, fa: 0 }, props: J => bench(62, 114, 26) + db(J.w) },
  legext: { a: sit({ sh: 8 }), b: sit({ sh: 88 }), props: J => seat() + backrest(85, 120, 84, 66) + ci(J.a, 4.5, 'wt') },
  lycurl: { a: { p: [110, 108], t: -90, th: 90, sh: 92, ft: 180, ua: 10, fa: 10 }, b: { p: [110, 108], t: -90, th: 90, sh: 210, ft: 120, ua: 10, fa: 10 }, props: J => bench(56, 112, 96) + ci(J.a, 4.5, 'wt') },
  securl: { a: sit({ sh: 80 }), b: sit({ sh: -25 }), props: J => seat() + backrest(85, 120, 84, 66) + rc(108, 106, 22, 5) + ci(J.a, 4.5, 'wt') },
  hipthrust: { a: { p: [92, 126], t: -112, th: 125, sh: 8, ua: 30, fa: 80 }, b: { p: [94, 104], t: -92, th: 90, sh: 2, ua: 30, fa: 80 }, props: J => rc(24, 108, 26, 42) + bar(J.p) },
  glutekick: { a: { p: [95, 80], t: 140, th: 15, sh: -5, th2: 0, sh2: 0, ua: 100, fa: 100 }, b: { p: [95, 80], t: 140, th: -55, sh: -72, th2: 0, sh2: 0, ua: 100, fa: 100 }, props: J => ln([146, 40], [146, 150], 'eq', 4) + ci(J.a, 4.5, 'wt') },
  abductor: { front: true, seated: true, a: { th: 8 }, b: { th: 48 }, props: (J, F) => F.seat + ci(J.kr, 4, 'wt') + ci(J.kl, 4, 'wt') },
  adductor: { front: true, seated: true, a: { th: 48 }, b: { th: 8 }, props: (J, F) => F.seat + ci(J.kr, 4, 'wt') + ci(J.kl, 4, 'wt') },
  rdl: { a: stand({ an: [100, 150], ua: 0, fa: 0 }), b: stand({ an: [100, 150], t: 98, th: 24, sh: -6, ua: 0, fa: 0 }), props: J => bar(J.w) },
  backext: { a: { p: [100, 96], t: 22, th: -55, sh: -55, ua: 70, fa: -70 }, b: { p: [100, 96], t: 125, th: -55, sh: -55, ua: 175, fa: 20 }, props: J => ln([96, 100], [70, 150], 'eq', 3) + rc(96, 96, 14, 8) + ci(J.a, 4, 'eqd') },
  calf: { a: { toe: [112, 150], ft: 90, t: 180, th: 0, sh: 0, ua: -30, fa: 160 }, b: { toe: [112, 150], ft: 52, t: 180, th: 0, sh: 0, ua: -30, fa: 160 }, props: J => ci(J.s, 5, 'eqd') + rc(96, 150, 24, 3) },
  seatedcalf: { a: { toe: [124, 150], ft: 90, t: 180, th: 90, sh: 0, ua: 20, fa: 80 }, b: { toe: [124, 150], ft: 54, t: 180, th: 90, sh: 0, ua: 20, fa: 80 }, props: J => rc(J.p[0] - 22, J.p[1] + 4, 40, 5) + rc(J.k[0] - 10, J.k[1] - 9, 20, 5, 'wtf') },
  tibraise: { a: { an: [140, 150], ft: 90, t: 188, th: 45, sh: 35, ua: 4, fa: 4 }, b: { an: [140, 150], ft: 128, t: 188, th: 45, sh: 35, ua: 4, fa: 4 }, props: () => ln([80, 10], [80, 150], 'eq', 5) },
  crunchm: { a: sit({ t: 182, ua: 172, fa: -20 }), b: sit({ t: 138, ua: 130, fa: -62 }), props: J => seat() + handle(J.w) },
  cablecrunch: { a: { an: [62, 148], ft: -90, t: 180, th: 0, sh: -90, ua: 165, fa: -15 }, b: { an: [62, 148], ft: -90, t: 92, th: 0, sh: -90, ua: 70, fa: -90 }, props: J => cable([132, 4], J.w) + handle(J.w) },
  legraise: { a: { p: [100, 100], t: 180, th: 0, sh: 0, ua: 180, fa: 180 }, b: { p: [100, 100], t: 180, th: 95, sh: 95, ua: 180, fa: 180 }, props: () => ln([70, 9], [140, 9], 'eq', 4), nofloor: true },
  pecdeck: { front: true, seated: true, a: { ua: 92, fa: 95 }, b: { ua: 24, fa: -62 }, props: (J, F) => F.seat + handle(J.wr) + handle(J.wl) },
  cablefly: { front: true, a: { ua: 100, fa: 102 }, b: { ua: 30, fa: -56 }, props: J => cable([18, 18], J.wl) + cable([182, 18], J.wr) + handle(J.wr) + handle(J.wl) }
};
delete DEFS.shoulderpress_;

/* ---------- kinematics ---------- */
function sideJoints(P) {
  const ft = P.ft ?? 90;
  let pel, knee, ank, toe;
  if (P.toe) { toe = P.toe; ank = add(toe, ft, -L.FT); knee = add(ank, P.sh, -L.SH); pel = add(knee, P.th, -L.TH); }
  else if (P.an) { ank = P.an; knee = add(ank, P.sh, -L.SH); pel = add(knee, P.th, -L.TH); toe = add(ank, ft, L.FT); }
  else { pel = P.p; knee = add(pel, P.th, L.TH); ank = add(knee, P.sh, L.SH); toe = add(ank, ft, L.FT); }
  const s = add(pel, P.t, L.T), h = add(s, P.t, L.N + L.HR);
  const e = add(s, P.ua ?? 0, L.UA), w = add(e, P.fa ?? 0, L.FA);
  const J = { p: pel, k: knee, a: ank, toe, s, h, e, w };
  if (P.th2 != null) { J.k2 = add(pel, P.th2, L.TH); J.a2 = add(J.k2, P.sh2, L.SH); J.toe2 = add(J.a2, P.ft2 ?? 90, L.FT); }
  return J;
}
function frontJoints(P, seated) {
  const cx = 100, py = seated ? 106 : 80, sy = py - L.T;
  const tl = seated ? 12 : L.TH;
  const side = (sg) => {
    const s = [cx + sg * 15, sy], hip = [cx + sg * 8, py];
    const e = [s[0] + sg * Math.sin(rad(P.ua ?? 6)) * L.UA, s[1] + Math.cos(rad(P.ua ?? 6)) * L.UA];
    const w = [e[0] + sg * Math.sin(rad(P.fa ?? 4)) * L.FA, e[1] + Math.cos(rad(P.fa ?? 4)) * L.FA];
    const th = P.th ?? (seated ? 10 : 4);
    const k = [hip[0] + sg * Math.sin(rad(th)) * tl, hip[1] + Math.cos(rad(th)) * tl];
    const a = seated ? [k[0], 150] : [k[0] + sg * 2, 150];
    return { s, hip, e, w, k, a, toe: [a[0] + sg * 8, a[1]] };
  };
  const r = side(1), l = side(-1);
  return { r, l, neck: [cx, sy], pel: [cx, py], h: [cx, sy - L.N - L.HR], wr: r.w, wl: l.w, kr: r.k, kl: l.k };
}

/* ---------- drawing ---------- */
/* Body: a mannequin made of tapered limbs (capsules) and a shaped torso instead of lines.
   Every part gets a thin outline in the background colour, so overlapping parts stay readable. */
const P2 = (x, y) => `${fx(x)} ${fx(y)}`;
function cap(a, b, ra, rb, c = 'bd') {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  return `<path class="${c}" d="M${P2(a[0] + nx * ra, a[1] + ny * ra)} L${P2(b[0] + nx * rb, b[1] + ny * rb)} A${rb} ${rb} 0 0 0 ${P2(b[0] - nx * rb, b[1] - ny * rb)} L${P2(a[0] - nx * ra, a[1] - ny * ra)} A${ra} ${ra} 0 0 0 ${P2(a[0] + nx * ra, a[1] + ny * ra)}Z"/>`;
}
function blob(pts, c = 'bd') { // smooth closed curve through the midpoints of a polygon
  const m = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = pts.length;
  let d = `M${P2(...m(pts[n - 1], pts[0]))}`;
  for (let i = 0; i < n; i++) d += ` Q${P2(...pts[i])} ${P2(...m(pts[i], pts[(i + 1) % n]))}`;
  return `<path class="${c}" d="${d}Z"/>`;
}
const R = { th: [7, 4.8], sh: [4.6, 3], ft: [2.8, 2], ua: [4.6, 3.4], fa: [3.4, 2.5], hand: 3.1, neck: 2.9 };
function leg(p, k, a, toe, c) { return cap(p, k, ...R.th, c) + cap(k, a, ...R.sh, c) + cap(a, toe, ...R.ft, c); }
function arm(s, e, w, c) { return cap(s, e, ...R.ua, c) + cap(e, w, ...R.fa, c) + ci(w, R.hand, c); }
function torsoSide(J) {
  const ax = [J.s[0] - J.p[0], J.s[1] - J.p[1]], len = Math.hypot(...ax) || 1, u = [ax[0] / len, ax[1] / len], f = [-u[1], u[0]];
  const at = (k, o) => [J.p[0] + u[0] * len * k + f[0] * o, J.p[1] + u[1] * len * k + f[1] * o];
  // front: belly, chest; back: glutes, lower back, upper back
  return blob([at(-0.1, 2), at(0.05, 6.4), at(0.45, 5.8), at(0.76, 8.6), at(0.98, 5.2), at(1.06, 0), at(0.98, -5.6), at(0.72, -6.6), at(0.42, -5), at(0.12, -8.2), at(-0.1, -4)]);
}
function drawSide(J) {
  let s = '';
  const o = p => [p[0] - 2.5, p[1] - 1.5]; // far-side arm and leg, slightly offset and darker, for depth
  s += J.k2 ? leg(J.p, J.k2, J.a2, J.toe2, 'bd2') : leg(o(J.p), o(J.k), o(J.a), o(J.toe), 'bd2');
  s += arm(o(J.s), o(J.e), o(J.w), 'bd2');
  const neckTop = add(J.s, Math.atan2(J.h[0] - J.s[0], J.h[1] - J.s[1]) * 180 / Math.PI, L.N + 1);
  s += torsoSide(J) + leg(J.p, J.k, J.a, J.toe) + cap(J.s, neckTop, R.neck, R.neck * 0.9) + ci(J.h, L.HR, 'hd')
    + ci(J.s, 5.2) + arm(J.s, J.e, J.w);
  return s;
}
function drawFront(J) {
  const cx = J.neck[0], sy = J.neck[1], py = J.pel[1], h = py - sy;
  let s = '';
  for (const k of [J.r, J.l]) s += leg(k.hip, k.k, k.a, k.toe);
  s += blob([[cx, sy - 2], [cx + 15, sy], [cx + 17, sy + 5], [cx + 13, sy + h * 0.35], [cx + 9, sy + h * 0.72], [cx + 11, py + 1], [cx + 7, py + 6], [cx, py + 7],
    [cx - 7, py + 6], [cx - 11, py + 1], [cx - 9, sy + h * 0.72], [cx - 13, sy + h * 0.35], [cx - 17, sy + 5], [cx - 15, sy]]);
  s += cap(J.neck, [cx, sy - L.N - 1], R.neck, R.neck * 0.9) + ci(J.h, L.HR, 'hd');
  for (const k of [J.r, J.l]) s += ci(k.s, 5) + arm(k.s, k.e, k.w);
  return s;
}
const lerp = (a, b, t) => {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[k], y = b[k] ?? x;
    o[k] = Array.isArray(x) ? [x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t] : typeof x === 'number' ? x + (y - x) * t : x;
  }
  return o;
};
const phase = u => { // hold, move, hold, move back
  if (u < 0.12) return 0; if (u < 0.5) return (1 - Math.cos(Math.PI * (u - 0.12) / 0.38)) / 2;
  if (u < 0.62) return 1; return (1 + Math.cos(Math.PI * (u - 0.62) / 0.38)) / 2;
};

export const hasAnim = id => !!DEFS[id];
export function mountAnim(svg, id) {
  const D = DEFS[id]; if (!D || !svg) return () => {};
  svg.setAttribute('viewBox', '0 0 200 160');
  const frontFx = D.front ? { seat: D.seated ? rc(74, 106, 52, 6) + ln([100, 112], [100, 150]) : '', pads: '' } : null;
  const frame = t => {
    const P = lerp(D.a, D.b, t);
    if (D.front) { const J = frontJoints(P, D.seated); svg.innerHTML = (D.nofloor ? '' : ln([10, 150.5], [190, 150.5], 'fl')) + D.props(J, frontFx) + drawFront(J); }
    else { const J = sideJoints(P); svg.innerHTML = (D.nofloor ? '' : ln([10, 150.5], [190, 150.5], 'fl')) + D.props(J) + drawSide(J); }
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { frame(1); return () => {}; }
  let raf = 0; const t0 = performance.now(), PERIOD = 3200;
  const tick = now => { frame(phase(((now - t0) % PERIOD) / PERIOD)); raf = requestAnimationFrame(tick); };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/* ---------- how-to texts ---------- */
export const GUIDE = {
  chestpress: { target: 'Brust, vordere Schulter, Trizeps', how: ['Sitz so einstellen, dass die Griffe auf Höhe der Brustmitte sind.', 'Rücken an die Lehne, Schulterblätter leicht zusammen und nach unten.', 'Griffe nach vorn drücken, bis die Arme fast gestreckt sind.', 'Langsam zurück, bis du eine Dehnung in der Brust spürst.'], tip: 'Ellenbogen etwa 45° vom Körper, nicht auf Schulterhöhe ausstellen.' },
  inclinechestpress: { target: 'Obere Brust, vordere Schulter, Trizeps', how: ['Sitz so einstellen, dass die Griffe knapp unter Schulterhöhe sind.', 'Brust raus, Schulterblätter nach hinten-unten.', 'Schräg nach oben-vorn drücken.', 'Kontrolliert zurück bis zur Dehnung.'], tip: 'Unterer Rücken bleibt an der Lehne, kein Hohlkreuz.' },
  pecdeck: { target: 'Brust', how: ['Sitz so einstellen, dass die Griffe auf Brusthöhe sind.', 'Arme leicht gebeugt, Ellenbogen bleiben im gleichen Winkel.', 'Arme vor der Brust zusammenführen, kurz drücken.', 'Langsam öffnen, bis die Brust gedehnt ist.'], tip: 'Bewegung kommt aus der Schulter, nicht aus dem Ellenbogen.' },
  smithincline: { target: 'Obere Brust, vordere Schulter, Trizeps', how: ['Bank auf 30° stellen, Stange über der oberen Brust.', 'Griff etwas breiter als schulterbreit, Schulterblätter zusammen.', 'Stange kontrolliert zur oberen Brust senken.', 'Nach oben drücken, ohne die Arme ganz durchzustrecken.'], tip: 'Haken der Multipresse beim Ablegen immer eindrehen.' },
  cablefly: { target: 'Brust', how: ['Seilzüge auf Schulterhöhe oder etwas höher einstellen.', 'Einen Schritt nach vorn, leichte Vorlage, Arme leicht gebeugt.', 'Griffe in einem Bogen vor der Brust zusammenführen.', 'Langsam zurück, bis die Brust gedehnt ist.'], tip: 'Konstante Spannung: Hände nicht hinter den Körper fallen lassen.' },
  bench: { target: 'Brust, vordere Schulter, Trizeps', how: ['Augen unter der Stange, Füße fest am Boden.', 'Schulterblätter zusammen, leichter Bogen im Rücken.', 'Stange kontrolliert zur unteren Brust senken.', 'Kraftvoll nach oben drücken.'], tip: 'Ohne Partner nur mit Sicherheitsablagen trainieren.' },
  inclinedb: { target: 'Obere Brust, vordere Schulter, Trizeps', how: ['Bank auf 30° stellen, Kurzhanteln auf den Oberschenkeln aufnehmen.', 'Beim Zurücklehnen die Hanteln neben die Brust bringen.', 'Nach oben drücken, Hanteln über der Brust leicht zusammenführen.', 'Langsam wieder tief absenken.'], tip: 'Handgelenke gerade halten, Ellenbogen unter den Händen.' },
  dips: { target: 'Untere Brust, Trizeps, vordere Schulter', how: ['Am Barren abstützen, Arme gestreckt, Beine leicht angewinkelt.', 'Oberkörper leicht nach vorn neigen.', 'Absenken, bis die Oberarme etwa waagerecht sind.', 'Nach oben drücken.'], tip: 'Zu schwer? Nimm die Dip-Maschine mit Gegengewicht.' },
  latpd: { target: 'Breiter Rückenmuskel, Bizeps', how: ['Oberschenkel unter das Polster klemmen.', 'Stange breit greifen, Oberkörper leicht zurücklehnen.', 'Stange zur oberen Brust ziehen, Ellenbogen nach unten.', 'Langsam nach oben, bis die Arme gestreckt sind.'], tip: 'Denk an „Ellenbogen in die Hosentaschen“ statt an die Hände.' },
  latpdclose: { target: 'Breiter Rückenmuskel, Bizeps', how: ['V-Griff einhängen, Beine fixieren.', 'Leicht zurücklehnen, Brust raus.', 'Griff zur Brust ziehen, Ellenbogen eng am Körper.', 'Kontrolliert zurück in die Streckung.'], tip: 'Nicht mit dem Oberkörper schwingen.' },
  csrow: { target: 'Oberer und mittlerer Rücken, hintere Schulter, Bizeps', how: ['Brust ans Polster, Sitz so einstellen, dass die Griffe gut erreichbar sind.', 'Arme gestreckt, Schultern lang.', 'Griffe zum Bauch ziehen, Schulterblätter zusammen.', 'Langsam nach vorn, bis die Arme gestreckt sind.'], tip: 'Brust bleibt die ganze Zeit am Polster.' },
  seatedrowm: { target: 'Mittlerer Rücken, Latissimus, Bizeps', how: ['Brustpolster so einstellen, dass die Arme gestreckt greifen.', 'Aufrecht sitzen, Brust ans Polster.', 'Griffe zum Körper ziehen, Ellenbogen nach hinten.', 'Kontrolliert zurück.'], tip: 'Am Ende kurz halten und die Schulterblätter zusammendrücken.' },
  lowrowm: { target: 'Latissimus, mittlerer Rücken', how: ['Brust ans Polster, einen Griff fassen.', 'Arm gestreckt, Schulter nach vorn lang lassen.', 'Griff zur Hüfte ziehen, Ellenbogen nah am Körper.', 'Langsam zurück, Seite wechseln.'], tip: 'Einarmig siehst du Seitenunterschiede besonders gut.' },
  cablerow: { target: 'Mittlerer Rücken, Latissimus, Bizeps', how: ['Füße auf die Plattform, Knie leicht gebeugt.', 'Rücken gerade, Griff mit gestreckten Armen.', 'Griff zum Bauch ziehen, Brust raus.', 'Langsam nach vorn, Schultern dürfen mitgehen.'], tip: 'Oberkörper bleibt fast still, kein Schwung aus dem Rücken.' },
  pullover: { target: 'Breiter Rückenmuskel', how: ['Am oberen Seilzug stehen, Stange oder Seil greifen.', 'Leicht nach vorn lehnen, Arme fast gestreckt.', 'Stange in einem Bogen bis zu den Oberschenkeln ziehen.', 'Langsam zurück nach oben.'], tip: 'Arme bleiben gestreckt, sonst arbeitet der Trizeps mit.' },
  backext: { target: 'Unterer Rücken, Gesäß, hintere Oberschenkel', how: ['Hüfte auf das Polster, Füße fixieren.', 'Oberkörper gerade nach unten absenken.', 'Hochkommen, bis Körper und Beine eine Linie bilden.', 'Kontrolliert wieder ab.'], tip: 'Oben nicht ins Hohlkreuz überstrecken.' },
  pullup: { target: 'Breiter Rückenmuskel, Bizeps', how: ['Stange etwas breiter als schulterbreit greifen.', 'Aus dem Hang Schultern nach unten ziehen.', 'Hochziehen, bis das Kinn über der Stange ist.', 'Langsam ganz herunterlassen.'], tip: 'Noch zu schwer? Mit Band oder Klimmzugmaschine anfangen.' },
  tbar: { target: 'Mittlerer Rücken, Latissimus', how: ['Über die Stange stellen, Knie leicht gebeugt.', 'Oberkörper mit geradem Rücken nach vorn neigen.', 'Griff zur Brust ziehen.', 'Kontrolliert ablassen.'], tip: 'Rücken bleibt neutral, nicht rund werden lassen.' },
  dbrow: { target: 'Latissimus, mittlerer Rücken', how: ['Hand und Knie auf der Bank abstützen.', 'Hantel mit gestrecktem Arm hängen lassen.', 'Zur Hüfte ziehen, Ellenbogen eng.', 'Langsam ablassen, dann Seite wechseln.'], tip: 'Oberkörper nicht aufdrehen.' },
  shoulderpress: { target: 'Schultern, Trizeps', how: ['Sitz so einstellen, dass die Griffe auf Schulterhöhe sind.', 'Rücken an die Lehne, Bauch fest.', 'Griffe nach oben drücken, fast bis zur Streckung.', 'Langsam bis Schulterhöhe zurück.'], tip: 'Kopf bleibt an der Lehne, nicht nach vorn schieben.' },
  latraisem: { target: 'Seitliche Schulter', how: ['Sitz so einstellen, dass die Schultern mit dem Drehpunkt auf einer Höhe sind.', 'Ellenbogen an die Polster.', 'Arme seitlich bis Schulterhöhe heben.', 'Langsam ablassen, ohne abzulegen.'], tip: 'Leichtes Gewicht, saubere Wiederholungen, Schultern unten lassen.' },
  cablelatraise: { target: 'Seitliche Schulter', how: ['Seitlich zum unteren Seilzug stehen, Griff mit der äußeren Hand.', 'Arm leicht gebeugt vor dem Körper.', 'Seitlich bis Schulterhöhe heben.', 'Langsam zurück.'], tip: 'Der Kabelzug hält die Spannung auch unten.' },
  latraise: { target: 'Seitliche Schulter', how: ['Aufrecht stehen, Hanteln seitlich am Körper.', 'Arme leicht gebeugt seitlich anheben.', 'Bis Schulterhöhe, Ellenbogen führen.', 'Kontrolliert ablassen.'], tip: 'Kein Schwung aus Beinen oder Rücken.' },
  reversefly: { target: 'Hintere Schulter, oberer Rücken', how: ['Mit der Brust zum Polster setzen, Griffe auf Schulterhöhe.', 'Arme fast gestreckt nach vorn.', 'Arme in einem Bogen nach hinten führen.', 'Langsam zurück nach vorn.'], tip: 'Schulterblätter nur wenig zusammenziehen, die hintere Schulter soll arbeiten.' },
  facepull: { target: 'Hintere Schulter, oberer Rücken', how: ['Seil am Kabelzug auf Kopfhöhe einhängen.', 'Mit beiden Händen greifen, einen Schritt zurück.', 'Seil Richtung Stirn ziehen, Hände auseinander.', 'Langsam zurück.'], tip: 'Ellenbogen bleiben hoch, auf Schulterhöhe.' },
  dbpress: { target: 'Schultern, Trizeps', how: ['Aufrecht sitzen, Hanteln auf Schulterhöhe.', 'Nach oben drücken, bis die Arme fast gestreckt sind.', 'Hanteln oben leicht zusammenführen.', 'Langsam zurück auf Schulterhöhe.'], tip: 'Lehne steil stellen, Bauch anspannen.' },
  curlm: { target: 'Bizeps', how: ['Sitz so einstellen, dass die Ellenbogen auf dem Drehpunkt liegen.', 'Oberarme fest auf dem Polster.', 'Griffe zu den Schultern beugen.', 'Langsam ganz strecken.'], tip: 'Unten ganz strecken, das bringt am meisten.' },
  preacher: { target: 'Bizeps', how: ['Oberarme flach auf das Scott-Polster legen.', 'Griff von unten fassen.', 'Zu den Schultern beugen.', 'Kontrolliert fast ganz strecken.'], tip: 'Unten nicht abfallen lassen, die Sehne mag das nicht.' },
  cablecurl: { target: 'Bizeps', how: ['Vor den unteren Seilzug stellen, Stange von unten greifen.', 'Ellenbogen seitlich am Körper.', 'Stange zu den Schultern beugen.', 'Langsam ablassen.'], tip: 'Ellenbogen bleiben stehen, nicht nach vorn wandern.' },
  ezcurl: { target: 'Bizeps', how: ['SZ-Stange schulterbreit am schrägen Griff fassen.', 'Aufrecht stehen, Ellenbogen am Körper.', 'Stange zu den Schultern beugen.', 'Langsam ablassen.'], tip: 'Kein Schwung aus dem Rücken.' },
  hammer: { target: 'Bizeps, Unterarm', how: ['Hanteln mit neutralem Griff, Daumen zeigen nach vorn.', 'Ellenbogen am Körper.', 'Hanteln zu den Schultern beugen.', 'Langsam ablassen.'], tip: 'Gut für dickere Oberarme, weil der Armbeuger mitarbeitet.' },
  inclinecurl: { target: 'Bizeps (langer Kopf)', how: ['Auf die Schrägbank (ca. 45°) setzen, Arme hängen lassen.', 'Ellenbogen leicht hinter dem Körper.', 'Hanteln beugen, Oberarme bleiben still.', 'Langsam ganz strecken.'], tip: 'Die Dehnung unten macht die Übung wirksam.' },
  pushdown: { target: 'Trizeps', how: ['Seil oder Stange am oberen Kabelzug greifen.', 'Ellenbogen seitlich am Körper.', 'Nach unten drücken, bis die Arme gestreckt sind.', 'Kontrolliert bis etwa 90° zurück.'], tip: 'Nur die Unterarme bewegen sich.' },
  ohtri: { target: 'Trizeps (langer Kopf)', how: ['Mit dem Rücken zum Seilzug, Seil hinter dem Kopf greifen.', 'Schrittstellung, leichte Vorlage.', 'Arme über Kopf nach vorn strecken.', 'Langsam zurück, bis der Trizeps gedehnt ist.'], tip: 'Ellenbogen zeigen nach vorn, nicht zur Seite.' },
  triextm: { target: 'Trizeps', how: ['Oberarme auf das Polster, Ellenbogen am Drehpunkt.', 'Griffe fassen, Arme gebeugt.', 'Arme strecken.', 'Langsam zurück.'], tip: 'Sitzhöhe so wählen, dass die Schultern unten bleiben.' },
  tridipm: { target: 'Trizeps, untere Brust', how: ['Aufrecht hinsetzen, Griffe seitlich fassen.', 'Griffe nach unten drücken, bis die Arme gestreckt sind.', 'Langsam zurück, bis die Ellenbogen etwa 90° haben.'], tip: 'Schultern nach unten, nicht hochziehen.' },
  skull: { target: 'Trizeps', how: ['Auf die Bank legen, SZ-Stange über der Brust.', 'Oberarme leicht Richtung Kopf neigen.', 'Stange zur Stirn oder hinter den Kopf senken.', 'Arme wieder strecken.'], tip: 'Ellenbogen nicht nach außen fallen lassen.' },
  legpress: { target: 'Oberschenkel vorn, Gesäß', how: ['Füße schulterbreit mittig auf die Platte.', 'Rücken und Po fest an die Lehne.', 'Platte wegdrücken, Knie nicht ganz durchstrecken.', 'Langsam tief absenken, solange der Po liegen bleibt.'], tip: 'Knie zeigen in Richtung Fußspitzen.' },
  hack: { target: 'Oberschenkel vorn, Gesäß', how: ['Rücken an die Lehne, Schultern unter die Polster.', 'Füße schulterbreit auf die Platte.', 'Tief in die Hocke gehen.', 'Über die ganze Fußsohle hochdrücken.'], tip: 'Füße tiefer auf der Platte = mehr Oberschenkel vorn.' },
  pendulum: { target: 'Oberschenkel vorn, Gesäß', how: ['Rücken ans Polster, Schultern unter die Bügel.', 'Füße mittig auf die Plattform.', 'Tief nach unten pendeln.', 'Kraftvoll nach oben drücken.'], tip: 'Der Bewegungsbogen erlaubt sehr tiefe, knieschonende Wiederholungen.' },
  smithsquat: { target: 'Oberschenkel vorn, Gesäß', how: ['Stange auf den oberen Rücken legen, Füße etwas vor der Stange.', 'Haken lösen, Bauch fest.', 'In die Hocke gehen, bis die Oberschenkel waagerecht sind.', 'Hochdrücken.'], tip: 'Haken beim Ablegen eindrehen.' },
  legext: { target: 'Oberschenkel vorn', how: ['Knie auf Höhe des Drehpunkts, Polster über den Knöcheln.', 'Griffe am Sitz fassen.', 'Beine strecken, oben kurz halten.', 'Langsam absenken.'], tip: 'Rückenlehne so einstellen, dass die Kniekehlen an der Sitzkante sind.' },
  squat: { target: 'Oberschenkel, Gesäß, Rumpf', how: ['Stange auf den oberen Rücken, Füße schulterbreit.', 'Tief einatmen, Bauch fest.', 'Hüfte nach hinten und unten, bis mindestens parallel.', 'Über die ganze Fußsohle aufstehen.'], tip: 'Im Rack mit Sicherheitsablagen trainieren.' },
  bulgarian: { target: 'Oberschenkel vorn, Gesäß', how: ['Hinterer Fuß auf der Bank, vorderer Fuß ein großer Schritt davor.', 'Hanteln seitlich halten.', 'Gerade nach unten absenken.', 'Über das vordere Bein hochdrücken.'], tip: 'Leichte Vorlage betont das Gesäß, aufrecht mehr den Oberschenkel.' },
  lycurl: { target: 'Hintere Oberschenkel', how: ['Bauch auf die Bank, Polster über den Fersen.', 'Knie knapp über der Bankkante.', 'Fersen Richtung Po beugen.', 'Langsam strecken.'], tip: 'Hüfte bleibt auf der Bank liegen.' },
  securl: { target: 'Hintere Oberschenkel', how: ['Knie auf Höhe des Drehpunkts, Oberschenkelpolster fest.', 'Unterschenkel auf dem Polster.', 'Beine nach unten-hinten beugen.', 'Langsam zurück.'], tip: 'Leichte Vorlage im Oberkörper dehnt den Muskel stärker.' },
  hipthrust: { target: 'Gesäß, hintere Oberschenkel', how: ['Oberer Rücken an der Bank oder Polster, Gewicht auf der Hüfte.', 'Füße schulterbreit, Knie etwa 90°.', 'Hüfte hochdrücken, bis der Körper gerade ist.', 'Oben kurz Po anspannen, dann ab.'], tip: 'Kinn leicht zur Brust, Rippen unten.' },
  glutekick: { target: 'Gesäß', how: ['Am Gerät abstützen, Fuß gegen das Polster.', 'Rumpf fest, Rücken gerade.', 'Bein nach hinten-oben drücken.', 'Langsam zurück, dann Seite wechseln.'], tip: 'Nicht ins Hohlkreuz gehen.' },
  abductor: { target: 'Seitliches Gesäß', how: ['Hinsetzen, Polster außen an den Knien.', 'Rücken an die Lehne.', 'Beine nach außen drücken.', 'Langsam zurück.'], tip: 'Leichte Vorlage trifft das Gesäß noch besser.' },
  adductor: { target: 'Innere Oberschenkel', how: ['Hinsetzen, Polster innen an den Knien.', 'Mit geöffneten Beinen starten.', 'Beine zusammendrücken.', 'Langsam wieder öffnen.'], tip: 'Startweite so wählen, dass es angenehm dehnt.' },
  rdl: { target: 'Hintere Oberschenkel, Gesäß, unterer Rücken', how: ['Stange vor den Oberschenkeln, Knie leicht gebeugt.', 'Hüfte nach hinten schieben, Stange an den Beinen entlang.', 'Absenken, bis die hinteren Oberschenkel stark dehnen.', 'Hüfte nach vorn bringen und aufrichten.'], tip: 'Rücken gerade, die Bewegung kommt aus der Hüfte.' },
  tibraise: { target: 'Schienbeinmuskel (vorne am Unterschenkel)', how: ['Mit Po und Rücken an die Wand lehnen, Füße etwa eine Fußlänge vor der Wand.', 'Beine fast gestreckt, Fersen bleiben am Boden.', 'Fußspitzen so weit wie möglich zu dir hochziehen.', 'Oben kurz halten, langsam absenken.'], tip: 'Zu leicht? Füße weiter von der Wand weg stellen. Schützt Knie und Schienbein, gerade beim Laufen.' },
  calf: { target: 'Waden', how: ['Schultern unter die Polster, Fußballen auf die Kante.', 'Fersen tief absenken.', 'So hoch wie möglich auf die Zehen drücken.', 'Oben kurz halten, langsam ab.'], tip: 'Volle Bewegung schlägt schweres Gewicht.' },
  seatedcalf: { target: 'Waden (Schollenmuskel)', how: ['Hinsetzen, Polster auf die Knie, Fußballen auf die Stufe.', 'Fersen tief absenken.', 'Auf die Zehen drücken.', 'Langsam ab.'], tip: 'Unten 1–2 Sekunden in der Dehnung halten.' },
  legpresscalf: { target: 'Waden', how: ['In die Beinpresse setzen, nur die Fußballen auf der Platte.', 'Beine fast gestreckt.', 'Platte mit den Zehen wegdrücken.', 'Langsam zurück in die Dehnung.'], tip: 'Sicherung der Beinpresse nicht lösen, wenn du allein bist.' },
  crunchm: { target: 'Gerader Bauchmuskel', how: ['Hinsetzen, Griffe oder Polster fassen.', 'Ausatmen und den Oberkörper einrollen.', 'Unten kurz halten.', 'Langsam zurück.'], tip: 'Rund machen statt aus der Hüfte beugen.' },
  cablecrunch: { target: 'Gerader Bauchmuskel', how: ['Vor dem Seilzug knien, Seil neben dem Kopf halten.', 'Hüfte bleibt still.', 'Oberkörper nach unten einrollen.', 'Langsam aufrichten.'], tip: 'Die Arme ziehen nicht, sie halten nur das Seil.' },
  legraise: { target: 'Unterer Bauch, Hüftbeuger', how: ['An die Stange hängen, Schultern aktiv.', 'Beine kontrolliert nach vorn heben.', 'Bis mindestens waagerecht.', 'Langsam ab, ohne zu schwingen.'], tip: 'Einfacher: Knie anziehen statt gestreckte Beine.' }
};
