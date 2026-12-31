import { afterEach, expect, it, vi } from 'vitest';
import { bdjobs, cvGuy } from './bangladesh-jobs';
import { searchRemote } from './remote-jobs';

const listing = { title: 'Front-End Developer', companyName: 'Example', applicationLink: 'https://himalayas.app/jobs/example',
  pubDate: 1700000000, expiryDate: 2200000000 };
const rss = (region: string) => `<rss><channel><item><title>Studio: Backend Internship</title>
  <pubDate>Mon, 28 Dec 2026 12:40:32 +0000</pubDate><region>${region}</region>
  <link>https://weworkremotely.com/remote-jobs/example</link></item></channel></rss>`;
afterEach(() => vi.unstubAllGlobals());

it('does no network work when paused', async () => {
  const fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  expect(await searchRemote([])).toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
});

it('merges worldwide roles with BD results and filters expired, senior, unrelated, duplicate and unsafe entries', async () => {
  const fetcher = vi.fn(async (url: string) => url.includes('thecvguy.net') ? Response.json([]) :
    url.includes('bdjobs.com') ? new Response(bdPage) : url.endsWith('.rss') ? new Response(rss('Anywhere in the World')) :
    Response.json({ jobs: [listing, listing, { ...listing, title: 'Frontend Lead' },
      { ...listing, title: 'Frontend Engineer', expiryDate: 1 },
      { ...listing, title: 'Frontend Intern', applicationLink: 'https://himalayas.app.fake.example/' },
      { ...listing, title: 'Internal Auditor' }, { ...listing, title: 'Frontend Dev', seniority: ['Senior'] }] }));
  vi.stubGlobal('fetch', fetcher);
  const report = await searchRemote(['frontend', 'intern', 'remote work']);
  expect(report?.jobs.map((job) => job.title)).toEqual(['Backend Internship', 'Front-End Developer']);
  expect(report?.incomplete).toEqual([]);
  expect(fetcher).toHaveBeenCalledTimes(5);
  expect(fetcher.mock.calls[3][0]).toContain('country=BD&sort=recent&q=frontend');
});

it('reports partial outages and skips restricted regions', async () => {
  vi.stubGlobal('fetch', async (url: string) => url.endsWith('.rss') ? new Response(rss('USA')) : new Response('', { status: 429 }));
  expect(await searchRemote(['backend'])).toMatchObject({ jobs: [], incomplete: ['Bdjobs', 'The CV Guy', 'Himalayas'] });
});

it('keeps a total outage distinct from zero matches', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  await expect(searchRemote(['intern'])).rejects.toMatchObject({ code: 'INTERNAL' });
});

const bdPage = '<script id="ng-state">' + JSON.stringify({ jobSearchCache: { page: { data: [
  { Jobid: '123', jobTitle: 'QA Engineer', companyName: 'Example', deadlineDB: '2027-01-04T00:00:00Z', publishDate: '2026-12-27T10:00:00Z' },
] } } }) + '</script>';

it('uses the Bdjobs application page and the end of the deadline day in Dhaka', () => {
  const [job] = bdjobs(bdPage);
  expect(job.link).toBe('https://bdjobs.com/h/details/123');
  expect(job.apply).toBe(job.link);
  expect(job.expires).toBe(Date.parse('2027-01-04T17:59:59.999Z'));
  expect(() => bdjobs('<html></html>')).toThrow();
});

it('keeps the original post, extracts the official link, and does not invent missing dates', () => {
  const post = { title: { rendered: 'Example Job Circular 2026 | QA Engineer' }, link: 'https://thecvguy.net/example/',
    date_gmt: '2026-12-21T10:00:00', content: { rendered: 'Deadline: 4 January 2027 Official link: <a href="https://example.com/jobs">Apply Now</a>' } };
  const [job] = cvGuy([post], () => true);
  expect(job).toMatchObject({ company: 'Example', title: 'QA Engineer', apply: 'https://example.com/jobs', link: post.link,
    expires: Date.parse('2027-01-04T17:59:59.999Z') });
  expect(cvGuy([{ ...post, content: { rendered: 'Deadline not stated' } }], () => true)[0].expires).toBeNull();
});

it('retains unexpired local matches during a partial outage and drops expired ones', async () => {
  vi.stubGlobal('fetch', async (url: string) => url.endsWith('.rss') ? new Response(rss('USA')) : new Response('', { status: 503 }));
  const post = { source: 'The CV Guy' as const, title: 'Software Engineer', company: 'Example',
    link: 'https://thecvguy.net/job/', published: 1700000000000, expires: 2200000000000 };
  const report = await searchRemote(['software engineer'], [post, { ...post, company: 'Closed', expires: 1 }]);
  expect(report?.jobs).toEqual([post]);
  expect(report?.incomplete).toContain('The CV Guy');
});

it('filters the scheduled CV feed by current keywords when direct access fails', async () => {
  vi.stubGlobal('fetch', async (url: string) => url.endsWith('.rss') ? new Response(rss('USA')) : new Response('', { status: 503 }));
  const post = { source: 'The CV Guy' as const, title: 'QA Intern', company: 'Example',
    link: 'https://thecvguy.net/job/', published: 1700000000000, expires: null };
  const snapshot = { checked: Date.now(), listings: [post, { ...post, title: 'Artist' }] };
  const report = await searchRemote(['QA'], [], snapshot);
  expect(report?.jobs).toEqual([post]);
  expect(report?.cvChecked).toBe(snapshot.checked);
  expect(report?.incomplete).not.toContain('The CV Guy');
});

it('uses browser results first and limits repeat remote companies', async () => {
  const feed = vi.fn(async (url: string) => url.includes('himalayas') ?
    Response.json({ jobs: [1, 2, 3].map((n) => ({ ...listing, title: 'Backend Developer ' + n })) }) : new Response('', { status: 503 }));
  vi.stubGlobal('fetch', feed);
  const local = { source: 'The CV Guy' as const, title: 'Backend Intern', company: 'Local',
    link: 'https://thecvguy.net/job/', published: 1700000000000, expires: null };
  const result = await searchRemote(['Backend'], [], undefined, [local, { ...local, title: 'HR Intern' }]);
  expect(result?.jobs.map((job) => job.title)).toEqual(['Backend Intern', 'Backend Developer 1', 'Backend Developer 2']);
  expect(feed.mock.calls.some(([url]) => url.includes('thecvguy.net'))).toBe(false);
});
