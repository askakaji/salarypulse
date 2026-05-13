import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { toast } from 'sonner';
import { Download, Share2, Image as ImageIcon } from 'lucide-react';

interface PosterData {
  perSecond: number;
  totalEarned: number;
  elapsedSeconds: number;
}

type PosterTemplate = 'funny' | 'showoff' | 'healing';

const TEMPLATES: Record<PosterTemplate, { label: string; accent: string; slogan: string; subText: string }> = {
  funny: {
    label: 'Funny',
    accent: '#e8a87c',
    slogan: 'Every Second Counts\nEarned Today: ¥{totalEarned}\nRushing toward me at ¥{perSecond}/sec',
    subText: 'Rate: ¥{perSecond}/sec\nDuration: {duration}\nNot much, but it\'s moving',
  },
  showoff: {
    label: 'Showoff',
    accent: '#c9a96e',
    slogan: 'Every Second Counts\nEarned Today: ¥{totalEarned}\nJust pocket change, really',
    subText: 'Rate: ¥{perSecond}/sec ｜ Time: {duration}\nCasual work, casual income',
  },
  healing: {
    label: 'Healing',
    accent: '#f5deb3',
    slogan: 'Every Second Counts\nDon\'t panic, don\'t panic\nThe sun sets, the moon rises\n¥{perSecond}/sec is still light',
    subText: 'Earned: ¥{totalEarned} ｜ Duration: {duration}\nEvery second of yours has value',
  },
};

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function formatMoney(val: number): string {
  return val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export default function SharePoster({ data }: { data: PosterData }) {
  const [template, setTemplate] = useState<PosterTemplate>('funny');
  const [showPreview, setShowPreview] = useState(false);
  const [canvasDataUrl, setCanvasDataUrl] = useState<string | null>(null);

  const tmpl = TEMPLATES[template];
  const perSecond = formatMoney(data.perSecond);
  const totalEarned = formatMoney(data.totalEarned);
  const duration = formatDuration(data.elapsedSeconds);

  const getText = (raw: string) =>
    raw.replace(/{perSecond}/g, perSecond).replace(/{totalEarned}/g, totalEarned).replace(/{duration}/g, duration);

  const generatePosterImage = useCallback(async (): Promise<string | null> => {
    const dpr = window.devicePixelRatio || 1;
    const W = 600;
    const H = 960;

    const canvas = document.createElement('canvas');
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.scale(dpr, dpr);

    // Background
    const gradient = ctx.createLinearGradient(0, 0, W, H);
    if (template === 'funny') {
      gradient.addColorStop(0, '#1a0f0f');
      gradient.addColorStop(0.5, '#2d1810');
      gradient.addColorStop(1, '#1a1208');
    } else if (template === 'showoff') {
      gradient.addColorStop(0, '#0a0f1a');
      gradient.addColorStop(0.5, '#0f1828');
      gradient.addColorStop(1, '#0a0f18');
    } else {
      gradient.addColorStop(0, '#1a150f');
      gradient.addColorStop(0.5, '#2d2010');
      gradient.addColorStop(1, '#1a1808');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Decorative border
    ctx.strokeStyle = tmpl.accent;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.strokeStyle = `${tmpl.accent}60`;
    ctx.lineWidth = 1;
    ctx.strokeRect(28, 28, W - 56, H - 56);

    // Title
    ctx.font = `bold 28px Georgia, serif`;
    ctx.fillStyle = tmpl.accent;
    ctx.textAlign = 'center';
    ctx.fillText('Salarypulse', W / 2, 70);

    // Divider
    ctx.strokeStyle = `${tmpl.accent}50`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(80, 85);
    ctx.lineTo(W - 80, 85);
    ctx.stroke();

    // Main slogan
    const sloganLines = getText(tmpl.slogan).split('\n');
    ctx.font = '22px Georgia, serif';
    ctx.fillStyle = '#f5e6c8';
    sloganLines.forEach((line, i) => {
      ctx.fillText(line, W / 2, 150 + i * 38);
    });

    // Big number
    ctx.font = 'bold 64px "Roboto Mono", monospace';
    ctx.fillStyle = tmpl.accent;
    ctx.fillText(`¥${totalEarned}`, W / 2, 340);

    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#c9b896';
    ctx.fillText('Earned Today', W / 2, 370);

    // Divider decoration
    ctx.beginPath();
    ctx.moveTo(120, 400);
    ctx.lineTo(W - 120, 400);
    ctx.strokeStyle = `${tmpl.accent}40`;
    ctx.stroke();

    // Details
    const details = getText(tmpl.subText).split('\n');
    ctx.font = '18px Georgia, serif';
    ctx.fillStyle = '#c9b896';
    details.forEach((line, i) => {
      ctx.fillText(line, W / 2, 445 + i * 32);
    });

    // QR placeholder
    ctx.fillStyle = '#2a2015';
    ctx.fillRect(W / 2 - 55, 560, 110, 110);
    ctx.fillStyle = '#c9a96e';
    ctx.font = '14px Georgia, serif';
    ctx.fillText('Scan to Try', W / 2, 620);

    ctx.font = '15px Georgia, serif';
    ctx.fillStyle = '#8a7a60';
    ctx.fillText('Scan to Try Salarypulse', W / 2, 700);

    // Footer
    ctx.font = '13px Georgia, serif';
    ctx.fillStyle = '#5a4a30';
    ctx.fillText('100% Free · No Data Upload · Privacy First', W / 2, H - 45);

    const dataUrl = canvas.toDataURL('image/png');
    setCanvasDataUrl(dataUrl);
    return dataUrl;
  }, [template, perSecond, totalEarned, duration, tmpl]);

  useEffect(() => {
    generatePosterImage();
  }, [generatePosterImage]);

  const handleDownload = async () => {
    const dataUrl = canvasDataUrl || await generatePosterImage();
    if (!dataUrl) return;

    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `Salarypulse_${template}_${Date.now()}.png`;
    link.click();
    toast.success('Poster saved');
  };

  const handleShare = async () => {
    const dataUrl = canvasDataUrl || await generatePosterImage();
    if (!dataUrl) return;

    if (navigator.share) {
      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], 'Salarypulse Poster.png', { type: 'image/png' });
        await navigator.share({
          title: 'My Salarypulse',
          text: `Salarypulse — Every Second Counts. Earned today: ¥${totalEarned}, rate: ¥${perSecond}/sec`,
          files: [file],
        });
      } catch {
        toast.info('Long-press to save the poster');
      }
    } else {
      toast.info('Long-press to save the poster');
    }
  };

  return (
    <Card className="border-border bg-card/80 backdrop-blur-sm">
      <CardContent className="pt-5 pb-5 space-y-4">
        <div className="flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-accent" />
          <h3 className="text-sm font-medium text-foreground">Share Poster</h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(TEMPLATES) as PosterTemplate[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => { setTemplate(key); setShowPreview(true); }}
              className={`px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                template === key
                  ? 'bg-accent/20 text-accent border border-accent/40'
                  : 'bg-muted/30 text-muted-foreground border border-border hover:text-foreground hover:bg-muted/50'
              }`}
            >
              {TEMPLATES[key].label}
            </button>
          ))}
        </div>

        {showPreview && canvasDataUrl && (
          <div className="relative max-w-xs mx-auto">
            <img
              src={canvasDataUrl}
              alt="Share poster preview"
              className="w-full rounded-lg border border-border"
            />
          </div>
        )}

        <div className="flex gap-3">
          <Button
            onClick={handleDownload}
            variant="outline"
            className="flex-1 h-10 border-border text-muted-foreground hover:text-foreground hover:bg-muted"
          >
            <Download className="w-4 h-4 mr-2" />
            Save
          </Button>
          <Button
            onClick={handleShare}
            className="flex-1 h-10 bg-accent text-accent-foreground hover:bg-accent/90"
          >
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
