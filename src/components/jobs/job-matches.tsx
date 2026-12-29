import { TIMEZONE } from '@/lib/constants';
import type { RemoteReport } from '@/lib/validators/remote-jobs';

const date = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, dateStyle: 'medium' });
const time = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, dateStyle: 'medium', timeStyle: 'short' });

export function JobMatches({ report, limit = 20 }: { report: RemoteReport; limit?: number }) {
  return <div className="mt-3">
    <p role="status" className="text-sm text-muted-foreground">{report.jobs.length} matches · Checked {time.format(report.checked)} (Dhaka)</p>
    {report.cvChecked && <p className="text-sm text-muted-foreground">The CV Guy feed refreshed {time.format(report.cvChecked)} (Dhaka)</p>}
    {!!report.incomplete.length && <p role="alert" className="mt-1 text-sm text-destructive">Incomplete results from {report.incomplete.join(', ')}. Try again later.</p>}
    <ul className="mt-2 divide-y">{report.jobs.slice(0, limit).map((job) => {
      const local = job.source === 'Bdjobs' || job.source === 'The CV Guy';
      const samePage = !job.apply || job.apply.split('?')[0] === job.link.split('?')[0];
      return <li key={job.link} className="flex flex-wrap items-center justify-between gap-x-4 py-3 text-sm">
        <div className="min-w-0 wrap-anywhere">
          <p className="font-semibold">{job.title}</p>
          <p className="mt-1">{job.company} · {job.source}</p>
          <p className="mt-1 text-muted-foreground">Posted {date.format(job.published)} · {local && job.expires
            ? 'Deadline ' + date.format(job.expires) : 'Deadline not stated'}
            {!local && job.expires && ' · Listing expires ' + date.format(job.expires)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <a className="py-3 underline underline-offset-4" href={job.link} target="_blank" rel="noopener noreferrer" aria-label={`Job post for ${job.title} on ${job.source}`}>Job post</a>
          <a className="py-3 font-semibold underline underline-offset-4" href={job.apply ?? job.link} target="_blank" rel="noopener noreferrer" aria-label={`Apply for ${job.title} at ${job.company}`}>{samePage ? 'Apply on site' : 'Apply'}</a>
        </div>
      </li>;
    })}</ul>
  </div>;
}
