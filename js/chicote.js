/* CHICOTE QUEIMADO: uma pessoa esconde a camisa, as outras procuram.
   Quem acha sai dando camisada, e os outros precisam voltar correndo para o pique.
   J é o que o jogo principal empresta: mapa, corpo, sons, letreiros. */
import * as THREE from 'three';
import { sorteia } from './frases.js';

/* ---- ajustes fáceis ---- */
const REGRAS = {
  rodadas: 5,        // rodadas por partida
  esconder: 30,      // segundos para esconder a camisa
  procurar: 100,     // segundos para achar
  correr: 90,        // segundos para todo mundo voltar ao pique
  porSegundo: 1,     // pontos de quem escondeu, a cada segundo sem ninguém achar
  camisada: 20,      // pontos por camisada
  cheias: 3,         // as primeiras camisadas em cada pessoa valem isso tudo aí de cima...
  repetida: 2,       // ...e as seguintes valem menos, para não virar uma goleada
  descanso: 1,       // segundos entre uma camisada e outra na mesma pessoa
  atrasado: 20,      // pontos de quem achou por cada um que não voltou a tempo
  longe: 9,          // distância mínima do pique para esconder a camisa
  salvo: 2.1         // tamanho do pique
};
const CALOR = [[.32, 'Gelado', '#4a8fd0'], [.52, 'Frio', '#7cc4e0'], [.7, 'Morno', '#ffc93c'], [.86, 'Quente', '#f07d1f'], [2, 'Pelando!', '#d9432f']];

export function criaChicote(J) {
  const { $, som, fala, pista, lado, dist, giro, lerp, acaso, segue, salta, portas, eu } = J;
  let gente = [], h = null, etapa = '', t = 0, rodada = 0, escondedor = 0, dono = null, golpeT = 0, tDica = 0, calorAntes = -1, fimT = 0, tRumo = 0, ultimo = null, seg = 0, resumo = [];
  const pts = [0, 0, 0, 0, 0, 0], cam = { x: 0, y: 0, z: 0, ponto: null, no: false }; /* a camisa */
  const pano = camisa(), P = () => J.mundo.pique, nome = c => c.humano ? 'Você' : c.d.nome, i = c => J.bonecos.indexOf(c.b);
  const viva = c => c !== dono && !c.salvo;

  function partida(quemEsconde) { pts.fill(0); rodada = 0; nova(quemEsconde); }
  function nova(quem) {
    rodada++; escondedor = quem; dono = null; golpeT = 0; fimT = 0; tDica = 2; calorAntes = -1; seg = 0; resumo = []; cam.no = false; cam.ponto = null; pano.removeFromParent();
    J.prepara(); h = { d: J.voce.d, b: J.voce, humano: true }; gente = [h, ...J.turma]; for (const c of gente) Object.assign(c, { salvo: false, imune: 0, turbo: 0, salto: null, alvo: null, rota: [], est: 'procura', vistos: new Set(), t: acaso(.2, 1.2), chic: 0, levou: 0, ganhou: 0, y: 0, hop: 0, recalc: 0, desvio: 0, calma: acaso(2, 7), presa: null, alerta: false, ax: undefined, az: undefined });
    J.luz((rodada - 1) / REGRAS.rodadas * .85); const e = autor(); placar();
    if (e.humano) { etapa = 'esconder'; t = REGRAS.esconder + (J.dom('tempo') ? 10 : 0); Object.assign(eu, { x: P().x + 1.7, z: P().z + 2 }); J.mundo.empurra(eu); J.voce.pose = 'pe'; J.turma.forEach(c => { c.b.pose = 'ceu'; c.b.v = 0; }); J.vaiPara('chic'); fala('Esconda a camisa!', 'viu'); veste(h); }
    else J.conta(`Olhando para o céu. ${e.d.nome} está escondendo a camisa.`);
  }
  const autor = () => gente.find(c => i(c) === escondedor);
  /* acabou a contagem: o computador já escondeu a camisa em algum lugar */
  function contou() {
    const e = autor(), op = J.mundo.pontos.filter(q => q.d > 11 && q.tipo !== 'alto'); const q = op[Math.random() * op.length | 0]; larga(q.tipo === 'dentro' ? q : null, q.tipo === 'dentro' ? q : { x: q.x, y: 0, z: q.z });
    const a = op[Math.random() * op.length | 0]; Object.assign(e, { x: a.ax, z: a.az, est: 'passeia' }); Object.assign(eu, { x: P().x + 1.7, z: P().z + 2, r: 0 }); J.mundo.empurra(eu); J.voce.pose = 'pe'; J.vaiPara('chic'); procurar();
  }
  function larga(ponto, p) { cam.no = true; cam.ponto = ponto; cam.x = p.x; cam.z = p.z; cam.y = ponto ? ponto.alt : p.y; pano.removeFromParent(); pano.scale.setScalar(1); pano.position.set(cam.x, cam.y + .07, cam.z); pano.rotation.set(-Math.PI / 2, 0, acaso(0, 6)); J.cena.add(pano); pano.visible = !ponto; }
  function veste(c) { pano.visible = true; pano.scale.set(.75, 1.15, 1); pano.position.set(0, -.62, .06); pano.rotation.set(0, .5, 0); c.b.br[1].add(pano); }
  const espelho = () => Object.assign(h, { x: eu.x, y: eu.y, z: eu.z, r: eu.r });
  function procurar() { espelho(); etapa = 'procurar'; t = REGRAS.procurar; fala(autor().humano ? 'Eles estão procurando!' : 'Valendo! Ache a camisa!', 'viu'); som.nota(520, 780, .3, .2, 'square'); J.turma.forEach(c => c.b.pose = 'pe'); placar(); }
  function escondeAqui(ponto) { if (dist(eu, P()) < REGRAS.longe) { fala('Muito perto do pique!', 'ruim'); return; } larga(ponto, ponto || { x: eu.x + Math.sin(eu.r) * .35, y: J.mundo.piso(eu.x, eu.z, eu.y), z: eu.z + Math.cos(eu.r) * .35 }); som.folha(); procurar(); }

  function acha(c) {
    if (etapa !== 'procurar') return; const e = autor(); resumo.push([e, 'escondeu por ' + Math.round(REGRAS.procurar - t) + ' s', e.ganhou]); etapa = 'bater'; t = REGRAS.correr; dono = c; ultimo = i(c); cam.no = false; golpeT = c.humano ? .3 : .85; veste(c); som.viu(); som.nota(900, 1300, .3, .16, 'square', 0, .2);
    fala(c.humano ? 'Achou! Corra atrás deles!' : `${c.d.nome} achou! Volte pro pique!`, c.humano ? 'bom' : 'ruim');
    for (const o of J.turma) { o.alvo = null; o.t = acaso(.5, 1.7); o.b.pose = o === c ? 'festa' : 'susto'; o.b.v = 0; const de = desce(o); if (o !== c) o.rota = J.mundo.caminho(de, J.mundo.campoPique); } placar();
  }
  /* quem está no alto pula para o chão antes de correr */
  function desce(o) { if (!(o.y > .4)) { o.salto = null; o.y = 0; return o; } const m = J.mundo, q = m.centro(m.perto(o.x, o.z, m.campoPique)); o.salto = { de: { x: o.x, y: o.y, z: o.z }, para: { x: q.x, y: 0, z: q.z }, t: 0, dur: .5 + o.y * .08, sobe: false }; return o.salto.para; }
  function plaft(a, v) {
    if (v.imune > 0 || !viva(v) ) return false; const vale = v.levou < REGRAS.cheias ? REGRAS.camisada : REGRAS.repetida; v.levou++; v.imune = REGRAS.descanso; v.turbo = .8; v.hop = .4; a.chic++; a.ganhou += vale; pts[i(a)] += vale; som.plaft(lado(v).pan); pista('PLAFT!', v); if (v.humano) { eu.turbo = .8; eu.folego = Math.max(eu.folego, .5); eu.cansado = false; J.treme(.3); fala('Ai! Corre!', 'ruim'); } else if (a.humano) { J.treme(.12); fala(`+${vale}`, 'bom'); } placar(); return true;
  }
  function golpe() { /* a camisada de quem está jogando */
    if (etapa !== 'bater' || dono !== h || golpeT > 0) return; golpeT = .5; h.b.golpe = .32; som.vento(); const al = 2 + J.dom('braco') * .7; for (const v of gente) if (viva(v) && dist(v, eu) < al && Math.abs((v.y || 0) - eu.y) < 1.3) { const a = Math.atan2(v.x - eu.x, v.z - eu.z); if (Math.min(Math.abs(giro(eu.r, a)), Math.abs(giro(J.olhar.r, a))) < 1.1 || dist(v, eu) < .8) plaft(h, v); }
  }

  /* ================= QUEM O COMPUTADOR CONTROLA ================= */
  const vai = (c, x, z) => { const m = J.mundo; c.rota = m.caminho(c, m.campo(m.perto(x, z, m.campoPique))); };
  function enxerga(c) { if (cam.ponto) return false; const d = dist(c, cam); if (d > 3.6) return false; if (d > 1.4 && Math.abs(giro(c.r, Math.atan2(cam.x - c.x, cam.z - c.z))) > 1) return false; return J.mundo.raio(c.x, (c.y || 0) + 1.2, c.z, cam.x, cam.y + .3, cam.z) >= 1; }
  function busca(c, dt) {
    const n = J.nivel, m = J.mundo; portas(c, false); if (c.salto) { if (salta(c, dt) && c.pegar) acha(c); return; }
    if (!c.pegar && enxerga(c)) { c.pegar = true; c.alvo = { ax: cam.x, az: cam.z }; if (c.y < .5) vai(c, cam.x, cam.z); else c.rota = []; }
    if (c.pegar && (!c.rota.length || dist(c, cam) < 1)) { if (Math.abs(cam.y - (c.y || 0)) > .6) { c.salto = { de: { x: c.x, y: c.y || 0, z: c.z }, para: { x: cam.x, y: cam.y, z: cam.z }, t: 0, dur: .6 + Math.abs(cam.y - c.y) * .3, sobe: cam.y > c.y }; return; } return acha(c); }
    if ((c.t -= dt) > 0) { c.b.v = 0; if (c.alvo?.cx !== undefined) c.r += giro(c.r, Math.atan2(c.alvo.cx - c.x, c.alvo.cz - c.z)) * Math.min(1, dt * 8); else c.r += dt * 1.5; return; }
    if (c.alvo && !c.rota.length && !c.pegar) { /* chegou: olha dentro e vê se está ali */
      const e = c.alvo; if (e.sobe && !(c.y > .5)) { e.sobe = false; c.salto = { de: { x: c.x, y: 0, z: c.z }, para: { x: e.x, y: e.alt, z: e.z }, t: 0, dur: .6 + e.alt * .34, sobe: true }; c.t = 1; return; }
      if (e.tipo === 'dentro') { e.p.t = .5; if (cam.ponto === e.p || (e.alt > 1 && cam.y > 2.8 && dist(cam, e) < 2.6)) return acha(c); } c.alvo = null; if (c.y > .5) { desce(c); return; }
    }
    if (!c.alvo) { const agora = dist(c, cam), novo = q => !c.vistos.has(q) && !gente.some(o => o !== c && o.alvo?.p === q); let op = m.pontos.filter(novo); if (op.length < 8) { c.vistos.clear(); op = m.pontos; } if (Math.random() < n.faro * .55 && REGRAS.procurar - t > 12) { const q = op.filter(e => dist(e, cam) < agora * .75); if (q.length) op = q; }
      let b = null, bv = -1; for (const e of op) { const v = Math.exp(-Math.hypot(e.ax - c.x, e.az - c.z) / 9) * Math.random() ** .5; if (v > bv) { bv = v; b = e; } } c.vistos.add(b); c.alvo = { p: b, tipo: b.tipo, alt: b.alt, x: b.x, z: b.z, cx: b.cx, cz: b.cz, sobe: b.tipo === 'alto' && !b.folha }; vai(c, b.ax, b.az); }
    c.b.pose = 'pe'; if (segue(c, c.pegar ? n.vel : n.passo * .85, dt)) { c.b.v = 0; if (!c.pegar) c.t = acaso(1, 1.9); }
  }
  /* quem escondeu fica de olho: se alguém chega perto da camisa, já vai se ajeitando para o lado do pique */
  function passeia(c, dt) {
    portas(c, false); const perigo = gente.some(o => o !== c && dist(o, cam) < 5); if (perigo && !c.alerta && dist(c, P()) > 10) { c.alerta = true; c.t = 0; const e = J.mundo.pontos.filter(e => e.d > 7 && e.d < 11 && e.tipo === 'atras').sort((a, b) => dist(a, c) - dist(b, c))[0]; if (e) vai(c, e.ax, e.az); }
    if ((c.t -= dt) > 0) { c.b.v = 0; return; } if (!c.rota.length) { const op = J.mundo.pontos.filter(e => e.d > 8 && e.tipo !== 'dentro'), e = op[Math.random() * op.length | 0]; vai(c, e.ax, e.az); } c.b.pose = 'pe'; if (segue(c, c.alerta ? 4 : 2.6, dt)) { c.b.v = 0; c.t = c.alerta ? 3 : acaso(1, 3); c.alerta = false; } }
  /* correr para o pique, mas sem dar de cara com a camisa */
  function foge(c, dt) {
    portas(c, false); if (c.salto) { salta(c, dt); return; } if ((c.t -= dt) > 0) return; const d = dist(c, dono), p = dist(c, P()), v = (J.nivel.vel * .92) * (c.turbo > 0 ? 1.35 : 1);
    /* tem gente guardando o pique: espera abaixado uma brecha */
    if (dist(dono, P()) < 4 && p > 6.5 && p < 13 && d > 5 && c.calma > 0) { c.calma -= dt; c.b.v = 0; c.b.pose = 'agacha'; c.r += giro(c.r, Math.atan2(dono.x - c.x, dono.z - c.z)) * Math.min(1, dt * 8); return; }
    c.b.pose = 'pe';
    /* a camisa está no caminho: desvia para o lado mais livre */
    if ((c.desvio -= dt) <= 0 && d < 3.6 && p > 3 && c.imune <= 0 && c.rota.length) { const a = Math.atan2(c.rota[0].x - c.x, c.rota[0].z - c.z), b = Math.atan2(dono.x - c.x, dono.z - c.z); if (Math.abs(giro(a, b)) < .8) { let m = null, mv = 0; for (const g of [1.2, -1.2, 1.9, -1.9]) { const q = { x: c.x + Math.sin(b + g) * 3, z: c.z + Math.cos(b + g) * 3 }; if (Math.abs(q.x) < J.mundo.W / 2 - 1 && Math.abs(q.z) < J.mundo.D / 2 - 1 && J.mundo.reta(c, q)) { const n = dist(q, dono) - dist(q, P()) * .25 + 20; if (n > mv) { mv = n; m = q; } } } if (m) c.rota = [m, ...J.mundo.caminho(m, J.mundo.campoPique)]; c.desvio = 1.3; } }
    const fim = segue(c, v, dt); if (dist(c, P()) < REGRAS.salvo - .4) { c.b.v = 0; salvo(c); J.vaga(c); c.b.pose = 'festa'; } else if (fim) c.rota = J.mundo.caminho(c, J.mundo.campoPique);
  }
  function salvo(c) { c.salvo = true; if (c.humano) { fala('Você está salvo!', 'bom'); som.bate(); } else { const l = lado(c); som.nota(620, 930, .14, l.vol * .16, 'triangle', l.pan); } placar(); }
  /* quem está com a camisa não desiste: escolhe alguém, corta caminho, sobe atrás e bate até a pessoa chegar no pique */
  function persegue(c, dt) {
    portas(c, false); golpeT -= dt; if (c.salto) { salta(c, dt); return; } if (golpeT > .5) return; c.b.pose = 'pe'; const m = J.mundo;
    const custo = o => dist(o, c) + Math.abs((o.y || 0) - (c.y || 0)) * 2 + (o === c.presa ? -2 : 0) - Math.min(4, dist(o, P()) * .15), v = gente.filter(viva).sort((a, b) => custo(a) - custo(b))[0]; if (!v) { c.b.v = 0; return; }
    if (v !== c.presa) { c.presa = v; c.recalc = 0; } const d = dist(v, c), dy = (v.y || 0) - (c.y || 0), firme = !v.salto && (!v.humano || (eu.chao && !eu.sobe));
    if (d < 1.7 && Math.abs(dy) < 1.3) { c.r += giro(c.r, Math.atan2(v.x - c.x, v.z - c.z)) * Math.min(1, dt * 14); if (golpeT <= 0 && v.imune <= 0) { golpeT = .55; c.b.golpe = .32; som.vento(); if (Math.random() < .8 + J.nivel.faro * .3) plaft(c, v); return; } }
    /* a pessoa subiu em alguma coisa (ou desceu): vai atrás */
    if (Math.abs(dy) >= 1.1 && firme) { if (dy < 0) { desce(c); c.rota = []; c.recalc = 0; return; } if (d < 3.4 || (!c.rota.length && d < 5)) { const a = Math.atan2(c.x - v.x, c.z - v.z), q = { x: v.x + Math.sin(a) * .55, z: v.z + Math.cos(a) * .55 }, y = m.piso(q.x, q.z, v.y); c.salto = { de: { x: c.x, y: c.y || 0, z: c.z }, para: Math.abs(y - v.y) < .6 ? { ...q, y } : { x: v.x, y: v.y, z: v.z }, t: 0, dur: .45 + dy * .24, sobe: true }; return; } }
    if ((c.y || 0) > .4) { if (d > 1.1) { const q = { x: c.x + (v.x - c.x) / d * J.nivel.bot * dt, z: c.z + (v.z - c.z) / d * J.nivel.bot * dt }, y = m.piso(q.x, q.z, c.y); if (Math.abs(y - c.y) < .5) { c.r += giro(c.r, Math.atan2(v.x - c.x, v.z - c.z)) * Math.min(1, dt * 12); Object.assign(c, q, { y }); c.b.v = J.nivel.bot; } else { desce(c); c.recalc = 0; } } else c.b.v = 0; return; }
    if (d <= 1) { c.b.v = 0; return; }
    /* mira um pouco à frente de quem corre */
    if ((c.recalc -= dt) <= 0) { c.recalc = d < 4 ? .15 : .4; const k = Math.min(.6, d / 9), q = { x: v.x + ((v.x - (v.ax ?? v.x)) / .1) * k, z: v.z + ((v.z - (v.az ?? v.z)) / .1) * k }; if (m.reta(c, q)) c.rota = [q]; else if (m.reta(c, v)) c.rota = [{ x: v.x, z: v.z }]; else vai(c, v.x, v.z); }
    const px = c.x, pz = c.z; if (c.rota.length) segue(c, J.nivel.bot * 1.08, dt); if (Math.hypot(c.x - px, c.z - pz) < .004) { /* sem caminho pela malha: chega encostando */ c.x += (v.x - c.x) / d * 3.5 * dt; c.z += (v.z - c.z) / d * 3.5 * dt; m.empurra(c); c.b.v = 3.5; }
  }

  /* ================= A CADA INSTANTE ================= */
  function passo(dt) {
    if (etapa === 'fim') return; if (!h.salvo) J.anda(dt); else { eu.v = 0; J.voce.pose = 'festa'; } espelho(); t -= dt; golpeT -= dono === h ? dt : 0; if (eu.turbo > 0) eu.turbo -= dt;
    for (const c of gente) { if (c.imune > 0) c.imune -= dt; if (c.turbo > 0) c.turbo -= dt; if (c.hop > 0) c.hop -= dt; }
    if (etapa === 'esconder') { if (t <= 5 && Math.ceil(t) !== Math.ceil(t + dt) && t > 0) som.conta(Math.ceil(t)); if (t <= 0) { if (dist(eu, P()) >= REGRAS.longe) escondeAqui(null); else { const op = J.mundo.pontos.filter(q => q.d > 11 && q.tipo === 'atras'), q = op[Math.random() * op.length | 0]; larga(null, { x: q.x, y: 0, z: q.z }); fala('O vento levou a camisa!', 'ruim'); procurar(); } } return; }
    if (etapa === 'procurar') {
      const e = autor(), perto = dist(e, P()) < 6; if (!(e.humano && perto)) { seg += dt; while (seg >= 1) { seg--; pts[escondedor] += REGRAS.porSegundo; e.ganhou += REGRAS.porSegundo; placar(true); } } else if ((tDica -= dt) <= 0) { tDica = 5; fala('Perto do pique você não ganha pontos!', 'ruim'); }
      for (const c of J.turma) { if (etapa !== 'procurar') return; c === e ? passeia(c, dt) : busca(c, dt); }
      if (t <= 0 && etapa === 'procurar') { resumo.push([e, 'ninguém achou', e.ganhou]); ultimo = null; fala('Ninguém achou a camisa!', e.humano ? 'bom' : 'ruim'); som.salvou(); acaba(); } return;
    }
    if (etapa === 'bater') {
      if ((tRumo -= dt) <= 0) { tRumo = .1; for (const c of gente) { c.ax = c.bx ?? c.x; c.az = c.bz ?? c.z; c.bx = c.x; c.bz = c.z; } }
      for (const c of J.turma) { if (c === dono) persegue(c, dt); else if (viva(c)) foge(c, dt); }
      if (viva(h) && eu.y < 1.3 && dist(eu, P()) < REGRAS.salvo) salvo(h);
      if (t <= 0) { const l = gente.filter(viva); if (l.length) { dono.ganhou += l.length * REGRAS.atrasado; pts[i(dono)] += l.length * REGRAS.atrasado; fala(`${l.map(nome).join(' e ')} não ${l.length > 1 ? 'voltaram' : 'voltou'} a tempo!`, dono.humano ? 'bom' : 'ruim'); } acaba(); } else if (!gente.some(viva)) { fala('Todo mundo no pique!', 'viu'); acaba(); }
    }
  }
  function acaba() { if (dono) resumo.push([dono, dono.chic === 1 ? 'deu 1 camisada' : `deu ${dono.chic} camisadas`, dono.ganhou]); etapa = 'fim'; fimT = 1.9; J.turma.forEach(c => { c.b.v = 0; }); placar(); }
  function espera(dt) { if (etapa === 'fim' && fimT > 0 && (fimT -= dt) <= 0) resultado(); }

  /* ================= TELA ================= */
  function placar(so) { if (so && !(pts[escondedor] % 1 === 0)) return; const l = $('turma'); l.replaceChildren(...gente.map(c => { const d = document.createElement('li'), s = document.createElement('span'); d.className = 'pontos' + (c === dono ? ' viu' : c.salvo ? ' pego' : '') + (c.humano ? ' eu' : '') + (etapa !== 'bater' && c === autor() ? ' autor' : ''); d.innerHTML = J.rosto(c.d); s.textContent = pts[i(c)]; d.append(s); d.setAttribute('aria-label', `${nome(c)}: ${pts[i(c)]} pontos`); return d; })); }
  function resultado() {
    pano.removeFromParent(); const final = rodada >= REGRAS.rodadas, ordem = gente.map(c => [c, pts[i(c)]]).sort((a, b) => b[1] - a[1]), max = Math.max(1, ordem[0][1]), campeao = ordem[0][0]; if (final) { const e = ordem.filter(o => o[1] === max).length > 1; $('rodTitulo').textContent = e ? 'Deu empate!' : campeao.humano ? 'Você ganhou!' : `${campeao.d.nome} ganhou!`; $('rodTexto').textContent = sorteia(campeao.humano ? 'chicoteGanhou' : 'chicotePerdeu'); campeao.humano ? som.ganhou() : som.mae(); if (campeao.humano && !e) J.guarda.poe('chicote-vitorias', J.guarda.le('chicote-vitorias', 0) + 1); }
    else { $('rodTitulo').textContent = `Rodada ${rodada} de ${REGRAS.rodadas}`; $('rodTexto').textContent = resumo.map(([c, q, p]) => `${nome(c)} ${q}: +${p}`).join('. ') + '.'; }
    $('rodLista').replaceChildren(...ordem.map(([c, p]) => { const li = document.createElement('li'), n = document.createElement('b'), f = document.createElement('i'), v = document.createElement('span'); li.innerHTML = J.rosto(c.d); if (c.humano) li.className = 'eu'; n.textContent = nome(c); f.style.width = p / max * 100 + '%'; v.textContent = p; const q = document.createElement('u'); q.append(f); li.append(n, q, v); return li; }));
    const px = ultimo ?? escondedor; $('rodProxima').textContent = final ? 'Jogar de novo' : 'Próxima rodada'; $('rodQuem').textContent = final ? '' : `${px === J.quem ? 'Você esconde' : J.bonecos[px].d.nome + ' esconde'} a camisa agora${ultimo === null ? ', porque ninguém achou' : ', porque achou'}.`; $('rodQuem').hidden = final;
    J.vaiPara('rodada'); $('rodProxima').onclick = () => { if (final) J.joga(); else nova(px); }; $('rodProxima').focus();
  }
  function letreiros() {
    const s = Math.max(0, Math.ceil(t)); $('relogio').textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; $('relogio').className = t < 10 && etapa !== 'fim' ? 'pouco' : ''; J.basico(etapa === 'bater' && viva(h));
    const c = $('calor'), e = etapa === 'procurar'; c.hidden = !e; if (e) { const alvo = autor().humano ? gente.filter(o => !o.humano).sort((a, b) => dist(a, cam) - dist(b, cam))[0] : h, k = Math.max(0, 1 - Math.hypot(dist(alvo, cam), (alvo.y || 0) - cam.y) / (J.dom('ouvido') > 1 && alvo.humano ? 40 : 28)), q = Math.max(0, CALOR.findIndex(l => k < l[0])); c.firstElementChild.style.width = 8 + k * 92 + '%'; c.firstElementChild.style.background = CALOR[q][2]; c.lastElementChild.textContent = alvo.humano ? CALOR[q][1] : `${alvo.d.nome}: ${CALOR[q][1]}`;
      if (q !== calorAntes) { if (calorAntes >= 0) { som.nota(q > calorAntes ? 420 + q * 90 : 420, q > calorAntes ? 560 + q * 90 : 300, .12, .1, 'triangle'); if (!autor().humano && q >= 3) pista(q === 4 ? 'Tá pelando!' : 'Tá quente!', autor()); } calorAntes = q; } }
    const nb = $('nomeBot'), quem = etapa === 'bater' && !dono.humano ? dono : null, longe = etapa === 'procurar' && !cam.ponto && !autor().humano && J.dom('olho') > 1 && dist(eu, cam) < 13 && J.mundo.raio(eu.x, eu.y + 1.25, eu.z, cam.x, cam.y + .3, cam.z) >= 1; if (quem || longe) { const p = J.naTela(quem || cam, quem ? (quem.y || 0) + 1.7 : cam.y + .6); nb.hidden = false; nb.textContent = quem ? quem.d.nome : 'Camisa!'; nb.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; } else nb.hidden = true;
    const v = etapa === 'bater' && dono.humano ? J.turma.filter(viva) : []; [...$('nomes').children].forEach((b, k) => { const c = v[k]; if (!c) { b.hidden = true; return; } const p = J.naTela(c, (c.y || 0) + 1.6); b.hidden = false; b.textContent = p.fora ? '!' : c.d.nome; b.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`; }); $('olho').hidden = true;
  }
  /* o botão de ação neste jogo; "e" é um esconderijo por perto */
  const ponto = e => etapa === 'esconder' ? { txt: 'Esconder ' + e.nome, faz: () => escondeAqui(e) } : etapa === 'procurar' && !autor().humano ? { txt: e.alt > 1 ? 'Balançar' : 'Vasculhar', faz: () => { if (e.t > 0) return; e.t = .6; som.folha(); if (cam.ponto === e || (e.alt > 1 && cam.y > 2.8 && dist(cam, e) < 2.6)) acha(h); else fala(`Nada ${e.nome}`, ''); } } : null;
  function acao() { if (etapa === 'bater' && dono === h) return { txt: 'Camisada!', faz: golpe }; if (etapa === 'procurar' && !autor().humano && !cam.ponto && dist(eu, cam) < 1.7 && Math.abs(eu.y - cam.y) < 1.1 && J.mundo.raio(eu.x, eu.y + 1, eu.z, cam.x, cam.y + .3, cam.z) >= 1) return { txt: 'Pegar a camisa', faz: () => acha(h) }; return null; }
  const senao = () => etapa === 'esconder' && eu.chao ? { txt: 'Esconder aqui', faz: () => escondeAqui(null) } : null;
  function limpa() { pano.removeFromParent(); etapa = ''; for (const b of J.bonecos) b.golpe = 0; }
  return { partida, nova, contou, passo, espera, letreiros, ponto, acao, senao, golpe, limpa, recomeca: () => partida(escondedor), REGRAS, get etapa() { return etapa; }, get gente() { return gente; }, get camisa() { return cam; }, get pts() { return pts; }, get dono() { return dono; }, get rodada() { return rodada; }, get t() { return t; }, desenha() { for (const c of gente) if (c.hop > 0) c.b.g.position.y += Math.sin(c.hop / .4 * Math.PI) * .45; if (cam.no && !cam.ponto) pano.visible = true; } };
}

/* a camisa listrada */
function camisa() {
  const g = new THREE.Group(), m = c => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }), a = m('#e3122a'), b = m('#fff6e2'), p = (mt, x, y, w, al, r = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, al, .05), mt); q.position.set(x, y, 0); q.rotation.z = r; q.castShadow = true; g.add(q); };
  for (let i = 0; i < 6; i++) p(i % 2 ? b : a, 0, .27 - i * .11, .44, .11); p(a, -.3, .22, .24, .19, .5); p(a, .3, .22, .24, .19, -.5); p(b, 0, .33, .16, .04); return g;
}
