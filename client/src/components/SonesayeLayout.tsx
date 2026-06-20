import { ReactNode } from 'react';
import BottomNavigation from './BottomNavigation';
import { LanguageSwitcher } from './LanguageSwitcher';
import { ThemeToggle } from './ThemeToggle';
import { cn } from '@/lib/utils';

interface SonesayeLayoutProps {
  children: ReactNode;
  showHeader?: boolean;
  headerTitle?: string;
  headerAction?: ReactNode;
  className?: string;
}

export function SonesayeLayout({
  children,
  showHeader = true,
  headerTitle,
  headerAction,
  className,
}: SonesayeLayoutProps) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      {showHeader && (
        <header className="sticky top-0 z-30 bg-card border-b border-border shadow-sm">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-primary">Sonesaye</h1>
              {headerTitle && (
                <span className="text-sm text-muted-foreground">{headerTitle}</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {headerAction}
              <LanguageSwitcher />
              <ThemeToggle />
            </div>
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className={cn('flex-1 pb-20 md:pb-0', className)}>
        {children}
      </main>

      {/* Bottom Navigation (Mobile) */}
      <BottomNavigation />
    </div>
  );
}
