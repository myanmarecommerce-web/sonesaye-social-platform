import React from 'react';
import { Button } from '../ui/Button';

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

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => (
  <div className={`flex flex-col items-center justify-center py-12 px-4 text-center ${className}`}>
    {icon && <div className="mb-4 text-muted-foreground">{icon}</div>}

    <h3 className="text-lg font-semibold text-foreground mb-2">{title}</h3>

    {description && <p className="text-sm text-muted-foreground mb-4 max-w-sm">{description}</p>}

    {action && (
      <Button onClick={action.onClick} variant="default" size="sm">
        {action.label}
      </Button>
    )}
  </div>
);

export default EmptyState;
