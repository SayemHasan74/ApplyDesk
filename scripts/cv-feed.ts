import { writeFile } from 'node:fs/promises';
import { cvGuy } from '../src/lib/bangladesh-jobs';
import { cvSnapshot } from '../src/lib/validators/remote-jobs';

async function collect() {
  const url = 'https://thecvguy.net/wp-json/wp/v2/posts?per_page=100&_fields=title,link,date_gmt,content';
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('The CV Guy returned ' + response.status);
  const listings = cvGuy(await response.json(), () => true).slice(0, 100);
  const snapshot = cvSnapshot.parse({ checked: Date.now(), listings });
  await writeFile(process.argv[2], JSON.stringify({ snapshot }));
}

await collect();
