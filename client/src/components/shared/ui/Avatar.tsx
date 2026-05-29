import React, { useState } from 'react';
import { cn } from '../../../utils/cn';

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string;
  alt?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fallback?: React.ReactNode;
}

const sizeClasses = {
  xs: 'w-6 h-6 text-xs',
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-12 h-12 text-lg',
  xl: 'w-16 h-16 text-xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  src,
  alt = 'Avatar',
  name = 'User',
  size = 'md',
  fallback,
  className,
  ...props
}) => {
  const [imageError, setImageError] = useState(false);

  // Generate initials from name
  const initials = name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

  // Generate color based on name
  const colors = [
    'bg-red-500',
    'bg-orange-500',
    'bg-yellow-500',
    'bg-green-500',
    'bg-blue-500',
    'bg-indigo-500',
    'bg-purple-500',
    'bg-pink-500',
  ];
  const colorIndex = name.charCodeAt(0) % colors.length;
  const bgColor = colors[colorIndex];

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-full flex-shrink-0 overflow-hidden',
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {src && !imageError ? (
        <img
          src={src}
          alt={alt}
          className="w-full h-full object-cover"
          onError={() => setImageError(true)}
        />
      ) : fallback ? (
        fallback
      ) : (
        <div className={cn('w-full h-full flex items-center justify-center text-white font-semibold', bgColor)}>
          {initials}
        </div>
      )}
    </div>
  );
};

export const AvatarGroup: React.FC<{
  avatars: Array<{ src?: string; name: string }>;
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}> = ({ avatars, max = 3, size = 'md' }) => {
  const displayed = avatars.slice(0, max);
  const remaining = Math.max(0, avatars.length - max);

  return (
    <div className="flex -space-x-2">
      {displayed.map((avatar, i) => (
        <div key={i} className="ring-2 ring-background">
          <Avatar {...avatar} size={size} />
        </div>
      ))}
      {remaining > 0 && (
        <div className={cn('ring-2 ring-background inline-flex items-center justify-center rounded-full flex-shrink-0 bg-muted text-muted-foreground font-semibold', sizeClasses[size])}>
          +{remaining}
        </div>
      )}
    </div>
  );
};

export default Avatar;
