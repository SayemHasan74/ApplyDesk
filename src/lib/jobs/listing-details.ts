import { isValidDateString } from '../date-only';

export function statedDeadline(text: string) {
  const value = text.match(/(?:deadline|apply by|last date(?: to apply)?)(?:\s+is)?\s*[:–-]?\s*(\d{4}-\d\d-\d\d|\d{1,2}(?:st|nd|rd|th)?\s+[a-z]{3,9}[,\s]+\d{4}|[a-z]{3,9}\s+\d{1,2}(?:st|nd|rd|th)?[,\s]+\d{4})/i)?.[1];
  if (!value) return;
  if (isValidDateString(value)) return value;
  const parts = value.replace(/(\d)(st|nd|rd|th)\b/i, '$1').split(/[,\s]+/);
  if (parts.length !== 3) return;
  const [day, name] = /^\d/.test(parts[0]) ? parts : [parts[1], parts[0]];
  const month = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'].indexOf(name.slice(0, 3).toLowerCase()) + 1;
  const date = [parts[2], String(month).padStart(2, '0'), day.padStart(2, '0')].join('-');
  return isValidDateString(date) ? date : undefined;
}

export function listingPay(text: string, salary?: unknown): string | undefined {
  const clean = text.replace(/\s+/g, ' ');
  if (/\b(?:unpaid (?:role|position|internship)|no stipend|without (?:a )?stipend|stipend\s*[:–-]\s*(?:none|unpaid|no\b)|internship\s*(?:is|:|-|\()\s*unpaid)\b/i.test(clean)) return 'Unpaid';
  if (typeof salary === 'string' && salary.trim() && !/^(?:n\/?a|not (?:stated|disclosed|specified)|0|-+)$/i.test(salary.trim())) {
    return salary.trim().slice(0, 160);
  }
  const pay = clean.match(/(?:stipend|salary|compensation|pay range|monthly allowance)\s*(?:is|of|range)?\s*[:–-]?\s*(negotiable|(?:BDT|Tk\.?|USD|EUR|INR|৳|₹|\$|€|£)\s*\d[\d,.]*k?(?:\s*(?:-|–|to)\s*(?:BDT|Tk\.?|USD|EUR|INR|৳|₹|\$|€|£)?\s*\d[\d,.]*k?)?(?:\s*(?:per |\/|\()?(?:monthly|month|mo\b|hourly|hour|hr\b|annual|yearly|year)\)?)?|\d[\d,]*\s*(?:BDT|Tk\.?|INR|taka)(?: per month)?)/i);
  if (pay) return pay[1].trim().replace(/[.,]$/, '');
  if (/\b(?:paid internship|paid intern|stipend provided|performance-based stipend)\b/i.test(clean)) return 'Paid, amount not stated';
}

export function salaryRange(row: Record<string, unknown>) {
  const amount = (n: unknown) => typeof n === 'number' && n > 0 ? n.toLocaleString('en-US') : '';
  const min = amount(row.minSalary);
  const max = amount(row.maxSalary);
  if (!min && !max) return;
  const range = min && max ? (min === max ? min : min + '–' + max) : min ? 'from ' + min : 'up to ' + max;
  return [row.currency, range, row.salaryPeriod].filter((item) => typeof item === 'string' && item).join(' ').slice(0, 160);
}
