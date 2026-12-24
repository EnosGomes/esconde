/* FRASES DO FINAL. Para colocar mais, escreva uma linha nova entre aspas, com vírgula no fim.
   O jogo sorteia sem repetir: só volta a usar uma frase depois de passar por todas da lista. */
export const FRASES = {
  /* o tempo acabou */
  tempo: [
    'Tela quente começou, hora de ir para casa.',
    'Escureceu, e a mãe chamou: já pra casa!',
    'O poste acendeu. Acabou a brincadeira por hoje.',
    'A janta está na mesa e está esfriando!',
    'Já pro banho! Olha a cor desse pé.',
    'Amanhã tem aula, todo mundo pra dentro.',
    'O dono da rua chegou e precisa estacionar o carro.',
    'Seu pai já está no portão. Melhor correr.',
    'Começou a chover, e tem roupa no varal!'
  ],
  /* pegou os 5 */
  todas: [
    'Não sobrou ninguém para contar a história.',
    'Agora outra pessoa conta, porque assim não dá.',
    'Tem certeza de que você não espiou?',
    'A turma pediu revanche.'
  ],
  /* pegou 3 ou 4 */
  boa: [
    'A turma já quer outra rodada.',
    'Quem escapou vai se gabar a semana toda.',
    'Faltou pouco para fechar a conta.'
  ],
  /* pegou 1 ou 2 */
  poucas: [
    'Você contou até 10 ou até 100?',
    'Eles passaram correndo do seu lado.',
    'Olhou em cima da árvore?'
  ],
  /* --- fim da partida de Chicote Queimado --- */
  chicoteGanhou: [
    'A camisa agora é sua. Pode lavar.',
    'Ninguém corre mais que você nessa rua.',
    'A turma vai lembrar dessa camisa.'
  ],
  chicotePerdeu: [
    'Amanhã tem revanche.',
    'Da próxima vez, corra antes de olhar para trás.',
    'E ainda vai ter que explicar a camisa suja em casa.'
  ],
  /* --- quando você se esconde --- */
  salvou: [
    'Quem procurava ainda está olhando atrás do muro.',
    'Bateu, tá batido!',
    'Correu tanto que perdeu o chinelo.'
  ],
  salvouTodos: [
    'A turma carregou você nos ombros.',
    'Salve todos! Essa vai virar história.',
    'Por essa ninguém esperava.'
  ],
  achado: [
    'Dava para ver o seu pé.',
    'Da próxima vez, segure a risada.',
    'Esse esconderijo todo mundo conhece.'
  ],
  sumiu: [
    'Pode sair, já é hora da janta!',
    'Procuraram até na geladeira.',
    'Tela quente começou, hora de ir para casa.'
  ],
  /* não pegou ninguém */
  nenhuma: [
    'Eles ainda estão rindo de você.',
    'Combinado: você conta de novo.',
    'Nem o cachorro acreditou.'
  ]
};
const sacos = {};
export function sorteia(lista) {
  if (!sacos[lista]?.length) sacos[lista] = FRASES[lista].map(f => [Math.random(), f]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
  return sacos[lista].pop();
}
