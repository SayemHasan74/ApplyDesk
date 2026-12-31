import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { expect, it } from 'vitest';
import { RemoteSearch } from './remote-search';

it('renders Search now as an in-page action without navigation', () => {
  const search = createElement(RemoteSearch, {
    terms: ['Backend'], initialJobs: [], initial: null, saving: false, today: '2026-12-31',
  });
  const html = renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, search));
  expect(html).toContain('type="button"');
  expect(html).toContain('Search now</button>');
  expect(html).not.toContain('href=');
});
