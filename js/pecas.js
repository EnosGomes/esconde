/* PEÇAS: tudo que dá para colocar num mapa.
   Cada peça desenha a si mesma, diz o que é sólido e onde dá para se esconder.
   bloco({x,z,w,d,h,topo,y0,agua,anda,ve}): h = altura que tampa a visão; topo = altura onde se pisa
     (igual a h se não disser; Infinity = não dá para subir); y0 = onde começa, se estiver no ar;
     agua = altura da cumeeira de um telhado inclinado; anda = dá para atravessar; ve = dá para ver através.
   porta({x,z,w,h,cor}): porta que abre e fecha.  copa(fn): folhas que escondem quem sobe até elas.
   esconde(x, z, tipo, extra, pose, [x,z] de onde se chega): 'atras' (agachado), 'dentro' (só acha vasculhando),
     'alto' (em cima; extra = altura; pose 'galho' na árvore, 'agacha' no telhado, 'deita' no carro).
   Do chão dá para subir em tudo que tem até 2,2 m. Mais alto que isso, precisa de um degrau do lado. */
import * as THREE from 'three';

let semente = 7;
export const sorte = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
export const semear = n => { semente = n; };

/* junta muitas formas simples em uma malha só: o celular agradece */
export class Molde {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = new THREE.Matrix4(); }
  add(geo, cor, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, sombra = 0.2) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz)));
    g.computeBoundingBox();
    const b = g.boundingBox, alt = b.max.y - b.min.y || 1;
    const cr = new THREE.Color(cor), jit = 0.97 + sorte() * 0.06;
    const ys = g.attributes.position, tons = [];
    for (let i = 0; i < ys.count; i++) tons.push(jit * (1 - sombra * (1 - (ys.getY(i) - b.min.y) / alt)));
    g.applyMatrix4(this.m); g.computeVertexNormals();
    const q = g.attributes.position.array, nn = g.attributes.normal.array;
    for (let i = 0; i < q.length; i++) { this.p.push(q[i]); this.n.push(nn[i]); }
    for (const t of tons) this.c.push(cr.r * t, cr.g * t, cr.b * t);
    return this;
  }
  caixa(cor, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { return this.add(CX, cor, x, y, z, rx, ry, rz, w, h, d); }
  cil(cor, x, y, z, r, h, r2 = r, rx = 0, rz = 0, lados = 10) {
    return this.add(new THREE.CylinderGeometry(r2, r, h, lados), cor, x, y, z, rx, 0, rz); }
  bola(cor, x, y, z, rx, ry = rx, rz = rx, det = 1) { return this.add(det === 1 ? IC1 : IC2, cor, x, y, z, 0, sorte() * 3 * (rx === rz), 0, rx, ry, rz, 0.35); }
  malha(mat) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
  }
}
const CX = new THREE.BoxGeometry(1, 1, 1), IC1 = new THREE.IcosahedronGeometry(1, 1), IC2 = new THREE.IcosahedronGeometry(1, 2);
const PRISMA = (() => { const s = new THREE.Shape(); s.moveTo(-.5, 0); s.lineTo(.5, 0); s.lineTo(0, 1); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.translate(0, 0, -.5); g.rotateY(Math.PI / 2); return g; })();

/* parede com vãos de verdade: por porta se passa, por janela se pula e se espia */
function parede(m, k, cor, faixa, W, z, s, H, vaos) {
  const T = .2, peca = (a, b, y0, y1) => { if (b - a < .02) return; m.caixa(cor, (a + b) / 2, (y0 + y1) / 2, z, b - a, y1 - y0, T); if (!y0) m.caixa(faixa, (a + b) / 2, .3, z, b - a + .02, .6, T + .1); k.bloco({ x: (a + b) / 2, z, w: b - a, d: T, y0, h: y1 }); }; let x = -W;
  for (const v of vaos.sort((a, b) => a.x - b.x)) { const a = v.x - v.w / 2, b = v.x + v.w / 2; peca(x, a, 0, H); if (v.de) peca(a, b, 0, v.de); peca(a, b, v.ate, H); x = b;
    for (const q of [a, b]) m.caixa(faixa, q, (v.de + v.ate) / 2, z, .1, v.ate - v.de, T + .08); m.caixa(faixa, v.x, v.ate, z, v.w + .15, .12, T + .1);
    if (v.de) { m.caixa(faixa, v.x, v.de + .02, z + s * .06, v.w + .25, .09, T + .22); for (const q of [-1, 1]) { m.caixa(v.cor, v.x + q * (v.w / 2 + .3), (v.de + v.ate) / 2, z + s * .16, .5, v.ate - v.de, .06); for (let l = 0; l < 5; l++) m.caixa(faixa, v.x + q * (v.w / 2 + .3), v.de + .18 + l * .24, z + s * .2, .38, .05, .03); } } }
  peca(x, W, 0, H);
}

export const PECAS = {
  casa(m, o, k) {
    const { w, d, cor, faixa } = o, h = 3.1, f = d / 2, W = w / 2, p = w * .22, jan = x => ({ x, w: 1.2, de: 1.1, ate: 2.45, cor: '#3f7f8f' }), por = x => ({ x, w: 1.4, de: 0, ate: 2.2 });
    parede(m, k, cor, faixa, W, f - .1, 1, h, [por(-p), jan(p + .3), ...(w > 8.5 ? [jan(.2)] : [])]); parede(m, k, cor, faixa, W, -f + .1, -1, h, [por(p), jan(-p)]);
    for (const s of [-1, 1]) { m.caixa(cor, s * (W - .1), h / 2, 0, .2, h, d - .4); m.caixa(faixa, s * (W - .1), .3, 0, .3, .6, d); k.bloco({ x: s * (W - .1), w: .2, d, h }); }
    k.porta({ x: -p, z: f - .1, w: 1.38, h: 2.18, cor: '#8a5230' }); k.porta({ x: p, z: -f + .1, w: 1.38, h: 2.18, cor: '#8a5230' }); m.caixa('#a99b8c', -p, .04, f + .4, 1.6, .08, .7);
    if (o.telhado) {
      m.add(PRISMA, '#b9532f', 0, h, 0, 0, 0, 0, w + .9, 1.7, d + 1.1);
      for (let i = -w / 2; i <= w / 2; i += .75) for (const s of [-1, 1])
        m.caixa('#a04526', i, h + .86, s * (d / 4 + .16), .12, .09, Math.hypot(d / 2 + .5, 1.7), 0, s * Math.atan2(1.7, d / 2 + .55));
      k.bloco({ w: w + .9, d: d + 1.1, y0: h - .1, h: h + .05, agua: 1.7 }); k.bloco({ w, d: .3, y0: h, h: h + 1.65, anda: true }); k.esconde(-w * .1, -f * .5, 'alto', h + .95, 'agacha', [-w * .1, -f - .9]);
    } else {
      m.caixa(cor, 0, h + .4, f - .12, w, .9, .25); m.caixa(faixa, 0, h + .88, f - .12, w + .25, .16, .42);
      m.caixa(faixa, 0, h + .02, f + .02, w + .1, .12, .1); m.caixa(cor, 0, h + 1.05, f - .12, w * .35, .35, .24);
      m.caixa('#8d7f73', 0, h + .03, 0, w - .02, .1, d - .02); m.cil('#3f86c2', w * .28, h + .55, -f * .4, .6, .95, .7);
      k.bloco({ w, d, y0: h - .05, h: h + .08 }); k.bloco({ z: f - .12, w, d: .3, y0: h, h: h + .95 }); k.bloco({ x: w * .28, z: -f * .4, w: 1.2, d: 1.2, y0: h, h: h + 1 }); k.esconde(w * .02, -f * .45, 'alto', h + .08, 'agacha', [w * .02, -f - .9]);
    }
    /* por dentro */
    m.caixa('#b8764e', 0, .015, 0, w - .3, .05, d - .3); m.caixa('#e2574c', .2, .045, .3, 1.7, .03, 1.2); m.caixa('#ffe08a', .2, .05, .3, 1.3, .03, .8);
    const gx = -W + .85, gz = -f + .6; m.caixa('#7a4a2c', gx, 1.05, gz, 1.2, 2.1, .7); for (const s of [-1, 1]) { m.caixa('#935c38', gx + s * .29, 1.05, gz + .36, .54, 1.95, .04); m.bola('#e8c15a', gx + s * .07, 1.05, gz + .4, .045); }
    k.bloco({ x: gx, z: gz, w: 1.2, d: .7, h: 2.1 }); k.esconde(gx, gz, 'dentro', 'no guarda-roupa', 'agacha', [gx, gz + .85]);
    const cx = -W + .9, cz = f - 1.5; m.caixa('#7a4a2c', cx, .32, cz, 1.2, .12, 2); m.caixa('#fdf6e8', cx, .47, cz, 1.12, .2, 1.92); m.caixa('#4a8fc0', cx, .5, cz - .3, 1.18, .2, 1.3); m.caixa('#ffffff', cx, .62, cz + .7, .8, .14, .4); m.caixa('#7a4a2c', cx, .55, cz + 1, 1.2, 1, .08);
    for (const a of [-.5, .5]) for (const b of [-.9, .9]) m.caixa('#7a4a2c', cx + a, .15, cz + b, .1, .3, .1); k.bloco({ x: cx, z: cz, w: 1.2, d: 2, h: .6 }); k.esconde(cx, cz, 'dentro', 'embaixo da cama', 'deita', [cx, cz - 1.4]);
    const sx = W - 1.5, sz = .55; m.caixa('#c4452f', sx, .32, sz, 1.8, .4, .8); m.caixa('#c4452f', sx, .7, sz - .34, 1.8, .75, .2); for (const s of [-1, 1]) m.caixa('#a83824', sx + s * .95, .45, sz, .2, .6, .85); k.bloco({ x: sx, z: sz, w: 2.1, d: .9, h: 1.08 }); k.esconde(sx, sz - .95, 'atras', 'atrás do sofá');
    m.caixa('#7a4a2c', sx, .3, f - .5, 1.3, .6, .5); m.caixa('#3a2a20', sx, .95, f - .5, .95, .72, .5); m.caixa('#9fd8e6', sx - .1, .97, f - .76, .62, .52, .03); m.cil('#8a8f94', sx + .2, 1.5, f - .5, .015, .5, .015, 0, .5, 4); m.cil('#8a8f94', sx - .1, 1.5, f - .5, .015, .5, .015, 0, -.5, 4); k.bloco({ x: sx, z: f - .5, w: 1.3, d: .5, h: 1.3 });
    m.caixa('#e9f1f0', W - .65, .85, -f + .6, .75, 1.7, .7); m.caixa('#b9c6c6', W - .65, 1.2, -f + .96, .7, .03, .02); m.caixa('#8a8f94', W - .9, 1.35, -f + .98, .04, .25, .04); k.bloco({ x: W - .65, z: -f + .6, w: .75, d: .7, h: 1.7 });
    if (o.varanda) {
      m.caixa('#a04526', 0, 2.75, f + 1.2, w + .6, .14, 2.7, 0, .16); m.caixa('#b98d6a', 0, .06, f + 1.2, w, .12, 2.4);
      k.bloco({ z: f + 1.2, w: w + .6, d: 2.6, y0: 2.6, h: 2.85, ve: true }); for (const i of [-.48, -.16, .16, .48]) { m.cil(faixa, w * i, 1.25, f + 2.2, .1, 2.5); k.bloco({ x: w * i, z: f + 2.2, w: .25, d: .25, h: 2.5 }); }
      // rede de dormir
      m.caixa('#e2574c', -w * .32, .85, f + 1.5, 2.2, .3, .7); m.caixa('#ffd86b', -w * .32, .86, f + 1.5, 2.3, .12, .72);
    }
    for (const s of [-1, 1]) k.esconde(s * (w / 2 - .7), -f - .7, 'atras');
  },
  venda(m, o, k) {
    const { w, d } = o, f = d / 2;
    m.caixa('#f7e2a8', 0, 1.7, 0, w, 3.4, d); m.caixa('#1f7a5c', 0, .35, 0, w + .1, .7, d + .1);
    m.caixa('#c8322b', 0, 3.55, f, w + .2, 1, .3); m.caixa('#fff4d6', 0, 3.55, f + .16, w * .8, .62, .04);
    for (let i = 0; i < 9; i++) m.caixa('#c8322b', -w * .34 + i * w * .085, 3.55, f + .19, .3, i % 3 ? .34 : .46, .03);
    for (let i = 0; i < 8; i++) m.caixa(i % 2 ? '#fff4d6' : '#e34a3a', -w / 2 + w / 16 + i * w / 8, 2.7, f + .6, w / 8, .08, 1.4, 0, .35);
    m.caixa('#4a3324', -1.4, 1.2, f + .02, 2.6, 2.4, .1); m.caixa('#8a5a36', 1.9, 1.05, f + .1, 2.8, .16, .6); m.caixa('#3a2a20', 1.9, 1.7, f + .03, 2.6, 1.2, .08);
    ['#f08a24', '#7bb33c', '#e34a3a', '#f2c230'].forEach((c, i) => { m.caixa('#a8743f', .9 + i * .66, .35, f + .55, .6, .5, .6); for (let j = 0; j < 4; j++) m.bola(c, .75 + i * .66 + (j % 2) * .28, .66, f + .4 + (j >> 1) * .28, .15); });
    k.bloco({ w, d, h: 3.4 }); k.bloco({ z: f, w, d: .3, y0: 3.4, h: 4.05 }); k.esconde(0, -f * .5, 'alto', 3.4, 'agacha', [0, -f - .9]); k.bloco({ x: 1.9, z: f + .55, w: 2.7, d: .7, h: .75 });
    for (const s of [-1, 1]) k.esconde(s * (w / 2 - .7), -f - .7, 'atras');
  },
  muro(m, o, k) {
    const { w, cor } = o; m.caixa(cor, 0, .95, 0, w, 1.9, .28); m.caixa('#8a6a55', 0, 1.94, 0, w + .1, .1, .42);
    for (let i = 0; i < w * 1.4; i++) m.caixa('#a8583c', (sorte() - .5) * (w - .6), .3 + sorte() * 1.2, .141, .36, .16, .01);
    k.bloco({ w, d: .3, h: 1.95 });
    for (const s of [-1, 1]) k.esconde(0, s * .65, 'atras');
  },
  cerca(m, o, k) {
    const { w } = o; for (let i = 0; i <= w; i += 1.25) m.cil('#8c6239', i - w / 2, .6, 0, .08, 1.2, .07, 0, 0, 6);
    for (const y of [.45, .9]) m.caixa('#a87a4b', 0, y, 0, w, .12, .06);
    k.bloco({ w, d: .2, h: 1.1, ve: true });
  },
  mangueira(m, o, k) {
    m.cil('#6f4a30', 0, 1.4, 0, .55, 3, .38, 0, 0, 9); m.cil('#6f4a30', .9, 2.5, .2, .2, 2.2, .14, 0, -1.05, 7); m.cil('#6f4a30', -.8, 2.8, -.3, .2, 2, .14, 0, .9, 7);
    m.cil('#6f4a30', .2, 1.95, 1, .15, 1.7, .12, 1.35, 0, 7);
    k.copa(q => { for (const [x, y, z, r, c] of [[0, 5.1, 0, 2.5, '#3f7d3a'], [2, 4.3, .6, 1.7, '#4b8f40'], [-1.9, 4.4, .5, 1.8, '#37702f'], [.3, 4.3, -2, 1.7, '#3f7d3a'], [.2, 4.4, 1.9, 1.5, '#5a9c46'], [-.6, 6.5, -.2, 1.6, '#5ea34a']]) q.bola(c, x, y, z, r, r * .78, r, 2);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 1.4 + sorte() * 1.6; q.bola(i % 3 ? '#f2a02c' : '#e0563a', Math.cos(a) * r, 3.1 + sorte() * .5, Math.sin(a) * r, .14, .19, .14); } });
    for (let i = 0; i < 6; i++) m.caixa(i % 2 ? '#a87a4b' : '#97693d', -.75 + i * .3, 3.66, -.1, .28, .1, 1.7); k.bloco({ z: -.1, w: 1.8, d: 1.7, y0: 3.56, h: 3.71, ve: true }); k.bloco({ w: 4.8, d: 4.8, y0: 3.05, h: 6.6, anda: true, folhagem: true });
    k.esconde(0, -.2, 'dentro', 'na copa da mangueira', 'galho', [0, 1.05], 3.71);
    for (const a of [.6, 2.4, 4.1]) m.cil('#6f4a30', Math.cos(a) * .6, .15, Math.sin(a) * .6, .16, .9, .1, 0, 1.2, 5);
    for (let i = 0; i < 5; i++) m.caixa(i % 2 ? '#a87a4b' : '#97693d', -.6 + i * .3, 2, 1.25, .28, .1, 1.5); k.bloco({ z: 1.25, w: 1.5, d: 1.5, y0: 1.9, h: 2.05, ve: true });
    k.bloco({ w: 1, d: 1, h: 3, topo: Infinity }); k.esconde(.1, 1.7, 'alto', 2.05, 'galho'); k.esconde(-.95, 0, 'atras'); k.esconde(0, -1, 'atras');
  },
  goiabeira(m, o, k) {
    m.cil('#a5785a', 0, 1.2, 0, .24, 2.5, .15, 0, .08, 7); m.cil('#a5785a', .5, 2, 0, .11, 1.5, .08, 0, -.8, 6); m.cil('#a5785a', 0, 1.75, .6, .11, 1.2, .1, 1.3, 0, 6);
    k.copa(q => { for (const [x, y, z, r, c] of [[0, 4.1, 0, 1.6, '#6fae4a'], [1.1, 3.7, .4, 1.1, '#7dbb55'], [-1, 3.8, -.3, 1.2, '#5f9d40'], [.1, 3.7, .9, 1, '#6fae4a']]) q.bola(c, x, y, z, r, r * .8, r, 2);
      for (let i = 0; i < 9; i++) q.bola('#e6d256', Math.cos(i * 2.1) * 1.2, 3.1 + sorte() * .3, Math.sin(i * 2.1) * 1.2, .11); });
    m.cil('#a5785a', 0, 2.6, 0, .15, 1, .1); for (let i = 0; i < 4; i++) m.caixa(i % 2 ? '#a87a4b' : '#97693d', -.45 + i * .3, 3.05, -.1, .28, .09, 1.2); k.bloco({ z: -.1, w: 1.2, d: 1.2, y0: 2.95, h: 3.1, ve: true }); k.bloco({ w: 3.2, d: 3.2, y0: 2.85, h: 5.2, anda: true, folhagem: true });
    k.esconde(0, -.1, 'dentro', 'na copa da goiabeira', 'galho', [0, .8], 3.1);
    for (let i = 0; i < 4; i++) m.caixa(i % 2 ? '#a87a4b' : '#97693d', -.45 + i * .3, 1.75, .85, .28, .09, 1.1); k.bloco({ z: .85, w: 1.2, d: 1.1, y0: 1.65, h: 1.8, ve: true });
    k.bloco({ w: .5, d: .5, h: 2.6, topo: Infinity }); k.esconde(0, 1.2, 'alto', 1.8, 'galho');
  },
  moita(m, o, k) {
    k.solta(); [[0, .6, 0, .95], [.7, .5, .25, .7], [-.7, .5, .1, .75], [.1, .5, .6, .7], [0, 1, -.1, .6]].forEach(([x, y, z, r], i) => m.bola(['#4c8a3b', '#5b9b45', '#427a34'][i % 3], x, y, z, r, r * .85, r));
    for (let i = 0; i < 7; i++) m.bola(['#ff7aa2', '#ffe27a'][i % 2], Math.cos(i * .9) * .9, .7 + sorte() * .6, Math.sin(i * .9) * .85, .1);
    k.bloco({ w: 1.7, d: 1.5, h: 1.3, topo: Infinity }); k.esconde(0, 0, 'dentro', 'na moita');
  },
  tambor(m, o, k) {
    k.solta(); m.cil('#2f6fae', 0, .6, 0, .48, 1.2, .48, 0, 0, 14); for (const y of [.1, .6, 1.12]) m.cil('#235585', 0, y, 0, .51, .08, .51, 0, 0, 14); m.cil('#1b3550', 0, 1.19, 0, .42, .04, .42, 0, 0, 14);
    k.bloco({ w: .9, d: .9, h: 1.2 }); k.esconde(0, 0, 'dentro', 'no tambor');
  },
  caixaDagua(m, o, k) {
    k.solta(); m.cil('#2d79bd', 0, .75, 0, .95, 1.4, 1.15, 0, 0, 16); m.cil('#3f92d8', 0, 1.5, 0, 1.24, .12, 1.24, 0, 0, 16); m.cil('#3f92d8', 0, 1.66, 0, 1.15, .24, .35, 0, 0, 16);
    m.caixa('#a8583c', 0, .06, 0, 2, .12, 2); k.bloco({ w: 2.1, d: 2.1, h: 1.7 }); k.esconde(0, 0, 'dentro', "na caixa d'água"); k.esconde(-1.55, 0, 'atras'); k.esconde(0, 1.55, 'atras');
  },
  manilha(m, o, k) {
    k.solta(); const g = new THREE.CylinderGeometry(.85, .85, 2.6, 14, 1, true); m.add(g, '#b7aea2', 0, .85, 0, 0, 0, Math.PI / 2);
    for (const s of [-1, 1]) { m.add(new THREE.TorusGeometry(.8, .1, 6, 14), '#a39a8e', s * 1.3, .85, 0, 0, Math.PI / 2); m.add(new THREE.CircleGeometry(.74, 14), '#2c2622', s * 1.12, .85, 0, 0, s * Math.PI / 2); }
    k.bloco({ w: 2.7, d: 1.7, h: 1.7 }); k.esconde(0, 0, 'dentro', 'na manilha'); k.esconde(0, 1.35, 'atras'); k.esconde(0, -1.35, 'atras');
  },
  galinheiro(m, o, k) {
    const W = 1.9, F = 1.5, H = 1.95, ripa = (x, z, w, d) => m.caixa(sorte() > .5 ? '#a87a4b' : '#97693d', x, H / 2, z, w, H, d);
    for (let i = 0; i < 15; i++) ripa(-W + .13 + i * .26, -F, .22, .07); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) ripa(s * W, -F + .13 + i * .25, .07, .21); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) ripa(s * (.82 + i * .26), F, .22, .07);
    m.caixa('#7b5535', 0, H - .06, F, W * 2, .14, .1); m.add(PRISMA, '#b9532f', 0, H, 0, 0, 0, 0, 4.3, .8, 3.7); m.caixa('#d9b766', 0, .02, 0, 3.7, .04, 2.9);
    for (let i = 0; i < 3; i++) { m.caixa('#7b5535', 1.45, .45, -1 + i * .8, .6, .3, .6); m.bola('#e0b84e', 1.45, .62, -1 + i * .8, .28, .1, .28); m.bola('#fff6e6', 1.45, .72, -1 + i * .8, .08, .1, .08); }
    k.bloco({ z: -F, w: W * 2, d: .12, h: H }); for (const s of [-1, 1]) { k.bloco({ x: s * W, w: .12, d: F * 2, h: H }); k.bloco({ x: s * 1.32, z: F, w: 1.2, d: .12, h: H }); } k.bloco({ w: 4.3, d: 3.7, y0: H, h: H + .05, agua: .75 }); k.bloco({ x: 1.5, z: -.2, w: .7, d: 2.3, h: .6 });
    k.porta({ x: 0, z: F, w: 1.42, h: 1.85, cor: '#c8925a', ripas: true }); k.esconde(-1.1, -.9, 'atras', 'dentro do galinheiro'); k.esconde(-1.2, .8, 'atras', 'dentro do galinheiro'); k.esconde(0, -2.2, 'atras');
    for (const [x, z] of [[2.7, 1.8], [1.6, 2.6], [-.2, -.7]]) { m.bola('#fff6e6', x, .3, z, .26, .22, .2); m.bola('#fff6e6', x + .2, .52, z, .12); m.bola('#d8362c', x + .2, .65, z, .06); m.caixa('#f0a030', x + .34, .51, z, .1, .04, .05); }
  },
  fusca(m, o, k) {
    const c = o.cor; m.bola(c, 0, .72, 0, 2.05, .52, .82, 2); m.bola(c, .1, 1.05, 0, 1.25, .62, .7, 2); m.bola('#22343f', .1, 1.13, 0, 1.13, .46, .725, 2); m.bola(c, .1, 1.42, 0, .85, .27, .62, 2);
    m.caixa(c, .1, 1.18, 0, .09, .8, 1.36);
    for (const x of [-1.25, 1.25]) for (const s of [-1, 1]) { m.bola(c, x, .58, s * .66, .56, .42, .26, 2); m.cil('#26211f', x, .36, s * .74, .36, .22, .36, Math.PI / 2, 0, 14); m.cil('#e9e4da', x, .36, s * .86, .17, .03, .17, Math.PI / 2, 0, 10); }
    for (const s of [-1, 1]) { m.bola('#fff6d0', -1.72, .8, s * .56, .1, .17, .17); m.bola('#c8322b', 1.75, .75, s * .56, .07, .13, .1); m.caixa('#d9d5cc', s * 2.02, .45, 0, .1, .12, 1.5); }
    k.bloco({ w: 4, d: 1.65, h: 1.45, topo: 1.12 }); k.bloco({ x: .1, w: 1.7, d: 1.1, h: 1.66, ve: true }); k.esconde(.1, 0, 'alto', 1.66, 'deita'); k.esconde(-.6, 1.25, 'atras'); k.esconde(.6, -1.25, 'atras'); k.esconde(2.45, 0, 'atras'); k.esconde(-2.45, 0, 'atras');
  },
  kombi(m, o, k) {
    m.caixa(o.cor, 0, .85, 0, 4.2, .9, 1.75); m.caixa('#fbf3e2', 0, 1.62, 0, 4.1, .75, 1.7); m.caixa('#fbf3e2', 0, 2.05, 0, 3.9, .16, 1.55);
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.caixa('#2c4351', -1.42 + i * .95, 1.62, s * .86, .75, .5, .04);
    m.caixa('#2c4351', -2.06, 1.62, 0, .04, .52, 1.4); m.caixa('#2c4351', 2.06, 1.62, 0, .04, .45, 1.2);
    for (const x of [-1.35, 1.35]) for (const s of [-1, 1]) { m.cil('#26211f', x, .38, s * .8, .38, .24, .38, Math.PI / 2, 0, 14); m.cil('#e9e4da', x, .38, s * .93, .18, .03, .18, Math.PI / 2, 0, 10); }
    for (const s of [-1, 1]) m.bola('#fff6d0', -2.12, .95, s * .58, .08, .17, .17); m.caixa('#e9e4da', -2.16, .5, 0, .1, .14, 1.8); m.caixa('#e9e4da', 2.16, .5, 0, .1, .14, 1.8);
    k.bloco({ w: 4.3, d: 1.85, h: 2.1, topo: 2.13 }); k.esconde(0, 0, 'alto', 2.13, 'deita'); k.esconde(-.8, 1.35, 'atras'); k.esconde(.9, -1.35, 'atras'); k.esconde(2.6, 0, 'atras'); k.esconde(-2.6, 0, 'atras');
  },
  carrinho(m, o, k) {
    m.caixa('#e34a3a', 0, .75, 0, 1.3, .7, .8); m.caixa('#cfe6ec', 0, 1.4, 0, 1.1, .6, .65); for (let i = 0; i < 14; i++) m.bola('#fff3c8', (sorte() - .5) * .9, 1.2 + sorte() * .3, (sorte() - .5) * .5, .13);
    for (const [x, z] of [[-.6, -.35], [.6, -.35], [-.6, .35], [.6, .35]]) m.cil('#fff4d6', x, 1.5, z, .03, .9, .03, 0, 0, 5);
    for (let i = 0; i < 6; i++) m.caixa(i % 2 ? '#fff4d6' : '#e34a3a', -.62 + i * .25, 1.98, 0, .25, .1, 1.05); for (const s of [-1, 1]) m.cil('#33302c', s * .4, .3, .42, .3, .06, .3, Math.PI / 2, 0, 12);
    m.caixa('#8a5a36', .95, .95, 0, .7, .06, .06); k.bloco({ w: 1.4, d: .9, h: 1.9, topo: 2.03 }); k.esconde(0, .85, 'atras'); k.esconde(0, -.85, 'atras');
  },
  orelhao(m, o, k) {
    m.cil('#6d7378', 0, 1.1, -.25, .07, 2.2, .07, 0, 0, 7); m.add(new THREE.SphereGeometry(.62, 12, 10, 0, Math.PI, 0, 2.2), '#f07d1f', 0, 1.75, -.15, 0, Math.PI, 0, 1, 1.15, 1); m.add(new THREE.SphereGeometry(.57, 12, 10, 0, Math.PI, 0, 2.2).scale(-1, 1, 1), '#ffb066', 0, 1.75, -.13, 0, Math.PI, 0, 1, 1.15, 1);
    m.caixa('#2f6fae', 0, 1.5, -.18, .34, .5, .2); m.caixa('#1a1a1a', -.24, 1.5, -.1, .09, .34, .1); k.bloco({ z: -.2, w: .5, d: .5, h: 2.3, ve: true });
  },
  banco(m, o, k) { m.caixa('#c4a27c', 0, .48, 0, 2, .12, .5); m.caixa('#c4a27c', 0, .85, -.24, 2, .4, .08); for (const s of [-.8, .8]) m.caixa('#a78561', s, .22, 0, .14, .45, .45); k.bloco({ w: 2, d: .5, h: .54, ve: true }); },
  caixotes(m, o, k) {
    const c = (x, y, z, r) => { m.caixa('#b98549', x, y, z, .95, .85, .95, r); for (const s of [-1, 1]) m.caixa('#94652f', x, y + s * .32, z, 1, .13, 1, r); };
    c(-.55, .43, 0, 0); c(.55, .43, .05, .1); c(0, 1.28, 0, .3); k.bloco({ w: 2.1, d: 1, h: 1.35, topo: .86 }); k.bloco({ w: 1, d: 1, h: 1.7, ve: true }); k.esconde(0, .85, 'atras'); k.esconde(0, -.85, 'atras');
  },
  tijolos(m, o, k) {
    for (let y = 0; y < 7; y++) for (let i = 0; i < 6; i++) m.caixa(['#b9532f', '#c8633b', '#a94a2a'][(i + y) % 3], -.95 + i * .38 + (y % 2) * .06, .09 + y * .175, 0, .35, .16, .85);
    k.bloco({ w: 2.3, d: .9, h: 1.2 }); k.esconde(0, .8, 'atras'); k.esconde(0, -.8, 'atras');
  },
  monteAreia(m, o, k) {
    m.add(new THREE.ConeGeometry(1.8, 1.4, 14), '#e2c08a', 0, .7, 0); m.add(new THREE.ConeGeometry(1.1, .8, 12), '#d6b27a', 1.1, .4, .5); m.cil('#8a5a36', -.6, 1.1, .5, .04, 1.4, .04, .4, .3, 5); k.bloco({ w: 2.2, d: 2.2, h: 1.1, topo: .7 }); k.bloco({ w: .9, d: .9, h: 1.15, ve: true }); k.esconde(0, -1.7, 'atras'); k.esconde(1.5, -1.3, 'atras');
  },
  varal(m, o, k) {
    for (const s of [-2.7, 2.7]) { m.cil('#8a6a4a', s, 1.1, 0, .07, 2.2, .06, 0, 0, 6); k.bloco({ x: s, w: .2, d: .2, h: 2.2, ve: true }); } m.caixa('#e8e0d0', 0, 2.08, 0, 5.4, .025, .025);
    [['#fdf6e8', -1.75, 1.5], ['#f7b7c0', -.15, 1.45], ['#8cc6dd', 1.45, 1.5]].forEach(([c, x, w]) => { for (let i = 0; i < 6; i++) m.caixa(c, x - w / 2 + w / 12 + i * w / 6, 1.3, Math.sin(i * 1.6) * .05, w / 6 + .02, 1.55, .04, Math.cos(i * 1.6) * .3); });
    k.bloco({ w: 4.8, d: .16, h: 2.1, anda: true }); for (const s of [-1, 1]) { k.esconde(-1, s * .5, 'atras'); k.esconde(1.1, s * .5, 'atras'); }
  },
  milharal(m, o, k) {
    const { w } = o; for (let i = 0; i < w * 2.6; i++) for (const z of [-.35, .35]) { const x = -w / 2 + i / 2.6 + sorte() * .2, h = 1.8 + sorte() * .5, zz = z + (sorte() - .5) * .3; m.cil('#7da53c', x, h / 2, zz, .05, h, .03, 0, 0, 4);
      for (let j = 0; j < 4; j++) { const a = sorte() * 6; m.caixa(j % 2 ? '#8fb944' : '#6f9a35', x + Math.cos(a) * .22, .45 + j * .42, zz + Math.sin(a) * .22, .6, .035, .13, -a, 0, .5); } if (i % 2) m.bola('#f0c23a', x + .08, 1.15, zz + .08, .08, .2, .08); }
    k.bloco({ w, d: .9, h: 2, anda: true }); for (let i = 0; i < 3; i++) k.esconde((i - 1) * w * .33, 0, 'atras');
  },
  feno(m, o, k) { m.cil('#e0b84e', 0, .8, 0, .8, 1.5, .8, Math.PI / 2, 0, 14); m.cil('#c99c38', 0, .8, 0, .55, 1.54, .55, Math.PI / 2, 0, 14); m.cil('#efd078', 0, .8, 0, .3, 1.58, .3, Math.PI / 2, 0, 12); k.bloco({ w: 1.6, d: 1.6, h: 1.55 }); k.esconde(1.2, 0, 'atras'); k.esconde(-1.2, 0, 'atras'); k.esconde(0, -1.2, 'atras'); },
  poco(m, o, k) { m.cil('#b9aa98', 0, .5, 0, 1, 1, 1, 0, 0, 12); m.cil('#1d2a33', 0, 1.01, 0, .78, .02, .78, 0, 0, 12); for (let i = 0; i < 12; i++) m.caixa(i % 2 ? '#a39482' : '#cbbdaa', Math.cos(i * .524) * .92, .98, Math.sin(i * .524) * .92, .3, .16, .46, -i * .524); for (const s of [-1, 1]) m.cil('#7b5535', s * .95, 1.4, 0, .07, 1.7, .07, 0, 0, 6); m.add(PRISMA, '#b9532f', 0, 2.2, 0, 0, 0, 0, 2.6, .7, 1.8); m.cil('#8c6239', 0, 1.85, 0, .08, 1.9, .08, 0, Math.PI / 2, 7); m.cil('#8a8f94', 0, 1.35, 0, .17, .3, .2); k.bloco({ w: 2, d: 2, h: 1.1, topo: Infinity }); k.esconde(0, 1.4, 'atras'); k.esconde(1.4, 0, 'atras'); k.esconde(0, -1.4, 'atras'); },
  forno(m, o, k) { m.caixa('#c98f63', 0, .4, 0, 2, .8, 1.8); m.bola('#dba377', 0, .95, 0, .95, .85, .85, 2); m.bola('#2a1a14', 0, .98, .55, .34, .32, .36); m.cil('#c98f63', 0, 1.85, -.3, .16, .6); k.bloco({ w: 2, d: 1.8, h: 1.7 }); k.esconde(0, -1.3, 'atras'); },
  carroca(m, o, k) { m.caixa('#a87a4b', 0, .95, 0, 2.6, .14, 1.4); for (const s of [-1, 1]) { m.caixa('#97693d', 0, 1.25, s * .7, 2.6, .45, .08); m.add(new THREE.TorusGeometry(.62, .08, 6, 16), '#6b4526', 0, .66, s * .85); for (let i = 0; i < 4; i++) m.caixa('#7b5535', 0, .66, s * .85, 1.2, .07, .06, 0, 0, i * Math.PI / 4); m.caixa('#8c6239', 2, .8, s * .4, 1.6, .09, .09, 0, 0, -.2); } m.caixa('#97693d', -1.3, 1.25, 0, .08, .45, 1.4); m.bola('#e0b84e', -.2, 1.35, 0, 1, .4, .6, 2); m.caixa('#97693d', 0, .45, 0, 2.1, .8, .1); k.bloco({ w: 2.7, d: 1.7, h: 1.5 }); k.esconde(0, 1.3, 'atras'); k.esconde(0, -1.3, 'atras'); },
  postinho(m, o, k) { m.cil('#b9b2a6', 0, 3, 0, .14, 6, .1, 0, 0, 8); m.caixa('#7b5535', 0, 5.5, 0, 1.6, .1, .1); k.bloco({ w: .3, d: .3, h: 5, ve: true }); },
  bandeirinhas(m, o, k) { const c = ['#e34a3a', '#f2c230', '#3f92d8', '#5fae4a', '#fff4d6', '#f07d1f']; for (let l = -1; l <= 1; l += 2) for (let i = 0; i < 24; i++) { const t = i / 23 - .5, y = 4.3 + t * t * 5; m.caixa('#fff4d6', l * 1.6, y + .02, t * o.vao, .02, .02, o.vao / 22); m.caixa(c[(i + l + 6) % 6], l * 1.6, y - .2, t * o.vao, .03, .36, .3); } },
  /* piques */
  poste(m, o, k) { m.cil('#cfc6b8', 0, 3, 0, .2, 6, .14, 0, 0, 10); m.caixa('#7b5535', 0, 5.6, 0, 2, .12, .12); m.cil('#4a4f55', 0, 5.2, .7, .04, 1.4, .04, 1.3, 0, 6); m.cil('#3a3f45', 0, 5.32, 1.4, .3, .2, .1); m.bola('#fff2b0', 0, 5.18, 1.4, .17); for (const y of [.5, 1.1, 1.7]) m.cil(y === 1.1 ? '#fff4d6' : '#e34a3a', 0, y, 0, .215, .6, .21, 0, 0, 10); k.bloco({ w: .4, d: .4, h: 5, ve: true }); },
  mourao(m, o, k) { m.cil('#7b5535', 0, 1.3, 0, .24, 2.6, .2, 0, 0, 9); for (const y of [.5, 1.1, 1.7]) m.cil(y === 1.1 ? '#fff4d6' : '#e34a3a', 0, y, 0, .255, .6, .245, 0, 0, 9); m.cil('#3a3f45', 0, 2.75, 0, .16, .12, .2); m.bola('#ffd98a', 0, 2.95, 0, .15, .2, .15); m.cil('#3a3f45', 0, 3.2, 0, .2, .14, .04); k.bloco({ w: .5, d: .5, h: 2.6, ve: true }); }
};

/* chão pintado numa folha só */
export function pintarChao(mapa) {
  const [W, D] = mapa.tamanho, e = 2048 / W, c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(D * e);
  const g = c.getContext('2d'); g.scale(e, e); g.translate(W / 2, D / 2);
  const manchas = (x, z, w, d, cores, n, r) => { g.save(); g.beginPath(); g.rect(x - w / 2, z - d / 2, w, d); g.clip(); for (let i = 0; i < n; i++) { g.fillStyle = cores[i % cores.length]; g.globalAlpha = .25 + sorte() * .4; g.beginPath(); g.ellipse(x + (sorte() - .5) * w, z + (sorte() - .5) * d, r * (.4 + sorte()), r * (.3 + sorte() * .6), sorte() * 3, 0, 7); g.fill(); } g.restore(); g.globalAlpha = 1; };
  const mato = mapa.fundo === 'mato';
  g.fillStyle = mapa.corChao; g.fillRect(-W / 2, -D / 2, W, D); manchas(0, 0, W, D, mato ? ['#7a9a48', '#95b35e', '#6f8f42'] : ['#ab7c50', '#c69868', '#a57548'], 700, .8); manchas(0, 0, W, D, mato ? ['#a9c46c', '#648439'] : ['#d3a878', '#94683f'], 1600, .12);
  const giz = f => { g.strokeStyle = 'rgba(255,250,235,.85)'; g.lineWidth = .07; g.lineCap = 'round'; f(); };
  for (const [t, x, z, w, d] of mapa.chao) {
    const a = x - w / 2, b = z - d / 2;
    if (t === 'rua') { g.fillStyle = '#6f6a72'; g.fillRect(a, b, w, d); let l = 0; for (let j = b; j < b + d; j += .32, l++) for (let i = a - (l % 2) * .25; i < a + w; i += .5) { g.fillStyle = ['#8d8790', '#99929a', '#857f8a', '#a0989c'][sorte() * 4 | 0]; g.fillRect(i + .025, j + .025, .45, .27); } g.fillStyle = '#cfc4b4'; g.fillRect(a, b - .12, w, .2); g.fillRect(a, b + d - .08, w, .2); }
    else if (t === 'calcada') { g.fillStyle = '#c9bba6'; g.fillRect(a, b, w, d); g.strokeStyle = '#ac9d88'; g.lineWidth = .035; for (let i = a; i < a + w; i += 1.2) for (let j = b; j < b + d; j += 1.2) { g.fillStyle = ['#cfc1ac', '#c4b59f', '#d6c9b5'][sorte() * 3 | 0]; g.fillRect(i, j, 1.2, 1.2); g.strokeRect(i, j, 1.2, 1.2); } }
    else if (t === 'grama') { g.fillStyle = '#86a552'; g.beginPath(); g.ellipse(x, z, w / 2, d / 2, 0, 0, 7); g.fill(); g.save(); g.clip(); manchas(x, z, w, d, ['#7a9a48', '#9aba62'], 260, .5); g.restore(); }
    else if (t === 'terra') { for (let i = 0; i < 90; i++) { g.fillStyle = ['#cda06c', '#c4945f', '#d6ab78'][i % 3]; g.beginPath(); g.ellipse(x + (sorte() - .5) * w * .84, z + (sorte() - .5) * d * .8, w * .09 + 1, d * .09 + .8, 0, 0, 7); g.fill(); } }
    else if (t === 'roca') { for (let j = b; j < b + d; j += .8) { g.fillStyle = '#9a6a42'; g.fillRect(a, j, w, .8); g.fillStyle = '#865836'; g.fillRect(a, j, w, .3); } }
    else if (t === 'agua') { g.fillStyle = '#c9a877'; g.beginPath(); g.ellipse(x, z, w / 2 + .5, d / 2 + .5, 0, 0, 7); g.fill(); g.fillStyle = '#4aa0b5'; g.beginPath(); g.ellipse(x, z, w / 2, d / 2, 0, 0, 7); g.fill(); g.fillStyle = '#7cc4cf'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x + (sorte() - .5) * w * .6, z + (sorte() - .5) * d * .6, .7, .05, 0, 0, 7); g.fill(); } }
    else if (t === 'amarelinha') giz(() => { const s = w / 7; let n = 1; g.font = `700 ${s * .7}px sans-serif`; g.fillStyle = 'rgba(255,250,235,.85)'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 7; i++) for (const y of i % 3 === 2 ? [-.5, .5] : [0]) { g.strokeRect(a + i * s, z + (y - .5) * s, s, s); g.fillText(n++, a + (i + .5) * s, z + y * s); } g.beginPath(); g.arc(a + w, z, s * .8, -1.57, 1.57); g.stroke(); });
    else if (t === 'gol') giz(() => { g.beginPath(); g.arc(x, z, w / 2, 0, 7); g.stroke(); g.beginPath(); g.moveTo(x, z - d / 2); g.lineTo(x, z + d / 2); g.stroke(); });
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; return tx;
}
