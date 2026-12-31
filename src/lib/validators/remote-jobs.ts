import { z } from 'zod';
import { isValidDateString } from '../date-only';
import { REMOTE_SOURCES } from '../constants';
import { settingsSchema } from './settings';

export const remoteJob = z.object({
  source: z.enum(REMOTE_SOURCES),
  title: z.string().trim().min(1).max(200),
  company: z.string().trim().min(1).max(120),
  link: z.string().max(2048).url(),
  apply: z.string().max(2048).url().regex(/^https:\/\//).optional(),
  published: z.number().int().positive(),
  pay: z.string().max(160).optional(),
  deadline: z.string().max(10).refine(isValidDateString).optional(),
  expires: z.number().int().positive().nullable(),
}).strict().refine(({ link, source }) => {
  const host = {
    Himalayas: 'https://himalayas.app/', 'We Work Remotely': 'https://weworkremotely.com/',
    Bdjobs: 'https://bdjobs.com/h/details/', 'The CV Guy': 'https://thecvguy.net/',
  }[source];
  return link.startsWith(host);
});

export const cvSnapshot = z.object({
  checked: z.number().int().positive(),
  listings: z.array(remoteJob.refine((job) => job.source === 'The CV Guy')).min(1).max(100),
}).strict();
export type CvSnapshot = z.infer<typeof cvSnapshot>;

export const remoteReport = z.object({
  cvChecked: z.number().int().positive().optional(),
  terms: settingsSchema.shape.jobKeywords.unwrap(),
  checked: z.number().int().positive(),
  incomplete: z.array(z.enum(REMOTE_SOURCES)).max(4),
  jobs: z.array(remoteJob).max(20),
}).strict();

export type RemoteReport = z.infer<typeof remoteReport>;
export type RemoteJob = z.infer<typeof remoteJob>;
