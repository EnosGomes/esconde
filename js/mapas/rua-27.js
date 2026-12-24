/* COMO LER UM MAPA
   As medidas são em metros. O centro é 0,0. x vai para a direita, z vem para baixo.
   pecas: [nome, x, z, giro em graus, opções]. Os nomes existem em ../pecas.js.
   Cada peça já traz os próprios esconderijos.
   chao:  [tipo, x, z, largura, fundo] pintados em ordem, um por cima do outro.
   ceu:   cores no começo e no fim da partida (a noite vai caindo). */
export default {
  id: 'rua', nome: 'Rua 27',
  frase: 'Casas coladas, becos estreitos e quintais cheios de lençol no varal.',
  tamanho: [56, 42], fundo: 'cidade', corChao: '#b98a5c',
  pique: { tipo: 'poste', x: 0, z: -4.9 },
  cachorro: [6, 5.2],
  ceu: {
    inicio: { alto: '#4f9bd6', baixo: '#ffd08a', sol: '#ffd9a0', forca: 2.5, ambiente: 1.25 },
    fim:    { alto: '#1d2358', baixo: '#e0605a', sol: '#ff7a58', forca: 0.9, ambiente: 0.95 }
  },
  chao: [
    ['grama', -20, 16.5, 14, 8], ['grama', 8, 17, 18, 7], ['grama', 18, -16.5, 16, 8], ['grama', -14, -17, 12, 7],
    ['calcada', 0, 5.2, 56, 2.4], ['calcada', 0, -5.2, 56, 2.4],
    ['rua', 0, 0, 56, 8],
    ['amarelinha', -9, 0.4, 5.6, 1.6], ['gol', 13, 0, 5, 5]
  ],
  pecas: [
    // lado de baixo da rua (frente virada para a rua)
    ['casa', -22.5, 10, 180, { w: 8, d: 6.6, cor: '#3f9fb5', faixa: '#f4e3c1' }],
    ['casa', -12, 10, 180, { w: 8, d: 6.6, cor: '#f0b63c', faixa: '#c4452f', telhado: true }],
    ['casa', -1, 10, 180, { w: 9, d: 6.6, cor: '#e8788a', faixa: '#fff1da' }],
    ['venda', 10, 10, 180, { w: 8, d: 6.6 }],
    ['casa', 21.5, 10, 180, { w: 9, d: 6.6, cor: '#8fbf6a', faixa: '#fff1da', telhado: true }],
    // lado de cima
    ['casa', -21.5, -10, 0, { w: 9, d: 6.6, cor: '#e06a3a', faixa: '#fff1da', telhado: true }],
    ['casa', -10, -10, 0, { w: 8, d: 6.6, cor: '#f3ead6', faixa: '#2f6fae' }],
    ['casa', 9, -10, 0, { w: 8, d: 6.6, cor: '#7d8fd0', faixa: '#ffe08a' }],
    ['casa', 20.5, -10, 0, { w: 9, d: 6.6, cor: '#f2a28a', faixa: '#7a3b4e', telhado: true }],
    // terreno da mangueira, no meio
    ['mangueira', -1, -13, 0, {}], ['monteAreia', 2.6, -9.6, 0, {}], ['tijolos', -3.4, -9, 90, {}],
    // rua
    ['fusca', -15, 2.7, 0, { cor: '#4aa3df' }], ['kombi', 17, -2.6, 0, { cor: '#d9553f' }],
    ['fusca', 24, 2.8, 180, { cor: '#f2c230' }], ['carrinho', -4.5, 3.2, 20, {}],
    ['orelhao', -16.2, -5.4, 0, {}], ['orelhao', 15, 5.4, 180, {}], ['banco', -6.2, 5.6, 0, {}],
    ['caixotes', 13.2, 6, 0, {}], ['tambor', 5.2, -5.8, 0, {}], ['tambor', -26, 5.4, 0, {}],
    ['postinho', -22, 4.6, 0, {}], ['postinho', 22, 4.6, 0, {}], ['postinho', -22, -4.6, 0, {}],
    ['bandeirinhas', -8, 0, 0, { vao: 12 }], ['bandeirinhas', 9, 0, 0, { vao: 12 }],
    // quintais de baixo
    ['varal', -20, 16, 8, {}], ['varal', -9, 17, 90, {}], ['varal', 4, 16.5, -6, {}],
    ['caixaDagua', -25.4, 17.6, 0, {}], ['moita', -15, 18.6, 0, {}], ['moita', -3.4, 18.4, 0, {}],
    ['goiabeira', 10.5, 17.4, 0, {}], ['galinheiro', 17.5, 17.6, 0, {}], ['moita', 24.6, 15.6, 0, {}],
    ['muro', -15, 15.4, 90, { w: 4, cor: '#d8b48a' }], ['muro', 13.8, 16.2, 90, { w: 4.5, cor: '#cfa07a' }],
    ['caixotes', 21.6, 18.4, 30, {}],
    // degraus para alcançar os telhados
    ['tambor', -24.6, 14, 0, {}], ['tijolos', -1.6, 14, 0, {}], ['tijolos', 21, 14, 0, {}],
    ['tambor', 18, -13.9, 0, {}], ['caixotes', -22.6, -14, 0, {}],
    // quintais de cima
    ['varal', -20, -16.4, 0, {}], ['caixaDagua', -13, -17.6, 0, {}], ['moita', -25.6, -18.4, 0, {}],
    ['muro', -7, -16.6, 90, { w: 5, cor: '#cf9a86' }], ['manilha', 6.6, -16.8, 20, {}],
    ['muro', 11.6, -16.4, 90, { w: 5, cor: '#b9c0a4' }], ['goiabeira', 16.4, -17, 0, {}],
    ['varal', 21.5, -16, 90, {}], ['moita', 25.8, -18, 0, {}], ['tijolos', 13.6, -18.6, 0, {}]
  ]
};
