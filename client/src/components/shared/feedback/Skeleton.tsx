import React from 'react';
import { cn } from '../../../utils/cn';

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  count?: number;
  circle?: boolean;
  height?: string | number;
  width?: string | number;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  count = 1,
  circle = false,
  height = '1rem',
  width = '100%',
  ...props
}) => {
  const skeletons = Array.from({ length: count });

  return (
    <>
      {skeletons.map((_, i) => (
        <div
          key={i}
          className={cn(
            'animate-pulse bg-muted rounded',
            circle && 'rounded-full',
            className
          )}
          style={{
            height: typeof height === 'number' ? `${height}px` : height,
            width: typeof width === 'number' ? `${width}px` : width,
          }}
          {...props}
        />
      ))}
    </>
  );
};

export const CardSkeleton: React.FC = () => (
  <div className="space-y-4 p-4">
    <Skeleton height={24} width="60%" />
    <div className="space-y-2">
      <Skeleton height={16} />
      <Skeleton height={16} width="80%" />
    </div>
    <div className="flex gap-2 pt-4">
      <Skeleton height={40} width={100} />
      <Skeleton height={40} width={100} />
    </div>
  </div>
);

export const PostSkeleton: React.FC = () => (
  <div className="space-y-4 p-4 border border-border rounded-lg">
    {/* Header */}
    <div className="flex items-center gap-3">
      <Skeleton circle width={48} height={48} />
      <div className="flex-1 space-y-2">
        <Skeleton height={16} width="40%" />
        <Skeleton height={12} width="60%" />
      </div>
    </div>

    {/* Content */}
    <div className="space-y-2">
      <Skeleton height={16} />
      <Skeleton height={16} width="90%" />
    </div>

    {/* Image */}
    <Skeleton height={300} />

    {/* Actions */}
    <div className="flex gap-4">
      <Skeleton height={20} width={60} />
      <Skeleton height={20} width={60} />
      <Skeleton height={20} width={60} />
    </div>
  </div>
);

export const AvatarSkeleton: React.FC = () => (
  <Skeleton circle width={40} height={40} />
);

export const TextSkeleton: React.FC<{ lines?: number }> = ({ lines = 3 }) => (
  <div className="space-y-2">
    {Array.from({ length: lines }).map((_, i) => (
      <Skeleton key={i} height={16} width={i === lines - 1 ? '80%' : '100%'} />
    ))}
  </div>
);
