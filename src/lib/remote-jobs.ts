import { listingPay, salaryRange, statedDeadline } from './jobs/listing-details';
import { bdjobs, cvGuy } from './bangladesh-jobs';
import { load } from 'cheerio';
import { z } from 'zod';
import { remoteJob, remoteReport, type RemoteJob, type CvSnapshot } from './validators/remote-jobs';
import { AppError } from './errors';

import { matches, normalize } from './job-search';

async function read(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, cache: 'no-store', redirect: 'error' });
  if (!response.ok) throw new Error('Feed unavailable');
  return response;
}

async function weWork(signal: AbortSignal) {
  const response = await read('https://weworkremotely.com/remote-jobs.rss', signal);
  const $ = load(await response.text(), { xml: true });
  if (!$('rss channel').length) throw new Error('Invalid feed');
  const jobs: RemoteJob[] = [];
  for (const item of $('item').toArray()) {
    const field = (name: string) => $(item).find(name).text().trim();
    if (!/anywhere in the world|worldwide|bangladesh/i.test(field('region') + ' ' + field('country'))) continue;
    const description = load(field('description')).text();
    const [company, ...role] = field('title').split(': ');
    const job = remoteJob.safeParse({ source: 'We Work Remotely', company, title: role.join(': '),
      pay: listingPay(field('title') + ' ' + description), deadline: statedDeadline(description),
      link: field('guid') || field('link'), apply: field('link'), published: Date.parse(field('pubDate')),
      expires: field('expires_at') ? Date.parse(field('expires_at')) : null });
    if (job.success) jobs.push(job.data);
  }
  return jobs;
}

async function himalayas(term: string, signal: AbortSignal) {
  const query = new URLSearchParams({ country: 'BD', sort: 'recent', q: term });
  const response = await read('https://himalayas.app/jobs/api/search?' + query, signal);
  const feed = z.object({ jobs: z.array(z.record(z.string(), z.unknown())).max(20) }).parse(await response.json());
  const jobs: RemoteJob[] = [];
  for (const row of feed.jobs) {
    if (Array.isArray(row.seniority) && row.seniority.length && !row.seniority.includes('Entry-level') && !row.seniority.includes('Mid-level')) continue;
    const description = load(String(row.description ?? row.excerpt ?? '')).text();
    const job = remoteJob.safeParse({ source: 'Himalayas', company: row.companyName, title: row.title,
      pay: listingPay(row.title + ' ' + description, salaryRange(row)), deadline: statedDeadline(description),
      link: row.guid ?? row.applicationLink, apply: row.applicationLink, published: Number(row.pubDate) * 1000,
      expires: row.expiryDate == null ? null : Number(row.expiryDate) * 1000 });
    if (job.success) jobs.push(job.data);
  }
  return jobs;
}

async function cvListings(roles: string[], signal: AbortSignal) {
  const base = 'https://thecvguy.net/wp-json/wp/v2/posts?';
  const index = await read(base + 'per_page=100&_fields=id,title', signal);
  const posts = z.array(z.object({ id: z.number().int().positive(), title: z.object({ rendered: z.string() }) })).parse(await index.json());
  const ids = posts.filter((post) => matches(load(post.title.rendered).text(), roles)).slice(0, 20).map((post) => post.id);
  if (!ids.length) return [];
  const details = await read(base + 'per_page=20&_fields=title,link,date_gmt,content&include=' + ids.join(','), signal);
  return cvGuy(await details.json(), (title) => matches(title, roles));
}

export async function searchRemote(terms: string[], previous: RemoteJob[] = [], snapshot?: CvSnapshot, freshCv?: RemoteJob[]) {
  if (!terms.length) return null;
  const roles = terms.filter((term) => !/^remote( jobs?| work)?$/i.test(term));
  const queries = roles.length ? roles : [''];
  const signal = AbortSignal.timeout(25000);
  const sources: RemoteJob['source'][] = ['We Work Remotely'];
  const requests = [weWork(signal)];
  if (roles.length) {
    sources.push('Bdjobs', 'The CV Guy');
    requests.push(read('https://bdjobs.com/h/jobs/', signal).then((r) => r.text()).then(bdjobs),
      freshCv ? Promise.resolve(freshCv) : cvListings(roles, signal));
  }
  const results = await Promise.allSettled([...requests, ...queries.slice(0, 4).map((term) => himalayas(term, signal))]);
  for (let i = 4; i < queries.length; i += 4) {
    const batch = queries.slice(i, i + 4).map((term) => himalayas(term, signal));
    results.push(...await Promise.allSettled(batch));
  }
  const cvChecked = roles.length && results[2].status === 'rejected' ? snapshot?.checked : undefined;
  const incomplete = new Set<RemoteJob['source']>();
  const jobs: RemoteJob[] = [];
  results.forEach((result, i) => {
    if (result.status === 'fulfilled') jobs.push(...result.value);
    else incomplete.add(sources[i] ?? 'Himalayas');
  });
  if (results.every((result) => result.status === 'rejected')) throw new AppError('INTERNAL', 'Feeds unavailable');
  const checked = Date.now();
  if (incomplete.has('The CV Guy') && snapshot) {
    jobs.push(...snapshot.listings);
    if (checked - snapshot.checked < 24 * 3600000) incomplete.delete('The CV Guy');
  }
  if (roles.length) jobs.push(...previous.filter((job) => (job.source === 'Bdjobs' || (job.source === 'The CV Guy' && incomplete.has(job.source))) && job.expires));
  const local = (job: RemoteJob) => Number(job.source === 'Bdjobs' || job.source === 'The CV Guy');
  const unique = new Map<string, RemoteJob>();
  const counts = new Map<string, number>();
  for (const job of jobs.sort((a, b) => local(b) - local(a) || b.published - a.published)) {
    if (job.expires !== null && job.expires <= checked) continue;
    if (job.deadline && Date.parse(job.deadline + 'T23:59:59.999+06:00') <= checked) continue;
    if (!matches(job.title, roles)) continue;
    const key = normalize(job.company) + ':' + normalize(job.title);
    const company = normalize(job.company);
    const count = counts.get(company) ?? 0;
    if (unique.has(key) || (!local(job) && count >= 2)) continue;
    unique.set(key, job);
    counts.set(company, count + 1);
  }
  return remoteReport.parse({ checked, ...(cvChecked ? { cvChecked } : {}), terms, jobs: [...unique.values()].slice(0, 20), incomplete: [...incomplete] });
}
