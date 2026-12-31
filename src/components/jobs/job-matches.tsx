'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import type { JobItem } from '@/lib/jobs/items';
import { isTracked, jobFromMatch } from '@/lib/jobs/discovery';
import { useJobMutations } from './use-job-mutations';
import { REMOTE_SOURCES, TIMEZONE } from '@/lib/constants';
import type { RemoteReport, RemoteJob } from '@/lib/validators/remote-jobs';

const date = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, dateStyle: 'medium' });
const time = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, dateStyle: 'medium', timeStyle: 'medium' });

type Props = { added?: Set<string>; report: RemoteReport; limit?: number; initialJobs: JobItem[]; today: string };

export function JobMatches({ added, report, limit = 20, initialJobs, today }: Props) {
  const { data: jobs } = useQuery({ queryKey: ['jobs'], initialData: initialJobs, refetchOnMount: false,
    queryFn: async () => (await import('@/lib/jobs/request')).fetchJobs() });
  const { run, pending } = useJobMutations(today);
  const [saving, setSaving] = useState<string | null>(null);
  async function save(job: RemoteJob) {
    if (saving || isTracked(job, jobs)) return;
    setSaving(job.link);
    const saved = await run({ kind: 'create', input: jobFromMatch(job) });
    setSaving(null);
    if (saved) toast.success('Saved to Jobs');
  }
  return <div className="mt-3">
    <p role="status" className="text-sm text-muted-foreground">{report.jobs.length} matches · Checked {time.format(report.checked)} (Dhaka)</p>
    <p className="text-sm text-muted-foreground">{REMOTE_SOURCES.map((source) =>
      source + ' ' + report.jobs.filter((job) => job.source === source).length).join(' · ')}</p>
    {report.cvChecked && <p className="text-sm text-muted-foreground">The CV Guy feed refreshed {time.format(report.cvChecked)} (Dhaka)</p>}
    {!!report.incomplete.length && <p role="alert" className="mt-1 text-sm text-destructive">Incomplete results from {report.incomplete.join(', ')}. Try again later.</p>}
    <p className="mt-2 text-sm">Save to Jobs adds a listing to your tracker. Open application takes you to the external site. Nothing is submitted here.</p>
    <ul className="mt-2 divide-y">{report.jobs.slice(0, limit).map((job) => {
      const local = job.source === 'Bdjobs' || job.source === 'The CV Guy';
      const deadline = job.deadline ? date.format(Date.parse(job.deadline + 'T00:00:00+06:00'))
        : local && job.expires ? date.format(job.expires) : 'Not stated';
      const tracked = isTracked(job, jobs);
      return <li key={job.link} className="flex flex-wrap items-center justify-between gap-x-4 py-3 text-sm">
        <div className="min-w-0 wrap-anywhere">
          <p className="font-semibold">{added?.has(job.link) && <span className="mr-2 rounded bg-primary px-2 py-1 text-xs text-primary-foreground">New</span>}{job.title}</p>
          <p className="mt-1">{job.company} · {job.source} · Posted {date.format(job.published)}</p>
          <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            <div className="flex gap-2"><dt className="text-muted-foreground">Deadline</dt><dd>{deadline}</dd></div>
            <div className="flex gap-2"><dt className="text-muted-foreground">{/\bintern(?:ship)?\b/i.test(job.title) ? 'Stipend' : 'Pay'}</dt><dd>{job.pay ?? 'Not stated'}</dd></div>
          </dl>
          {!local && job.expires && <p className="mt-1 text-xs text-muted-foreground">Listing expires {date.format(job.expires)}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button className="h-11" variant={tracked ? 'outline' : 'default'} disabled={pending || !!saving || tracked}
            onClick={() => void save(job)}>
            {saving === job.link ? 'Saving…' : tracked ? 'In Jobs' : 'Save to Jobs'}
          </Button>
          <a className="py-3 underline underline-offset-4" href={job.link} target="_blank" rel="noopener noreferrer" aria-label={`Job post for ${job.title} on ${job.source}`}>Job post</a>
          <a className="py-3 font-semibold underline underline-offset-4" href={job.apply ?? job.link} target="_blank" rel="noopener noreferrer" aria-label={`Open application for ${job.title} at ${job.company}`}>Open application ↗</a>
        </div>
      </li>;
    })}</ul>
  </div>;
}
