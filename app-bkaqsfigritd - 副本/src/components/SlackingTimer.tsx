import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Fish, Timer, Pause } from 'lucide-react';

interface SlackingTimerProps {
  perSecond: number;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function formatMoney(value: number): string {
  return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function SlackingTimer({ perSecond }: SlackingTimerProps) {
  const [isSlacking, setIsSlacking] = useState(false);
  const [slackedSeconds, setSlackedSeconds] = useState(0);
  const [slackedMoney, setSlackedMoney] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startRef = useRef<number>(0);
  const prevSecondsRef = useRef<number>(0);

  const startSlacking = useCallback(() => {
    if (perSecond <= 0) return;
    setIsSlacking(true);
    startRef.current = Date.now() - prevSecondsRef.current * 1000;
    timerRef.current = setInterval(() => {
      const secs = (Date.now() - startRef.current) / 1000;
      prevSecondsRef.current = secs;
      setSlackedSeconds(secs);
      setSlackedMoney(secs * perSecond);
    }, 100);
  }, [perSecond]);

  const stopSlacking = useCallback(() => {
    setIsSlacking(false);
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }, []);

  const resetSlacking = useCallback(() => {
    stopSlacking();
    setSlackedSeconds(0);
    setSlackedMoney(0);
    prevSecondsRef.current = 0;
  }, [stopSlacking]);

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  return (
    <Card className="border-border bg-card/70 backdrop-blur-sm">
      <CardContent className="pt-5 pb-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Fish className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-semibold text-foreground">Slacking Timer</h3>
          </div>
          {isSlacking && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/20 animate-pulse">
              Slacking
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg bg-muted/30 p-3 text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Time Slacked</p>
            <p className="text-base font-semibold text-foreground mt-1">{formatDuration(slackedSeconds)}</p>
          </div>
          <div className="rounded-lg bg-muted/30 p-3 text-center">
            <p className="text-[10px] text-muted-foreground uppercase">Earned While Slacking</p>
            <p className="text-base font-bold text-primary mt-1">¥{formatMoney(slackedMoney)}</p>
          </div>
        </div>

        <div className="flex gap-2">
          {!isSlacking ? (
            <Button
              onClick={startSlacking}
              disabled={perSecond <= 0}
              className="flex-1 h-9 bg-accent/10 text-accent border border-accent/30 hover:bg-accent/20"
            >
              <Fish className="w-4 h-4 mr-1.5" />
              Start Slacking
            </Button>
          ) : (
            <Button
              onClick={stopSlacking}
              variant="outline"
              className="flex-1 h-9 border-border text-muted-foreground hover:text-foreground hover:bg-muted"
            >
              <Pause className="w-4 h-4 mr-1.5" />
              Stop Slacking
            </Button>
          )}
          <Button
            onClick={resetSlacking}
            variant="outline"
            className="h-9 px-4 border-border text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <Timer className="w-4 h-4" />
          </Button>
        </div>

        <p className="text-[10px] text-muted-foreground text-center">
          Slacking timer runs independently. Your main salary counter keeps ticking.
        </p>
      </CardContent>
    </Card>
  );
}
