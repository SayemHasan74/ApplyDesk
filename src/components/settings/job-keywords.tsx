'use client';

import { useState, type FormEvent } from 'react';
import { ExternalLink, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { MAX_JOB_KEYWORDS, MAX_KEYWORD_LENGTH } from '@/lib/constants';
import { linkedInSearch } from '@/lib/job-search';

type Props = { terms: string[]; pending: boolean; save: (terms: string[]) => Promise<boolean> };

export function JobKeywords({ terms, pending, save }: Props) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const url = linkedInSearch(terms);
  const full = terms.length >= MAX_JOB_KEYWORDS;

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = draft.trim().replace(/\s+/g, ' ');
    if (!term || pending || full) return;
    if (term.includes('"')) return setError('Enter a keyword without double quotes.');
    if (terms.some((item) => item.toLowerCase() === term.toLowerCase())) {
      return setError('That keyword is already in your search.');
    }
    if (await save([...terms, term])) setDraft('');
  }

  return <section className="space-y-3 py-5" aria-labelledby="search-title">
    <h2 id="search-title" className="font-semibold">Job search</h2>
    <p className="text-sm text-muted-foreground">Add one role or skill at a time. Changes save automatically.</p>
    <form onSubmit={add}>
      <label className="field-label" htmlFor="job-keyword">Role or skill</label>
      <div className="flex items-center gap-2">
        <input id="job-keyword" className="form-control min-w-0 flex-1" placeholder="e.g. Frontend developer"
          maxLength={MAX_KEYWORD_LENGTH} value={draft} disabled={full} readOnly={pending}
          aria-invalid={!!error} aria-describedby={error ? 'keyword-error' : undefined}
          onChange={(event) => { setDraft(event.target.value); setError(''); }} />
        <Button className="h-11" disabled={pending || full || !draft.trim()} type="submit">Add</Button>
      </div>
      {error && <p id="keyword-error" role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </form>
    {full && <p className="text-sm">Remove a keyword to add another.</p>}
    <ul className="flex flex-wrap gap-2" aria-label="Saved keywords">
      {terms.map((term) => <li key={term} className="flex max-w-full items-center rounded-full border bg-muted pl-4 text-sm">
        <span className="wrap-anywhere">{term}</span>
        <Button variant="ghost" className="size-11 rounded-full" aria-label={`Remove ${term}`} disabled={pending}
          onClick={() => { setError(''); void save(terms.filter((item) => item !== term)); }}><X aria-hidden /></Button>
      </li>)}
    </ul>
    {pending ? <p role="status" className="text-sm">Saving…</p> : url ?
      <Button asChild variant="outline" className="h-11"><a href={url} target="_blank" rel="noopener noreferrer">Open LinkedIn separately <ExternalLink aria-hidden /></a></Button>
      : <p className="text-sm text-muted-foreground">Add a keyword to start searching.</p>}
  </section>;
}
