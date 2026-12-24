/* JOGO: regras, câmera, controles e a cabeça das crianças. */
import * as THREE from 'three';
import { MAPAS } from './mapas/lista.js';
import { Mundo } from './mundo.js';
import { Boneco, PERSONAGENS, caramelo } from './boneco.js';
import { sorteia } from './frases.js';
import { som } from './som.js';
import { criaChicote } from './chicote.js';

/* ---- ajustes fáceis ---- */
const NIVEIS = {
  facil:   { nome: 'Fácil',   vel: 4.3, coragem: .5, rodeia: 0, bot: 4.7, olhoBot: .65, faro: .12, passo: 3.6, risada: 7,  tempo: 210 },
  normal:  { nome: 'Normal',  vel: 4.9, coragem: 1, rodeia: .3, bot: 5.4, olhoBot: 1, faro: .3, passo: 4.3, risada: 11, tempo: 180 },
  dificil: { nome: 'Difícil', vel: 5.4, coragem: 1.7, rodeia: .6, bot: 6, olhoBot: 1.5, faro: .5, passo: 4.9, risada: 18, tempo: 150 }
};
const ANDAR = 3.7, CORRER = 6.1, TOQUE = 1.75, ALCANCE = 17, PULO = 6.3, PESO = 17, BRACO = 1.1; /* BRACO: até onde ele alcança para se pendurar no meio do pulo */

const $ = i => document.getElementById(i), lerp = (a, b, t) => a + (b - a) * t, acaso = (a, b) => a + Math.random() * (b - a), giro = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const guarda = { le(k, p) { try { return JSON.parse(localStorage.getItem('la-vou-eu-' + k)) ?? p; } catch { return p; } }, poe(k, v) { try { localStorage.setItem('la-vou-eu-' + k, JSON.stringify(v)); } catch {} } };

const rend = new THREE.WebGLRenderer({ canvas: $('tela'), antialias: true, powerPreference: 'high-performance' });
const toque = matchMedia('(pointer: coarse)').matches; let escala = Math.min(devicePixelRatio, toque ? 1.6 : 1.75);
rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap; rend.toneMapping = THREE.ACESFilmicToneMapping; rend.toneMappingExposure = 1.08;
const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .1, 420); cena.fog = new THREE.Fog('#fff', 45, 170);
const sol = new THREE.DirectionalLight('#fff', 2), amb = new THREE.HemisphereLight('#fff', '#a77a55', 1.2), luzPique = new THREE.PointLight('#ffd58a', 0, 16, 1.4);
sol.position.set(-34, 30, 24); sol.castShadow = true; sol.shadow.mapSize.setScalar(toque ? 1536 : 2048); Object.assign(sol.shadow.camera, { left: -38, right: 38, top: 34, bottom: -34, near: 5, far: 110 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .05; cena.add(sol, amb, luzPique);
const ceu = new THREE.Mesh(new THREE.SphereGeometry(300, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: sol.position.clone().setY(13).normalize() }, n: { value: 0 } },
  vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform vec3 a,b,s;uniform float n;varying vec3 v;
  void main(){vec3 d=normalize(v);float h=clamp(d.y*1.9,0.,1.);vec3 c=mix(b,a,pow(h,.7));float k=max(dot(d,s),0.);c+=vec3(1.,.72,.38)*(pow(k,9.)*.28+smoothstep(.9965,.9975,k)*.8);
  float w=sin(d.x*7.+d.y*22.)*sin(d.z*6.-d.y*17.+1.);c=mix(c,vec3(1.,.93,.86)*mix(1.,.72,n),smoothstep(.35,.8,w)*smoothstep(.06,.2,d.y)*smoothstep(.75,.35,d.y)*.42);
  vec3 g=floor(d*95.);float e=fract(sin(dot(g,vec3(12.9,78.2,37.7)))*43758.5);c+=step(.9975,e)*n*smoothstep(.2,.5,d.y)*.7;gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  }` })); cena.add(ceu);

const bonecos = PERSONAGENS.map(d => { const b = new Boneco(d); cena.add(b.g); return b; }); let quem = guarda.le('quem', 0); if (!bonecos[quem]) quem = 0; let voce = bonecos[quem];
const dom = k => voce.d.dom[k] || (k === 'braco' || k === 'tempo' ? 0 : 1); /* modo: 'procura' (você conta) ou 'esconde' (o bot conta). pg é sempre quem está procurando. */
let jogo = 'esconde', modo = 'procura', papel = guarda.le('papel', 'sorte'); const bot = { x: 0, y: 0, z: 0, r: 0, b: null, rota: [], est: 'pensa', t: 0, alvo: null, salto: null, pista: null, vistos: new Set() }; let pg = null; const livre = () => fase === 'busca' || (fase === 'conta' && modo === 'esconde') || fase === 'chic', noCeu = () => fase === 'conta' && modo !== 'esconde'; let sens = +guarda.le('sens', 1) || 1; const cao = caramelo(); cena.add(cao);
const eu = { x: 0, y: 0, z: 0, vy: 0, chao: true, sobe: null, quer: 0, agacha: false, dentro: null, r: 0, v: 0, folego: 1, cansado: false }, olhar = { y: 0, r: 0, p: .16, d: 3.3, livre: 0 };
let mundo, mapa, turma = [], fase = 'menu', relogio = 0, tempo = 0, nivel = guarda.le('nivel', 'normal'), guardando = 0, tAviso = 0, tCao = 5, tRiso = 6, pausado = false, passoT = 0, tremor = 0;
if (!NIVEIS[nivel]) nivel = 'normal';

function carrega(m) {
  modo = 'procura';   mundo?.fim(); mapa = m; mundo = new Mundo(m, cena); cao.position.set(m.cachorro[0], 0, m.cachorro[1]); cao.rotation.y = .6; luzPique.position.set(m.pique.x, m.pique.tipo === 'poste' ? 4.9 : 3.2, m.pique.z + (m.pique.tipo === 'poste' ? 1.4 : .5));
  reune(); arruma(); luz(0);
}
/* quem procura fica de fora; os outros cinco formam a turma. Você também entra nela quando se esconde. */
function reune() { voce = bonecos[quem]; const fora = modo !== 'esconde' ? voce : bot.b; pg = modo !== 'esconde' ? eu : bot; turma = bonecos.filter(b => b !== fora).map(b => ({ d: b.d, b, humano: b === voce, x: 0, z: 0, r: 0, est: 'menu', rota: [], visto: 0 })); }
/* no menu e na contagem, a turma fica em volta do pique */
function arruma() { const P = mundo.pique; Object.assign(eu, { x: P.x, y: 0, vy: 0, chao: true, sobe: null, quer: 0, agacha: false, dentro: null, z: P.z + .62, r: Math.PI, v: 0, folego: 1, cansado: false }); voce.pose = 'conta'; turma.forEach((c, i) => { const a = -1.15 + i * .58; Object.assign(c, { x: P.x + Math.sin(a) * 2.7, z: P.z + 1 + Math.cos(a) * 1.9, est: 'menu', rota: [], visto: 0, y: 0, salto: null, subiu: false }); mundo.empurra(c); c.r = Math.atan2(P.x - c.x, P.z + 6 - c.z); c.b.pose = i % 2 ? 'festa' : 'pe'; c.b.v = 0; c.b.g.visible = true; }); }
function fila() { fase = 'escolha'; bonecos.forEach((b, i) => { b.v = 0; b.g.visible = true; b.frente = 0; b.g.rotation.y = 0; }); }
const ca = new THREE.Color(), cb = new THREE.Color();
let teto = 0; /* dentro de casa, o olho se acostuma com a sombra */
let luzAgora = 0; function luz(t) { luzAgora = t; const { inicio: i, fim: f } = mapa.ceu, mix = (o, k) => o.copy(ca.set(i[k]).lerp(cb.set(f[k]), t)); mix(ceu.material.uniforms.a.value, 'alto'); mix(ceu.material.uniforms.b.value, 'baixo'); mix(sol.color, 'sol'); mix(cena.fog.color, 'baixo'); mix(amb.color, 'baixo').lerp(ca.set('#cfe0ff'), .55); sol.intensity = lerp(i.forca, f.forca, t); amb.intensity = lerp(i.ambiente, f.ambiente, t) * (1 + teto * .8); ceu.material.uniforms.n.value = t; luzPique.intensity = Math.max(0, t - .45) * 60; }

/* ================= AS CRIANÇAS ================= */
function escolhe(c, de) { /* um esconderijo livre, longe dos outros e de você */
  const usados = turma.filter(o => o !== c && o.lugar).map(o => o.lugar), op = mundo.pontos.filter(e => !usados.some(u => u.peca === e.peca || dist(u, e) < 3) && e !== c.lugar && (!de || (dist(e, de) < 16 && dist(e, pg) > 7)));
  if (!op.length) return null; const n = op.map(e => (e.tipo === 'atras' ? 1 : e.tipo === 'alto' ? 2.2 : 1.9) * (e.d > 12 ? 1.25 : .8)); let s = Math.random() * n.reduce((a, b) => a + b, 0); for (let i = 0; i < op.length; i++) if ((s -= n[i]) <= 0) return op[i]; return op[0];
}
/* sair de cima ou de dentro: um pulo até o chão ao lado */
function sai(c) { const l = c.lugar; if (!l || (l.tipo === 'atras') || !(c.subiu || c.est === 'escondido')) return c; c.salto = { de: { x: c.x, y: c.y || (l.tipo === 'dentro' ? .5 : 0), z: c.z }, para: { x: l.ax, y: 0, z: l.az }, t: 0, dur: .42 + (c.y || 0) * .1, sobe: false }; c.subiu = false; return c.salto.para; }
function salta(c, dt) { const s = c.salto, a = s.de, b = s.para; s.t += dt / s.dur; const t = Math.min(1, s.t), u = s.sobe ? Math.max(0, (t - .65) / .35) : t; c.x = lerp(a.x, b.x, u); c.z = lerp(a.z, b.z, u); c.y = s.sobe ? lerp(a.y, b.y, Math.min(1, t / .65)) : lerp(a.y, b.y, t * t) + Math.sin(t * Math.PI) * .55; c.b.v = 0; c.b.pose = s.sobe && u === 0 ? 'escala' : 'pulo'; if (dist(a, b) > .1) c.r = Math.atan2(b.x - a.x, b.z - a.z); if (t >= 1) { c.salto = null; c.b.pose = 'pe'; const l = lado(c); som.chiado(220, .1, l.vol * .25, l.pan); return true; } return false; }
function manda(c, lugar) { const de = sai(c); c.lugar = lugar; c.rota = mundo.caminho(de, mundo.campo(mundo.perto(lugar.ax, lugar.az, mundo.campoPique))); c.est = 'indo'; c.manso = false; c.onde = lugar.onde; c.b.pose = 'pe'; }
function dispara(c, visto) { c.est = 'corre'; c.onde = c.lugar?.onde || c.onde; c.susto = visto ? .45 : .1; c.b.pose = visto ? 'susto' : 'pe'; const de = sai(c); c.lugar = null; c.rota = mundo.caminho(de, mundo.campoPique); }
function segue(c, v, dt) { let passo = v * dt; while (c.rota.length && passo > 0) { const a = c.rota[0], d = dist(a, c); if (d <= passo) { c.x = a.x; c.z = a.z; passo -= d; c.rota.shift(); } else { c.r += giro(c.r, Math.atan2(a.x - c.x, a.z - c.z)) * Math.min(1, dt * 12); c.x += (a.x - c.x) / d * passo; c.z += (a.z - c.z) / d * passo; passo = 0; } } c.b.v = v; return !c.rota.length; }
function esconde(c) { const l = c.lugar; c.est = 'escondido'; c.b.v = 0; c.t = acaso(6, 16); if (l.tipo === 'atras') { c.x = l.x; c.z = l.z; c.b.pose = 'agacha'; c.r = Math.atan2(l.cx - c.x, l.cz - c.z); } else { c.x = l.x; c.z = l.z; c.b.pose = l.pose; c.y = l.alt; c.subiu = true; c.r = Math.atan2(l.x - l.cx, l.z - l.cz); } }
const solta = c => ['livre', 'indo', 'escondido', 'corre'].includes(c.est);
function podeVer(c) { /* da cabeça de quem procura, não da câmera: por isso a câmera não entrega ninguém */
  const d = dist(c, pg), l = c.lugar, y = c.y || 0; if (l?.tipo === 'dentro' && (c.humano || c.est === 'escondido')) return l.alt > 1 && d < 3 && Math.abs(pg.y - y) < 1.2; if (d < .9 && Math.abs(y - pg.y) < 1) return true; if (c.est === 'escondido' && l.folha && d > 6.5) return false;
  const alt = c.humano ? eu.agacha ? .62 : 1.1 : { agacha: .62, deita: .3 }[c.b.pose] || 1.1, olho = pg.y + (pg === eu && eu.agacha ? .75 : 1.25), px = (c.z - pg.z) / d * .2, pz = -(c.x - pg.x) / d * .2, R = (x, h, z) => mundo.raio(pg.x, olho, pg.z, x, y + h, z) >= 1; return R(c.x, alt, c.z) || R(c.x + px, alt * .6, c.z + pz) || R(c.x - px, alt * .6, c.z - pz);
}
function avista(c) { c.visto = 1; c.marca = true; som.viu(); if (c.humano) { eu.dentro && saiDeDentro(); fala('Te viram! Corre pro pique!', 'ruim'); tremor = .2; } else { fala(modo === 'procura' ? `Viu ${c.d.nome}! Corre pro pique!` : `${bot.b.d.nome} viu ${c.d.nome}!`, 'viu'); if (c.est !== 'corre') dispara(c, true); } fichas(); }
/* crianças e bot abrem a porta quando chegam nela; quem vai se esconder fecha depois */
function portas(c, fecha) { for (const p of mundo.portas) if (!p.aberta && dist(p, c) < 1.15 && (c.y || 0) < 1) { mundo.mexe(p, true); rangePorta(p); if (fecha) p.fecha = 1.1; } }
function rangePorta(p) { const s = lado(p); som.porta(p.aberta, s.vol * .3, s.pan); if (p.bicho) som.galinha(s.vol * .1, s.pan); }
function pensa(c, dt) {
  if (c.humano) return; if (c.est === 'indo' || c.est === 'corre') portas(c, c.est === 'indo');
  const n = NIVEIS[nivel]; if (c.salto && !(c.est === 'corre' && c.susto > 0)) { if (salta(c, dt) && c.est === 'indo' && c.subiu) esconde(c); return; }
  if (c.est === 'indo') { if (segue(c, n.vel * (fase === 'conta' && modo === 'procura' ? 1.25 : c.manso ? .5 : .85), dt)) { c.manso = false; const l = c.lugar; if (l.tipo === 'atras') esconde(c); else { c.subiu = true; c.salto = { de: { x: c.x, y: 0, z: c.z }, para: { x: l.x, y: l.alt || .3, z: l.z }, t: 0, dur: .5 + l.alt * .32, sobe: l.alt > 1 }; } } }
  else if (c.est === 'escondido') {
    c.t -= dt; if (c.t > 0) return; c.t = acaso(1.2, 2.6); const minha = dist(c, pg), folga = dist(pg, mundo.pique) / CORRER - mundo.dist(c.lugar.tipo === 'atras' ? c : { x: c.lugar.ax, z: c.lugar.az }) / n.vel;
    if (minha < 6.5) { /* você chegou perto: dá a volta no esconderijo, agachado, ou prende a respiração */
      c.t = .7; if (c.lugar.tipo !== 'atras' || c.vejo || Math.random() > n.rodeia) return;
      const l = mundo.pontos.find(e => e.peca === c.lugar.peca && e !== c.lugar && e.tipo === 'atras' && dist(e, c) < 6 && dist(e, pg) > minha + .4 && mundo.raio(pg.x, pg.y + 1.25, pg.z, e.x, .62, e.z) < 1);
      if (l) { manda(c, l); c.manso = true; } return; }
    if (folga > 1.1 - n.coragem * .4 && Math.random() < .3 * n.coragem + relogio / tempo * .3) dispara(c, false);
    else if (minha > 11 && Math.random() < .13 * n.coragem) { const l = escolhe(c, c); if (l) manda(c, l); }
  } else if (c.est === 'corre') {
    if ((c.susto -= dt) > 0) return; c.b.pose = 'pe'; const chegou = segue(c, n.vel * (c.marca ? 1.04 : 1), dt);
    if (chegou || dist(c, mundo.pique) < 1.1) return salva(c);
    if (!c.marca && dist(pg, mundo.pique) < mundo.dist(c) * .7 && mundo.dist(c) > 5) { const l = escolhe(c, c); if (l) manda(c, l); }
  }
}
function salva(c) {
  const livres = turma.filter(solta), presos = turma.filter(o => o.est === 'pego'), bom = modo === 'esconde' ? 'bom' : 'ruim', nome = c.humano ? 'Você' : c.d.nome; c.est = 'salvo'; c.b.pose = 'festa'; c.b.v = 0; c.y = 0; c.lugar = null;
  if (livres.length === 1 && presos.length) { presos.forEach(o => { o.est = 'salvo'; o.b.pose = 'festa'; }); som.salvou(); c.todos = true; fala(`${nome} salvou TODOS!`, bom); }
  else { modo === 'esconde' && c.humano ? som.bate() : som.salvou(); fala(`${nome} bateu e se salvou!`, bom); } vaga(c); if (c.humano) paraMim(c); fichas(); confere(c.humano);
}
/* bateu o pique contra quem foi avistado */
function pega(p) { p.forEach(c => { c.est = 'pego'; c.b.pose = 'senta'; c.b.v = 0; c.lugar = null; c.salto = null; c.y = 0; vaga(c); if (c.humano) paraMim(c); }); modo === 'procura' ? som.bate() : som.salvou(); tremor = .35; fala(`1, 2, 3, ${p.map(c => c.humano ? 'você' : c.d.nome).join(' e ')}!`, modo === 'procura' ? 'bom' : 'ruim'); fichas(); confere(p.some(c => c.humano)); }
function paraMim(c) { Object.assign(eu, { x: c.x, y: 0, z: c.z, r: c.r, v: 0, vy: 0, chao: true, sobe: null, dentro: null, agacha: false }); }
function vaga(c) { const i = turma.indexOf(c), P = mundo.pique; for (let k = 0; k < 12; k++) { const a = -1.3 + i * .65 + k * .5, p = { x: P.x + Math.sin(a) * 2.5, z: P.z + Math.cos(a) * 2.5 }, q = { ...p }; mundo.empurra(q); if (dist(p, q) < .1 || k > 10) { c.x = q.x; c.z = q.z; break; } } c.r = Math.atan2(P.x - c.x, P.z - c.z) + Math.PI; }
let rodada = 0; function confere(eu) { const r = rodada; if (fase === 'busca' && (eu || !turma.some(solta))) setTimeout(() => r === rodada && fase === 'busca' && acaba('todos'), eu ? 2300 : 1500); }

/* ================= PARTIDA ================= */
/* quem conta? no sorteio, metade das vezes é você */
const VERSO = ['U-ni', 'du-ni', 'tê', 'sa-la-mê', 'min-guê', 'um', 'sor-ve-te', 'co-lo-rê', 'o', 'es-co-lhi-do', 'foi', 'vo-cê!']; const roda = { i: 0, t: 0, n: 0, quem: 0 };
const outro = () => (quem + 1 + (Math.random() * 5 | 0)) % 6;
function joga() { som.liga(); if (jogo === 'chicote' && papel !== 'sorte') return chicote.partida(papel === 'escondo' ? quem : outro()); if (papel === 'conto') return comeca('procura'); if (papel === 'escondo') return comeca('esconde', outro()); modo = 'procura'; reune(); arruma(); luz(0); fila(); fase = 'sorteio'; bonecos.forEach(b => b.pose = 'pe'); roda.quem = Math.random() < .5 ? quem : outro(); roda.n = 0; roda.t = .3; roda.i = (roda.quem - VERSO.length + 12) % 6; $('verso').textContent = jogo === 'chicote' ? 'Quem esconde a camisa?' : 'Quem vai contar?'; $('jogando').hidden = true; mostra('sorteio'); $('pulaSorteio').focus(); }
function rodaSorteio(dt) { if ((roda.t -= dt) > 0) return; if (roda.n < VERSO.length) { roda.i = (roda.i + 1) % 6; $('verso').textContent = VERSO[roda.n++].replace(/-/g, ''); bonecos.forEach((b, i) => b.pose = i === roda.i ? 'festa' : 'pe'); som.nota(420 + roda.n * 22, 520 + roda.n * 22, .1, .16, 'triangle'); roda.t = .3 + (roda.n > 9 ? .14 : 0) + (roda.n === VERSO.length ? .5 : 0); } else if (roda.n === VERSO.length) { roda.n++; const eu = roda.quem === quem; $('verso').textContent = jogo === 'chicote' ? eu ? 'Você esconde a camisa!' : `${bonecos[roda.quem].d.nome} esconde a camisa` : eu ? 'Você conta!' : `${bonecos[roda.quem].d.nome} conta. Corra para se esconder!`; som.viu(); roda.t = 1.9; } else decide(); }
function decide() { if (jogo === 'chicote') return chicote.partida(roda.quem); roda.quem === quem ? comeca('procura') : comeca('esconde', roda.quem); }
function comeca(m = modo, i = bonecos.indexOf(bot.b)) {
  if (m === 'chicote') return chicote.recomeca(); $('contaTxt').textContent = 'Olhando para o céu, sem espiar. Escute para que lado eles correm.';
  som.liga(); $('fala').classList.remove('entra'); modo = m; if (m === 'esconde') bot.b = bonecos[i]; reune(); arruma(); fase = 'conta'; rodada++; relogio = 0; guardando = 0; tRiso = 6; tCao = 8; tPasso = 0; olhar.r = 0; olhar.p = .16; olhar.y = 0; eu.v = 0; eu.r = 0; luz(0); pausado = false; const P = mundo.pique;
  tempo = Math.round(NIVEIS[nivel].tempo * (m === 'procura' ? 1 : .85)) + (m === 'procura' ? dom('tempo') : 0); conta = m === 'procura' ? 10 : 20 + (voce.d.dom.conta || 0);
  for (const p of mundo.portas) { mundo.mexe(p, true); mundo.mexe(p, Math.random() < .4); p.g = p.aberta ? 1 : 0; }
  turma.forEach(c => { c.lugar = null; c.marca = false; c.visto = 0; c.onde = ''; }); turma.forEach(c => { if (c.humano) c.est = 'livre'; else manda(c, escolhe(c)); });
  if (m === 'procura') { voce.pose = 'ceu'; eu.z = P.z + 1.3; $('numero').textContent = 10; mostra('conta'); }
  else { Object.assign(eu, { x: P.x + 1.7, z: P.z + 1.9 }); mundo.empurra(eu); voce.pose = 'pe'; Object.assign(bot, { x: P.x, y: 0, z: P.z + .62, r: Math.PI, rota: [], est: 'pensa', t: 0, alvo: null, salto: null, pista: null }); bot.vistos.clear(); bot.b.pose = 'conta'; bot.b.v = 0; mostra(''); fala('Corra e se esconda!', 'viu'); }
  document.body.dataset.modo = m; fichas(); $('jogando').hidden = false; $('tela').focus?.();
}
function vai() { fase = 'busca'; relogio = 0; turma.forEach(c => { if (c.est === 'indo' && modo === 'procura') { c.salto = null; esconde(c); } }); if (modo === 'procura') { voce.pose = 'pe'; eu.vy = 0; eu.chao = true; olhar.y = 0; eu.x += 1.7; eu.z += 1.5; mundo.empurra(eu); eu.r = 0; olhar.r = 0; mostra(''); fala('Lá vou eu!', 'viu'); } else { bot.b.pose = 'pe'; fala(`${bot.b.d.nome}: lá vou eu!`, 'ruim'); } som.nota(520, 780, .3, .2, 'square'); }
let conta = 10, tPasso = 0;

/* ================= O BOT QUE PROCURA ================= */
/* ele não sabe onde você está: visita esconderijos (às vezes com um bom palpite, o faro do nível), vai atrás de barulho e só vê o que está na frente dele */
function rumoA(e) { bot.alvo = e; bot.est = 'vai'; bot.rota = mundo.caminho(bot, mundo.campo(mundo.perto(e.ax, e.az, mundo.campoPique))); }
function acha(e) { return turma.find(o => solta(o) && (o.humano ? eu.dentro === e || (e.alt > 1 && eu.y > e.alt - .9 && dist(eu, e) < 2.4) : o.est === 'escondido' && o.lugar === e)); }
function procura(dt) {
  const n = NIVEIS[nivel], v = turma.filter(c => c.marca && solta(c)); portas(bot, false);
  if (bot.salto) { salta(bot, dt); return; }
  if (v.length) {
    if (bot.est !== 'bate') { bot.est = 'bate'; bot.t = .35; bot.b.pose = 'susto'; bot.b.v = 0; if (bot.y > .5) { const a = bot.alvo; bot.salto = { de: { x: bot.x, y: bot.y, z: bot.z }, para: { x: a.ax, y: 0, z: a.az }, t: 0, dur: .7 }; bot.rota = mundo.caminho(bot.salto.para, mundo.campoPique); } else bot.rota = mundo.caminho(bot, mundo.campoPique); }
    if ((bot.t -= dt) > 0) return; bot.b.pose = 'pe'; segue(bot, n.bot, dt); if (dist(bot, mundo.pique) < 1.5 || !bot.rota.length) { pega(v); bot.est = 'pensa'; bot.t = .8; bot.b.v = 0; } return;
  }
  if (bot.est === 'bate') bot.est = 'pensa';
  if (bot.pista && bot.est !== 'olha' && bot.y < .5) { const c = mundo.perto(bot.pista.x, bot.pista.z, mundo.campoPique); if (c >= 0) { const a = mundo.centro(c); rumoA({ ax: a.x, az: a.z, x: a.x, z: a.z, tipo: 'pista', alt: 0 }); } bot.pista = null; }
  if (bot.est === 'pensa') { bot.b.v = 0; if ((bot.t -= dt) > 0) { bot.r += dt * 1.6; return; }
    let op = mundo.pontos.filter(e => !bot.vistos.has(e)); if (op.length < mundo.pontos.length * .35) { bot.vistos.clear(); op = mundo.pontos; } let m = null, mv = -1; const escondidos = turma.filter(solta); if (escondidos.length && Math.random() < n.faro) { const c = escondidos[Math.random() * escondidos.length | 0], perto = op.filter(e => dist(e, c) < 7); if (perto.length) op = perto; } for (const e of op) { const q = Math.exp(-Math.hypot(e.ax - bot.x, e.az - bot.z) / 8) * (e.tipo === 'dentro' ? 1.5 : 1) * Math.random() ** .6; if (q > mv) { mv = q; m = e; } } rumoA(m); }
  else if (bot.est === 'vai') { if (segue(bot, bot.alvo.tipo === 'pista' ? n.passo + .8 : n.passo, dt)) { const e = bot.alvo; bot.vistos.add(e); bot.est = 'olha'; bot.t = e.tipo === 'dentro' ? 1 : .6; bot.b.v = 0; bot.base = e.cx === undefined ? bot.r : Math.atan2(e.cx - bot.x, e.cz - bot.z); if (e.tipo === 'alto' && !e.folha) { bot.salto = { de: { x: bot.x, y: 0, z: bot.z }, para: { x: e.x, y: e.alt, z: e.z }, t: 0, dur: .6 + e.alt * .34, sobe: true }; bot.t = 1.8; } } }
  else if (bot.est === 'olha') { const antes = bot.t; bot.t -= dt; bot.r = bot.base + Math.sin(bot.t * 3.4) * (bot.y > 1 ? 2.6 : 1.1); bot.b.pose = 'pe'; const e = bot.alvo; if (e.tipo === 'dentro' && antes > .6 && bot.t <= .6) { e.t = .6; const s = lado(e); som.folha(s.pan); const c = acha(e); if (c) avista(c); } if (bot.t <= 0) { bot.est = 'pensa'; bot.t = .15; if (bot.y > .5) bot.salto = { de: { x: bot.x, y: bot.y, z: bot.z }, para: { x: e.ax, y: 0, z: e.az }, t: 0, dur: .7 }; } }
  /* visão */
}
function botOlha(dt) { const n = NIVEIS[nivel]; for (const c of turma) if (solta(c)) { c.vejo = podeVer(c); if (c.marca) continue; const d = dist(c, bot), a = Math.abs(giro(bot.r, Math.atan2(c.x - bot.x, c.z - bot.z))); if (c.vejo && d < 15 && (a < .95 || d < 1.6)) { c.visto += dt * n.olhoBot / (.35 + d * .055); if (c.visto >= 1) avista(c); } else c.visto = Math.max(0, c.visto - dt * .6); } }
function barulho(p, raio, chance) { if (modo === 'esconde' && fase === 'busca' && dist(p, bot) < raio && Math.random() < chance) bot.pista = { x: p.x + acaso(-1.5, 1.5), z: p.z + acaso(-1.5, 1.5) }; }

function acaba(motivo) {
  const eraMae = motivo === 'mae', min = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`, n = turma.filter(c => c.est === 'pego').length, k = mapa.id + '-' + nivel; let titulo, frase, rec;
  if (modo === 'procura') {
    if (eraMae) { turma.filter(solta).forEach(c => { c.est = 'salvo'; }); som.mae(); }
    const r = guarda.le('recordes', {}), antes = r[k] || 0; if (n > antes) { r[k] = n; guarda.poe('recordes', r); } if (n >= 3 && !eraMae) som.ganhou();
    titulo = n === 5 ? 'Pegou a turma toda!' : n >= 3 ? 'Boa busca!' : n ? 'Escaparam quase todos' : 'Ninguém foi pego'; frase = eraMae ? 'tempo' : n === 5 ? 'todas' : n >= 3 ? 'boa' : n ? 'poucas' : 'nenhuma';
    const ts = guarda.le('tempos', {}), foi = Math.round(relogio), velho = ts[k]; if (n === 5 && !(velho <= foi)) { ts[k] = foi; guarda.poe('tempos', ts); }
    rec = n === 5 ? !velho || foi < velho ? `Todos em ${min(foi)}: seu melhor tempo neste mapa` : `Todos em ${min(foi)}. Seu melhor tempo é ${min(velho)}` : n > antes ? 'Novo recorde neste mapa' : ts[k] ? `Recorde neste mapa: todos em ${min(ts[k])}` : `Recorde neste mapa: ${Math.max(n, antes)} de 5`;
  } else {
    const h = turma.find(c => c.humano), ganhou = h.est !== 'pego', v = guarda.le('salvos', {}); if (ganhou) { v[k] = (v[k] || 0) + 1; guarda.poe('salvos', v); som.ganhou(); } else som.mae();
    titulo = !ganhou ? 'Pegaram você!' : h.todos ? 'Você salvou todo mundo!' : h.est === 'salvo' ? 'Você se salvou!' : 'Ninguém te achou!'; frase = !ganhou ? 'achado' : h.todos ? 'salvouTodos' : h.est === 'salvo' ? 'salvou' : 'sumiu'; rec = v[k] ? `Neste mapa, você já se deu bem ${v[k]} ${v[k] === 1 ? 'vez' : 'vezes'} se escondendo` : 'Neste mapa, você ainda não se salvou';
  }
  fase = 'fim'; $('fimTitulo').textContent = titulo; $('fimTexto').textContent = sorteia(frase); $('placar').textContent = n; $('placarTexto').textContent = modo === 'procura' ? 'de 5 no pique' : `de 5 foram pegos por ${bot.b.d.nome}`; $('recorde').textContent = rec;
  $('fimTurma').replaceChildren(...turma.map(c => { const d = document.createElement('div'); d.className = c.est; d.innerHTML = rosto(c.d); const s = document.createElement('span'); const q = document.createElement('b'); q.textContent = c.humano ? 'Você' : c.d.nome; const onde = c.onde || (c.humano ? '' : 'correndo'), como = c.est === 'pego' ? c.d.ela ? 'Pega' : 'Pego' : c.est === 'salvo' ? 'Escapou' : c.d.ela ? 'Escondida' : 'Escondido'; s.textContent = como + (onde ? ': ' + onde : ''); d.append(q, s); return d; }));
  document.exitPointerLock?.(); mostra('fim'); $('deNovo').focus();
}
function escolha() { chicote.limpa(); som.liga(); modo = 'procura'; reune(); arruma(); luz(0); fila(); mostra('escolha'); $('jogando').hidden = true; apresenta(); }
function apresenta(i = quem) { if (i !== quem) { quem = i; guarda.poe('quem', i); reune(); som.nota(500 + i * 60, 700 + i * 60, .12, .16, 'triangle'); } bonecos.forEach((b, j) => b.pose = j === quem ? 'festa' : 'pe'); const d = voce.d; $('nomeQuem').textContent = d.nome; $('domQuem').textContent = jogo === 'chicote' ? `${d.dom.nome}: ${d.dom.chicote}` : `${d.dom.nome}. Contando, ${d.dom.texto} Escondendo, ${d.dom.escondendo}`; for (const b of $('rostos').children) b.setAttribute('aria-pressed', +b.dataset.i === quem); }
/* o que o Chicote Queimado precisa do jogo principal */
const chicote = criaChicote({ $, som, fala: (...a) => fala(...a), pista: (...a) => pista(...a), lado: p => lado(p), dist, giro, lerp, acaso, segue, salta, portas, eu, olhar, cena, bonecos, guarda, dom, anda: dt => anda(dt), vaga, rosto: d => rosto(d), naTela: (...a) => naTela(...a), basico: c => basico(c), luz, joga, treme: v => { tremor = v; },
  get mundo() { return mundo; }, get voce() { return voce; }, get turma() { return turma; }, get nivel() { return NIVEIS[nivel]; }, get quem() { return quem; },
  prepara() { som.liga(); modo = 'chicote'; reune(); arruma(); rodada++; pausado = false; relogio = 0; olhar.r = 0; olhar.p = .16; olhar.y = 0; eu.r = 0; eu.v = 0; eu.turbo = 0; eu.folego = 1; for (const p of mundo.portas) { mundo.mexe(p, true); mundo.mexe(p, Math.random() < .5); p.g = p.aberta ? 1 : 0; } document.body.dataset.modo = 'chicote'; $('fala').classList.remove('entra'); $('jogando').hidden = false; },
  conta(txt) { fase = 'conta'; conta = 6; voce.pose = 'ceu'; eu.z = mundo.pique.z + 1.3; eu.r = 0; $('numero').textContent = 6; $('contaTxt').textContent = txt; mostra('conta'); },
  vaiPara(f) { fase = f; if (f === 'rodada') { document.exitPointerLock?.(); $('jogando').hidden = true; mostra('rodada'); } else { mostra(''); $('tela').focus?.(); } } });
function inicio() { chicote.limpa(); modo = 'procura'; reune(); fase = 'inicio'; pausado = false; arruma(); luz(0); mostra('inicio'); $('jogando').hidden = true; }
function abre(j) { jogo = j; som.liga(); document.body.dataset.jogo = j; $('titulo').innerHTML = j === 'chicote' ? 'Chicote <br>Queimado' : 'Esconde-<br>Esconde'; $('resumo').textContent = j === 'chicote' ? 'Um esconde a camisa. Quem achar sai dando camisada até todo mundo voltar pro pique.' : 'Um conta, os outros somem. Quem bater o pique primeiro se dá bem.'; $('rotPapel').textContent = j === 'chicote' ? 'Quem esconde a camisa?' : 'Quem conta?'; for (const b of $('papeis').children) b.textContent = PAPEIS[b.dataset.id][j === 'chicote' ? 1 : 0]; menu(); $('jogar').focus(); }
function menu() { chicote.limpa(); modo = 'procura'; reune(); fase = 'menu'; pausado = false; arruma(); luz(0); mostra('menu'); $('jogando').hidden = true; }
function pausa(v = !pausado) { if (!livre() && fase !== 'conta') return; pausado = v; mostra(v ? 'pausa' : noCeu() ? 'conta' : ''); if (v) { document.exitPointerLock?.(); $('voltar').focus(); } teclas.clear(); }

/* o que o botão de ação faz aqui? porta, vasculhar, entrar ou sair do esconderijo */
function acao() {
  if (!livre()) return null; if (eu.dentro) return { txt: 'Sair', faz: saiDeDentro }; const chic = fase === 'chic', ja = chic && chicote.acao(); if (ja) return ja; let m = null, md = 9; if (eu.y > .8) return chic ? chicote.senao() : null;
  for (const e of mundo.pontos) if (e.tipo === 'dentro' && !(modo === 'esconde' && e.alt > 1)) { const d = Math.min(dist({ x: e.ax, z: e.az }, eu), dist(e, eu) - 1.05) - (modo !== 'esconde' ? dom('braco') : 0); if (d < 1.35 && d < md && mundo.raio(eu.x, 1, eu.z, e.ax, 1, e.az) >= 1) { const pt = chic && chicote.ponto(e); if (chic && !pt) continue; md = d; m = pt || { txt: modo === 'esconde' ? 'Entrar' : e.alt > 1 ? 'Balançar' : 'Vasculhar', faz: () => modo === 'esconde' ? entra(e) : vasculha(e) }; } }
  for (const p of mundo.portas) { const d = dist(p, eu); if (d < 1.7 && d - .5 < md) { md = d - .5; m = { txt: p.aberta ? 'Fechar porta' : 'Abrir porta', faz: () => { if (p.aberta && d < .75) { fala('Saia da frente da porta', ''); return; } mundo.mexe(p, !p.aberta); rangePorta(p); barulho(p, 9, .5); } }; } }
  return m || (chic ? chicote.senao() : null);
}
function age() { if (!pausado) acao()?.faz(); }
function vasculha(e) { if (e.t > 0) return; e.t = .6; som.folha(); const c = turma.find(o => o.est === 'escondido' && o.lugar === e); if (c) { avista(c); c.susto = 1; } else fala(`Ninguém ${e.nome}`, ''); }
function entra(e) { if (turma.some(o => !o.humano && o.lugar === e)) { fala('Já tem gente aqui!', ''); return; } eu.dentro = e; eu.agacha = false; eu.v = 0; Object.assign(eu, { x: e.x, z: e.z, y: 0 }); som.folha(); }
function saiDeDentro() { const e = eu.dentro; if (!e) return; eu.dentro = null; e.t = .4; Object.assign(eu, { x: e.ax, z: e.az, y: 0, vy: 0, chao: true }); som.folha(); }

function passo(dt) {
  teto += ((livre() && eu.y < 1 && !eu.dentro && mundo.raio(eu.x, 1.3, eu.z, eu.x, 4, eu.z) < 1 ? 1 : 0) - teto) * Math.min(1, dt * 4);
  mundo.anima(dt, [eu, ...turma, ...(modo === 'esconde' ? [bot] : [])]);
  if (fase === 'sorteio') rodaSorteio(dt);
  else if (fase === 'chic') { chicote.passo(dt); chicote.espera(dt); luz(luzAgora); }
  else if (fase === 'conta') {
    const a = Math.ceil(conta - relogio); relogio += dt; const b = Math.ceil(conta - relogio); if (b !== a && b > 0) { $('numero').textContent = b; if (modo === 'procura' || b <= 5) som.conta(b); }
    if (modo === 'chicote') { if (relogio >= conta) chicote.contou(); return; }
    if (modo === 'esconde') { anda(dt); espelha(); luz(0); } turma.forEach(c => { pensa(c, dt); if (c.est === 'indo' && Math.random() < dt * 5) { const s = lado(c); som.passo(s.vol * (modo === 'procura' ? .8 : .3), s.pan); } }); if (relogio >= conta) vai();
  } else if (fase === 'busca') {
    relogio += dt; modo === 'procura' ? euProcuro(dt) : euEscondo(dt); if (fase !== 'busca') return; luz(Math.min(1, relogio / tempo)); if (relogio >= tempo) acaba('mae');
  }
  for (const e of mundo.pontos) if (e.t > 0) { e.t -= dt; if (!e.malha) continue; const f = Math.max(0, e.t), k = e.alt > 1 ? .35 : 1; e.malha.rotation.z = Math.sin(e.t * 38) * .09 * f * k; e.malha.scale.setScalar(1 + Math.sin(e.t * 30) * .05 * f * k); }
  /* folhas ficam transparentes só para quem está dentro delas */
  for (const c of mundo.copas) { const alvo = livre() && Math.hypot(eu.x - c.x, eu.z - c.z) < 2.7 && eu.y > 1.7 ? .1 : 1; if (Math.abs(alvo - c.mt.opacity) > .01) { c.mt.opacity += (alvo - c.mt.opacity) * Math.min(1, dt * 7); if (!c.mt.transparent) { c.mt.transparent = true; c.mt.needsUpdate = true; } c.mt.depthWrite = c.mt.opacity > .9; } }
}
/* você dentro da turma */
function espelha() { const h = turma.find(c => c.humano); if (!h || !solta(h)) return; Object.assign(h, { x: eu.x, y: eu.y + (eu.dentro ? .3 : 0), z: eu.z, lugar: eu.dentro }); if (eu.dentro) h.onde = eu.dentro.onde; else if (eu.v < .5) { let m = null, md = 1.6; for (const e of mundo.pontos) { const d = dist(e, eu) + Math.abs((e.alt || 0) - eu.y); if (d < md) { md = d; m = e; } } h.onde = m ? m.onde : ''; } }
function euEscondo(dt) {
  const h = turma.find(c => c.humano), vivo = solta(h); if (vivo) { anda(dt); espelha(); } turma.forEach(c => pensa(c, dt)); if (fase !== 'busca') return; procura(dt); botOlha(dt);
  if (solta(h) && !eu.dentro && eu.y < 1.3 && dist(eu, mundo.pique) < 1.35 + dom('braco') * .8) salva(h);
  if (vivo && (tPasso -= dt) <= 0 && bot.b.v > .5) { const d = dist(eu, bot), longe = dom('ouvido') > 1 ? 24 : 12; tPasso = bot.b.v > 4.5 ? .28 : .42; if (d < longe) { const s = lado(bot); som.passo(Math.max(.08, 1 - d / longe) * .5, s.pan); if (Math.random() < .2) pista('toc toc', bot); } }
  if ((tRiso -= dt) <= 0) { tRiso = 9 * acaso(.7, 1.4); const e = turma.filter(c => c.est === 'escondido'); if (e.length && Math.random() < .6) { const c = e[Math.random() * e.length | 0], s = lado(c); som.risada(s.vol * .4, s.pan); if (c.lugar.malha) c.lugar.t = .5; barulho(c, 13, .6); } else { const s = lado(bot); som.nota(300, 380, .25, s.vol * .12, 'triangle', s.pan); pista(['Cadê vocês?', 'Vou achar!', 'Eu escutei, hein!'][Math.random() * 3 | 0], bot); } }
}
function euProcuro(dt) {
  anda(dt); const dp = dist(eu, mundo.pique); turma.forEach(c => pensa(c, dt)); if (fase !== 'busca') return;
  for (const c of turma) if (solta(c)) { c.vejo = podeVer(c); if (c.marca) continue; const d = dist(c, eu), a = Math.abs(giro(olhar.r, Math.atan2(c.x - eu.x, c.z - eu.z))); if (c.vejo && a < .72 && d < ALCANCE * Math.sqrt(dom('olho'))) { c.visto += dt * dom('olho') / (.18 + d * .03); if (c.visto >= 1) avista(c); } else c.visto = Math.max(0, c.visto - dt); }
  if (dp < TOQUE && eu.y < 1.3) { const p = turma.filter(c => c.marca && solta(c)); if (p.length) pega(p); }
  /* não vale ficar grudado no pique */
  guardando = dp < 5.5 && !turma.some(c => c.marca && solta(c)) ? guardando + dt : Math.max(0, guardando - dt * 2); if (guardando > 9) { relogio += dt * 3; if ((tAviso -= dt) <= 0) { tAviso = 5; fala('Não vale guardar o pique! O tempo corre mais.', 'ruim'); } }
  /* pistas de som */
  for (const c of turma) if (c.est === 'indo' && dist(c, eu) < 12 && Math.random() < dt * 4) { const s = lado(c); som.passo(s.vol * .3, s.pan); }
  if ((tRiso -= dt) <= 0) { tRiso = NIVEIS[nivel].risada / dom('ouvido') * acaso(.7, 1.3); const e = turma.filter(c => c.est === 'escondido' && dist(c, eu) < 26); if (e.length) { const c = e[Math.random() * e.length | 0], s = lado(c); som.risada(s.vol * .5, s.pan); pista('hihihi', c); if (c.lugar.malha) c.lugar.t = .5; } }
  if ((tCao -= dt) <= 0) { const p = turma.find(c => solta(c) && dist(c, cao.position) < 7); tCao = p ? 9 : 2; if (p) { const s = lado(cao.position); som.latido(s.vol * .35, s.pan); pista('au! au!', cao.position); cao.rotation.y = Math.atan2(p.x - cao.position.x, p.z - cao.position.z); } }
}
const lado = p => { const d = dist(p, eu), a = Math.atan2(p.x - eu.x, p.z - eu.z) - olhar.r; return { pan: -Math.sin(a) * .9, vol: Math.max(.06, 1 - d / 30) }; };

/* ================= CONTROLES ================= */
const teclas = new Set(), dedo = { x: 0, y: 0, corre: false }; let ctrlA = false, ctrlS = false, ctrlB = false; const agacha = () => { eu.agacha = !eu.agacha; };
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'KeyP') { if (livre() || fase === 'conta') { e.preventDefault(); if (!e.repeat) pausa(); } return; } if (!livre() || pausado) return; if (/Arrow|Space/.test(e.code)) e.preventDefault(); if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) age(); if (e.code === 'KeyC' && !e.repeat) agacha(); if (e.code === 'Space' && !e.repeat) eu.quer = .18; teclas.add(e.code); });
addEventListener('keyup', e => teclas.delete(e.code)); addEventListener('blur', () => { teclas.clear(); if (livre()) pausa(true); }); document.addEventListener('visibilitychange', () => document.hidden && livre() && pausa(true));
function gira(dx, dy, f) { f *= sens; olhar.r -= dx * f; olhar.p = Math.max(-.35, Math.min(.75, olhar.p + dy * f * .8)); olhar.livre = 1.4; }
/* menus com setas do teclado, controle remoto da TV ou controle de jogo */
function foca(p) { const l = [...document.querySelectorAll('section:not([hidden]) :is(button,summary,input)')].filter(e => e.offsetParent !== null || e.getClientRects().length); if (!l.length) return; const i = l.indexOf(document.activeElement); l[i < 0 ? 0 : (i + p + l.length) % l.length].focus(); }
const emMenu = () => pausado || ['inicio', 'menu', 'escolha', 'sorteio', 'fim', 'rodada'].includes(fase);
addEventListener('keydown', e => { if (!emMenu() || e.target.type === 'range' && /Left|Right/.test(e.code)) return; const p = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.code]; if (p) { e.preventDefault(); foca(p); } });
let gAntes = {}; function controleMenu() { let g; try { g = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch {} if (!g) return; const b = i => !!g.buttons[i]?.pressed, n = { mais: b(13) || b(15) || g.axes[0] > .6 || g.axes[1] > .6, menos: b(12) || b(14) || g.axes[0] < -.6 || g.axes[1] < -.6, a: b(0), start: b(9) }, novo = k => n[k] && !gAntes[k];
  if (novo('start')) pausa(); else if (emMenu()) { if (novo('mais')) foca(1); if (novo('menos')) foca(-1); if (novo('a')) document.activeElement?.click?.(); ctrlA = n.a; } gAntes = n; }
/* tocar no boneco também escolhe */
const mira = new THREE.Raycaster(); $('tela').addEventListener('click', e => { if (fase !== 'escolha') return; mira.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), cam); const i = bonecos.findIndex(b => mira.intersectObject(b.g, true).length); if (i >= 0) apresenta(i); });
const tela = $('tela'); let dir = null, esq = null;
tela.addEventListener('pointerdown', e => { if (!livre() || pausado) return; if (e.pointerType === 'mouse') { if (fase === 'chic' && chicote.dono?.humano) chicote.golpe(); try { const q = tela.requestPointerLock?.(); q?.catch?.(() => {}); } catch {} dir = { id: e.pointerId, x: e.clientX, y: e.clientY }; } else if (e.clientX < innerWidth * .45 && !esq) { esq = { id: e.pointerId, x: e.clientX, y: e.clientY }; const a = $('alavanca'); a.style.left = e.clientX + 'px'; a.style.top = e.clientY + 'px'; a.classList.add('ativa'); } else dir = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { tela.setPointerCapture(e.pointerId); } catch {} });
addEventListener('pointermove', e => { if (document.pointerLockElement === tela) { if (!pausado) gira(e.movementX, e.movementY, .0026); return; } if (dir?.id === e.pointerId) { gira(e.clientX - dir.x, e.clientY - dir.y, e.pointerType === 'mouse' ? .005 : .0075); dir.x = e.clientX; dir.y = e.clientY; } else if (esq?.id === e.pointerId) { let x = (e.clientX - esq.x) / 52, y = (e.clientY - esq.y) / 52; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } dedo.x = x; dedo.y = y; $('alavanca').firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; } });
const larga = e => { if (dir?.id === e.pointerId) dir = null; if (esq?.id === e.pointerId) { esq = null; dedo.x = dedo.y = 0; $('alavanca').classList.remove('ativa'); $('alavanca').firstElementChild.style.transform = ''; } }; addEventListener('pointerup', larga); addEventListener('pointercancel', larga);
$('correr').addEventListener('pointerdown', e => { e.preventDefault(); dedo.corre = !dedo.corre; $('correr').setAttribute('aria-pressed', dedo.corre); });
$('pular').addEventListener('pointerdown', e => { e.preventDefault(); eu.quer = .18; });
$('acao').addEventListener('click', age); $('agachar').addEventListener('pointerdown', e => { e.preventDefault(); agacha(); }); addEventListener('contextmenu', e => e.target === tela && e.preventDefault());

function anda(dt) {
  let x = dedo.x, y = dedo.y, corre = dedo.corre || teclas.has('ShiftLeft') || teclas.has('ShiftRight'); const t = (...k) => k.some(q => teclas.has(q));
  if (t('KeyA', 'ArrowLeft')) x -= 1; if (t('KeyD', 'ArrowRight')) x += 1; if (t('KeyW', 'ArrowUp')) y -= 1; if (t('KeyS', 'ArrowDown')) y += 1;
  let g = null; try { g = [...(navigator.getGamepads?.() || [])].find(Boolean); } catch {} if (g) { const z = v => Math.abs(v) > .18 ? v : 0; x += z(g.axes[0] || 0); y += z(g.axes[1] || 0); const rx = z(g.axes[2] || 0), ry = z(g.axes[3] || 0); if (rx || ry) gira(rx * dt * 60, ry * dt * 60, .045); corre ||= g.buttons[7]?.pressed || g.buttons[5]?.pressed; const a = g.buttons[0]?.pressed, s = g.buttons[2]?.pressed; if (a && !ctrlA) eu.quer = .18; const ab = g.buttons[1]?.pressed; if (ab && !ctrlB) agacha(); ctrlB = ab; if (s && !ctrlS) age(); ctrlA = a; ctrlS = s; }
  if (eu.dentro) { if (eu.quer > 0) { eu.quer = 0; saiDeDentro(); } else { eu.v = 0; eu.folego = Math.min(1, eu.folego + dt / 4.5); return; } }
  /* no meio da subida, o corpo vai sozinho até em cima */
  if (eu.sobe) { const s = eu.sobe; s.t += dt / s.dur; const t = Math.min(1, s.t), u = Math.max(0, (t - .5) / .5); eu.y = lerp(s.de.y, s.para.y, Math.min(1, t / .6)); eu.x = lerp(s.de.x, s.para.x, u); eu.z = lerp(s.de.z, s.para.z, u); voce.pose = 'escala'; if (t >= 1) { eu.sobe = null; eu.chao = true; eu.vy = 0; eu.y = mundo.piso(eu.x, eu.z, eu.y); } return; }
  eu.quer -= dt; if (corre) eu.agacha = false; if (eu.quer > 0 && eu.chao) { eu.agacha = false; eu.vy = PULO; eu.chao = false; eu.quer = 0; som.pulo(); }
  const m = Math.hypot(x, y), forca = Math.min(1, m); if (m > .12) { const alvo = olhar.r + Math.atan2(-x, -y); if (corre && !eu.cansado) { eu.folego -= dt / 7 / dom('folego'); if (eu.folego <= 0) { eu.folego = 0; eu.cansado = true; } } else eu.folego = Math.min(1, eu.folego + dt / 7); if (eu.folego > .3) eu.cansado = false;
    eu.v = lerp(eu.v, (corre && !eu.cansado ? CORRER * dom('correr') : eu.agacha ? ANDAR * .5 : ANDAR) * forca * (eu.turbo > 0 ? 1.3 : 1), Math.min(1, dt * 9)); eu.r += giro(eu.r, alvo) * Math.min(1, dt * 13); eu.x += Math.sin(alvo) * eu.v * dt; eu.z += Math.cos(alvo) * eu.v * dt; if ((olhar.livre -= dt) <= 0) olhar.r += giro(olhar.r, alvo) * Math.min(1, dt * 1.5) * (Math.abs(giro(olhar.r, alvo)) < 2.4 ? 1 : 0); if (eu.chao && (passoT -= dt * eu.v) <= 0) { passoT = 1.5; som.passo(eu.agacha ? .04 : .18, 0); if (eu.v > 4.5) barulho(eu, 11, .22); } }
  else { eu.v = lerp(eu.v, 0, Math.min(1, dt * 14)); eu.folego = Math.min(1, eu.folego + dt / 4.5); if (eu.folego > .3) eu.cansado = false; }
  if (!eu.chao) { eu.vy -= PESO * dt; eu.y += eu.vy * dt; }
  const b = mundo.empurra(eu), rumo = olhar.r + Math.atan2(-x, -y);
  if (b && !eu.chao && m > .3 && eu.vy < 3.5 && b.topo - eu.y <= BRACO && b.topo - eu.y > .2) { const d = Math.hypot(b.x - eu.x, b.z - eu.z) || 1, ux = (b.x - eu.x) / d, uz = (b.z - eu.z) / d;
    if (ux * Math.sin(rumo) + uz * Math.cos(rumo) > .35) { const p = { x: b.x + ux * .3, y: b.topo + .02, z: b.z + uz * .3 }, q = { ...p }; mundo.empurra(q, .2); if (dist(p, q) < .35) { p.x = q.x; p.z = q.z; p.y = Math.max(b.topo, mundo.piso(q.x, q.z, b.topo)); eu.sobe = { de: { x: eu.x, y: eu.y, z: eu.z }, para: p, t: 0, dur: .24 + (p.y - eu.y) * .16 }; som.chiado(500, .12, .2); return; } } }
  const chao = mundo.piso(eu.x, eu.z, eu.y, eu.chao ? .45 : .12);
  if (eu.chao) { if (chao < eu.y - .5) { eu.chao = false; eu.vy = 0; } else eu.y = chao; }
  else if (eu.vy <= 0 && eu.y <= chao) { som.cai(Math.min(1, -eu.vy / 11)); if (eu.vy < -5) barulho(eu, 10, .4); if (eu.vy < -8.5) { tremor = .2; eu.v *= .3; } eu.y = chao; eu.vy = 0; eu.chao = true; }
  voce.pose = !eu.chao ? 'pulo' : eu.agacha ? eu.v > .3 ? 'furtivo' : 'agacha' : 'pe';
}

/* ================= CÂMERA E DESENHO ================= */
const A = new THREE.Vector3(), B = new THREE.Vector3(); let girom = 0, qs = 0;
const foco = { x: 0 }, destaque = () => fase === 'sorteio' ? roda.i : quem;
function filma(dt) {
  if (fase === 'escolha' || fase === 'sorteio') { const quem = destaque(), P = mundo.pique, vert = innerWidth < innerHeight; foco.x += ((quem - 2.5) * 1.2 * (vert ? 1 : .35) - foco.x) * Math.min(1, dt * 7); const x = P.x + foco.x, z = P.z + 3; cam.position.set(x, 1.5, z + (vert ? 5 : 4.9)); cam.lookAt(x, vert ? -.3 : .2, z); return; }
  if (['inicio', 'menu', 'fim', 'rodada'].includes(fase)) { girom += dt * .05; const P = mundo.pique, vert = innerWidth < innerHeight || fase === 'inicio', a = Math.sin(girom) * .5 + .15, r = vert ? 8.5 : 7.2; const o = { x: P.x + Math.sin(a) * r, z: P.z + 1 + Math.cos(a) * r }; cam.position.set(o.x, 2.5, o.z); const desvio = vert ? 0 : 2.1; B.set(P.x - Math.cos(a) * desvio, vert ? -.1 : 1.45, P.z + .8 + Math.sin(a) * desvio); cam.lookAt(B); return; }
  if (noCeu()) { const P = mundo.pique, vert = innerWidth < innerHeight, bal = Math.sin(relogio * .8) * .06; cam.position.set(P.x + (vert ? 0 : .85), .42, P.z + (vert ? 3.2 : 2.9)); cam.lookAt(P.x + (vert ? 0 : .85) + bal, vert ? 2.1 : 1.75, P.z + 1.3); return; } /* de baixo para cima: só dá para ver o céu */
  const px = eu.dentro ? eu.dentro.ax : eu.x, pz = eu.dentro ? eu.dentro.az : eu.z, cp = Math.cos(olhar.p), s = Math.sin(olhar.r), c = Math.cos(olhar.r), ox = px - c * .5, oz = pz + s * .5, oy = 1.45 - (olhar.b = lerp(olhar.b || 0, eu.agacha ? .5 : 0, Math.min(1, dt * 8))) + (olhar.y = Math.abs(olhar.y - eu.y) > 6 ? eu.y : lerp(olhar.y, eu.y, Math.min(1, dt * 11))); const dx = -s * cp, dy = Math.sin(olhar.p), dz = -c * cp, L = 3.4, liv = Math.min(mundo.raio(px, oy, pz, ox, oy, oz, true), 1), qx = lerp(px, ox, liv * .9), qz = lerp(pz, oz, liv * .9);
  const t = mundo.raio(qx, oy, qz, qx + dx * (L + .4), oy + dy * (L + .4), qz + dz * (L + .4), true), alvo = Math.max(.55, t * (L + .4) - .4); olhar.d = alvo < olhar.d ? alvo : lerp(olhar.d, alvo, Math.min(1, dt * 5)); tremor = Math.max(0, tremor - dt); const tr = tremor * .12 * Math.sin(performance.now() * .07);
  cam.position.set(qx + dx * olhar.d, Math.max(.3, oy + dy * olhar.d + tr), qz + dz * olhar.d); cam.lookAt(qx - dx * 6, oy - dy * 6 + .1, qz - dz * 6); voce.g.visible = olhar.d > .95 && !eu.dentro;
}
function desenha(dt) {
  if (fase === 'escolha' || fase === 'sorteio') { bonecos.forEach((b, i) => { b.frente += ((i === destaque() ? .9 : 0) - b.frente) * Math.min(1, dt * 9); b.g.position.set(mundo.pique.x + (i - 2.5) * 1.2, 0, mundo.pique.z + 2.6 + b.frente); b.anda(dt); }); cao.rabo.rotation.z = Math.sin(performance.now() * .012) * .5; filma(dt); ceu.position.copy(cam.position); rend.render(cena, cam); return; }
  voce.v = livre() ? eu.v : 0; voce.g.position.set(eu.x, eu.y, eu.z); voce.g.rotation.y = eu.r; voce.anda(dt); if (!livre()) voce.g.visible = true; cao.rabo.rotation.z = Math.sin(performance.now() * .012) * .5; cao.cab.rotation.x = Math.sin(performance.now() * .002) * .08;
  if (modo === 'esconde') { bot.b.g.visible = true; bot.b.g.position.set(bot.x, bot.y, bot.z); bot.b.g.rotation.y = bot.r; bot.b.anda(dt); }
  for (const c of turma) { if (c.humano) continue; c.b.g.position.set(c.x, c.y || 0, c.z); c.b.g.rotation.y = c.r; c.b.anda(dt); c.b.g.visible = modo === 'esconde' ? !(c.est === 'escondido' && c.lugar.tipo === 'dentro') : fase !== 'conta' && (fase !== 'busca' || !solta(c) || !!c.vejo); }
  if (fase === 'chic') chicote.desenha(); filma(dt); ceu.position.copy(cam.position); if (toque) { rend.shadowMap.autoUpdate = false; if (++qs % 2) rend.shadowMap.needsUpdate = true; } rend.render(cena, cam);
}
/* ================= LETREIROS ================= */
const rosto = d => { const h = d.cabelo, x = { coques: `<circle cx="9" cy="9" r="6" fill="${h}"/><circle cx="31" cy="9" r="6" fill="${h}"/>`, tranca: `<path d="M7 20v14M33 20v14" stroke="${h}" stroke-width="6" stroke-linecap="round"/>`, black: `<circle cx="20" cy="16" r="16" fill="${h}"/>`, bone: '', cuia: '' }[d.estilo] || ''; const topo = d.estilo === 'bone' ? `<path d="M7 18a13 13 0 0 1 26 0h5v3H7z" fill="${d.extra}"/>` : `<path d="M6 20a14 14 0 0 1 28 0c-4-5-8-6-14-6s-10 1-14 6z" fill="${h}"/>`; return `<svg viewBox="0 0 40 40" aria-hidden="true">${x}<circle cx="20" cy="22" r="13" fill="${d.pele}"/>${topo}<circle cx="15" cy="23" r="2" fill="#1d1412"/><circle cx="25" cy="23" r="2" fill="#1d1412"/><path d="M15 28q5 4 10 0" stroke="#7c2f2a" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`; };
function fichas() { $('turma').replaceChildren(...turma.map(c => { const e = c.est === 'pego' ? 'pego' : c.est === 'salvo' ? 'salvo' : c.marca ? 'viu' : 'some', d = document.createElement('li'); d.className = e; d.innerHTML = rosto(c.d); const s = document.createElement('span'); s.textContent = { pego: 'No pique', salvo: 'Escapou', viu: 'Correndo!', some: c.humano ? 'Você' : c.d.nome }[e]; if (c.humano) d.classList.add('eu'); d.append(s); d.setAttribute('aria-label', `${c.d.nome}: ${{ pego: 'no pique', salvo: 'escapou', viu: 'correndo', some: 'na escondida' }[e]}`); return d; })); }
let tFala; function fala(t, tipo) { const f = $('fala'); f.textContent = t; f.className = tipo; void f.offsetWidth; f.classList.add('entra'); clearTimeout(tFala); tFala = setTimeout(() => f.classList.remove('entra'), 2300); }
const naTela = (p, y, margem = 46) => { A.set(p.x, y, p.z).project(cam); let x = A.x, z = A.z > 1; let sx = (x * .5 + .5) * innerWidth, sy = (-A.y * .5 + .5) * innerHeight; if (z) { sx = innerWidth - sx; sy = innerHeight - margem * 2; sx = sx < innerWidth / 2 ? margem : innerWidth - margem; } const fora = z || sx < margem || sx > innerWidth - margem || sy < 80 || sy > innerHeight - margem; return { x: Math.max(margem, Math.min(innerWidth - margem, sx)), y: Math.max(110, Math.min(innerHeight - (toque ? 215 : 90), sy)), fora }; };
function pista(t, p) { const e = document.createElement('i'); e.textContent = t; const q = naTela(p, 1.3, 60); e.style.left = q.x + 'px'; e.style.top = Math.min(q.y, innerHeight * .55) + 'px'; $('pistas').append(e); setTimeout(() => e.remove(), 1700); }
function basico(corre) { /* fôlego, botão de ação e o caminho do pique: servem para os dois jogos */
  $('folego').firstElementChild.style.width = eu.folego * 100 + '%'; $('folego').className = eu.cansado ? 'cansado' : eu.folego > .99 ? 'cheio' : ''; const v = acao(), ac = $('acao'); ac.hidden = !v; if (v && ac.firstElementChild.textContent !== v.txt) ac.firstElementChild.textContent = v.txt; $('agachar').setAttribute('aria-pressed', eu.agacha);
  const q = naTela(mundo.pique, 2.2), m = $('marcaPique'), d = Math.round(dist(eu, mundo.pique)); m.style.transform = `translate(${q.x}px,${q.y}px) translate(-50%,-50%)`; m.className = corre ? 'corre' : ''; m.hidden = d < 3; m.lastElementChild.textContent = d + ' m';
}
function letreiros() {
  if (!livre()) return; if (fase === 'chic') return chicote.letreiros(); $('calor').hidden = true; const contando = fase === 'conta', r = Math.max(0, (contando ? conta : tempo) - relogio), s = Math.ceil(r); $('relogio').textContent = contando ? `Conta: ${s}` : `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('relogio').className = r < (contando ? 6 : 30) ? 'pouco' : '';
  const h = modo === 'esconde' && turma.find(c => c.humano), corre = h ? h.marca && solta(h) : turma.some(c => c.marca && solta(c)); basico(corre);
  /* olho: quanto falta para te verem */
  const o = $('olho'); o.hidden = !h || contando || !solta(h) || !(h.visto > .03); if (!o.hidden) { o.firstElementChild.style.width = Math.min(1, h.visto) * 100 + '%'; o.className = h.marca ? 'visto' : ''; }
  const nb = $('nomeBot'); if (h && solta(h)) { const p = naTela(bot, bot.y + 1.6), ve = mundo.raio(eu.x, eu.y + (eu.agacha ? .75 : 1.25), eu.z, bot.x, bot.y + 1.1, bot.z) >= 1; nb.hidden = !(dom('olho') > 1 || (ve && !p.fora)); nb.textContent = bot.b.d.nome + (contando ? ' está contando' : ' procura'); nb.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; } else nb.hidden = true;
  turma.forEach((c, i) => { const e = $('nomes').children[i]; if (modo === 'procura' && solta(c) && c.vejo && (c.marca || c.visto > .05)) { const p = naTela(c, (c.y || 0) + 1.55); e.hidden = p.fora; e.textContent = c.marca ? c.d.nome : '?'; e.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; } else e.hidden = true; });
}
const mostra = n => { if (n) $('fala').classList.remove('entra'); for (const t of ['inicio', 'rodada', 'menu', 'escolha', 'sorteio', 'conta', 'pausa', 'fim']) $(t).hidden = t !== n; document.body.dataset.fase = n || 'busca'; };

/* ================= MENU ================= */
const iMapa = () => MAPAS.indexOf(mapa);
$('mapas').replaceChildren(...MAPAS.map(m => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = m.id; const n = document.createElement('b'), f = document.createElement('span'); n.textContent = m.nome; f.textContent = m.frase; b.append(n, f); b.onclick = () => { if (mapa !== m) { carrega(m); guarda.poe('mapa', m.id); marca(); } }; return b; }));
const PAPEIS = { sorte: ['Na sorte', 'Na sorte'], conto: ['Eu conto', 'Eu procuro'], escondo: ['Eu me escondo', 'Eu escondo'] }; if (!PAPEIS[papel]) papel = 'sorte';
$('papeis').replaceChildren(...Object.entries(PAPEIS).map(([k, t]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = k; b.textContent = t[0]; b.onclick = () => { papel = k; guarda.poe('papel', k); marca(); }; return b; }));
$('niveis').replaceChildren(...Object.entries(NIVEIS).map(([k, n]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = k; b.textContent = n.nome; b.onclick = () => { nivel = k; guarda.poe('nivel', k); marca(); }; return b; }));
$('rostos').replaceChildren(...PERSONAGENS.map((d, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.innerHTML = rosto(d); const s = document.createElement('span'); s.textContent = d.nome; b.append(s); b.onclick = () => apresenta(i); return b; }));
$('nomes').replaceChildren(...PERSONAGENS.slice(1).map(() => { const b = document.createElement('b'); b.hidden = true; return b; }));
function marca() { for (const b of $('papeis').children) b.setAttribute('aria-pressed', b.dataset.id === papel); for (const b of $('mapas').children) b.setAttribute('aria-pressed', b.dataset.id === mapa.id); for (const b of $('niveis').children) b.setAttribute('aria-pressed', b.dataset.id === nivel); }
let mudo = guarda.le('mudo', false); const poeSom = () => { som.mudo(mudo); $('som').textContent = mudo ? 'Ligar som' : 'Desligar som'; }; poeSom(); $('som').onclick = () => { mudo = !mudo; guarda.poe('mudo', mudo); poeSom(); };
$('jogar').onclick = $('outroQuem').onclick = escolha; $('voltarMenu').onclick = menu; $('voltarInicio').onclick = $('rodSair').onclick = inicio; $('jEsconde').onclick = () => abre('esconde'); $('jChicote').onclick = () => abre('chicote'); $('outroJogo').onclick = inicio; $('sens').value = sens; $('sens').oninput = e => { sens = +e.target.value; guarda.poe('sens', sens); };
$('contar').onclick = $('deNovo').onclick = joga; $('reiniciar').onclick = () => comeca(); $('pulaSorteio').onclick = decide; $('voltar').onclick = () => pausa(false); $('sair').onclick = $('trocar').onclick = menu; $('pausar').onclick = () => pausa(true);

function tamanho() { rend.setPixelRatio(escala); rend.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = innerWidth < innerHeight ? 74 : 62; cam.updateProjectionMatrix(); } addEventListener('resize', tamanho); tamanho();
carrega(MAPAS.find(m => m.id === guarda.le('mapa')) || MAPAS[0]); marca(); inicio(); $('carregando').remove();
/* se o aparelho engasgar, a imagem perde um pouco de nitidez em vez de travar */
let antes = 0, media = 16, nq = 0; function quadro(t) { if (!window.__parado) requestAnimationFrame(quadro); /* pedir o próximo quadro antes: um erro não congela o jogo */ const bruto = t - antes; antes = t; const dt = Math.min(.05, bruto / 1000); controleMenu(); if (!pausado) { passo(dt); desenha(dt); letreiros(); } if (bruto < 200) media += (bruto - media) * .04; if (++nq > 90 && media > 27 && escala > .8) { escala = Math.max(.8, escala * .85); tamanho(); nq = 0; }}
requestAnimationFrame(t => { antes = t; quadro(t); });
/* para testar mapas pelo console: esconde.mundo.pontos */
window.esconde = { get mundo() { return mundo; }, get turma() { return turma; }, get fase() { return fase; }, get relogio() { return relogio; }, eu, olhar, cam, teclas, passo, desenha, letreiros, carrega, comeca, MAPAS, rend, dispara, avista, luz, acaba, escolha, apresenta, joga, decide, acao, age, bot, roda, get modo() { return modo; }, chicote, abre, inicio };
