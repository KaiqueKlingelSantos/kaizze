/**
 * Filtro de palavrões (pt-BR + alguns termos em inglês).
 * Normaliza acentos e trocas comuns (4→a, 3→e, 1→i, 0→o, @→a, $→s)
 * e compara por palavra inteira, para não pegar "cuidado" ou "computador".
 */
const WORDS = [
  'porra', 'caralho', 'merda', 'puta', 'puto', 'putaria', 'viado', 'buceta', 'boceta', 'cuzao', 'arrombado', 'arrombada',
  'fdp', 'vagabunda', 'vagabundo', 'piranha', 'otario', 'otaria', 'babaca', 'desgracado', 'desgracada', 'foder', 'fodase',
  'foda', 'fodido', 'fodida', 'cacete', 'xoxota', 'retardado', 'retardada', 'corno', 'prostituta', 'vadia', 'escroto',
  'escrota', 'bosta', 'cu', 'pqp', 'vsf', 'tnc', 'krl', 'fuck', 'shit', 'bitch', 'asshole',
];
/** Termos ofensivos cuja grafia não listamos por extenso. */
const PATTERNS = [/\bn[i1]gg?[ae4]r?s?\b/, /\bpau no cu\b/, /\bfilh[oa] da puta\b/];

const LEET: Record<string, string> = { '4': 'a', '@': 'a', '3': 'e', '1': 'i', '!': 'i', '0': 'o', '$': 's', '5': 's', '7': 't' };

function normalizeChar(ch: string): string {
  const base = ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  return LEET[base] ?? base;
}

const WORD_RE = new RegExp(`\\b(${WORDS.join('|')})\\b`, 'g');

/** Texto normalizado com o mesmo comprimento do original (índices batem). */
function normalize(text: string): string {
  return [...text].map((c) => (normalizeChar(c).length === 1 ? normalizeChar(c) : c)).join('');
}

export function containsProfanity(text: string): boolean {
  const n = normalize(text);
  WORD_RE.lastIndex = 0;
  return WORD_RE.test(n) || PATTERNS.some((p) => p.test(n));
}

/** Troca os trechos ofensivos por asteriscos, mantendo o resto do texto. */
export function censor(text: string): string {
  const chars = [...text];
  const n = chars.map((c) => (normalizeChar(c).length === 1 ? normalizeChar(c) : c)).join('');
  if (n.length !== chars.length) return text;
  const mask = new Array<boolean>(chars.length).fill(false);
  const hit = (re: RegExp) => {
    const g = new RegExp(re.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = g.exec(n))) {
      for (let i = m.index; i < m.index + m[0].length; i++) if (chars[i] !== ' ') mask[i] = true;
      if (m[0].length === 0) g.lastIndex++;
    }
  };
  hit(WORD_RE);
  PATTERNS.forEach(hit);
  return chars.map((c, i) => (mask[i] ? '*' : c)).join('');
}
