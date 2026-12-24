/* SOM: tudo feito na hora, sem arquivos. pan de -1 (esquerda) a 1 (direita). */
let ac, saida, ruido, mudo = false;
export const som = {
  liga() { if (ac) { ac.resume?.(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); saida = ac.createGain(); saida.gain.value = mudo ? 0 : .7; saida.connect(ac.destination); ruido = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { ac = null; } },
  mudo(v) { mudo = v; if (ac) saida.gain.value = v ? 0 : .7; },
  nota(f0, f1, dur, vol = .2, tipo = 'sine', pan = 0, em = 0) { if (!ac) return; const t = ac.currentTime + em, o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); p.pan.value = pan; o.connect(g).connect(p).connect(saida); o.start(t); o.stop(t + dur + .02); },
  chiado(freq, dur, vol, pan = 0, em = 0) { if (!ac) return; const t = ac.currentTime + em, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = ruido; f.type = 'bandpass'; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); p.pan.value = pan; s.connect(f).connect(g).connect(p).connect(saida); s.start(t, Math.random() * .7); s.stop(t + dur); },
  passo(vol, pan) { this.chiado(300 + Math.random() * 150, .08, vol, pan); },
  risada(vol, pan) { const b = 620 + Math.random() * 260; for (let i = 0; i < 4; i++) this.nota(b * (1.15 - i * .06), b * .85, .1, vol, 'triangle', pan, i * .12); },
  latido(vol, pan) { for (const e of [0, .22]) { this.nota(420, 170, .12, vol, 'sawtooth', pan, e); this.chiado(900, .1, vol, pan, e); } },
  pulo() { this.nota(240, 470, .16, .13, 'triangle'); },
  cai(f) { this.chiado(190, .14, .25 + f * .3, 0); this.nota(130, 60, .1, .1 + f * .25); },
  porta(abre, vol = .3, pan = 0) { this.nota(abre ? 180 : 260, abre ? 330 : 150, .22, vol * .35, 'sawtooth', pan); this.chiado(abre ? 700 : 260, .12, vol, pan, abre ? .05 : .2); },
  galinha(vol, pan) { for (let i = 0; i < 3; i++) this.nota(620 + i * 90, 480, .09, vol, 'square', pan, .1 + i * .13); },
  vento() { this.chiado(1500, .16, .18); this.nota(500, 190, .15, .05); },
  plaft(pan = 0) { this.chiado(2400, .09, .7, pan); this.chiado(700, .14, .5, pan, .02); this.nota(700, 1100, .12, .14, 'triangle', pan, .08); },
  folha(pan = 0) { for (let i = 0; i < 4; i++) this.chiado(2600 + i * 400, .09, .25, pan, i * .06); },
  conta(n) { this.nota(n === 1 ? 660 : 440, n === 1 ? 660 : 440, .14, .16, 'triangle'); },
  viu() { this.nota(520, 1040, .13, .2, 'square'); this.nota(1040, 1040, .16, .14, 'square', 0, .13); },
  bate() { this.nota(190, 80, .14, .5); this.nota(190, 80, .14, .5, 'sine', 0, .16); this.nota(240, 80, .2, .6, 'sine', 0, .32); [523, 659, 784].forEach((f, i) => this.nota(f, f, .2, .14, 'triangle', 0, .42 + i * .09)); },
  salvou() { [784, 587, 440].forEach((f, i) => this.nota(f, f * .97, .18, .16, 'triangle', 0, i * .13)); },
  ganhou() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.nota(f, f, .24, .17, 'triangle', 0, i * .14)); },
  mae() { this.nota(700, 880, .3, .16, 'triangle'); this.nota(880, 560, .6, .16, 'triangle', 0, .32); }
};
