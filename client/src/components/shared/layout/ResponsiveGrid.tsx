import React from 'react';
import { cn } from '../../../utils/cn';

type ResponsiveValue<T> = T | { base?: T; sm?: T; md?: T; lg?: T; xl?: T };

interface ResponsiveGridProps extends React.HTMLAttributes<HTMLDivElement> {
  columns?: ResponsiveValue<number>;
  gap?: ResponsiveValue<number>;
  children: React.ReactNode;
}

/**
 * Convert responsive value to Tailwind classes
 */
function getResponsiveClasses(
  property: 'columns' | 'gap',
  value?: ResponsiveValue<number>
): string {
  if (!value) return '';

  if (typeof value === 'number') {
    return property === 'columns' ? `grid-cols-${value}` : `gap-${value}`;
  }

  const classes: string[] = [];

  if (value.base) {
    classes.push(property === 'columns' ? `grid-cols-${value.base}` : `gap-${value.base}`);
  }
  if (value.sm) {
    classes.push(property === 'columns' ? `sm:grid-cols-${value.sm}` : `sm:gap-${value.sm}`);
  }
  if (value.md) {
    classes.push(property === 'columns' ? `md:grid-cols-${value.md}` : `md:gap-${value.md}`);
  }
  if (value.lg) {
    classes.push(property === 'columns' ? `lg:grid-cols-${value.lg}` : `lg:gap-${value.lg}`);
  }
  if (value.xl) {
    classes.push(property === 'columns' ? `xl:grid-cols-${value.xl}` : `xl:gap-${value.xl}`);
  }

  return classes.join(' ');
}

export const ResponsiveGrid: React.FC<ResponsiveGridProps> = ({
  columns = { base: 1, md: 2, lg: 3 },
  gap = { base: 4, md: 6 },
  className,
  children,
  ...props
}) => {
  const columnsClass = getResponsiveClasses('columns', columns);
  const gapClass = getResponsiveClasses('gap', gap);

  return (
    <div
      className={cn('grid', columnsClass, gapClass, className)}
      {...props}
    >
      {children}
    </div>
  );
};

export default ResponsiveGrid;
