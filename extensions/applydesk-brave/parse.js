import { applicationLink, recruitment, webLink } from './recruitment.js';

export function listing(raw) {
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || !/^(www\.)?linkedin\.com$/.test(url.hostname) ||
        url.port || url.username || url.password) return '';
    const post = url.pathname.match(/^\/feed\/update\/(urn:li:activity:\d+)\/?$/);
    if (post) return 'https://www.linkedin.com/feed/update/' + post[1] + '/';
    if (/^\/posts\/[^/]*(?:activity|ugcPost)-\d+-[^/]+\/?$/.test(url.pathname)) {
      return 'https://www.linkedin.com' + url.pathname;
    }
    if (!url.pathname.startsWith('/jobs/')) return '';
    const path = url.pathname.match(/^\/jobs\/view\/(?:[^/]+-)?(\d+)\/?$/)?.[1];
    const ids = [...new Set([path, ...url.searchParams.getAll('currentJobId')].filter(Boolean))];
    return ids.length === 1 && /^\d{1,24}$/.test(ids[0]) ? 'https://www.linkedin.com/jobs/view/' + ids[0] + '/' : '';
  } catch { return ''; }
}

function deadline(text) {
  const matches = [...text.matchAll(/\b(?:application deadline|deadline|apply (?:by|before)|closing date)\s*[:–-]?\s*(\d{4}-\d\d-\d\d|\d{1,2} [a-z]+,? \d{4}|[a-z]+ \d{1,2},? \d{4})\b/gi)];
  if (matches.length !== 1) return {};
  const [note, value] = matches[0];
  const parts = value.replace(',', '').split(' ');
  let iso = value;
  if (parts.length === 3) {
    if (isNaN(Number(parts[0]))) [parts[0], parts[1]] = [parts[1], parts[0]];
    const [day, month, year] = parts;
    const months = 'january february march april may june july august september october november december'.split(' ');
    const n = months.findIndex(m => m === month.toLowerCase() || m.slice(0, 3) === month.toLowerCase()) + 1;
    iso = [year, String(n).padStart(2, '0'), day.padStart(2, '0')].join('-');
  }
  const time = Date.parse(iso);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === iso
    ? { deadline: iso, deadlineNote: note } : { deadlineNote: note };
}

export function capture(raw, title = '', selection = '') {
  const text = selection.trim().slice(0, 30000);
  const url = listing(raw) || (/^https:\/\/(?:www\.)?linkedin\.com\/feed\//.test(raw) ? applicationLink(text) : '');
  const lines = text.split(/\r?\n/).map(s => s.replace(/^[\s•·✅📅-]+/u, '').trim()).filter(Boolean);
  const header = title.replace(/^\(\d+\)\s*/, '').match(/^([^|]+?)\s+\|\s+([^|]+?)\s+\|\s+LinkedIn$/i);
  const field = re => lines.find(s => re.test(s))?.replace(re, '').trim() || '';
  const announcement = recruitment(text);
  const role = field(/^(?:job title|role|position):\s*/i) || announcement?.role || '';
  const company = field(/^(?:company|employer):\s*/i) || announcement?.company || '';
  const conflict = header && ((role && role !== header[1]) || (company && company !== header[2]));
  const multiple = lines.some(s => /(?:company|employer|role|job title|position):.+(?:company|employer|role|job title|position):/i.test(s)) ||
    lines.filter(s => /^(?:job title|role|position):/i.test(s)).length > 1 ||
    lines.filter(s => /^(?:company|employer):/i.test(s)).length > 1;
  const standalone = /^https:\/\/(?:www\.)?linkedin\.com\/jobs\/view\//.test(raw);
  const trusted = standalone && header && !/^(jobs|search|recommended jobs|\d+.*jobs)\b/i.test(header[1]);
  const roleName = role || (trusted ? header[1] : '');
  const employer = company || (trusted ? header[2] : '');
  const ready = !!url && !multiple && !conflict && !!roleName && !!employer &&
    roleName.length <= 200 && employer.length <= 120;
  return { url, role: roleName, company: employer, text, ready };
}

export function payload(draft) {
  const url = listing(draft.url) || webLink(draft.url);
  const role = draft.role.trim(), company = draft.company.trim();
  if (!url) throw Error('Enter a valid HTTPS application or post link.');
  if (!role || role.length > 200) throw Error('Could not identify a job title within 200 characters.');
  if (!company || company.length > 120) throw Error('Could not identify a company within 120 characters.');
  const text = draft.text.trim().slice(0, 30000);
  const field = re => text.split(/\r?\n/).map(s => s.replace(/^[\s•·✅📅-]+/u, '').trim()).find(s => re.test(s))?.replace(re, '').trim();
  const mode = field(/^(?:work mode|workplace type):\s*/i) || text.match(/(?:^|[·(\n])\s*(remote|hybrid|on-site)\s*(?=$|[·)\n])/i)?.[1];
  const type = text.match(/(?:^|[·(\n]|(?:job|employment) type:\s*)\s*(full[- ]time|part[- ]time|internship|contract)\s*(?=$|[·)\n])/i)?.[1];
  const location = field(/^location:\s*/i)?.slice(0, 120);
  const pay = field(/^(?:salary|compensation):\s*/i)?.slice(0, 4000);
  const requirements = field(/^requirements:\s*/i)?.slice(0, 4000);
  const eligibility = field(/^eligibility:\s*/i)?.slice(0, 4000);
  const modeValue = mode?.toLowerCase().replace('-', '');
  const applyUrl = listing(draft.url) ? applicationLink(text) || url : url;
  return { company, role, status: 'saved', priority: 'medium', createdFrom: 'url',
    applyUrl, sourceUrls: [url], ...deadline(text),
    ...(text && { descriptionSummary: text.slice(0, 4000) }),
    ...(location && { location }), ...(pay && { compensationText: pay }),
    ...(requirements && { requirements: [requirements] }), ...(eligibility && { eligibility }),
    ...(['remote', 'onsite', 'hybrid'].includes(modeValue) && { workMode: modeValue }),
    ...(type && { jobType: type.toLowerCase().replace(/[ -]/, '_') }) };
}
