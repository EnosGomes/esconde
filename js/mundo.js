/* MUNDO: monta o mapa e responde três perguntas:
   posso pisar aqui? dá para ver dali até ali? qual o caminho até lá? */
import * as THREE from 'three';
import { Molde, PECAS, pintarChao, semear, sorte } from './pecas.js';

/* como chamar cada peça na tela final: "atrás d" + "o fusca" */
const ONDE = { casa: 'a casa', venda: 'a venda', muro: 'o muro', mangueira: 'a mangueira', goiabeira: 'a goiabeira', caixaDagua: "a caixa d'água", manilha: 'a manilha', galinheiro: 'o galinheiro', kombi: 'a Kombi', carrinho: 'a pipoca', caixotes: 'os caixotes', tijolos: 'os tijolos', monteAreia: 'a areia', varal: 'o lençol', milharal: 'o milho', poco: 'o poço', carroca: 'a carroça' };
const CEL = .5, RAIO = .34;
export class Mundo {
  constructor(mapa, cena) {
    semear(1234); this.mapa = mapa; [this.W, this.D] = mapa.tamanho; this.blocos = []; this.portas = []; this.copas = []; this.pontos = []; this.grupo = new THREE.Group(); cena.add(this.grupo);
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.FrontSide });
    const geral = new Molde(), p = mapa.pique; this.pique = { x: p.x, z: p.z };
    this.por(geral, [p.tipo, p.x, p.z, 0, {}], -1); mapa.pecas.forEach((q, i) => this.por(geral, q, i));
    for (const c of mapa.chao) if (c[0] === 'agua') this.blocos.push(bl(c[1], c[2], c[3] * .82, c[4] * .82, 0, .1, false, true, { topo: Infinity }));
    this.borda(geral); this.grupo.add(geral.malha(this.mat));
    const ch = new THREE.Mesh(new THREE.PlaneGeometry(this.W, this.D), new THREE.MeshLambertMaterial({ map: pintarChao(mapa) })); ch.rotation.x = -Math.PI / 2; ch.receiveShadow = true; this.grupo.add(ch);
    const lg = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: mapa.corChao })); lg.rotation.x = -Math.PI / 2; lg.position.y = -.05; this.grupo.add(lg);
    this.malhaCaminho(); this.filtrar();
  }
  por(geral, [nome, x, z, giro = 0, op = {}], id) {
    const rot = giro * Math.PI / 180, co = Math.cos(rot), si = Math.sin(rot), solto = new Molde(); let solta = false, copa = null; const M = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
    const mundo = (a, b) => [x + a * co + b * si, z - a * si + b * co], novos = [];
    const k = { solta: () => { solta = true; }, bloco: b => { const [bx, bz] = mundo(b.x || 0, b.z || 0); this.blocos.push(bl(bx, bz, b.w, b.d, rot, b.h, !!b.anda, !!b.ve, b)); },
      porta: p => { const [hx, hz] = mundo(p.x - p.w / 2, p.z), [cx, cz] = mundo(p.x, p.z), q = new Molde(); if (p.ripas) { for (let i = 0; i < 5; i++) q.caixa(i % 2 ? p.cor : '#a87a4b', .15 + i * (p.w - .1) / 5, p.h / 2, 0, .2, p.h, .06); for (const y of [.35, p.h - .3]) q.caixa('#7b5535', p.w / 2, y, .04, p.w, .12, .05); } else { q.caixa(p.cor, p.w / 2, p.h / 2, 0, p.w, p.h, .08); for (const s of [-1, 1]) for (const y of [.55, 1.55]) q.caixa('#6f3f24', p.w / 2, y, s * .045, p.w * .66, .75, .02); } for (const s of [-1, 1]) q.bola('#e8c15a', p.w - .14, 1, s * .09, .06);
        const malha = q.malha(this.mat); malha.position.set(hx, 0, hz); malha.rotation.y = rot; this.grupo.add(malha); const b = bl(cx, cz, p.w, .14, rot, p.h, false, false, { topo: Infinity }); b.fora = true; this.blocos.push(b); this.portas.push({ x: cx, z: cz, b, malha, rot, aberta: true, g: 1, fecha: 0, bicho: !!p.ripas }); },
      copa: fn => { const q = new Molde(); fn(q); const mt = this.mat.clone(), malha = q.malha(mt); malha.position.set(x, 0, z); malha.rotation.y = rot; this.grupo.add(malha); copa = { x, z, malha, mt }; this.copas.push(copa); },
      esconde: (a, b, tipo, extra, pose, acesso, alt) => { const [ex, ez] = mundo(a, b); novos.push({ x: ex, z: ez, tipo, peca: id, cx: x, cz: z, alt: tipo === 'alto' ? extra : alt || 0, chega: acesso && mundo(...acesso), malha: alt ? copa?.malha : null, pose: pose || 'agacha', folha: tipo === 'alto' && pose === 'galho', nome: tipo === 'dentro' ? extra : '', onde: tipo === 'dentro' || (tipo === 'atras' && extra) ? extra : (tipo === 'alto' ? 'em cima d' : 'atrás d') + (ONDE[nome] || 'o ' + nome) }); } };
    if (!PECAS[nome]) throw new Error('Peça desconhecida no mapa: ' + nome);
    /* peças que balançam ficam em malha própria; as outras vão todas juntas */
    const alvo = { m: null }; const prox = new Proxy({}, { get: (_, f) => (...a) => { const q = solta ? solto : geral; if (!solta) q.m.copy(M); q[f](...a); return prox; } });
    PECAS[nome](prox, op, k); geral.m.identity();
    if (solta) { const q = solto.malha(this.mat); q.position.set(x, 0, z); q.rotation.y = rot; this.grupo.add(q); novos.forEach(n => n.malha = q); }
    this.pontos.push(...novos);
  }
  borda(m) {
    const { W, D } = this, mato = this.mapa.fundo === 'mato';
    const fila = (x, z, w, r) => { m.m.makeRotationY(r).setPosition(x, 0, z); if (mato) { for (let i = 0; i <= w; i += 2) m.cil('#8c6239', i - w / 2, .6, 0, .09, 1.2, .08, 0, 0, 5); for (const y of [.4, .75, 1.05]) m.caixa('#a87a4b', 0, y, 0, w, .07, .05); } else { m.caixa('#d9b792', 0, 1.1, 0, w, 2.2, .3); m.caixa('#9c6f52', 0, 2.24, 0, w, .12, .45); } };
    fila(0, D / 2, W, 0); fila(0, -D / 2, W, 0); fila(W / 2, 0, D, Math.PI / 2); fila(-W / 2, 0, D, Math.PI / 2); m.m.identity();
    const cores = ['#e8788a', '#f0b63c', '#3f9fb5', '#f3ead6', '#8fbf6a', '#e06a3a', '#7d8fd0'];
    for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, r = (i % 2 ? 9 : 21) + sorte() * 5, ex = Math.cos(a), ez = Math.sin(a), f = Math.min((W / 2 + r) / Math.abs(ex || 1e-6), (D / 2 + r) / Math.abs(ez || 1e-6)), x = ex * f, z = ez * f;
      if (!mato && i % 3) { const h = 3 + sorte() * 4, w = 5 + sorte() * 3; m.caixa(cores[i % 7], x, h / 2, z, w, h, 6); m.caixa('#b9532f', x, h + .2, z, w + .6, .4, 6.6); for (const s of [-1, 1]) for (const t of [-1, 1]) { m.caixa('#4a5b66', x + s * w / 4, h * .6, z + t * 3.02, 1, 1.1, .06); m.caixa('#4a5b66', x + t * (w / 2 + .02), h * .6, z + s * 1.4, .06, 1.1, 1); } }
      else { const s = 2 + sorte() * 1.6; m.cil('#6f4a30', x, 1.5, z, .3, 3.4, .2, 0, 0, 6); m.bola(['#4b8f40', '#5a9c46', '#3f7d3a'][i % 3], x, 3.6 + s * .4, z, s, s * .85, s); m.bola('#5ea34a', x + 1, 3 + s * .4, z + .6, s * .7); } }
    if (mato) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; m.bola(i % 2 ? '#6f9a5a' : '#7fa868', Math.cos(a) * 110, -6, Math.sin(a) * 110, 38, 18 + sorte() * 10, 30); }
  }
  /* ---- pisar ---- */
  /* altura do bloco num ponto (telhado inclinado sobe até a cumeeira) */
  altura(b, x, z) { if (!b.agua) return b.topo; const lz = (x - b.x) * b.si + (z - b.z) * b.co; return b.topo + b.agua * Math.max(0, 1 - Math.abs(lz) / b.hd); }
  /* chão debaixo dos pés: o mais alto que dá para pisar a partir da altura y */
  piso(x, z, y, degrau = .45) { let m = 0; for (const b of this.blocos) { if (b.anda || b.fora || b.topo === Infinity) continue; const dx = x - b.x, dz = z - b.z; if (Math.abs(dx * b.co - dz * b.si) > b.hw + .13 || Math.abs(dx * b.si + dz * b.co) > b.hd + .13) continue; const t = this.altura(b, x, z); if (t <= y + degrau && t > m) m = t; } return m; }
  empurra(p, r = RAIO) { let bateu = null; const y = p.y || 0;
    for (let v = 0; v < 2; v++) for (const b of this.blocos) { if (b.anda || b.fora || b.y0 >= y + 1.25 || (b.topo === Infinity && y >= b.h) || (b.topo !== Infinity && !b.agua && b.topo <= y + .35)) continue; const dx = p.x - b.x, dz = p.z - b.z; if (dx * dx + dz * dz > (b.R + r) ** 2) continue;
      let lx = dx * b.co - dz * b.si, lz = dx * b.si + dz * b.co; const qx = Math.max(-b.hw, Math.min(b.hw, lx)), qz = Math.max(-b.hd, Math.min(b.hd, lz)); let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez); if (d >= r) continue; const wx = b.x + qx * b.co + qz * b.si, wz = b.z - qx * b.si + qz * b.co, tp = this.altura(b, wx, wz); if (b.agua && tp <= y + .4) continue; if (!bateu || tp < bateu.topo) bateu = { topo: tp, x: wx, z: wz };
      if (d < 1e-5) { const fx = b.hw - Math.abs(lx), fz = b.hd - Math.abs(lz); if (fx < fz) lx = Math.sign(lx || 1) * (b.hw + r); else lz = Math.sign(lz || 1) * (b.hd + r); } else { lx = qx + ex / d * r; lz = qz + ez / d * r; }
      p.x = b.x + lx * b.co + lz * b.si; p.z = b.z - lx * b.si + lz * b.co; }
    p.x = Math.max(-this.W / 2 + .6, Math.min(this.W / 2 - .6, p.x)); p.z = Math.max(-this.D / 2 + .6, Math.min(this.D / 2 - .6, p.z)); return bateu;
  }
  /* ---- ver: 1 = caminho livre; menor que 1 = onde a linha bateu ---- */
  raio(ax, ay, az, bx, by, bz, camera = false) {
    let menor = 1; for (const b of this.blocos) { if (b.ve || b.fora || (camera && b.anda)) continue;
      const dx = ax - b.x, dz = az - b.z, vx = bx - ax, vz = bz - az, o = [dx * b.co - dz * b.si, ay, dx * b.si + dz * b.co], v = [vx * b.co - vz * b.si, by - ay, vx * b.si + vz * b.co], mi = [-b.hw, b.y0, -b.hd], ma = [b.hw, b.h + (camera ? .45 : 0), b.hd]; if (b.folhagem && o.every((q, i) => q >= mi[i] && q <= ma[i])) continue; let t0 = 0, t1 = menor, ok = true;
      for (let i = 0; i < 3 && ok; i++) { if (Math.abs(v[i]) < 1e-9) { if (o[i] < mi[i] || o[i] > ma[i]) ok = false; } else { let p = (mi[i] - o[i]) / v[i], q = (ma[i] - o[i]) / v[i]; if (p > q) [p, q] = [q, p]; t0 = Math.max(t0, p); t1 = Math.min(t1, q); if (t0 > t1) ok = false; } }
      if (ok && t0 < menor) menor = t0; } return menor;
  }
  /* ---- caminhos ---- */
  malhaCaminho() {
    this.nx = Math.round(this.W / CEL); this.nz = Math.round(this.D / CEL); this.livre = new Uint8Array(this.nx * this.nz);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) { const p = this.centro(j * this.nx + i), q = { ...p }; this.empurra(q, RAIO + .04); this.livre[j * this.nx + i] = Math.hypot(p.x - q.x, p.z - q.z) < .08 ? 1 : 0; }
    this.campoPique = this.campo(this.perto(this.pique.x, this.pique.z));
  }
  centro(c) { return { x: (c % this.nx + .5) * CEL - this.W / 2, z: ((c / this.nx | 0) + .5) * CEL - this.D / 2 }; }
  perto(x, z, campo) { const i0 = Math.floor((x + this.W / 2) / CEL), j0 = Math.floor((z + this.D / 2) / CEL); let m = -1, md = 1e9;
    for (let r = 0; r < 8; r++) { for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) { if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) continue; const c = j * this.nx + i; if (!this.livre[c] || (campo && !isFinite(campo[c]))) continue; const p = this.centro(c), d = Math.hypot(p.x - x, p.z - z); if (d < md) { md = d; m = c; } } if (m >= 0 && r > 0) return m; } return m; }
  campo(ini) { /* distância andando de qualquer lugar até a célula ini */
    const f = new Float32Array(this.nx * this.nz).fill(Infinity), baldes = [[ini]]; f[ini] = 0; const { nx, nz, livre } = this;
    for (let b = 0; b < baldes.length; b++) for (let q = 0; q < (baldes[b]?.length || 0); q++) { const c = baldes[b][q], d = f[c]; if (Math.floor(d / CEL) < b) continue; const i = c % nx, j = c / nx | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, e = j + dj; if (!(di || dj) || a < 0 || e < 0 || a >= nx || e >= nz) continue; const n = e * nx + a; if (!livre[n] || (di && dj && (!livre[j * nx + a] || !livre[e * nx + i]))) continue; const nd = d + (di && dj ? .7071 : .5); if (nd < f[n] - 1e-4) { f[n] = nd; (baldes[Math.floor(nd / CEL)] ||= []).push(n); } } }
    return f;
  }
  reta(a, b) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / .2); for (let i = 0; i <= n; i++) { const x = a.x + (b.x - a.x) * i / n, z = a.z + (b.z - a.z) * i / n; if (!this.livre[Math.floor((z + this.D / 2) / CEL) * this.nx + Math.floor((x + this.W / 2) / CEL)]) return false; } return true; }
  caminho(de, campo) { let c = this.perto(de.x, de.z, campo); if (c < 0) return []; const l = [this.centro(c)]; while (campo[c] > 0 && l.length < 900) { let m = c; const i = c % this.nx, j = c / this.nx | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, e = j + dj; if (a < 0 || e < 0 || a >= this.nx || e >= this.nz) continue; const n = e * this.nx + a; if (di && dj && (!this.livre[j * this.nx + a] || !this.livre[e * this.nx + i])) continue; if (campo[n] < campo[m]) m = n; } if (m === c) break; c = m; l.push(this.centro(c)); }
    const s = [l[0]]; let k = 0; while (k < l.length - 1) { let n = Math.min(l.length - 1, k + 40); while (n > k + 1 && !this.reta(l[k], l[n])) n--; s.push(l[n]); k = n; } return s; }
  dist(p) { const c = this.perto(p.x, p.z, this.campoPique); return c < 0 ? 99 : this.campoPique[c]; }
  /* só ficam os esconderijos alcançáveis e que não dão para ver do pique */
  filtrar() { const P = this.pique; this.pontos = this.pontos.filter(e => { const c = this.perto(...(e.chega || [e.x, e.z]), this.campoPique); if (c < 0) return false; const a = this.centro(c); if (e.tipo === 'atras') { if (Math.hypot(a.x - e.x, a.z - e.z) > .6) return false; if (this.raio(P.x, 1.3, P.z, a.x, .7, a.z) >= 1) return false; e.x = a.x; e.z = a.z; } if (e.tipo === 'alto' && !e.folha && Math.hypot(e.x - P.x, e.z - P.z) < 13 && this.raio(P.x, 1.3, P.z, e.x, e.alt + .5, e.z) >= 1) return false; e.ax = a.x; e.az = a.z; e.d = this.campoPique[c]; return e.d > 6; }); }
  /* ---- portas: o caminho das crianças passa por elas, porque elas sabem abrir ---- */
  mexe(p, abre) { if (p.aberta === abre) return false; p.aberta = abre; p.b.fora = abre; p.fecha = 0; return true; }
  anima(dt, gente) { for (const p of this.portas) { p.g += ((p.aberta ? 1 : 0) - p.g) * Math.min(1, dt * 9); p.malha.rotation.y = p.rot + p.g * 1.75; if (p.fecha > 0 && (p.fecha -= dt) <= 0) { if (gente.some(q => Math.hypot(q.x - p.x, q.z - p.z) < 1)) p.fecha = .4; else this.mexe(p, false); } } }
  fim() { this.grupo.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); this.grupo.removeFromParent(); }
}
const bl = (x, z, w, d, rot, h, anda, ve, o = {}) => ({ topo: o.topo ?? h, y0: o.y0 || 0, agua: o.agua || 0, folhagem: !!o.folhagem, fora: false, x, z, hw: w / 2, hd: d / 2, co: Math.cos(rot), si: Math.sin(rot), h, anda, ve, R: Math.hypot(w, d) / 2 });
