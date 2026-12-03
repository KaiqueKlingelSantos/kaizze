/** Exemplos de jogada para a faixa "Pergunta da vez" da página inicial. */
export interface TurnQuestion {
  from: string;
  to: string;
  question: string;
  answer: string;
}

export const TURN_QUESTIONS: readonly TurnQuestion[] = [
  { from: 'Ana', to: 'Elis', question: 'Você viria aqui de chinelo?', answer: 'Só se estivesse muito calor.' },
  { from: 'Bruno', to: 'Carla', question: 'O que você ouve aqui o tempo todo?', answer: 'Gente pedindo silêncio.' },
  { from: 'Davi', to: 'Ana', question: 'Precisa de ingresso para entrar?', answer: 'Depende do dia.' },
  { from: 'Elis', to: 'Bruno', question: 'Quanto tempo as pessoas ficam aqui?', answer: 'O mínimo possível, se der.' },
  { from: 'Carla', to: 'Davi', question: 'Você traria uma criança?', answer: 'Traria, ela ia adorar.' },
];

/** Índice da próxima (ou anterior) pergunta, em círculo. */
export function nextQuestion(index: number, step: 1 | -1): number {
  const n = TURN_QUESTIONS.length;
  return (index + step + n) % n;
}
