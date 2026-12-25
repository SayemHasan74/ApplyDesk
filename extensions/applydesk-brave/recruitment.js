export function webLink(value) {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' && !url.username && !url.password && url.href.length <= 2048 ? url.href : '';
  } catch { return ''; }
}

export function applicationLink(text) {
  const all = [...text.matchAll(/https:\/\/[^\s<>]+/gi)]
    .map(match => ({ url: webLink(match[0].replace(/[.,;!)]+$/, '')),
      before: text.slice(Math.max(0, match.index - 100), match.index) }));
  const named = all.filter(link => /\b(?:apply(?:\s+(?:now|here|online))?|application(?:\s+(?:url|link|form))?|register(?:\s+here)?)\s*[:–—\-👉🔗]*\s*$/iu.test(link.before));
  const links = [...new Set((named.length ? named : all).map(link => link.url).filter(Boolean))];
  return links.length === 1 ? links[0] : '';
}

export function recruitment(text) {
  const opening = text.match(/\bapplications?\s+(?:are|is)\s+(?:now\s+)?open\s+for\s+([^\n.!?]+?)[’']s\s+([^\n.!?]+?)(?=,?\s+Batch\b|[.!?\n]|$)/i);
  if (opening) return { company: opening[1].trim(), role: opening[2].trim() };
  const matches = [...text.matchAll(/(?:^|[.!?\n]\s*|Dear freshers,\s*)([\p{L}\p{N}][\p{L}\p{N}& .'-]{0,119}?)\s+is\s+(?:recruiting|hiring)\s+(?:for\s+)?(?:its |the |an? )?([^.!?\n]+?)(?=[.!?\n]|$)/giu)];
  if (matches.length !== 1) return null;
  const company = matches[0][1].trim();
  const role = matches[0][2].split(/\s+(?=(?:requirements|qualifications|responsibilities|location|deadline|apply now)\s*:|[•✅📅])/i)[0].trim();
  if (/^(?:now|we|who|everyone|someone)$/i.test(company) || /^(?:now|today|talent|candidates|professionals)$/i.test(role)) return null;
  return { company, role };
}
