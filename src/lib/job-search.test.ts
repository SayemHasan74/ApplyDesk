import { expect, it } from 'vitest';
import { linkedInSearch, matches, newMatchLinks } from './job-search';
import { settingsPatchSchema } from './validators/settings';

it('uses only the current terms and stops when the last one is removed', () => {
  const terms = ['Intern', 'Front end', 'C++'];
  expect(new URL(linkedInSearch(terms)!).searchParams.get('keywords')).toBe('("IT intern" OR "software intern" OR "Front end" OR "C++") NOT HR NOT "human resources"');
  terms.shift();
  const next = new URL(linkedInSearch(terms)!);
  expect(next.searchParams.get('keywords')).toBe('("Front end" OR "C++") NOT HR NOT "human resources"');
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

it('keeps tech roles and rejects HR, unrelated internships and AI task listings', () => {
  const terms = ['Backend', 'Engineering', 'Intern', 'IT', 'Content'];
  for (const title of ['Back-end Developer', 'Software Engineer', 'Intern - IT', 'Technical Content Writer', 'QA Intern']) {
    expect(matches(title, terms)).toBe(true);
  }
  for (const title of ['HR Intern', 'IT Recruitment Intern', 'Civil Engineering', 'Content Marketing', 'Intern, Corporate Affairs', 'Software Engineer (AI Task Creation)']) {
    expect(matches(title, terms)).toBe(false);
  }
});

it('counts only new posts across refreshes, ignoring reordered or repeated listings', () => {
  const a = { link: 'https://example.org/a' };
  const b = { link: 'https://example.org/b' };
  expect(newMatchLinks([a, b], [b, a]).size).toBe(0);
  expect([...newMatchLinks([a], [a, b, b])]).toEqual([b.link]);
  expect(newMatchLinks([a], []).size).toBe(0);
});
