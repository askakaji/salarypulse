import { useEffect, useRef } from 'react';
import type { Currency } from '@/data/currencies';

// ─── Gold coin ───────────────────────────────────────────────────────────────
function createCoin(container: HTMLDivElement, index: number): void {
  const coin = document.createElement('div');
  coin.className = 'fx-coin';

  const size = 14 + Math.random() * 22;
  const startX = Math.random() * 100;
  const driftX = (Math.random() - 0.5) * 40;
  const duration = 1.6 + Math.random() * 2.2;
  const delay = Math.random() * 1.0;

  coin.style.cssText = `
    left: ${startX}vw;
    top: -40px;
    width: ${size}px;
    height: ${size}px;
    --duration: ${duration}s;
    --drift-x: ${driftX}px;
    animation-delay: ${delay}s;
    z-index: ${9000 + index};
  `;

  container.appendChild(coin);
  setTimeout(() => {
    if (coin.parentNode === container) container.removeChild(coin);
  }, (duration + delay + 0.4) * 1000);
}

// ─── Banknote ─────────────────────────────────────────────────────────────────
function createNote(
  container: HTMLDivElement,
  index: number,
  currency: Currency
): void {
  const note = document.createElement('div');
  note.className = 'fx-note';

  const w = 36 + Math.random() * 18;
  const h = w * 0.48;
  const startX = Math.random() * 96;
  const driftX = (Math.random() - 0.5) * 60;
  const duration = 2.0 + Math.random() * 2.8;
  const delay = Math.random() * 1.2;
  const initRot = (Math.random() - 0.5) * 30;

  // Build banknote using inline SVG-style div + label
  note.style.cssText = `
    left: ${startX}vw;
    top: -50px;
    width: ${w}px;
    height: ${h}px;
    --duration: ${duration}s;
    --drift-x: ${driftX}px;
    --init-rot: ${initRot}deg;
    animation-delay: ${delay}s;
    z-index: ${9000 + index};
    background: linear-gradient(135deg, ${currency.noteColor}, ${currency.noteColorDark});
    box-shadow:
      0 0 6px ${currency.noteColor}aa,
      inset 0 1px 0 rgba(255,255,255,0.25),
      inset 0 -1px 0 rgba(0,0,0,0.3);
    border-radius: 3px;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    position: fixed;
    pointer-events: none;
  `;

  // Inner watermark circle
  const circle = document.createElement('div');
  circle.style.cssText = `
    width: ${h * 0.7}px;
    height: ${h * 0.7}px;
    border-radius: 50%;
    border: 1px solid rgba(255,255,255,0.3);
    position: absolute;
    opacity: 0.5;
  `;

  // Currency symbol label
  const label = document.createElement('span');
  label.textContent = currency.symbol.length > 2 ? currency.code.slice(0, 2) : currency.symbol;
  label.style.cssText = `
    font-size: ${Math.max(8, h * 0.45)}px;
    font-weight: 700;
    color: rgba(255,255,255,0.88);
    font-family: 'Roboto Mono', monospace;
    letter-spacing: -0.02em;
    position: relative;
    z-index: 1;
    text-shadow: 0 1px 2px rgba(0,0,0,0.5);
  `;

  // Shine strip
  const shine = document.createElement('div');
  shine.style.cssText = `
    position: absolute;
    top: 0; left: -30%;
    width: 20%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.18), transparent);
    transform: skewX(-15deg);
    animation: note-shine 2s ease-in-out infinite;
  `;

  note.appendChild(circle);
  note.appendChild(label);
  note.appendChild(shine);
  container.appendChild(note);

  setTimeout(() => {
    if (note.parentNode === container) container.removeChild(note);
  }, (duration + delay + 0.5) * 1000);
}

// ─── Epic milestone sound ─────────────────────────────────────────────────────
function playEpicMilestoneSound() {
  try {
    const ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();

    // Rising chord: C5 E5 G5 C6 E6
    [523, 659, 784, 1047, 1319].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.06;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      osc.start(t);
      osc.stop(t + 0.7);
    });

    // Bass boost
    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.connect(bassGain);
    bassGain.connect(ctx.destination);
    bass.type = 'triangle';
    bass.frequency.value = 262;
    bassGain.gain.setValueAtTime(0, ctx.currentTime);
    bassGain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.08);
    bassGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
    bass.start(ctx.currentTime);
    bass.stop(ctx.currentTime + 1.2);

    // High sparkle
    setTimeout(() => {
      const sparkle = ctx.createOscillator();
      const sparkleGain = ctx.createGain();
      sparkle.connect(sparkleGain);
      sparkleGain.connect(ctx.destination);
      sparkle.type = 'square';
      sparkle.frequency.value = 2093;
      sparkleGain.gain.setValueAtTime(0, ctx.currentTime);
      sparkleGain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.03);
      sparkleGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      sparkle.start(ctx.currentTime);
      sparkle.stop(ctx.currentTime + 0.4);
    }, 200);
  } catch {
    // Silently ignore
  }
}

// ─── Component ────────────────────────────────────────────────────────────────
interface CoinAnimationProps {
  trigger: boolean;
  count?: number;
  currency: Currency;
}

export default function CoinAnimation({ trigger, count = 120, currency }: CoinAnimationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const lastTrigger = useRef(false);

  useEffect(() => {
    if (trigger && !lastTrigger.current && containerRef.current) {
      const container = containerRef.current;
      // 60% coins, 40% notes — interleaved by timing
      for (let i = 0; i < count; i++) {
        const isNote = Math.random() < 0.4;
        const spawnDelay = i * 12 + Math.random() * 8;
        setTimeout(() => {
          if (isNote) {
            createNote(container, i, currency);
          } else {
            createCoin(container, i);
          }
        }, spawnDelay);
      }
      playEpicMilestoneSound();
    }
    lastTrigger.current = trigger;
  }, [trigger, count, currency]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 pointer-events-none overflow-hidden"
      style={{ zIndex: 9000 }}
      aria-hidden="true"
    />
  );
}
