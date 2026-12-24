/* BONECO: criança de formas simples, com braços e pernas que mexem. A frente dela aponta para +z. */
import * as THREE from 'three';
const ESF = new THREE.IcosahedronGeometry(1, 3), CAP = new THREE.CapsuleGeometry(1, 1, 4, 10), CIL = new THREE.CylinderGeometry(1, 1, 1, 14), SORRISO = new THREE.TorusGeometry(.062, .013, 6, 12, 2.4).rotateZ(Math.PI + .37), mats = {};
const mat = c => mats[c] ||= new THREE.MeshLambertMaterial({ color: c });
const parte = (pai, g, c, x, y, z, sx, sy, sz, rx = 0, rz = 0) => { const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz); m.castShadow = true; pai.add(m); return m; };
const pivo = (pai, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); pai.add(g); return g; };

/* PERSONAGENS: você escolhe um e os outros cinco se escondem.
   dom = o que muda quando você joga com ele (1 é o normal):
   correr, folego, olho (avista mais rápido e mais longe), ouvido (mais risadas),
   braco (metros a mais para vasculhar), tempo (segundos a mais). escondendo = o que muda quando ele se esconde. */
export const PERSONAGENS = [
  { nome: 'Caju', pele: '#b97a50', cabelo: '#2a1a14', camisa: '#ff6a2b', short: '#28407a', estilo: 'curto', faixa: '#fff4d6', dom: { nome: 'Mãe paciente', texto: 'ganha 30 segundos a mais.', escondendo: 'tem 5 segundos a mais para se esconder.', tempo: 30, conta: 5, chicote: 'ganha 10 segundos a mais para esconder a camisa.' } },
  { nome: 'Bia', ela: true, pele: '#8a5a3c', cabelo: '#2a1a14', camisa: '#ffd23f', short: '#3f6fd8', estilo: 'coques', dom: { nome: 'Ouvido de coruja', texto: 'escuta mais risadinhas.', escondendo: 'ouve de longe os passos de quem procura.', ouvido: 1.8, chicote: 'sente o quente e o frio de mais longe.' } },
  { nome: 'Juca', pele: '#e8b48c', cabelo: '#c9702e', camisa: '#3fae6a', short: '#6b4a34', estilo: 'bone', extra: '#e34a3a', dom: { nome: 'Pé de vento', texto: 'corre mais que a turma toda.', escondendo: 'corre mais também.', correr: 1.1, chicote: 'corre mais que a turma toda.' } },
  { nome: 'Nina', ela: true, pele: '#c98a5e', cabelo: '#3a2218', camisa: '#ff7aa2', short: '#7a4fc0', estilo: 'tranca', dom: { nome: 'Olho vivo', texto: 'avista mais rápido e mais de longe.', escondendo: 'sabe sempre onde está quem procura.', olho: 1.7, chicote: 'enxerga a camisa de mais longe.' } },
  { nome: 'Tonho', pele: '#5f3b28', cabelo: '#18100c', camisa: '#f4f0e4', short: '#e34a3a', estilo: 'black', dom: { nome: 'Fôlego de sobra', texto: 'demora muito mais a cansar.', escondendo: 'demora mais a cansar também.', folego: 1.9, chicote: 'demora muito mais a cansar.' } },
  { nome: 'Dudu', pele: '#f0c8a4', cabelo: '#5a3a22', camisa: '#4ab3e0', short: '#2f4a6a', estilo: 'cuia', dom: { nome: 'Braço comprido', texto: 'vasculha de mais longe.', escondendo: 'bate o pique de mais longe.', braco: 1.1, chicote: 'a camisada dele alcança mais longe.' } }
];

export class Boneco {
  constructor(d) {
    this.d = d; const g = this.g = new THREE.Group(), q = this.q = pivo(g, 0, .56, 0);
    parte(q, CAP, d.camisa, 0, .22, 0, .185, .16, .15); parte(q, CAP, d.short, 0, .02, 0, .18, .09, .15);
    if (d.faixa) parte(q, CIL, d.faixa, 0, .24, 0, .19, .075, .155);
    const c = this.cab = pivo(q, 0, .5, 0), b = d.cabelo; parte(c, ESF, d.pele, 0, .22, 0, .25, .25, .235); parte(c, ESF, d.pele, -.25, .2, 0, .05, .07, .05); parte(c, ESF, d.pele, .25, .2, 0, .05, .07, .05);
    for (const s of [-1, 1]) { parte(c, ESF, '#ffffff', s * .09, .235, .2, .058, .07, .04); parte(c, ESF, '#1d1412', s * .088, .23, .232, .03, .042, .02); }
    parte(c, ESF, d.pele, 0, .175, .24, .035, .03, .03); parte(c, SORRISO, '#7c2f2a', 0, .13, .213, 1, 1, 1, .25);
    const touca = (k = 1) => parte(c, ESF, b, 0, .285, -.045, .268 * k, .225 * k, .245 * k);
    if (d.estilo === 'coques') { touca(); for (const s of [-1, 1]) { parte(c, ESF, b, s * .23, .45, -.03, .12, .12, .12); parte(c, ESF, '#ff5a7a', s * .17, .39, -.03, .06, .06, .06); } }
    else if (d.estilo === 'bone') { touca(.98); parte(c, ESF, d.extra, 0, .33, -.02, .27, .19, .26); parte(c, CIL, d.extra, 0, .34, .2, .17, .025, .16, .12); }
    else if (d.estilo === 'tranca') { touca(); for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) parte(c, ESF, b, s * (.25 + i * .015), .13 - i * .11, -.06, .07, .075, .07); parte(c, ESF, '#ffd23f', s * .285, -.16, -.06, .045, .035, .045); } }
    else if (d.estilo === 'black') { parte(c, ESF, b, 0, .36, -.08, .34, .29, .29); }
    else if (d.estilo === 'cuia') { touca(1.03); parte(c, ESF, b, 0, .36, .1, .22, .09, .15); }
    else { touca(); parte(c, ESF, b, .06, .43, .1, .15, .08, .13); }
    this.br = [-1, 1].map(s => { const p = pivo(q, s * .2, .38, 0); parte(p, CAP, d.camisa, s * .02, -.05, 0, .065, .05, .065); parte(p, CAP, d.pele, s * .03, -.19, 0, .046, .14, .046); parte(p, ESF, d.pele, s * .03, -.33, 0, .055, .055, .055); return p; });
    this.pe = [-1, 1].map(s => { const p = pivo(q, s * .095, 0, 0); parte(p, CAP, d.short, 0, -.08, 0, .082, .07, .085); const j = pivo(p, 0, -.22, 0); parte(j, CAP, d.pele, 0, -.12, 0, .052, .12, .052); parte(j, ESF, d.pele, 0, -.3, .035, .062, .045, .1); parte(j, CIL, '#2f6fae', 0, -.33, .035, .07, .025, .11); p.j = j; return p; });
    this.t = Math.random() * 9; this.pose = 'pe'; this.v = 0;
  }
  anda(dt) {
    this.t += dt * (this.v > .2 ? 4 + this.v * 1.75 : 2); const s = Math.sin(this.t), f = Math.min(1, this.v / 5), a = {}; const [b0, b1] = this.br, [p0, p1] = this.pe;
    let y = .56, incl = 0, B = [0, 0], Bz = [.12, .12], P = [0, 0], J = [0, 0], cab = 0;
    if (this.pose === 'conta') { B = [-2.5, -2.5]; Bz = [-.5, -.5]; incl = .22; cab = .25; }
    else if (this.pose === 'agacha') { y = .3; incl = .3; P = [-1.75, -1.75]; J = [2.1, 2.1]; B = [-.9, -.9]; cab = -.25 + Math.sin(this.t * .4) * .06; }
    else if (this.pose === 'ceu') { incl = -.12; cab = -.55 + Math.sin(this.t * .5) * .05; B = [-2.75, -2.75]; Bz = [-.42, -.42]; }
    else if (this.pose === 'pulo') { P = [-1.1, -.2]; J = [1.3, .7]; B = [-2.3, -1.9]; Bz = [.5, .5]; incl = .12; }
    else if (this.pose === 'escala') { const e = Math.sin(this.t * 3); P = [-1 - e * .5, -1 + e * .5]; J = [1.4, 1.4]; B = [-2.6 + e * .4, -2.6 - e * .4]; incl = .15; cab = -.2; }
    else if (this.pose === 'deita') { y = .17; incl = 1.48; B = [-2.7, -2.7]; cab = .75; }
    else if (this.pose === 'senta') { y = .13; P = [-1.5, -1.5]; J = [.25, .25]; B = [-.4, -.4]; cab = .15; }
    else if (this.pose === 'galho') { y = .06; P = [-1.4, -1.4]; J = [1.3 + s * .15, 1.3 - s * .15]; B = [-.3, -.3]; }
    else if (this.pose === 'festa') { y = .56 + Math.abs(s) * .16; B = [-2.9, -2.9]; Bz = [.4 + s * .2, .4 - s * .2]; }
    else if (this.pose === 'susto') { y = .64; B = [-2.2, -2.2]; Bz = [.6, .6]; }
    else if (this.pose === 'furtivo') { y = .4; incl = .55; cab = -.1; P = [-.9 + s * .5, -.9 - s * .5]; J = [1.5, 1.5]; B = [-.8, -.8]; }
    else if (this.v > .2) { P = [s * (.5 + f * .55), -s * (.5 + f * .55)]; J = [Math.max(0, -Math.cos(this.t)) * (.5 + f), Math.max(0, Math.cos(this.t)) * (.5 + f)]; B = [-s * (.5 + f * .7), s * (.5 + f * .7)]; incl = .05 + f * .17; y = .56 + Math.abs(Math.cos(this.t)) * .05 * f; }
    else { B = [s * .04, -s * .04]; cab = s * .02; }
    const k = Math.min(1, dt * 16), L = (o, p, v) => { o[p] += (v - o[p]) * k; };
    L(this.q.position, 'y', y); L(this.q.rotation, 'x', incl); L(this.cab.rotation, 'x', cab - incl * .6); L(b0.rotation, 'x', B[0]); L(b1.rotation, 'x', B[1]); L(b0.rotation, 'z', -Bz[0]); L(b1.rotation, 'z', Bz[1]);
    if (this.golpe > 0) { this.golpe -= dt; b1.rotation.x = -3 + (1 - Math.max(0, this.golpe) / .32) * 3.6; this.q.rotation.y = Math.sin(this.golpe / .32 * Math.PI) * .5; } else this.q.rotation.y = 0;
    L(p0.rotation, 'x', P[0]); L(p1.rotation, 'x', P[1]); L(p0.j.rotation, 'x', J[0]); L(p1.j.rotation, 'x', J[1]);
  }
}
/* o vira-lata caramelo */
export function caramelo() {
  const g = new THREE.Group(), c = '#c98a45'; parte(g, CAP, c, 0, .34, 0, .13, .22, .13, 1.1); const h = pivo(g, 0, .56, .2); parte(h, ESF, c, 0, 0, 0, .14, .14, .14); parte(h, ESF, '#e8bd84', 0, -.03, .13, .07, .06, .1); parte(h, ESF, '#1d1412', 0, 0, .22, .03, .025, .02);
  for (const s of [-1, 1]) { parte(h, ESF, '#8a5a2c', s * .12, .08, -.02, .045, .1, .06, 0, s * .5); parte(h, ESF, '#1d1412', s * .055, .04, .12, .022, .026, .02); parte(g, CAP, c, s * .07, .15, .16, .035, .13, .035); parte(g, ESF, c, s * .1, .1, -.13, .09, .1, .12); }
  const r = pivo(g, 0, .16, -.2); parte(r, CAP, c, 0, .1, -.05, .03, .12, .03, -.5); g.rabo = r; g.cab = h; return g;
}
