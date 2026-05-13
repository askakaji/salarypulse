import { Link, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="flex min-h-screen w-full flex-col">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-card/60 backdrop-blur-md">
        <div className="max-w-xl mx-auto px-4 h-12 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 shrink-0">
            <div className="w-7 h-7 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-primary">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <span className="font-bold text-sm text-foreground hidden md:block">Salarypulse</span>
            <span className="text-[10px] text-muted-foreground hidden md:block ml-1">Every Second Counts</span>
          </Link>
          <span className="text-xs text-muted-foreground">100% Free · Privacy First</span>
        </div>
      </header>

      {/* 主内容 */}
      <main className="flex-1 min-w-0">
        <div className="max-w-xl mx-auto w-full">
          {/* 装饰性背景粒子 */}
          <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10" aria-hidden="true">
            {Array.from({ length: 20 }).map((_, i) => (
              <div
                key={i}
                className="absolute rounded-full"
                style={{
                  width: `${3 + Math.random() * 5}px`,
                  height: `${3 + Math.random() * 5}px`,
                  background: `hsl(43 ${70 + Math.random() * 20}% ${40 + Math.random() * 30}% / ${0.1 + Math.random() * 0.3})`,
                  top: `${Math.random() * 100}%`,
                  left: `${Math.random() * 100}%`,
                  animation: `float-particle ${5 + Math.random() * 8}s ease-in-out infinite`,
                  animationDelay: `${Math.random() * 5}s`,
                }}
              />
            ))}
          </div>
          {children}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 py-3 px-4 mt-auto">
        <div className="max-w-xl mx-auto flex flex-col md:flex-row items-center justify-between gap-1 text-xs text-muted-foreground">
          <span>Salarypulse · Every Second Counts · 100% Free</span>
          <span>All data stays local. Cleared when you close the page.</span>
        </div>
      </footer>
    </div>
  );
}
