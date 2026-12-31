export function linkedInSearch(terms: string[]) {
  if (!terms.length) return null;
  const url = new URL('https://www.linkedin.com/jobs/search/');
  const keywords = terms.map((term) => {
    switch (term.toLowerCase()) {
      case 'intern': return '"IT intern" OR "software intern"';
      case 'engineering': return '"software engineer"';
      case 'content': return '"technical content"';
      case 'it': return '"information technology"';
      default: return '"' + term + '"';
    }
  });
  url.searchParams.set('keywords', '(' + keywords.join(' OR ') + ') NOT HR NOT "human resources"');
  url.searchParams.set('f_E', '1,2');
  url.searchParams.set('sortBy', 'DD');
  url.searchParams.set('location', 'Bangladesh');
  return url.toString();
}

export function normalize(text: string) {
  return text.toLowerCase().replace(/\b(front|back)[- ]end\b/g, '$1end')
    .replace(/\bfull[- ]stack\b/g, 'fullstack').replace(/\binternships?\b/g, 'intern')
    .replace(/[^\p{L}\p{N}+#.]+/gu, ' ').trim();
}

export function matches(title: string, terms: string[]) {
  const role = normalize(title);
  if (/\b(senior|sr|lead|principal|staff|director|manager|head)\b/.test(role)) return false;
  if (/\b(hr|human resources|recruitment|talent acquisition|ai task creation)\b/.test(role)) return false;
  if (/\b(network management intern|mechanical|civil|textile|garments)\b/.test(role)) return false;
  const tech = /\b(it|software|frontend|backend|fullstack|developer|programmer|qa|sqa|devops|cloud|cybersecurity|network|data science|data analyst|ai|ml|web|technical content|technical support|technology|information technology|cyber security|computer science|ict)\b/.test(role);
  if (/\b(intern|content)\b/.test(role) && !tech) return false;
  return !terms.length || terms.some((term) => {
    const key = normalize(term);
    if (key === 'it') return /\b(it|ict|information technology|qa tester|sqa|cybersecurity|devops)\b/.test(role);
    if (key === 'engineering') return tech && /\b(engineer|engineering)\b/.test(role);
    if (key === 'software engineer') return /\bsoftware (engineer|engineering|developer)\b/.test(role);
    return !!key && (' ' + role + ' ').includes(' ' + key + ' ');
  });
}

export function newMatchLinks(previous: { link: string }[], current: { link: string }[]) {
  const seen = new Set(previous.map((job) => job.link));
  return new Set(current.map((job) => job.link).filter((link) => !seen.has(link)));
}
