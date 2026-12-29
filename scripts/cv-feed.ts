import { cvGuy } from '../src/lib/bangladesh-jobs';
import { cvSnapshot } from '../src/lib/validators/remote-jobs';

async function collect() {
  const url = 'https://thecvguy.net/wp-json/wp/v2/posts?per_page=100&_fields=title,link,date_gmt,content';
  const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error('The CV Guy returned ' + response.status);
  const listings = cvGuy(await response.json(), () => true).slice(0, 100);
  const snapshot = cvSnapshot.parse({ checked: Date.now(), listings });
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) throw new Error('Missing ApplyDesk cron configuration');
  const result = await fetch('https://apply-desk-six.vercel.app/api/cron/remote-jobs', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(60000),
    headers: { 'Content-Type': 'application/json', 'x-cron-secret': secret },
    body: JSON.stringify({ snapshot }),
  });
  if (!result.ok || !(await result.json()).ok) throw new Error('ApplyDesk refresh failed');
}

await collect();
