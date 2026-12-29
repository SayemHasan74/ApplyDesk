import { load } from 'cheerio';
import { z } from 'zod';
import { remoteJob, type RemoteJob } from './validators/remote-jobs';
import { isValidDateString } from './date-only';

function closes(day: string) {
  return isValidDateString(day) ? Date.parse(day + 'T23:59:59.999+06:00') : null;
}

export function bdjobs(html: string) {
  const state = JSON.parse(load(html)('#ng-state').text());
  const pages = z.record(z.string(), z.object({ data: z.array(z.record(z.string(), z.unknown())) })).parse(state.jobSearchCache);
  const jobs: RemoteJob[] = [];
  for (const row of Object.values(pages).flatMap((page) => page.data)) {
    if (!/^\d+$/.test(String(row.Jobid)) || row.isEarlyAccess) continue;
    const link = 'https://bdjobs.com/h/details/' + row.Jobid;
    const job = remoteJob.safeParse({ source: 'Bdjobs', title: row.jobTitle, company: row.companyName,
      link, apply: link, published: Date.parse(String(row.publishDate)), expires: closes(String(row.deadlineDB).slice(0, 10)) });
    if (job.success) jobs.push(job.data);
  }
  if (!jobs.length) throw new Error('Missing Bdjobs listings');
  return jobs;
}

function deadline(text: string) {
  const match = text.match(/(?:deadline|apply by|last date)(?:\s+is)?\s*[:–-]?\s*(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})[,\s]+(\d{4})/i);
  if (!match) return null;
  const month = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(match[2].slice(0, 3).toLowerCase()) + 1;
  return closes([match[3], String(month).padStart(2, '0'), match[1].padStart(2, '0')].join('-'));
}

export function cvGuy(data: unknown, matches: (title: string) => boolean) {
  const posts = z.array(z.object({ title: z.object({ rendered: z.string() }), link: z.string(),
    content: z.object({ rendered: z.string() }), date_gmt: z.string() })).parse(data);
  const jobs: RemoteJob[] = [];
  for (const post of posts) {
    const [heading, title] = load(post.title.rendered).text().split(/\s+\|\s+/);
    if (!title || !matches(title)) continue;
    const company = heading.replace(/\s+(?:job|internship) circular.*$/i, '').replace(/^.*hiring on behalf of\s+/i, '');
    const $ = load(post.content.rendered);
    $('style,script').remove();
    const links = $('a[href^="https://"]').toArray();
    const official = links.find((a) => /official link\s*:/i.test($(a).prev().text() || a.prev?.type === 'text' && a.prev.data || ''));
    const apply = official ?? links.find((a) => /^apply (now|here)$/i.test($(a).text().trim()));
    const job = remoteJob.safeParse({ source: 'The CV Guy', title, company, link: post.link,
      apply: apply?.attribs.href ?? post.link, published: Date.parse(post.date_gmt + 'Z'), expires: deadline($.text()) });
    if (job.success) jobs.push(job.data);
  }
  return jobs;
}
