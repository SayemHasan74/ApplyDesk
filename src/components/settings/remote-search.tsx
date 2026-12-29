'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api/client';
import { TIMEZONE } from '@/lib/constants';
import type { RemoteReport } from '@/lib/validators/remote-jobs';

const date = new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, dateStyle: 'medium', timeStyle: 'short' });

function Results({ report }: { report: RemoteReport }) {
  return <div className="mt-4">
    <p role="status" className="text-sm text-muted-foreground">{report.jobs.length} matches · Checked {date.format(report.checked)} (Dhaka)</p>
    {!!report.incomplete.length && <p role="alert" className="mt-1 text-sm text-destructive">Incomplete results from {report.incomplete.join(', ')}. Try again later.</p>}
    <ul className="mt-2 divide-y">{report.jobs.map((job) =>
      <li key={job.link} className="py-3 text-sm wrap-anywhere">
        <a className="font-semibold underline underline-offset-4" href={job.link} target="_blank" rel="noopener noreferrer">{job.title}</a>
        <p className="mt-1 text-muted-foreground">{job.company} · <a className="underline" href={job.link} target="_blank" rel="noopener noreferrer">{job.source}</a> · Posted {date.format(job.published)}</p>
      </li>)}</ul>
  </div>;
}

type Props = { terms: string[]; saving: boolean; initial: RemoteReport | null };

export function RemoteSearch({ terms, saving, initial }: Props) {
  const search = useMutation({
    retry: false,
    mutationFn: async () => {
      const { remoteReport } = await import('@/lib/validators/remote-jobs');
      return remoteReport.nullable().parse(await apiRequest('/api/remote-jobs', 'POST'));
    },
    onError: () => toast.error('Remote search failed. Please try again.'),
  });
  const report = search.data === undefined ? initial : search.data;
  const current = report && JSON.stringify(report.terms) === JSON.stringify(terms);
  const wellfound = new URL('https://www.google.com/search');
  wellfound.searchParams.set('q', 'site:wellfound.com/jobs remote (' + terms.map((term) => `"${term}"`).join(' OR ') + ')');

  return <section className="py-5" aria-labelledby="remote-title">
    <h2 id="remote-title" className="font-semibold">Remote jobs</h2>
    <p className="mt-1 text-sm text-muted-foreground">Himalayas and We Work Remotely · Bangladesh or worldwide. Shows up to 20 recent titles matching any keyword. Senior titles are filtered out.</p>
    <p className="mt-1 text-sm text-muted-foreground">Scheduled for 9 AM and 8 PM Dhaka time. Clear all keywords to pause.</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <Button className="h-11" disabled={saving || !terms.length || search.isPending} onClick={() => search.mutate()}>
        {search.isPending ? 'Searching…' : 'Search now'}
      </Button>
      {!!terms.length && !saving && <Button asChild variant="outline" className="h-11"><a href={wellfound.href} target="_blank" rel="noopener noreferrer">Wellfound via Google</a></Button>}
      <Button asChild variant="outline" className="h-11"><a href="https://wellfound.com/remote" target="_blank" rel="noopener noreferrer">Browse Wellfound</a></Button>
    </div>
    {search.isError && <p role="alert" className="mt-2 text-sm text-destructive">Could not refresh matches. Try again later.</p>}
    {current && <Results report={report} />}
    {search.isSuccess && !current && <p className="mt-2 text-sm">Keywords changed. Search again with your latest terms.</p>}
  </section>;
}
