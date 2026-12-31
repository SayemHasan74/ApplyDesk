import { expect, it } from 'vitest';
import { listingPay, salaryRange, statedDeadline } from './listing-details';
import { remoteJob } from '../validators/remote-jobs';
import { jobFromMatch } from './discovery';

it('distinguishes missing, unpaid, paid without amount, and stated stipend', () => {
  expect(listingPay('Internship with training')).toBeUndefined();
  expect(listingPay('Unpaid internship')).toBe('Unpaid');
  expect(listingPay('Paid internship')).toBe('Paid, amount not stated');
  expect(listingPay('Monthly stipend: BDT 15,000 per month')).toBe('BDT 15,000 per month');
  expect(listingPay('SalaryNegotiable')).toBe('Negotiable');
  expect(listingPay('', 'Tk. 12000 - 20000 (Monthly)')).toBe('Tk. 12000 - 20000 (Monthly)');
  expect(salaryRange({ minSalary: 1000, maxSalary: 2000, currency: 'USD', salaryPeriod: 'monthly' })).toBe('USD 1,000–2,000 monthly');
});

it('preserves explicit deadlines and stipend when saving a listing', () => {
  expect(statedDeadline('Extended deadline: 30 December 2026')).toBe('2026-12-30');
  expect(statedDeadline('Apply by February 30, 2027')).toBeUndefined();
  expect(statedDeadline('Posted 10 March 2027')).toBeUndefined();
  const saved = jobFromMatch({ source: 'Himalayas', link: 'https://himalayas.app/jobs/a', company: 'Example',
    title: 'IT Intern', expires: null, published: 1700000000000, deadline: statedDeadline('Apply by January 5, 2027'), pay: 'BDT 12,000' });
  expect(saved).toMatchObject({ deadline: '2027-01-05', compensationStatus: 'paid', compensationText: 'BDT 12,000' });
});

it('reads missing pay and deadline stored as null by MongoDB', () => {
  const row = remoteJob.parse({ source: 'Himalayas', title: 'IT Intern', company: 'Example',
    link: 'https://himalayas.app/job/test', published: 1700000000000, expires: null, pay: null, deadline: null });
  expect(jobFromMatch(row)).toMatchObject({ compensationStatus: 'unknown', deadline: null });
});
