export type Chunk = { text: string; from: number; to: number };
// break at punctuation, max `maxWords` per chunk, time split by word count
export const chunkSentence = (text: string, from: number, to: number, maxWords = 4): Chunk[] => {
  const words = text.trim().split(/\s+/);
  const groups: string[][] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.length >= maxWords || /[,.;:!?]$/.test(w)) { groups.push(cur); cur = []; }
  }
  if (cur.length) groups.push(cur);
  const per = (to - from) / words.length;
  let c = 0;
  return groups.map((g) => {
    const ch = { text: g.join(' '), from: from + c * per, to: from + (c + g.length) * per };
    c += g.length;
    return ch;
  });
};
