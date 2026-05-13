import { useState, useEffect, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import CoinAnimation from '@/components/CoinAnimation';
import MiningCharacter from '@/components/MiningCharacter';
import SharePoster from '@/components/SharePoster';
import SlackingTimer from '@/components/SlackingTimer';
import OffworkTimer from '@/components/OffworkTimer';
import { toast } from 'sonner';
import { Play, RotateCcw, Volume2, VolumeX, Share2, ChevronDown, ChevronUp, Zap } from 'lucide-react';
import { estimateTax, getWorkDaysInYear } from '@/data/holidays';
import { getNextQuote } from '@/data/quotes';
import {
  CURRENCIES,
  DEFAULT_CURRENCY,
  getCurrencyByCode,
  formatCurrency,
  convertFromCNY,
  type Currency,
} from '@/data/currencies';

type SalaryMode = 'monthly' | 'yearly';

interface RichPreset {
  label: string;
  mode: SalaryMode;
  salary: string;
  weeklyHours: string;
}

const RICH_PRESETS: RichPreset[] = [
  { label: '¥50K / month', mode: 'monthly', salary: '50000', weeklyHours: '40' },
  { label: '¥100K / month', mode: 'monthly', salary: '100000', weeklyHours: '40' },
  { label: '¥500K / year', mode: 'yearly', salary: '500000', weeklyHours: '40' },
  { label: '¥1M / year', mode: 'yearly', salary: '1000000', weeklyHours: '40' },
];

const STORAGE_KEYS = {
  salary: 'salary_salary',
  mode: 'salary_mode',
  weeklyHours: 'salary_weekly_hours',
  startYear: 'salary_start_year',
  retireAge: 'salary_retire_age',
  currency: 'salary_currency',
};

function formatSalary(value: number, currency: Currency): string {
  return formatCurrency(value, currency);
}

function formatSalaryRaw(value: number, currency: Currency): string {
  // Same as formatSalary but for per-second display (always 4 decimal precision)
  const converted = convertFromCNY(value, currency);
  if (currency.code === 'JPY' || currency.code === 'KRW') {
    return converted.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  }
  return converted.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function formatNumber(val: number): string {
  return val.toLocaleString('en-US', { maximumFractionDigits: 0 });
}

// Metal ding sound engine
class MetalDingEngine {
  private ctx: AudioContext | null = null;
  private intervalId: ReturnType<typeof setInterval> | null = null;
  private running = false;
  private volume = 0.2;

  start() {
    if (this.running) return;
    try {
      this.ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      this.running = true;

      this.intervalId = setInterval(() => {
        if (!this.ctx) return;
        const t = this.ctx.currentTime;

        const main = this.ctx.createOscillator();
        const mainGain = this.ctx.createGain();
        main.connect(mainGain);
        mainGain.connect(this.ctx.destination);
        main.type = 'triangle';
        main.frequency.value = 2200 + Math.random() * 600;
        mainGain.gain.setValueAtTime(0, t);
        mainGain.gain.linearRampToValueAtTime(this.volume, t + 0.003);
        mainGain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
        main.start(t);
        main.stop(t + 0.12);

        const harmonic = this.ctx.createOscillator();
        const harmGain = this.ctx.createGain();
        harmonic.connect(harmGain);
        harmGain.connect(this.ctx.destination);
        harmonic.type = 'sine';
        harmonic.frequency.value = 4400 + Math.random() * 800;
        harmGain.gain.setValueAtTime(0, t);
        harmGain.gain.linearRampToValueAtTime(this.volume * 0.35, t + 0.002);
        harmGain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
        harmonic.start(t);
        harmonic.stop(t + 0.06);

        const echo = this.ctx.createOscillator();
        const echoGain = this.ctx.createGain();
        echo.connect(echoGain);
        echoGain.connect(this.ctx.destination);
        echo.type = 'triangle';
        echo.frequency.value = 1600 + Math.random() * 300;
        echoGain.gain.setValueAtTime(0, t + 0.15);
        echoGain.gain.linearRampToValueAtTime(this.volume * 0.45, t + 0.16);
        echoGain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        echo.start(t + 0.15);
        echo.stop(t + 0.35);
      }, 650);
    } catch {
      // Silently ignore
    }
  }

  stop() {
    this.running = false;
    if (this.intervalId) { clearInterval(this.intervalId); this.intervalId = null; }
    if (this.ctx) { try { this.ctx.close(); } catch { /* ignore */ } this.ctx = null; }
  }

  setMuted(muted: boolean) { this.volume = muted ? 0 : 0.2; }
}

const soundEngine = new MetalDingEngine();

export default function SalaryCalculator() {
  const currentYear = new Date().getFullYear();

  const [mode, setMode] = useState<SalaryMode>(() => {
    try { return (localStorage.getItem(STORAGE_KEYS.mode) as SalaryMode) || 'monthly'; } catch { return 'monthly'; }
  });
  const [salaryInput, setSalaryInput] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEYS.salary) || ''; } catch { return ''; }
  });
  const [weeklyHours, setWeeklyHours] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEYS.weeklyHours) || '40'; } catch { return '40'; }
  });
  const [currency, setCurrency] = useState<Currency>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.currency);
      return saved ? getCurrencyByCode(saved) : DEFAULT_CURRENCY;
    } catch { return DEFAULT_CURRENCY; }
  });

  const [startYear, setStartYear] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEYS.startYear) || ''; } catch { return ''; }
  });
  const [retireAge, setRetireAge] = useState(() => {
    try { return localStorage.getItem(STORAGE_KEYS.retireAge) || '65'; } catch { return '65'; }
  });
  const [showLifeStats, setShowLifeStats] = useState(false);

  const [isRunning, setIsRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [currentSalary, setCurrentSalary] = useState(0);
  const [coinTrigger, setCoinTrigger] = useState(false);
  const [isSalaryFlashing, setIsSalaryFlashing] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [quote, setQuote] = useState('');

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastMilestoneRef = useRef<number>(0);
  const secondsPerEarningRef = useRef<number>(0);
  const coinTriggerTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quoteTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.salary, salaryInput);
      localStorage.setItem(STORAGE_KEYS.mode, mode);
      localStorage.setItem(STORAGE_KEYS.weeklyHours, weeklyHours);
      localStorage.setItem(STORAGE_KEYS.startYear, startYear);
      localStorage.setItem(STORAGE_KEYS.retireAge, retireAge);
      localStorage.setItem(STORAGE_KEYS.currency, currency.code);
    } catch { /* ignore */ }
  }, [salaryInput, mode, weeklyHours, startYear, retireAge, currency]);

  const calcPerSecond = useCallback((salary: number, hours: number): number => {
    const annualSalary = mode === 'monthly' ? salary * 12 : salary;
    const workDays = getWorkDaysInYear(currentYear);
    const dailyHours = hours / 5;
    const annualWorkHours = workDays * dailyHours;
    return annualSalary / (annualWorkHours * 3600);
  }, [mode, currentYear]);

  const calcRates = useCallback((salary: number, hours: number) => {
    const perSecond = calcPerSecond(salary, hours);
    return {
      perSecond,
      perMinute: perSecond * 60,
      perHour: perSecond * 3600,
    };
  }, [calcPerSecond]);

  const lifeStats = useCallback(() => {
    const sy = parseInt(startYear);
    const ra = parseInt(retireAge);
    const salary = parseFloat(salaryInput);
    if (!sy || isNaN(ra) || !salary) return null;

    const yearsWorked = Math.max(0, currentYear - sy);
    const startAge = 22;
    const currentAge = startAge + yearsWorked;
    const yearsRemaining = Math.max(0, ra - currentAge);
    const totalWorkYears = ra - startAge;
    const progress = totalWorkYears > 0 ? Math.min(100, (yearsWorked / totalWorkYears) * 100) : 0;

    const annualSalary = mode === 'monthly' ? salary * 12 : salary;
    const totalPreTax = annualSalary * yearsWorked;
    const taxInfo = estimateTax(annualSalary);
    const totalAfterTax = taxInfo.afterTax * yearsWorked;

    return {
      yearsWorked,
      yearsRemaining,
      totalWorkYears,
      progress: Math.round(progress * 10) / 10,
      totalPreTax,
      totalAfterTax,
      currentAge,
      retirementAge: ra,
    };
  }, [startYear, retireAge, salaryInput, mode, currentYear]);

  const triggerCoin = useCallback(() => {
    setCoinTrigger(true);
    setIsSalaryFlashing(true);
    if (coinTriggerTimeoutRef.current) clearTimeout(coinTriggerTimeoutRef.current);
    coinTriggerTimeoutRef.current = setTimeout(() => {
      setCoinTrigger(false);
      setIsSalaryFlashing(false);
    }, 300);
  }, []);

  const rotateQuote = useCallback(() => {
    const stats = lifeStats();
    const replacements: Record<string, string> = {};
    if (stats) {
      replacements.progress = String(Math.round(stats.progress));
      replacements.years = String(stats.yearsRemaining);
    }
    setQuote(getNextQuote(replacements));
  }, [lifeStats]);

  useEffect(() => {
    rotateQuote();
    quoteTimerRef.current = setInterval(rotateQuote, 8000);
    return () => {
      if (quoteTimerRef.current) clearInterval(quoteTimerRef.current);
    };
  }, [rotateQuote]);

  const handleStart = () => {
    const salary = parseFloat(salaryInput);
    const hours = parseFloat(weeklyHours);

    if (!salaryInput || isNaN(salary) || salary <= 0) {
      toast.error('Please enter a valid salary amount');
      return;
    }
    if (!weeklyHours || isNaN(hours) || hours <= 0 || hours > 168) {
      toast.error('Weekly hours must be between 1 and 168');
      return;
    }

    if (isRunning) return;

    secondsPerEarningRef.current = calcPerSecond(salary, hours);
    startTimeRef.current = Date.now() - elapsed * 1000;
    lastMilestoneRef.current = Math.floor(currentSalary / 10);

    setIsRunning(true);
    if (!muted) soundEngine.start();

    timerRef.current = setInterval(() => {
      const secs = (Date.now() - startTimeRef.current) / 1000;
      const earned = secs * secondsPerEarningRef.current;
      setElapsed(secs);
      setCurrentSalary(earned);

      const currentMilestone = Math.floor(earned / 10);
      if (currentMilestone > lastMilestoneRef.current && earned >= 10) {
        lastMilestoneRef.current = currentMilestone;
        triggerCoin();
      }
    }, 80);
  };

  const handleReset = useCallback(() => {
    setIsRunning(false);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
    soundEngine.stop();
    setElapsed(0);
    setCurrentSalary(0);
    lastMilestoneRef.current = 0;
    setShowShare(false);
  }, []);

  const toggleMute = () => {
    setMuted(v => {
      const next = !v;
      soundEngine.setMuted(next);
      if (isRunning) {
        if (next) soundEngine.stop();
        else soundEngine.start();
      }
      return next;
    });
  };

  const applyPreset = (preset: RichPreset) => {
    if (isRunning) handleReset();
    setMode(preset.mode);
    setSalaryInput(preset.salary);
    setWeeklyHours(preset.weeklyHours);
    toast.success(`${preset.label} preset applied`);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (coinTriggerTimeoutRef.current) clearTimeout(coinTriggerTimeoutRef.current);
      if (quoteTimerRef.current) clearInterval(quoteTimerRef.current);
      soundEngine.stop();
    };
  }, []);

  useEffect(() => {
    const handleUnload = () => {
      try {
        Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
      } catch { /* ignore */ }
      soundEngine.stop();
    };
    window.addEventListener('beforeunload', handleUnload);
    return () => window.removeEventListener('beforeunload', handleUnload);
  }, []);

  const handleParamChange = () => {
    if (isRunning) handleReset();
  };

  const rates = (() => {
    const salary = parseFloat(salaryInput);
    const hours = parseFloat(weeklyHours);
    if (!salary || !hours) return null;
    return calcRates(salary, hours);
  })();

  const taxInfo = (() => {
    const salary = parseFloat(salaryInput);
    if (!salary) return null;
    const annual = mode === 'monthly' ? salary * 12 : salary;
    return estimateTax(annual);
  })();

  const life = lifeStats();

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-6 space-y-5">
      <CoinAnimation trigger={coinTrigger} count={150} currency={currency} />

      {/* Main salary display */}
      <Card className="border-2 border-primary/30 bg-card/70 backdrop-blur-sm overflow-hidden">
        <CardContent className="pt-7 pb-5 text-center relative">
          <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="absolute rounded-full bg-accent/20"
                style={{
                  width: `${2 + Math.random() * 4}px`,
                  height: `${2 + Math.random() * 4}px`,
                  top: `${Math.random() * 100}%`,
                  left: `${Math.random() * 100}%`,
                  animation: `star-twinkle ${2 + Math.random() * 3}s ease-in-out infinite`,
                  animationDelay: `${Math.random() * 2}s`,
                }}
              />
            ))}
          </div>

          <p className="text-xs text-accent/70 mb-2 tracking-wide text-balance">
            Every Second Counts
          </p>

          <p className="text-xs text-muted-foreground mb-3 uppercase tracking-widest">Earned Today</p>
          <div className={`salary-number text-5xl md:text-6xl font-bold gradient-text-gold ${isSalaryFlashing ? 'salary-flash' : ''}`}>
            {formatSalary(convertFromCNY(currentSalary, currency), currency)}
          </div>

          {/* Currency indicator badge */}
          <div className="flex items-center justify-center gap-1.5 mt-2">
            <span className="text-sm">{currency.flag}</span>
            <span className="text-xs text-muted-foreground font-medium">{currency.code}</span>
            {currency.code !== 'CNY' && (
              <span className="text-[10px] text-muted-foreground/60 ml-1">
                (1 CNY = {currency.rateToCNY} {currency.code})
              </span>
            )}
          </div>

          <div className="flex items-center justify-center gap-4 mt-2 text-xs text-muted-foreground">
            <span>Elapsed {formatDuration(elapsed)}</span>
            {secondsPerEarningRef.current > 0 && (
              <span className="text-primary font-mono">
                {currency.symbol}{formatSalaryRaw(secondsPerEarningRef.current, currency)}/sec
              </span>
            )}
          </div>

          {/* Multi-dimensional salary */}
          {rates && (
            <div className="mt-4 pt-3 border-t border-border/50 grid grid-cols-3 gap-2">
              <div>
                <p className="text-[10px] text-muted-foreground uppercase">Hourly</p>
                <p className="text-sm font-semibold text-foreground salary-number">
                  {formatSalary(convertFromCNY(rates.perHour, currency), currency)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase">Per Minute</p>
                <p className="text-sm font-semibold text-foreground salary-number">
                  {formatSalary(convertFromCNY(rates.perMinute, currency), currency)}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground uppercase">Per Second</p>
                <p className="text-sm font-semibold text-primary salary-number">
                  {formatSalary(convertFromCNY(rates.perSecond, currency), currency)}
                </p>
              </div>
            </div>
          )}

          {/* After-tax estimate */}
          {taxInfo && (
            <div className="mt-3 px-3 py-2 rounded-lg bg-muted/30 text-xs text-muted-foreground">
              After-tax Annual: {formatSalary(convertFromCNY(taxInfo.afterTax, currency), currency)}
              {' '}｜ Tax: {formatSalary(convertFromCNY(taxInfo.tax, currency), currency)} ({Math.round(taxInfo.rate * 100)}%)
            </div>
          )}

          {quote && (
            <p className="mt-3 text-xs text-accent/80 italic animate-in fade-in duration-700 text-balance">
              "{quote}"
            </p>
          )}
        </CardContent>
      </Card>

      {/* Mining character */}
      {isRunning && (
        <div className="flex flex-col items-center gap-2 animate-in fade-in duration-500">
          <MiningCharacter />
          <p className="text-xs text-muted-foreground">Ding ding ding... Mining those coins</p>
        </div>
      )}

      {/* Settings */}
      <Card className="border-border bg-card/70 backdrop-blur-sm">
        <CardContent className="pt-6 space-y-5">
          {/* Rich mode presets */}
          <div className="space-y-2">
            <Label className="text-sm font-normal text-muted-foreground">Quick Presets</Label>
            <div className="flex flex-wrap gap-2">
              {RICH_PRESETS.map(preset => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-accent/10 text-accent border border-accent/30 hover:bg-accent/20 transition-colors flex items-center gap-1"
                >
                  <Zap className="w-3 h-3" />
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Currency selector */}
          <div className="space-y-1.5">
            <Label className="text-sm font-normal text-muted-foreground">Display Currency</Label>
            <Select
              value={currency.code}
              onValueChange={code => {
                setCurrency(getCurrencyByCode(code));
                toast.success(`Currency switched to ${getCurrencyByCode(code).name}`);
              }}
            >
              <SelectTrigger className="bg-input border-border text-foreground focus:border-primary h-10">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-popover border-border">
                {CURRENCIES.map(c => (
                  <SelectItem key={c.code} value={c.code} className="text-foreground focus:bg-muted">
                    <span className="flex items-center gap-2">
                      <span>{c.flag}</span>
                      <span className="font-medium">{c.code}</span>
                      <span className="text-muted-foreground text-xs">{c.symbol} · {c.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {currency.code !== 'CNY' && (
              <p className="text-[11px] text-muted-foreground">
                Salary input stays in CNY. Display is converted in real-time.
              </p>
            )}
          </div>

          {/* Salary mode */}
          <div className="space-y-2">
            <Label className="text-sm font-normal text-muted-foreground">Salary Type</Label>
            <RadioGroup
              value={mode}
              onValueChange={v => { setMode(v as SalaryMode); handleParamChange(); }}
              className="flex gap-4"
            >
              <div className="flex items-center gap-2 min-h-12">
                <RadioGroupItem value="monthly" id="monthly" />
                <Label htmlFor="monthly" className="cursor-pointer text-foreground">Monthly</Label>
              </div>
              <div className="flex items-center gap-2 min-h-12">
                <RadioGroupItem value="yearly" id="yearly" />
                <Label htmlFor="yearly" className="cursor-pointer text-foreground">Yearly</Label>
              </div>
            </RadioGroup>
          </div>

          {/* Salary amount */}
          <div className="space-y-1.5">
            <Label htmlFor="salary" className="text-sm font-normal text-muted-foreground">
              {mode === 'monthly' ? 'Monthly Salary (CNY ¥)' : 'Annual Salary (CNY ¥)'}
            </Label>
            <Input
              id="salary"
              type="number"
              min="0"
              placeholder={mode === 'monthly' ? 'e.g. 8000' : 'e.g. 100000'}
              value={salaryInput}
              onChange={e => { setSalaryInput(e.target.value); if (isRunning) handleParamChange(); }}
              className="bg-input border-border text-foreground placeholder:text-muted-foreground focus:border-primary px-3"
            />
          </div>

          {/* Weekly hours */}
          <div className="space-y-1.5">
            <Label htmlFor="weekly-hours" className="text-sm font-normal text-muted-foreground">Weekly Work Hours</Label>
            <Input
              id="weekly-hours"
              type="number"
              min="1"
              max="168"
              placeholder="40"
              value={weeklyHours}
              onChange={e => { setWeeklyHours(e.target.value); if (isRunning) handleParamChange(); }}
              className="bg-input border-border text-foreground placeholder:text-muted-foreground focus:border-primary px-3"
            />
            <p className="text-xs text-muted-foreground">Default 40 hrs/week. Weekends and holidays excluded automatically.</p>
          </div>

          {/* Start year */}
          <div className="space-y-1.5">
            <Label htmlFor="start-year" className="text-sm font-normal text-muted-foreground">
              Career Start Year <span className="text-muted-foreground/60">(optional)</span>
            </Label>
            <Input
              id="start-year"
              type="number"
              min="1950"
              max={currentYear}
              placeholder={`e.g. ${currentYear - 5}`}
              value={startYear}
              onChange={e => setStartYear(e.target.value)}
              className="bg-input border-border text-foreground placeholder:text-muted-foreground focus:border-primary px-3"
            />
          </div>

          {/* Retirement age */}
          <div className="space-y-1.5">
            <Label htmlFor="retire-age" className="text-sm font-normal text-muted-foreground">
              Expected Retirement Age <span className="text-muted-foreground/60">(optional, default 65)</span>
            </Label>
            <Input
              id="retire-age"
              type="number"
              min="40"
              max="100"
              placeholder="65"
              value={retireAge}
              onChange={e => setRetireAge(e.target.value)}
              className="bg-input border-border text-foreground placeholder:text-muted-foreground focus:border-primary px-3"
            />
          </div>

          {/* Core controls */}
          <div className="flex gap-3 pt-1">
            <Button
              onClick={handleStart}
              disabled={isRunning}
              className="flex-1 h-11 bg-primary text-primary-foreground hover:bg-primary/90 font-medium disabled:opacity-50"
            >
              <Play className="w-4 h-4 mr-2" />
              {isRunning ? 'Running...' : 'Start'}
            </Button>
            <Button
              onClick={handleReset}
              variant="outline"
              className="h-11 px-6 border-destructive/40 text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              Reset
            </Button>
            <Button
              onClick={toggleMute}
              variant="outline"
              className="h-11 px-4 border-border text-muted-foreground hover:text-foreground hover:bg-muted"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Sub-features: Slacking & Off-work timers */}
      {rates && (
        <div className="grid grid-cols-1 gap-4">
          <SlackingTimer perSecond={rates.perSecond} />
          <OffworkTimer weeklyHours={parseFloat(weeklyHours) || 40} />
        </div>
      )}

      {/* Life earnings & work progress */}
      {life && (
        <Card className="border-border bg-card/70 backdrop-blur-sm">
          <CardContent className="pt-5 pb-5 space-y-4">
            <button
              type="button"
              onClick={() => setShowLifeStats(v => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <div>
                <h3 className="text-sm font-semibold text-foreground">Life Earnings & Work Progress</h3>
                <p className="text-xs text-muted-foreground mt-0.5">Tap to view your career stats</p>
              </div>
              {showLifeStats ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
            </button>

            {showLifeStats && (
              <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Work Progress</span>
                    <span className="text-accent font-semibold">{life.progress}%</span>
                  </div>
                  <Progress value={life.progress} className="h-2.5 bg-muted" />
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>Worked {life.yearsWorked} years</span>
                    <span>{life.yearsRemaining} years to go</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-muted/30 p-3 text-center">
                    <p className="text-[10px] text-muted-foreground uppercase">Total Pre-tax</p>
                    <p className="text-base font-bold text-foreground salary-number mt-1">
                      {formatSalary(convertFromCNY(life.totalPreTax, currency), currency)}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/30 p-3 text-center">
                    <p className="text-[10px] text-muted-foreground uppercase">Total After-tax</p>
                    <p className="text-base font-bold text-primary salary-number mt-1">
                      {formatSalary(convertFromCNY(life.totalAfterTax, currency), currency)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Total Work Time</span>
                    <span className="text-foreground">{life.yearsWorked} yrs / {life.yearsWorked * 12} mos / {formatNumber(life.yearsWorked * getWorkDaysInYear(currentYear))} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Retirement Age</span>
                    <span className="text-foreground">{life.retirementAge}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Current Age (est.)</span>
                    <span className="text-foreground">{life.currentAge}</span>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Share button */}
      {currentSalary > 0 && (
        <div className="text-center">
          <Button
            onClick={() => setShowShare(v => !v)}
            variant="outline"
            className="border-accent/40 text-accent hover:bg-accent/10 hover:text-accent"
          >
            <Share2 className="w-4 h-4 mr-2" />
            {showShare ? 'Hide Poster' : 'Generate Share Poster'}
          </Button>
        </div>
      )}

      {showShare && currentSalary > 0 && rates && (
        <SharePoster
          data={{
            perSecond: rates.perSecond,
            totalEarned: currentSalary,
            elapsedSeconds: elapsed,
          }}
        />
      )}

      {/* Privacy notice */}
      <div className="privacy-notice rounded-xl px-5 py-4 text-center">
        <p className="text-xs text-muted-foreground leading-relaxed text-pretty">
          <span className="text-accent font-medium">100% Free</span>. All data stays in your browser's local storage only. No server uploads. No personal data collection. Cleared automatically when you close the page. Weekends and statutory holidays are excluded from calculations.
        </p>
      </div>
    </div>
  );
}
