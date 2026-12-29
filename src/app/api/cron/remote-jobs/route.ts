import { withApi } from '@/lib/api/handler';
import { connectDb } from '@/lib/db';
import { User } from '@/lib/models/users';
import { refreshRemoteJobs } from '@/lib/data/remote-jobs';
import { AppError } from '@/lib/errors';

export const maxDuration = 60;
export const POST = withApi({ auth: 'cron' }, async () => {
  await connectDb();
  const admins = await User.find({ role: 'admin' }).select('_id').limit(2).lean();
  if (admins.length !== 1) throw new AppError('NOT_FOUND', 'Administrator not found');
  const report = await refreshRemoteJobs(admins[0]._id.toString());
  return { skipped: !report, count: report?.jobs.length ?? 0, incomplete: report?.incomplete ?? [] };
});
