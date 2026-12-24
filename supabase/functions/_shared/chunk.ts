export const CHUNK_CHARS = 1200;

/** Break one long piece at spaces or line breaks, so no piece is longer than CHUNK_CHARS. */
function hardSplit(piece: string): string[] {
  const out: string[] = [];
  let rest = piece;
  while (rest.length > CHUNK_CHARS) {
    const space = rest.slice(0, CHUNK_CHARS + 1).search(/\s\S*$/);
    const end = space > 0 ? space : CHUNK_CHARS;
    out.push(rest.slice(0, end));
    rest = rest.slice(end).trimStart();
  }
  if (rest) out.push(rest);
  return out;
}

/**
 * Split prose into ~CHUNK_CHARS pieces on paragraph and sentence boundaries.
 * A sentence ends only where a space follows the period, so "$340.50" and
 * "name@school.edu" stay whole.
 */
export function chunkText(text: string): string[] {
  const paragraphs = text.replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const chunks: string[] = [];
  let current = "";
  for (const para of paragraphs) {
    const pieces = para.length > CHUNK_CHARS
      ? para.split(/(?<=[.!?])\s+/).flatMap(hardSplit)
      : [para];
    pieces.forEach((piece, i) => {
      const separator = i === 0 ? "\n\n" : " ";
      if (current && current.length + separator.length + piece.length > CHUNK_CHARS) {
        chunks.push(current);
        current = "";
      }
      current += (current ? separator : "") + piece;
    });
  }
  if (current) chunks.push(current);
  return chunks;
}
