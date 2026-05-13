import { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Clock, Briefcase } from 'lucide-react';

interface OffworkTimerProps {
  weeklyHours: number;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getEndTimeHours(startHour: number, startMin: number, dailyHours: number): [number, number] {
  const totalMinutes = startHour * 60 + startMin + dailyHours * 60;
  return [Math.floor(totalMinutes / 60), totalMinutes % 60];
}

export default function OffworkTimer({ weeklyHours }: OffworkTimerProps) {
  const [startHour, setStartHour] = useState('9');
  const [startMin, setStartMin] = useState('00');
  const [now, setNow] = useState(new Date());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const dailyHours = weeklyHours > 0 ? weeklyHours / 5 : 8;
  const [endH, endM] = getEndTimeHours(parseInt(startHour) || 9, parseInt(startMin) || 0, dailyHours);

  useEffect(() => {
    timerRef.current = setInterval(() => setNow(new Date()), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const currentH = now.getHours();
  const currentM = now.getMinutes();
  const currentS = now.getSeconds();
  const currentTotal = currentH * 3600 + currentM * 60 + currentS;
  const endTotal = endH * 3600 + endM * 60;

  let remainingSeconds = endTotal - currentTotal;
  let isOffWork = false;

  if (remainingSeconds <= 0) {
    remainingSeconds += 24 * 3600;
    isOffWork = true;
  }

  const remH = Math.floor(remainingSeconds / 3600);
  const remM = Math.floor((remainingSeconds % 3600) / 60);
  const remS = remainingSeconds % 60;

  const progress = isOffWork
    ? 100
    : Math.min(100, Math.max(0, ((currentTotal - (parseInt(startHour) * 3600 + parseInt(startMin) * 60)) / (endTotal - (parseInt(startHour) * 3600 + parseInt(startMin) * 60))) * 100));

  return (
    <Card className="border-border bg-card/70 backdrop-blur-sm">
      <CardContent className="pt-5 pb-5 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-semibold text-foreground">Off-Work Countdown</h3>
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Briefcase className="w-3.5 h-3.5" />
          <span>Start {pad2(parseInt(startHour) || 9)}:{pad2(parseInt(startMin) || 0)}</span>
          <span>·</span>
          <span>End {pad2(endH)}:{pad2(endM)}</span>
          <span>·</span>
          <span>{dailyHours.toFixed(1)}h / day</span>
        </div>

        <div className="text-center py-2">
          {isOffWork ? (
            <div>
              <p className="text-xl font-bold text-green-400">Off Work!</p>
              <p className="text-xs text-muted-foreground mt-1">
                Next shift in {remH}h {remM}m {remS}s
              </p>
            </div>
          ) : (
            <div>
              <p className="text-xs text-muted-foreground mb-1">Time until freedom</p>
              <p className="text-3xl font-bold gradient-text-gold">
                {remH}:{pad2(remM)}:{pad2(remS)}
              </p>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex justify-between text-[10px] text-muted-foreground">
            <span>Today's Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all duration-1000"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <Label htmlFor="offwork-hour" className="text-xs text-muted-foreground">Start Hour</Label>
            <Input
              id="offwork-hour"
              type="number"
              min="0"
              max="23"
              value={startHour}
              onChange={e => setStartHour(e.target.value)}
              className="h-8 bg-input border-border text-foreground text-sm px-2"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="offwork-min" className="text-xs text-muted-foreground">Start Minute</Label>
            <Input
              id="offwork-min"
              type="number"
              min="0"
              max="59"
              value={startMin}
              onChange={e => setStartMin(e.target.value)}
              className="h-8 bg-input border-border text-foreground text-sm px-2"
            />
          </div>
        </div>

        <p className="text-[10px] text-muted-foreground text-center">
          Off-work timer runs independently. Does not affect your main salary pulse.
        </p>
      </CardContent>
    </Card>
  );
}
