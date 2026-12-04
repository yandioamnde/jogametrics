/* Tidy the lead of a Wikipedia article for a profile page: drop pronunciation guides
   and keep whole paragraphs up to about `max` characters. */
export function noSoundGuide(text) {
  return String(text || '')
    .replace(/\[[^\][]*\]/g, '') // phonetic spellings come in square brackets
    .replace(/\(([^()]*)\)/g, (all, inner) => {
      const keep = inner.split(';').map(x => x.trim().replace(/(^|,\s*)pronounced$/i, '')).filter(x => x && !/[:,]$/.test(x) && !/^[,\s]*$/.test(x));
      return keep.length ? '(' + keep.join('; ') + ')' : '';
    })
    .replace(/ {2,}/g, ' ')
    .replace(/ ([,.;])/g, '$1');
}

export function lead(text, max = 1500) {
  const paragraphs = noSoundGuide(text).split('\n').map(x => x.trim()).filter(Boolean);
  const out = [];
  let size = 0;
  for (const p of paragraphs) {
    if (size + p.length > max) {
      const part = p.slice(0, max - size), end = part.lastIndexOf('. ');
      if (end > 150) out.push(part.slice(0, end + 1));
      else if (!out.length) out.push(part.replace(/\s\S*$/, '') + '…');
      break;
    }
    out.push(p);
    size += p.length;
  }
  return out.join('\n');
}
