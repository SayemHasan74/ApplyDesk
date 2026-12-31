import { formatInTimeZone } from 'date-fns-tz';
import { TIMEZONE } from '../constants';
import { jobDedupeKey } from '../dedupe';
import type { RemoteJob } from '../validators/remote-jobs';
import type { JobCreate } from '../validators/job';

export function isTracked(match: RemoteJob, jobs: Pick<JobCreate, 'company' | 'role' | 'sourceUrls'>[]) {
  const key = jobDedupeKey(match.company, match.title);
  return jobs.some((job) => jobDedupeKey(job.company, job.role) === key || job.sourceUrls.includes(match.link));
}

export function jobFromMatch(job: RemoteJob): JobCreate {
  const remote = job.source === 'Himalayas' || job.source === 'We Work Remotely';
  const end = job.expires ? formatInTimeZone(job.expires, TIMEZONE, 'yyyy-MM-dd') : null;
  return {
    company: job.company, role: job.title, status: 'saved', appliedAt: null, interviewAt: null,
    jobType: /\bintern(?:ship)?\b/i.test(job.title) ? 'internship' : 'other',
    workMode: remote ? 'remote' : 'unknown', location: null,
    openDate: formatInTimeZone(job.published, TIMEZONE, 'yyyy-MM-dd'),
    deadline: job.deadline ?? (remote ? null : end), deadlineNote: remote && end ? 'Listing expires ' + end : null,
    applyUrl: job.apply ?? job.link, sourceUrls: [job.link], createdFrom: 'url',
    priority: 'medium', notes: '', descriptionSummary: null, requirements: [], eligibility: null,
    compensationStatus: job.pay === 'Unpaid' ? 'unpaid' : job.pay ? 'paid' : 'unknown', compensationText: job.pay ?? null,
  };
}
