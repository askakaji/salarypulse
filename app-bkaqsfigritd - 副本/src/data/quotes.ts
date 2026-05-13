export const WORKER_QUOTES: string[] = [
  'Every second counts. Every penny matters.',
  'Work progress: {progress}% — only {years} years to go.',
  'You can\'t earn what you don\'t know, but you can earn every second you own.',
  'Another day, another dollar... or a fraction of it.',
  'Time is money, and right now you are very expensive.',
  'Keep going — raises happen. Slower than inflation, but they happen.',
  'How fast you earn defines how long your weekend feels.',
  'The boss\'s promises are more imaginary than your paycheck.',
  'Either making money, or on the way to making money.',
  'Trade time for money, trade money for time. Repeat.',
  'Your time is valuable. Every second is working for you right now.',
  'We work so we don\'t have to work someday.',
  'Only {years} years away from financial freedom... probably.',
  'The money you earn at night barely covers the health cost.',
  'One minute of work, sixty seconds of... more work.',
  'Money is hard to make. Spend it wisely.',
  'No work today, no money tomorrow.',
  'Hard work doesn\'t guarantee success, but it guarantees you tried.',
  'Overtime is a privilege when the pay is right.',
  'Your salary is the CEO\'s inspiration budget.',
  'We go to work so we can leave work.',
  'The meaning of life? Making bank.',
  'No difficult job, only brave workers.',
  'Good morning, hustler.',
  'Earning looks the same. Losing money has endless creativity.',
  'You reap what you sow. Just not necessarily for yourself.',
  'Efficiency that makes investors cry tears of joy.',
  'Salary is the floor. Side hustle is the ceiling.',
  'Money can\'t buy happiness, but poverty can\'t buy anything.',
  'You earn slower than you spend. It\'s science.',
  'You sell sunsets to afford a glimpse of dawn.',
  'Adulting breaks down at the payroll line.',
  'Salary up by $1, prices up by $10. Math is cruel.',
  'Either earning, or planning how to earn.',
  'Every effort today is a gift to your future self.',
  'Low pay, high hope — well, maybe not.',
  'The ultimate worker skill: getting paid while slacking.',
  'The point of earning? Having the power to say no.',
  'If hard work was everything, donkeys would run the world.',
  'You think you\'re moving bricks. Bricks are moving you.',
  'Life is more than the daily grind — there are bills too.',
  'Work to live, but living feels like work.',
  'Life is a play. We gather because of fate. We work because of rent.',
  'Poverty limits imagination. Work expands endurance.',
  'Money isn\'t everything, but everything needs money.',
  'Everyone carries a load. Some carry a mortgage.',
  'Every second of yours is funding someone else\'s dream.',
  'Since you chose the road, keep earning through the storm.',
  'Work is temporary. Being broke is eternal.',
];

// 获取随机文案，支持占位符替换
export function getRandomQuote(replacements?: Record<string, string>): string {
  const idx = Math.floor(Math.random() * WORKER_QUOTES.length);
  let quote = WORKER_QUOTES[idx];
  if (replacements) {
    Object.entries(replacements).forEach(([key, val]) => {
      quote = quote.replace(new RegExp(`{${key}}`, 'g'), val);
    });
  }
  return quote;
}

// 循环获取下一条
let quoteIndex = 0;
export function getNextQuote(replacements?: Record<string, string>): string {
  quoteIndex = (quoteIndex + 1) % WORKER_QUOTES.length;
  let quote = WORKER_QUOTES[quoteIndex];
  if (replacements) {
    Object.entries(replacements).forEach(([key, val]) => {
      quote = quote.replace(new RegExp(`{${key}}`, 'g'), val);
    });
  }
  return quote;
}
