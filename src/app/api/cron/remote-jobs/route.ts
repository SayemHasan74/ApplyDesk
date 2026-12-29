import { z } from 'zod';
import { cvSnapshot } from '@/lib/validators/remote-jobs';
import { withApi } from '@/lib/api/handler';
import { connectDb } from '@/lib/db';
import { User } from '@/lib/models/users';
import { refreshRemoteJobs } from '@/lib/data/remote-jobs';
import { AppError } from '@/lib/errors';

export const maxDuration = 60;
export const POST = withApi({ auth: 'cron', body: z.object({ snapshot: cvSnapshot.optional() }).strict(), maxBodyBytes: 512000 }, async ({ body }) => {
  await connectDb();
  const admins = await User.find({ role: 'admin' }).select('_id').limit(2).lean();
  if (admins.length !== 1) throw new AppError('NOT_FOUND', 'Administrator not found');
  const report = await refreshRemoteJobs(admins[0]._id.toString(), body.snapshot);
  return { skipped: !report, count: report?.jobs.length ?? 0, incomplete: report?.incomplete ?? [] };
});
