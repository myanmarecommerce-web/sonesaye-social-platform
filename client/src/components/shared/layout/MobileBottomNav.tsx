import React from 'react';
import { Link, useLocation } from 'wouter';
import { cn } from '../../../utils/cn';

export interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  href: string;
  badge?: number;
}

interface MobileBottomNavProps {
  items: NavItem[];
  className?: string;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  items,
  className,
}) => {
  const [location] = useLocation();

  return (
    <nav
      className={cn(
        'fixed bottom-0 left-0 right-0 bg-card border-t border-border',
        'md:hidden z-40',
        'safe-area-inset-bottom',
        className
      )}
      role="navigation"
      aria-label="Mobile navigation"
    >
      <div className="flex items-center justify-around h-16">
        {items.map((item) => {
          const isActive = location === item.href;

          return (
            <Link key={item.id} href={item.href}>
              <a
                className={cn(
                  'flex flex-col items-center justify-center w-full h-full',
                  'transition-colors duration-200',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
                  isActive
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground'
                )}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
              >
                <div className="relative flex items-center justify-center w-6 h-6 mb-1">
                  {item.icon}
                  {item.badge !== undefined && item.badge > 0 && (
                    <span
                      className="absolute -top-2 -right-2 bg-destructive text-destructive-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center"
                      aria-label={`${item.label}: ${item.badge} new items`}
                    >
                      {item.badge > 99 ? '99+' : item.badge}
                    </span>
                  )}
                </div>
                <span className="text-xs font-medium truncate">{item.label}</span>
              </a>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

export default MobileBottomNav;
