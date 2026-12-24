/* Mapa aberto: menos parede, mais mato. A explicação do formato está em rua-27.js. */
export default {
  id: 'sitio', nome: 'Sítio do Netto',
  frase: 'Terreiro aberto, milharal alto e um poço no caminho. Dá para ver longe e ser visto também.',
  tamanho: [58, 46], fundo: 'mato', corChao: '#86a552',
  pique: { tipo: 'mourao', x: 0, z: 2 },
  cachorro: [-4.5, -3.4],
  ceu: {
    inicio: { alto: '#5fb2e6', baixo: '#fff0b8', sol: '#fff0c8', forca: 2.6, ambiente: 1.35 },
    fim:    { alto: '#33296a', baixo: '#ff9a5c', sol: '#ff9258', forca: 1.0, ambiente: 0.95 }
  },
  chao: [
    ['terra', 0, 1, 24, 15], ['terra', 0, 15, 5, 18], ['terra', -17, 1, 14, 4], ['terra', 17, -2, 14, 4],
    ['roca', -18, 13.5, 17, 13], ['agua', 20, 13, 11, 8], ['amarelinha', 5, 4.4, 5.6, 1.6]
  ],
  pecas: [
    ['casa', 0, -9.5, 0, { w: 13, d: 8, cor: '#f6efe0', faixa: '#2f78b7', telhado: true, varanda: true }],
    ['forno', 9.4, -8, -20, {}], ['poco', 8, 1.6, 0, {}], ['carroca', -9, 5, 25, {}],
    ['mangueira', -13, -8, 0, {}], ['mangueira', 14.5, -15, 0, {}], ['mangueira', 11, 8, 0, {}],
    ['goiabeira', -7.6, -17, 0, {}], ['goiabeira', 24, -5, 0, {}], ['goiabeira', -25, -17, 0, {}],
    ['milharal', -18, 9, 0, { w: 15 }], ['milharal', -18, 12.4, 0, { w: 15 }],
    ['milharal', -18, 15.8, 0, { w: 15 }], ['milharal', -18, 19, 0, { w: 15 }],
    ['galinheiro', 20, -12, 0, {}], ['varal', 5, -18, 0, {}], ['varal', -2, -19.4, 10, {}],
    ['caixaDagua', 8.8, -13, 0, {}], ['feno', -20, -3.4, 0, {}], ['feno', -22.6, -4.6, 70, {}],
    ['feno', 5.4, 18, 15, {}], ['feno', 22, 2.2, 0, {}], ['cerca', -16, 4.4, 0, { w: 10 }],
    ['cerca', 13, 18.5, 90, { w: 6 }], ['cerca', 17, 1.4, 0, { w: 7 }],
    ['moita', -4.6, 13, 0, {}], ['moita', 4.8, 12, 0, {}], ['moita', 13.4, 12.6, 0, {}], ['moita', 26, 19, 0, {}],
    ['moita', -26, 2, 0, {}], ['moita', -18, -19, 0, {}], ['moita', 25.6, -19, 0, {}], ['moita', 19.6, 19.6, 0, {}],
    ['tambor', -3, -14.4, 0, {}], ['caixotes', -8.4, -13, 10, {}], ['fusca', -20, -11, 100, { cor: '#dfe6d8' }],
    ['banco', 2.6, -3.6, 0, {}], ['manilha', 26, 7, 80, {}]
  ]
};
