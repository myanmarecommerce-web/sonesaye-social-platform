import React from 'react';
import { Button } from '@/components/shared/ui/Button';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

/**
 * Generic empty state component
 */
export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}
      role="status"
      aria-live="polite"
    >
      {icon && <div className="mb-4 text-muted-foreground text-5xl">{icon}</div>}
      <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>
      {description && <p className="text-muted-foreground mb-6 max-w-sm">{description}</p>}
      {action && (
        <Button onClick={action.onClick} variant="primary">
          {action.label}
        </Button>
      )}
    </div>
  );
};

/**
 * No posts empty state
 */
export const NoPostsEmpty: React.FC<{ onCreatePost?: () => void }> = ({ onCreatePost }) => {
  return (
    <EmptyState
      icon="📝"
      title="No posts yet"
      description="Start sharing your thoughts and connect with others"
      action={
        onCreatePost
          ? {
              label: 'Create Post',
              onClick: onCreatePost,
            }
          : undefined
      }
    />
  );
};

/**
 * No messages empty state
 */
export const NoMessagesEmpty: React.FC<{ onStartChat?: () => void }> = ({ onStartChat }) => {
  return (
    <EmptyState
      icon="💬"
      title="No messages"
      description="Start a conversation with someone"
      action={
        onStartChat
          ? {
              label: 'Start Chat',
              onClick: onStartChat,
            }
          : undefined
      }
    />
  );
};

/**
 * No results empty state (search)
 */
export const NoResultsEmpty: React.FC<{ query?: string; onClear?: () => void }> = ({
  query,
  onClear,
}) => {
  return (
    <EmptyState
      icon="🔍"
      title="No results found"
      description={query ? `No results for "${query}"` : 'Try adjusting your search'}
      action={
        onClear
          ? {
              label: 'Clear Search',
              onClick: onClear,
            }
          : undefined
      }
    />
  );
};

/**
 * No followers empty state
 */
export const NoFollowersEmpty: React.FC = () => {
  return (
    <EmptyState
      icon="👥"
      title="No followers yet"
      description="Share great content to attract followers"
    />
  );
};

/**
 * No following empty state
 */
export const NoFollowingEmpty: React.FC<{ onDiscover?: () => void }> = ({ onDiscover }) => {
  return (
    <EmptyState
      icon="🔍"
      title="Not following anyone yet"
      description="Follow people to see their posts in your feed"
      action={
        onDiscover
          ? {
              label: 'Discover People',
              onClick: onDiscover,
            }
          : undefined
      }
    />
  );
};

/**
 * No saved items empty state
 */
export const NoSavedEmpty: React.FC<{ onExplore?: () => void }> = ({ onExplore }) => {
  return (
    <EmptyState
      icon="🔖"
      title="No saved items"
      description="Save posts, videos, and products to view them later"
      action={
        onExplore
          ? {
              label: 'Explore',
              onClick: onExplore,
            }
          : undefined
      }
    />
  );
};

/**
 * No notifications empty state
 */
export const NoNotificationsEmpty: React.FC = () => {
  return (
    <EmptyState
      icon="🔔"
      title="No notifications"
      description="You're all caught up!"
    />
  );
};

/**
 * No products empty state (marketplace)
 */
export const NoProductsEmpty: React.FC<{ onAddProduct?: () => void }> = ({ onAddProduct }) => {
  return (
    <EmptyState
      icon="🛍️"
      title="No products"
      description="Start selling by adding your first product"
      action={
        onAddProduct
          ? {
              label: 'Add Product',
              onClick: onAddProduct,
            }
          : undefined
      }
    />
  );
};

/**
 * No groups empty state
 */
export const NoGroupsEmpty: React.FC<{ onCreateGroup?: () => void; onDiscover?: () => void }> = ({
  onCreateGroup,
  onDiscover,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="mb-4 text-muted-foreground text-5xl">👥</div>
      <h3 className="text-lg font-semibold text-foreground mb-2">No groups</h3>
      <p className="text-muted-foreground mb-6 max-w-sm">
        Join or create groups to connect with communities
      </p>
      <div className="flex gap-4">
        {onCreateGroup && (
          <Button onClick={onCreateGroup} variant="primary">
            Create Group
          </Button>
        )}
        {onDiscover && (
          <Button onClick={onDiscover} variant="outline">
            Discover Groups
          </Button>
        )}
      </div>
    </div>
  );
};

/**
 * No reels empty state
 */
export const NoReelsEmpty: React.FC<{ onUpload?: () => void }> = ({ onUpload }) => {
  return (
    <EmptyState
      icon="🎬"
      title="No reels"
      description="Create and share short videos with your followers"
      action={
        onUpload
          ? {
              label: 'Upload Reel',
              onClick: onUpload,
            }
          : undefined
      }
    />
  );
};

/**
 * Error state component
 */
interface ErrorStateProps {
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title,
  description,
  action,
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}
      role="alert"
      aria-live="assertive"
    >
      <div className="mb-4 text-error text-5xl">⚠️</div>
      <h3 className="text-lg font-semibold text-error mb-2">{title}</h3>
      {description && <p className="text-muted-foreground mb-6 max-w-sm">{description}</p>}
      {action && (
        <Button onClick={action.onClick} variant="outline">
          {action.label}
        </Button>
      )}
    </div>
  );
};

/**
 * Loading state component
 */
export const LoadingState: React.FC<{ message?: string; className?: string }> = ({
  message = 'Loading...',
  className = '',
}) => {
  return (
    <div
      className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}
      role="status"
      aria-live="polite"
    >
      <div className="mb-4 w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-muted-foreground">{message}</p>
    </div>
  );
};

export default {
  EmptyState,
  NoPostsEmpty,
  NoMessagesEmpty,
  NoResultsEmpty,
  NoFollowersEmpty,
  NoFollowingEmpty,
  NoSavedEmpty,
  NoNotificationsEmpty,
  NoProductsEmpty,
  NoGroupsEmpty,
  NoReelsEmpty,
  ErrorState,
  LoadingState,
};
