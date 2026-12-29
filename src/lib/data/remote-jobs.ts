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
  const admin = await User.findOne({ _id: userId, role: 'admin' }).select('remoteReport settings.jobKeywords -_id').lean();
  const report = remoteReport.safeParse(admin?.remoteReport);
  if (!report.success || JSON.stringify(admin?.settings?.jobKeywords) !== JSON.stringify(report.data.terms)) return null;
  const now = Date.now();
  return { ...report.data, jobs: report.data.jobs.filter((job) => !job.expires || job.expires > now) };
}

export async function refreshRemoteJobs(userId: string) {
  const [{ jobKeywords = [] }, previous] = await Promise.all([getSettings(userId), getRemoteReport(userId)]);
  const report = await searchRemote(jobKeywords, previous?.jobs);
  if (!report) return null;
  const result = await User.updateOne({ _id: userId, role: 'admin', 'settings.jobKeywords': jobKeywords },
    { $set: { remoteReport: report } });
  if (!result.matchedCount) throw new AppError('CONFLICT', 'Keywords changed. Reload and search again.');
  return report;
}
