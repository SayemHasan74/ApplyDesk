import { afterEach, expect, it, vi } from 'vitest';
import { capture, listing, payload } from '../../extensions/applydesk-brave/parse.js';
import { submit, sendJob } from '../../extensions/applydesk-brave/save.js';
import { jobCreateSchema } from './validators/job';

const origin = 'https://apply-desk-six.vercel.app';
const url = 'https://www.linkedin.com/jobs/view/123/';
const title = '(2) Data Analyst | Example | LinkedIn';
it.each(['Apply here:', 'Apply Now:', 'Apply:', 'Application form:', 'Register here:', ''])('accepts application link wording %j', wording => {
  const text = "Applications are now open for LimeoX’s AI/ML Internship, Batch 4! Join our 3-month paid internship program.\n" + wording + ' https://lnkd.in/dTP9vyht';
  const draft = capture('https://www.linkedin.com/feed/foryou/', 'Feed | LinkedIn', text);
  expect(draft.ready).toBe(true);
  expect(jobCreateSchema.parse(payload(draft))).toMatchObject({
    company: 'LimeoX', role: 'AI/ML Internship', applyUrl: 'https://lnkd.in/dTP9vyht', deadline: null
  });
});

it('accepts a reviewed HTTPS URL regardless of the text wording or whether it was selected', () => {
  const draft = { url: 'https://careers.example.com/apply/1', role: 'Analyst', company: 'Example', text: '' };
  expect(payload(draft).applyUrl).toBe(draft.url);
  for (const url of ['javascript:alert(1)', 'https://name:password@example.com/', 'file:///local', 'not a link']) {
    expect(() => payload({ ...draft, url })).toThrow('valid HTTPS');
  }
});
it.each(['\n', ' '])('handles browser selection separators %j for the Walton post', separator => {
  const selected = [
    'Walton is Hiring Intern, AI Learning Content Creator',
    'Requirements:', '• Location: Dhaka', '• Age 22 to 25 years; academic courses completed',
    '• Basic video editing and graphic design', '• Basic understanding of AI tools',
    '• Deadline: 3 January 2027', '✅ Apply Now: https://lnkd.in/gHhcNPG5'
  ].join(separator);
  const draft = capture('https://www.linkedin.com/feed/foryou/', 'Feed | LinkedIn', selected);
  expect(draft.ready).toBe(true);
  expect(jobCreateSchema.parse(payload(draft))).toMatchObject({
    company: 'Walton', role: 'Intern, AI Learning Content Creator', deadline: '2027-01-03',
    applyUrl: 'https://lnkd.in/gHhcNPG5', status: 'saved'
  });
});
it('saves the BRAC Bank feed announcement without manually supplied fields', () => {
  const selected = 'BRAC Bank is Hiring SOC Analyst (L1/L2), Information Security\nRequirements:\n• Location: Dhaka\n• 1-3 years in information security preferred\n• Information Security, CSE or IT background\n• Job Grade: OG-II to SO\n• Deadline: 29 December 2026\n✅ Apply Now: https://lnkd.in/dFa567Mf';
  const draft = capture('https://www.linkedin.com/feed/foryou/', '(12) Feed | LinkedIn', selected);
  expect(draft.ready).toBe(true);
  expect(jobCreateSchema.parse(payload(draft))).toMatchObject({
    company: 'BRAC Bank', role: 'SOC Analyst (L1/L2), Information Security',
    location: 'Dhaka', deadline: '2026-12-29', applyUrl: 'https://lnkd.in/dFa567Mf',
    status: 'saved'
  });
});

it('does not save a generic feed URL or choose between multiple application links', () => {
  const text = 'Example is hiring Analyst\nApply now: https://example.com/a\nApply now: https://example.com/b';
  expect(capture('https://www.linkedin.com/feed/foryou/', '', text).ready).toBe(false);
  expect(capture('https://www.linkedin.com/feed/foryou/', '', 'Example is hiring Analyst').ready).toBe(false);
});
it('extracts an internship and closing date from a selected feed post', () => {
  const source = 'https://www.linkedin.com/posts/example-ugcPost-7542166575097823232-bwF8/?tracking=1';
  const draft = capture(source, 'Post | LinkedIn', "Dear freshers, Example is recruiting for its Graduate Internship Program!\nMinimum CGPA 3.00\nApply by 28 December 2026");
  expect(draft.ready).toBe(true);
  expect(payload(draft)).toMatchObject({ company: 'Example', role: 'Graduate Internship Program', deadline: '2026-12-28',
    status: 'saved', sourceUrls: [source.split('?')[0]] });
  expect(listing('https://www.linkedin.com/feed/')).toBe('');
});
const job = payload(capture(url, title, 'Full-time · Remote\nLocation: Dhaka\nDeadline: May 2, 2027'));
afterEach(() => vi.unstubAllGlobals());

it('matches the production create schema without inventing an application', () => {
  expect(jobCreateSchema.parse(job)).toMatchObject({ company: 'Example', role: 'Data Analyst',
    applyUrl: url, sourceUrls: [url], deadline: '2027-05-02', workMode: 'remote',
    location: 'Dhaka', status: 'saved', appliedAt: null, jobType: 'full_time', createdFrom: 'url' });
});

it('requires one specific listing and identifiable role and employer', () => {
  const search = 'https://www.linkedin.com/jobs/search/?currentJobId=123&tracking=abc';
  expect(listing(search)).toBe(url);
  expect(listing(url + '?currentJobId=222')).toBe('');
  expect(listing(url.replace('linkedin.com', 'linkedin.com.invalid'))).toBe('');
  expect(capture(search, title).ready).toBe(false);
  expect(capture(search, '', 'Role: Analyst\nCompany: Example').ready).toBe(true);
  expect(capture(url, title, 'Company: Other').ready).toBe(false);
  expect(capture(url, title).ready).toBe(true);
  expect(capture(url, 'Jobs | LinkedIn').ready).toBe(false);
});

it.each(['Posted 2027-01-01', 'Deadline: 2027-02-29', 'Apply by 03/05/27', ''])('leaves uncertain date blank for %s', text => {
  expect(payload(capture(url, title, text))).not.toHaveProperty('deadline');
});

function mockApp() {
  const top = {};
  vi.stubGlobal('window', Object.assign(top, { top }));
  vi.stubGlobal('location', { origin });
  const fetch = vi.fn();
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

it.each([401, 403])('blocks writes when owner check returns %s', async status => {
  const fetch = mockApp().mockResolvedValue(Response.json({ ok: false }, { status }));
  await submit(job);
  expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/settings', expect.objectContaining({ credentials: 'same-origin' }));
});

it.each([[201, 'saved'], [409, 'duplicate'], [500, 'unconfirmed']] as const)('handles %s without a retry', async (status, expected) => {
  const fetch = mockApp().mockResolvedValueOnce(Response.json({ ok: true }))
    .mockResolvedValueOnce(Response.json({ ok: status === 201, data: { id: 'test' } }, { status }));
  expect(await submit(job)).toContain(expected);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenLastCalledWith('/api/jobs', expect.objectContaining({ method: 'POST', body: JSON.stringify(job) }));
});

it('closes only its temporary background tab', async () => {
  const tab = { id: 7, status: 'complete', url: origin + '/settings', active: false };
  const tabs = { query: vi.fn().mockResolvedValueOnce([]).mockResolvedValue([tab]),
    get: vi.fn().mockResolvedValue(tab), create: vi.fn().mockResolvedValue(tab), remove: vi.fn().mockResolvedValue(undefined) };
  vi.stubGlobal('chrome', { tabs, scripting: { executeScript: vi.fn().mockResolvedValue([{ result: 'saved' }]) } });
  expect(await sendJob(job)).toBe('saved');
  expect(await sendJob(job)).toBe('saved');
  expect(tabs.create).toHaveBeenCalledExactlyOnceWith({ url: tab.url, active: false });
  expect(tabs.remove).toHaveBeenCalledExactlyOnceWith(7);
});
