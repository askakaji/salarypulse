// Chinese statutory holidays (easily updatable)
// Format: YYYY-MM-DD

export const CHINESE_HOLIDAYS: string[] = [
  // 2025 年春节：1.28 - 2.4
  '2025-01-28', '2025-01-29', '2025-01-30', '2025-01-31',
  '2025-02-01', '2025-02-02', '2025-02-03', '2025-02-04',
  // 2025 年清明节：4.4 - 4.6
  '2025-04-04', '2025-04-05', '2025-04-06',
  // 2025 年劳动节：5.1 - 5.5
  '2025-05-01', '2025-05-02', '2025-05-03', '2025-05-04', '2025-05-05',
  // 2025 年端午节：5.31 - 6.2
  '2025-05-31', '2025-06-01', '2025-06-02',
  // 2025 年中秋节+国庆节：10.1 - 10.8
  '2025-10-01', '2025-10-02', '2025-10-03', '2025-10-04',
  '2025-10-05', '2025-10-06', '2025-10-07', '2025-10-08',

  // 2026 年春节：2.17 - 2.24（预估）
  '2026-02-17', '2026-02-18', '2026-02-19', '2026-02-20',
  '2026-02-21', '2026-02-22', '2026-02-23', '2026-02-24',
  // 2026 年清明节：4.4 - 4.6
  '2026-04-04', '2026-04-05', '2026-04-06',
  // 2026 年劳动节：5.1 - 5.5
  '2026-05-01', '2026-05-02', '2026-05-03', '2026-05-04', '2026-05-05',
  // 2026 年端午节：6.19 - 6.21（预估）
  '2026-06-19', '2026-06-20', '2026-06-21',
  // 2026 年中秋节：9.25 - 9.27（预估）
  '2026-09-25', '2026-09-26', '2026-09-27',
  // 2026 年国庆节：10.1 - 10.7
  '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04',
  '2026-10-05', '2026-10-06', '2026-10-07',
];

const holidaySet = new Set(CHINESE_HOLIDAYS);

export function isHoliday(date: Date): boolean {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return holidaySet.has(`${y}-${m}-${d}`);
}

export function isWeekend(date: Date): boolean {
  const day = date.getDay();
  return day === 0 || day === 6;
}

export function isWorkDay(date: Date): boolean {
  return !isWeekend(date) && !isHoliday(date);
}

// Calculate workdays in a year
export function getWorkDaysInYear(year: number): number {
  let count = 0;
  const start = new Date(year, 0, 1);
  const end = new Date(year, 11, 31);
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    if (isWorkDay(d)) count++;
  }
  return count;
}

// Calculate total workdays from start year to current year
export function getTotalWorkDays(startYear: number, currentYear: number): number {
  let total = 0;
  for (let y = startYear; y <= currentYear; y++) {
    total += getWorkDaysInYear(y);
  }
  return total;
}

// Rough income tax estimation (not precise)
// Annual taxable income = annual salary - 60,000 threshold - social insurance (~22%)
export function estimateTax(annualSalary: number): { tax: number; rate: number; afterTax: number } {
  // Rough social insurance deduction (~22%)
  const socialInsurance = annualSalary * 0.22;
  // Tax threshold 60,000
  const threshold = 60000;
  const taxable = Math.max(0, annualSalary - socialInsurance - threshold);

  let tax = 0;
  let rate = 0;

  if (taxable <= 0) {
    tax = 0;
    rate = 0;
  } else if (taxable <= 36000) {
    rate = 0.03;
    tax = taxable * rate;
  } else if (taxable <= 144000) {
    rate = 0.1;
    tax = 36000 * 0.03 + (taxable - 36000) * 0.1;
  } else if (taxable <= 300000) {
    rate = 0.2;
    tax = 36000 * 0.03 + 108000 * 0.1 + (taxable - 144000) * 0.2;
  } else if (taxable <= 420000) {
    rate = 0.25;
    tax = 36000 * 0.03 + 108000 * 0.1 + 156000 * 0.2 + (taxable - 300000) * 0.25;
  } else if (taxable <= 660000) {
    rate = 0.3;
    tax = 36000 * 0.03 + 108000 * 0.1 + 156000 * 0.2 + 120000 * 0.25 + (taxable - 420000) * 0.3;
  } else if (taxable <= 960000) {
    rate = 0.35;
    tax = 36000 * 0.03 + 108000 * 0.1 + 156000 * 0.2 + 120000 * 0.25 + 240000 * 0.3 + (taxable - 660000) * 0.35;
  } else {
    rate = 0.45;
    tax = 36000 * 0.03 + 108000 * 0.1 + 156000 * 0.2 + 120000 * 0.25 + 240000 * 0.3 + 300000 * 0.35 + (taxable - 960000) * 0.45;
  }

  const afterTax = annualSalary - socialInsurance - tax;
  return { tax: Math.round(tax), rate, afterTax: Math.round(afterTax) };
}
