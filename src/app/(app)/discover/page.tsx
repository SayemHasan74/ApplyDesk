import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth/session';
import { listJobs } from '@/lib/data/jobs';
import { getRemoteReport } from '@/lib/data/remote-jobs';
import { getSettings } from '@/lib/data/users';
import { todayDhaka } from '@/lib/dates';
import { SettingsForm } from '@/components/settings/settings-form';

export default async function Discover() {
  const user = await getUser();
  if (user?.role !== 'admin') redirect('/');
  const [settings, report, jobs] = await Promise.all([
    getSettings(user.userId), getRemoteReport(user.userId), listJobs(user.userId),
  ]);
  return <div className="space-y-5">
    <h1 className="page-title">Discover</h1>
    <SettingsForm initialData={settings} discovery={{ report, jobs, today: todayDhaka() }} />
  </div>;
}
