import { z } from 'zod';
import { withApi } from '@/lib/api/handler';
import { refreshRemoteJobs } from '@/lib/data/remote-jobs';
import { AppError } from '@/lib/errors';

export const maxDuration = 60;
export const POST = withApi({ auth: 'user', role: 'admin', body: z.object({}).strict() }, async ({ user }) => {
  if (!user) throw new AppError('UNAUTHENTICATED', 'Sign in required');
  return refreshRemoteJobs(user.userId);
});
