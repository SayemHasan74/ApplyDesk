import 'server-only';
import { connectDb } from '../db';
import { User } from '../models/users';
import { objectId } from '../validators/fields';
import { remoteReport, cvSnapshot, type CvSnapshot, type RemoteJob } from '../validators/remote-jobs';
import { searchRemote } from '../remote-jobs';
import { getSettings } from './users';
import { AppError } from '../errors';

export async function getRemoteReport(userId: string, includeEarlierTerms = false) {
  objectId.parse(userId);
  await connectDb();
  const admin = await User.findOne({ _id: userId, role: 'admin' }).select('remoteReport settings.jobKeywords -_id').lean();
  const report = remoteReport.safeParse(admin?.remoteReport);
  if (!report.success || (!includeEarlierTerms && JSON.stringify(admin?.settings?.jobKeywords) !== JSON.stringify(report.data.terms))) return null;
  const now = Date.now();
  return { ...report.data, jobs: report.data.jobs.filter((job) => !job.expires || job.expires > now) };
}

async function getSnapshot(userId: string, incoming?: CvSnapshot) {
  objectId.parse(userId);
  await connectDb();
  const filter = { _id: userId, role: 'admin' } as const;
  if (incoming) {
    await User.updateOne(filter, { $set: { cvSnapshot: incoming } });
    return incoming;
  }
  const admin = await User.findOne(filter).select('cvSnapshot -_id').lean();
  return cvSnapshot.safeParse(admin?.cvSnapshot).data;
}

export async function refreshRemoteJobs(userId: string, incoming?: CvSnapshot, freshCv?: RemoteJob[]) {
  const [{ jobKeywords = [] }, previous, snapshot] = await Promise.all([getSettings(userId), getRemoteReport(userId, true), getSnapshot(userId, incoming)]);
  const report = await searchRemote(jobKeywords, previous?.jobs, snapshot, freshCv);
  if (!report) return null;
  const result = await User.updateOne({ _id: userId, role: 'admin', 'settings.jobKeywords': jobKeywords },
    { $set: { remoteReport: report } });
  if (!result.matchedCount) throw new AppError('CONFLICT', 'Keywords changed. Reload and search again.');
  return report;
}
