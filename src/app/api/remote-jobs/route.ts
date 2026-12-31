import { z } from 'zod';
import { cvGuy } from '@/lib/bangladesh-jobs';
import { withApi } from '@/lib/api/handler';
import { refreshRemoteJobs } from '@/lib/data/remote-jobs';
import { AppError } from '@/lib/errors';

export const maxDuration = 60;
const post = z.object({
  link: z.string().max(2048).startsWith('https://thecvguy.net/'), date_gmt: z.string().max(40),
  title: z.object({ rendered: z.string().max(600) }).strict(),
  content: z.object({ rendered: z.string().max(200000) }).strict(),
}).strict();

export const POST = withApi({ auth: 'user', role: 'admin', maxBodyBytes: 3500000,
  body: z.object({ posts: z.array(post).max(20).optional() }).strict() }, async ({ user, body }) => {
  if (!user) throw new AppError('UNAUTHENTICATED', 'Sign in required');
  return refreshRemoteJobs(user.userId, undefined, body.posts ? cvGuy(body.posts, () => true) : undefined);
});
