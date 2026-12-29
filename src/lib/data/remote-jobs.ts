import 'server-only';
import { connectDb } from '../db';
import { User } from '../models/users';
import { objectId } from '../validators/fields';
import { remoteReport } from '../validators/remote-jobs';
import { searchRemote } from '../remote-jobs';
import { getSettings } from './users';
import { AppError } from '../errors';

export async function getRemoteReport(userId: string) {
  objectId.parse(userId);
  await connectDb();
  const admin = await User.findOne({ _id: userId, role: 'admin' }).select('remoteReport -_id').lean();
  const report = remoteReport.safeParse(admin?.remoteReport);
  if (!report.success) return null;
  const now = Date.now();
  return { ...report.data, jobs: report.data.jobs.filter((job) => !job.expires || job.expires > now) };
}

export async function refreshRemoteJobs(userId: string) {
  const { jobKeywords = [] } = await getSettings(userId);
  const report = await searchRemote(jobKeywords);
  if (!report) return null;
  const result = await User.updateOne({ _id: userId, role: 'admin', 'settings.jobKeywords': jobKeywords },
    { $set: { remoteReport: report } });
  if (!result.matchedCount) throw new AppError('CONFLICT', 'Keywords changed. Reload and search again.');
  return report;
}
