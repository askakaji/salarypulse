export interface Currency {
  code: string;
  symbol: string;
  name: string;
  flag: string;
  /** Exchange rate: 1 CNY = N units of this currency */
  rateToCNY: number;
  locale: string;
  /** Background color theme for banknotes of this currency */
  noteColor: string;
  noteColorDark: string;
}

export const CURRENCIES: Currency[] = [
  {
    code: 'CNY',
    symbol: '¥',
    name: 'Chinese Yuan',
    flag: '🇨🇳',
    rateToCNY: 1,
    locale: 'zh-CN',
    noteColor: '#c8a84b',
    noteColorDark: '#9a7a2a',
  },
  {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    flag: '🇺🇸',
    rateToCNY: 0.138,
    locale: 'en-US',
    noteColor: '#3d8f4e',
    noteColorDark: '#1e5c2d',
  },
  {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    flag: '🇪🇺',
    rateToCNY: 0.127,
    locale: 'de-DE',
    noteColor: '#4a7fc1',
    noteColorDark: '#2a4f8a',
  },
  {
    code: 'JPY',
    symbol: '¥',
    name: 'Japanese Yen',
    flag: '🇯🇵',
    rateToCNY: 20.8,
    locale: 'ja-JP',
    noteColor: '#8b5c9e',
    noteColorDark: '#5a2e70',
  },
  {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    flag: '🇬🇧',
    rateToCNY: 0.109,
    locale: 'en-GB',
    noteColor: '#c05060',
    noteColorDark: '#8a2535',
  },
  {
    code: 'KRW',
    symbol: '₩',
    name: 'Korean Won',
    flag: '🇰🇷',
    rateToCNY: 188,
    locale: 'ko-KR',
    noteColor: '#3b7a8c',
    noteColorDark: '#1e4a5a',
  },
  {
    code: 'HKD',
    symbol: 'HK$',
    name: 'Hong Kong Dollar',
    flag: '🇭🇰',
    rateToCNY: 1.08,
    locale: 'zh-HK',
    noteColor: '#7a5c3a',
    noteColorDark: '#4a3018',
  },
  {
    code: 'SGD',
    symbol: 'S$',
    name: 'Singapore Dollar',
    flag: '🇸🇬',
    rateToCNY: 0.185,
    locale: 'en-SG',
    noteColor: '#c06030',
    noteColorDark: '#8a3810',
  },
];

export const DEFAULT_CURRENCY = CURRENCIES[0];

export function getCurrencyByCode(code: string): Currency {
  return CURRENCIES.find(c => c.code === code) ?? DEFAULT_CURRENCY;
}

/** Format a value in its native currency */
export function formatCurrency(value: number, currency: Currency): string {
  try {
    return new Intl.NumberFormat(currency.locale, {
      style: 'currency',
      currency: currency.code,
      minimumFractionDigits: currency.code === 'JPY' || currency.code === 'KRW' ? 0 : 2,
      maximumFractionDigits: currency.code === 'JPY' || currency.code === 'KRW' ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency.symbol}${value.toFixed(2)}`;
  }
}

/** Convert CNY amount to target currency */
export function convertFromCNY(cnyAmount: number, currency: Currency): number {
  return cnyAmount * currency.rateToCNY;
}
