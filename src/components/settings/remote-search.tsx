'use client';

import { linkedInSearch } from '@/lib/job-search';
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
      const { cvPosts } = await import('@/lib/client/cv-posts');
      const posts = await cvPosts(terms).catch(() => undefined); // The server retries with its feed and stored results.
      return remoteReport.nullable().parse(await apiRequest('/api/remote-jobs', 'POST', { posts }));
    },
    onError: () => toast.error('Job search failed. Please try again.'),
  });
  const report = search.data === undefined ? initial : search.data;
  const current = report && JSON.stringify(report.terms) === JSON.stringify(terms);
  const linkedin = linkedInSearch(terms);
  function searchNow() {
    if (!linkedin || saving || search.isPending) return;
    window.open(linkedin, '_blank', 'noopener,noreferrer');
    search.mutate();
  }

  return <section className="py-5" aria-labelledby="remote-title">
    <h2 id="remote-title" className="font-semibold">LinkedIn, Bdjobs and The CV Guy</h2>
    <p className="mt-1 text-sm text-muted-foreground">Search now opens LinkedIn Bangladesh in a new tab. Return here for Bdjobs and The CV Guy matches, followed by remote jobs.</p>
    <div className="mt-3 flex flex-wrap items-center gap-4">
      <Button className="h-11" disabled={saving || !terms.length || search.isPending} onClick={searchNow}>
        {search.isPending ? 'Searching…' : 'Search now'}
      </Button>
      <a className="py-3 text-sm underline" href="https://bdjobs.com/h/jobs/" target="_blank" rel="noopener noreferrer">Browse Bdjobs</a>
      <a className="py-3 text-sm underline" href="https://thecvguy.net/" target="_blank" rel="noopener noreferrer">Browse The CV Guy</a>
    </div>
    {search.isError && <p role="alert" className="mt-2 text-sm text-destructive">Could not refresh matches. Try again later.</p>}
    {current && <JobMatches initialJobs={initialJobs} today={today} report={report} />}
    {search.isSuccess && !current && <p className="mt-2 text-sm">Keywords changed. Search again with your latest terms.</p>}
  </section>;
}
