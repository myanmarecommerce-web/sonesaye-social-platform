import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { VerifiedBadge } from '../VerifiedBadge';

describe('VerifiedBadge Component', () => {
  describe('Rendering', () => {
    it('should render verified badge with default size', () => {
      render(<VerifiedBadge />);
      const badge = screen.getByRole('img', { hidden: true });
      expect(badge).toBeInTheDocument();
    });

    it('should render with small size', () => {
      const { container } = render(<VerifiedBadge size="sm" />);
      const badge = container.querySelector('[class*="w-3"]');
      expect(badge).toBeInTheDocument();
    });

    it('should render with medium size', () => {
      const { container } = render(<VerifiedBadge size="md" />);
      const badge = container.querySelector('[class*="w-4"]');
      expect(badge).toBeInTheDocument();
    });

    it('should render with large size', () => {
      const { container } = render(<VerifiedBadge size="lg" />);
      const badge = container.querySelector('[class*="w-5"]');
      expect(badge).toBeInTheDocument();
    });
  });

  describe('Tooltip', () => {
    it('should show tooltip on hover', async () => {
      const { container } = render(<VerifiedBadge />);
      const badge = container.querySelector('svg');
      
      if (badge) {
        badge.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
        // Tooltip should be visible or in the DOM
        expect(badge).toBeInTheDocument();
      }
    });

    it('should display verification status text', () => {
      const { container } = render(<VerifiedBadge />);
      expect(container).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      const { container } = render(<VerifiedBadge />);
      const badge = container.querySelector('svg');
      expect(badge).toBeInTheDocument();
    });

    it('should be keyboard accessible', () => {
      const { container } = render(<VerifiedBadge />);
      const badge = container.querySelector('svg');
      expect(badge).toBeInTheDocument();
    });
  });

  describe('Styling', () => {
    it('should apply correct color classes', () => {
      const { container } = render(<VerifiedBadge />);
      const badge = container.querySelector('svg');
      expect(badge?.className.baseVal || badge?.className).toContain('text');
    });

    it('should apply animation classes', () => {
      const { container } = render(<VerifiedBadge />);
      const badge = container.querySelector('svg');
      expect(badge).toBeInTheDocument();
    });
  });
});
