import { expect, it } from 'vitest';
import { jobFromMatch, isTracked } from './discovery';
import { jobActionSchema } from './actions';

const match = { source: 'The CV Guy' as const, title: 'QA Intern', company: 'Example',
  link: 'https://thecvguy.net/jobs/qa', apply: 'https://example.org/apply',
  published: Date.parse('2026-12-29T19:00:00Z'), expires: Date.parse('2027-01-04T17:59:59Z') };

it('creates an unapplied saved job with both URLs and dates in Dhaka', () => {
  const input = jobFromMatch(match);
  expect(jobActionSchema.parse({ kind: 'create', input })).toMatchObject({
    input: { role: match.title, company: match.company, status: 'saved', appliedAt: null, jobType: 'internship',
    applyUrl: match.apply, sourceUrls: [match.link], deadline: '2027-01-04', openDate: '2026-12-30' },
  });
});

it('keeps listing expiry separate and uses the posting when it hosts applications', () => {
  const job = jobFromMatch({ ...match, source: 'Himalayas', apply: undefined });
  expect(job).toMatchObject({ workMode: 'remote', deadline: null, deadlineNote: 'Listing expires 2027-01-04', applyUrl: match.link });
  expect(jobFromMatch({ ...match, expires: null }).deadline).toBeNull();
});

it('identifies tracked jobs by source link or normalized company and role', () => {
  const saved = jobFromMatch(match);
  expect(isTracked({ ...match, title: 'Updated' }, [saved])).toBe(true);
  expect(isTracked({ ...match, company: 'EXAMPLE', link: 'https://example.org/job' }, [saved])).toBe(true);
  expect(isTracked({ ...match, company: 'Other', link: 'https://example.org/job' }, [saved])).toBe(false);
});
