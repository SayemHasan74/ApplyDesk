'use client';

import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api/client';
import { JobMatches } from '@/components/jobs/job-matches';
import type { JobItem } from '@/lib/jobs/items';
import type { RemoteReport } from '@/lib/validators/remote-jobs';

type Props = { initialJobs: JobItem[]; today: string; terms: string[]; saving: boolean; initial: RemoteReport | null };

export function RemoteSearch({ terms, saving, initial, initialJobs, today }: Props) {
  const search = useMutation({
    retry: false,
    mutationFn: async () => {
      const { remoteReport } = await import('@/lib/validators/remote-jobs');
      return remoteReport.nullable().parse(await apiRequest('/api/remote-jobs', 'POST'));
    },
    onError: () => toast.error('Job search failed. Please try again.'),
  });
  const report = search.data === undefined ? initial : search.data;
  const current = report && JSON.stringify(report.terms) === JSON.stringify(terms);
  const wellfound = new URL('https://www.google.com/search');
  wellfound.searchParams.set('q', 'site:wellfound.com/jobs remote (' + terms.map((term) => `"${term}"`).join(' OR ') + ')');

  return <section className="py-5" aria-labelledby="remote-title">
    <h2 id="remote-title" className="font-semibold">Bangladesh and remote jobs</h2>
    <p className="mt-1 text-sm text-muted-foreground">Bdjobs and The CV Guy first, then Himalayas and We Work Remotely. Shows up to 20 recent titles matching any keyword. Senior titles are filtered out.</p>
    <p className="mt-1 text-sm text-muted-foreground">Scheduled for 9 AM and 8 PM Dhaka time. Clear all keywords to pause.</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <Button className="h-11" disabled={saving || !terms.length || search.isPending} onClick={() => search.mutate()}>
        {search.isPending ? 'Searching…' : 'Search now'}
      </Button>
      {!!terms.length && !saving && <Button asChild variant="outline" className="h-11"><a href={wellfound.href} target="_blank" rel="noopener noreferrer">Wellfound via Google</a></Button>}
      <Button asChild variant="outline" className="h-11"><a href="https://wellfound.com/remote" target="_blank" rel="noopener noreferrer">Browse Wellfound</a></Button>
    </div>
    {search.isError && <p role="alert" className="mt-2 text-sm text-destructive">Could not refresh matches. Try again later.</p>}
    {current && <JobMatches initialJobs={initialJobs} today={today} report={report} />}
    {search.isSuccess && !current && <p className="mt-2 text-sm">Keywords changed. Search again with your latest terms.</p>}
  </section>;
}
