export function linkedInSearch(terms: string[]) {
  if (!terms.length) return null;
  const url = new URL('https://www.linkedin.com/jobs/search/');
  url.searchParams.set('keywords', terms.map((term) => `"${term}"`).join(' OR '));
  url.searchParams.set('location', 'Bangladesh');
  return url.toString();
}
