import { z } from 'zod';
import { matches } from '../job-search';

export async function cvPosts(terms: string[]) {
  const signal = AbortSignal.timeout(12000);
  async function read(query: string) {
    const response = await fetch('https://thecvguy.net/wp-json/wp/v2/posts?' + query,
      { signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
    if (!response.ok) throw new Error('Feed unavailable');
    return response.json();
  }
  const title = z.object({ rendered: z.string().max(600) });
  const pageSchema = z.array(z.object({ id: z.number().int().positive(), title })).max(100);
  const pages = await Promise.allSettled([1, 2, 3].map(async (page) =>
    pageSchema.parse(await read('per_page=100&_fields=id,title&page=' + page))));
  if (pages[0].status === 'rejected') throw pages[0].reason;
  const index = pages.flatMap((page) => page.status === 'fulfilled' ? page.value : []);
  const ids = index.filter((post) => post.title.rendered.includes('|') && matches(post.title.rendered.split('|').at(-1) ?? '', terms))
    .slice(0, 20).map((post) => post.id);
  if (!ids.length) return [];
  const posts = z.array(z.object({ title, link: z.string().max(2048).startsWith('https://thecvguy.net/'),
    date_gmt: z.string().max(40), content: z.object({ rendered: z.string().max(200000) }) })).max(20)
    .parse(await read('per_page=20&_fields=title,link,date_gmt,content&include=' + ids.join(',')));
  if (!posts.length || new Blob([JSON.stringify(posts)]).size > 3400000) throw new Error('Invalid feed size');
  return posts;
}
