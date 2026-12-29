import { afterEach, expect, it, vi } from 'vitest';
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
  const fetcher = vi.fn(async (url: string) => url.endsWith('.rss') ? new Response(rss('Anywhere in the World')) :
    Response.json({ jobs: [listing, listing, { ...listing, title: 'Frontend Lead' },
      { ...listing, title: 'Frontend Engineer', expiryDate: 1 },
      { ...listing, title: 'Frontend Intern', applicationLink: 'https://himalayas.app.fake.example/' },
      { ...listing, title: 'Internal Auditor' }, { ...listing, title: 'Frontend Dev', seniority: ['Senior'] }] }));
  vi.stubGlobal('fetch', fetcher);
  const report = await searchRemote(['frontend', 'intern', 'remote work']);
  expect(report?.jobs.map((job) => job.title)).toEqual(['Backend Internship', 'Front-End Developer']);
  expect(report?.incomplete).toEqual([]);
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(fetcher.mock.calls[1][0]).toContain('country=BD&sort=recent&q=frontend');
});

it('reports partial outages and skips restricted regions', async () => {
  vi.stubGlobal('fetch', async (url: string) => url.endsWith('.rss') ? new Response(rss('USA')) : new Response('', { status: 429 }));
  expect(await searchRemote(['backend'])).toMatchObject({ jobs: [], incomplete: ['Himalayas'] });
});

it('keeps a total outage distinct from zero matches', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  await expect(searchRemote(['intern'])).rejects.toMatchObject({ code: 'INTERNAL' });
});
