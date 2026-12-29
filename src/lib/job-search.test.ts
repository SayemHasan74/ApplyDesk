import { expect, it } from 'vitest';
import { linkedInSearch } from './job-search';
import { settingsPatchSchema } from './validators/settings';

it('uses only the current terms and stops when the last one is removed', () => {
  const terms = ['Intern', 'Front end', 'C++'];
  expect(new URL(linkedInSearch(terms)!).searchParams.get('keywords')).toBe('"Intern" OR "Front end" OR "C++"');
  terms.shift();
  const next = new URL(linkedInSearch(terms)!);
  expect(next.searchParams.get('keywords')).toBe('"Front end" OR "C++"');
  expect(next.searchParams.get('location')).toBe('Bangladesh');
  expect(linkedInSearch([])).toBeNull();
});

it('normalizes spacing without splitting phrases or losing punctuation', () => {
  expect(settingsPatchSchema.parse({ jobKeywords: [' Front   end ', 'Node.js'] }))
    .toEqual({ jobKeywords: ['Front end', 'Node.js'] });
});

it.each([[' '], ['Intern', ' intern '], ['" OR "'], ['a'.repeat(61)], Array.from({ length: 21 }, (_, i) => String(i))])
  ('rejects invalid keyword lists beginning with %s', (...jobKeywords) => {
    expect(settingsPatchSchema.safeParse({ jobKeywords }).success).toBe(false);
  });
