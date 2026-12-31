'use client';

import { useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { newMatchLinks } from '@/lib/job-search';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { apiRequest } from '@/lib/api/client';
import { JobMatches } from '@/components/jobs/job-matches';
import type { JobItem } from '@/lib/jobs/items';
import type { RemoteReport } from '@/lib/validators/remote-jobs';

type Props = { initialJobs: JobItem[]; today: string; terms: string[]; saving: boolean; initial: RemoteReport | null };

export function RemoteSearch({ terms, saving, initial, initialJobs, today }: Props) {
  const [report, setReport] = useState(initial);
  const [added, setAdded] = useState(new Set<string>());
  const search = useMutation({
    networkMode: 'always',
    retry: false,
    mutationFn: async () => {
      const { remoteReport } = await import('@/lib/validators/remote-jobs');
      const { cvPosts } = await import('@/lib/client/cv-posts');
      const posts = await cvPosts(terms).catch(() => undefined); // The server retries with its feed and stored results.
      return remoteReport.nullable().parse(await apiRequest('/api/remote-jobs', 'POST', { posts }));
    },
    onSuccess: (next) => {
      const links = newMatchLinks(report?.jobs ?? [], next?.jobs ?? []);
      setAdded(links);
      setReport(next && { ...next, jobs: [...next.jobs].sort((a, b) => Number(links.has(b.link)) - Number(links.has(a.link))) });
    },
    onError: () => toast.error('Job search failed. Please try again.'),
  });
  const current = report && JSON.stringify(report.terms) === JSON.stringify(terms);
  const busy = saving || search.isPending;

  return <section className="py-5" aria-labelledby="remote-title">
    <h2 id="remote-title" className="font-semibold">Job matches</h2>
    <p className="mt-1 text-sm text-muted-foreground">Refresh Bdjobs, The CV Guy and remote listings here. New matches appear first.</p>
    <Button type="button" className="mt-3 h-11" disabled={busy || !terms.length} onClick={() => search.mutate()}>
      {search.isPending ? <><LoaderCircle className="animate-spin" aria-hidden />Searching…</> : 'Search now'}
    </Button>
    <div role="status" className="mt-3 text-sm font-medium">
      {search.isPending && 'Refreshing Bdjobs, The CV Guy and remote listings…'}
      {search.isSuccess && current && (added.size ? `Refreshed · ${added.size} new since your last search` : 'Refreshed · No new matches since your last search.')}
    </div>
    {search.isError && <p role="alert" className="mt-2 text-sm text-destructive">Refresh failed. {current && 'Showing your last successful search. '}Check your connection and reload Discover.</p>}
    {!search.isPending && current && <JobMatches added={added} initialJobs={initialJobs} today={today} report={report} />}
    {search.isSuccess && !current && <p className="mt-2 text-sm">Keywords changed. Search again with your latest terms.</p>}
  </section>;
}
