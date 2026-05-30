/**
 * Verified Badge Component
 * Displays verification status across platform
 */

import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

// ============================================================================
// TYPES
// ============================================================================

export interface VerifiedBadgeProps {
  level?: 'bronze' | 'silver' | 'gold' | 'platinum' | null;
  tooltip?: string;
  color?: string;
  icon?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  ariaLabel?: string;
}

// ============================================================================
// BADGE SIZES
// ============================================================================

const SIZES = {
  sm: {
    container: 'w-4 h-4',
    icon: 'text-xs',
  },
  md: {
    container: 'w-5 h-5',
    icon: 'text-sm',
  },
  lg: {
    container: 'w-6 h-6',
    icon: 'text-base',
  },
};

// ============================================================================
// VERIFIED BADGE COMPONENT
// ============================================================================

export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  level = 'bronze',
  tooltip = 'Verified Business',
  color = '#CD7F32',
  icon = '✓',
  size = 'md',
  className = '',
  ariaLabel = 'Verified Business',
}) => {
  if (!level) {
    return null;
  }

  const sizeConfig = SIZES[size];

  const badgeContent = (
    <div
      className={`${sizeConfig.container} ${sizeConfig.icon} flex items-center justify-center rounded-full font-bold text-white`}
      style={{ backgroundColor: color }}
      role="img"
      aria-label={ariaLabel}
    >
      {icon}
    </div>
  );

  if (!tooltip) {
    return badgeContent;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{badgeContent}</TooltipTrigger>
        <TooltipContent>
          <p>{tooltip}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};

// ============================================================================
// PROFILE BADGE COMPONENT
// ============================================================================

interface ProfileBadgeProps extends VerifiedBadgeProps {
  businessName?: string;
}

export const ProfileVerifiedBadge: React.FC<ProfileBadgeProps> = ({
  level = 'bronze',
  tooltip,
  color,
  icon,
  businessName,
  ...props
}) => {
  const defaultTooltip = businessName ? `${businessName} - Verified Business` : 'Verified Business';

  return (
    <VerifiedBadge
      level={level}
      tooltip={tooltip || defaultTooltip}
      color={color}
      icon={icon}
      size="md"
      {...props}
    />
  );
};

// ============================================================================
// MARKETPLACE BADGE COMPONENT
// ============================================================================

interface MarketplaceBadgeProps extends VerifiedBadgeProps {
  showLabel?: boolean;
}

export const MarketplaceVerifiedBadge: React.FC<MarketplaceBadgeProps> = ({
  level = 'bronze',
  tooltip = 'Verified Seller',
  color,
  icon,
  showLabel = false,
  ...props
}) => {
  return (
    <div className="flex items-center gap-1">
      <VerifiedBadge level={level} tooltip={tooltip} color={color} icon={icon} size="sm" {...props} />
      {showLabel && <span className="text-xs font-medium text-gray-600">Verified</span>}
    </div>
  );
};

// ============================================================================
// POST BADGE COMPONENT
// ============================================================================

interface PostBadgeProps extends VerifiedBadgeProps {
  authorName?: string;
}

export const PostVerifiedBadge: React.FC<PostBadgeProps> = ({
  level = 'bronze',
  tooltip,
  color,
  icon,
  authorName,
  ...props
}) => {
  const defaultTooltip = authorName ? `${authorName} - Verified` : 'Verified Author';

  return (
    <VerifiedBadge
      level={level}
      tooltip={tooltip || defaultTooltip}
      color={color}
      icon={icon}
      size="sm"
      {...props}
    />
  );
};

// ============================================================================
// COMMENT BADGE COMPONENT
// ============================================================================

interface CommentBadgeProps extends VerifiedBadgeProps {
  commenterName?: string;
}

export const CommentVerifiedBadge: React.FC<CommentBadgeProps> = ({
  level = 'bronze',
  tooltip,
  color,
  icon,
  commenterName,
  ...props
}) => {
  const defaultTooltip = commenterName ? `${commenterName} - Verified` : 'Verified';

  return (
    <VerifiedBadge
      level={level}
      tooltip={tooltip || defaultTooltip}
      color={color}
      icon={icon}
      size="sm"
      {...props}
    />
  );
};

// ============================================================================
// REEL BADGE COMPONENT
// ============================================================================

interface ReelBadgeProps extends VerifiedBadgeProps {
  creatorName?: string;
}

export const ReelVerifiedBadge: React.FC<ReelBadgeProps> = ({
  level = 'bronze',
  tooltip,
  color,
  icon,
  creatorName,
  ...props
}) => {
  const defaultTooltip = creatorName ? `${creatorName} - Verified Creator` : 'Verified Creator';

  return (
    <VerifiedBadge
      level={level}
      tooltip={tooltip || defaultTooltip}
      color={color}
      icon={icon}
      size="md"
      {...props}
    />
  );
};

// ============================================================================
// LIVE SELLING BADGE COMPONENT
// ============================================================================

interface LiveSellingBadgeProps extends VerifiedBadgeProps {
  sellerName?: string;
}

export const LiveSellingVerifiedBadge: React.FC<LiveSellingBadgeProps> = ({
  level = 'bronze',
  tooltip,
  color,
  icon,
  sellerName,
  ...props
}) => {
  const defaultTooltip = sellerName ? `${sellerName} - Verified Seller` : 'Verified Live Seller';

  return (
    <VerifiedBadge
      level={level}
      tooltip={tooltip || defaultTooltip}
      color={color}
      icon={icon}
      size="lg"
      {...props}
    />
  );
};

// ============================================================================
// BADGE CONTAINER COMPONENT
// ============================================================================

interface BadgeContainerProps {
  businessId: string;
  location: 'profile' | 'marketplace' | 'post' | 'comment' | 'reel' | 'live_selling' | 'business_profile';
  children?: React.ReactNode;
  className?: string;
}

export const BadgeContainer: React.FC<BadgeContainerProps> = ({
  businessId,
  location,
  children,
  className = '',
}) => {
  // This would be connected to tRPC query in real implementation
  // For now, it's a placeholder for the component structure

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {children}
      {/* Badge would be rendered here based on verification status */}
    </div>
  );
};

// ============================================================================
// BADGE SKELETON COMPONENT
// ============================================================================

export const VerifiedBadgeSkeleton: React.FC<{ size?: 'sm' | 'md' | 'lg' }> = ({ size = 'md' }) => {
  const sizeConfig = SIZES[size];

  return <div className={`${sizeConfig.container} bg-gray-200 rounded-full animate-pulse`} />;
};

// ============================================================================
// BADGE LEVEL INDICATOR
// ============================================================================

interface BadgeLevelIndicatorProps {
  level: 'bronze' | 'silver' | 'gold' | 'platinum';
  showLabel?: boolean;
}

export const BadgeLevelIndicator: React.FC<BadgeLevelIndicatorProps> = ({ level, showLabel = true }) => {
  const levels = {
    bronze: { color: '#CD7F32', label: 'Bronze' },
    silver: { color: '#C0C0C0', label: 'Silver' },
    gold: { color: '#FFD700', label: 'Gold' },
    platinum: { color: '#E5E4E2', label: 'Platinum' },
  };

  const config = levels[level];

  return (
    <div className="flex items-center gap-2">
      <div
        className="w-3 h-3 rounded-full"
        style={{ backgroundColor: config.color }}
        aria-label={`${level} verification level`}
      />
      {showLabel && <span className="text-sm font-medium text-gray-700">{config.label}</span>}
    </div>
  );
};

// ============================================================================
// VERIFICATION STATUS DISPLAY
// ============================================================================

interface VerificationStatusDisplayProps {
  isVerified: boolean;
  level?: 'bronze' | 'silver' | 'gold' | 'platinum' | null;
  verifiedAt?: Date | null;
  expiresAt?: Date | null;
}

export const VerificationStatusDisplay: React.FC<VerificationStatusDisplayProps> = ({
  isVerified,
  level,
  verifiedAt,
  expiresAt,
}) => {
  if (!isVerified) {
    return (
      <div className="text-sm text-gray-500">
        <p>Not verified</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {level && <BadgeLevelIndicator level={level} showLabel={true} />}
      {verifiedAt && (
        <p className="text-xs text-gray-600">
          Verified since {new Date(verifiedAt).toLocaleDateString()}
        </p>
      )}
      {expiresAt && (
        <p className="text-xs text-gray-600">
          Expires {new Date(expiresAt).toLocaleDateString()}
        </p>
      )}
    </div>
  );
};
