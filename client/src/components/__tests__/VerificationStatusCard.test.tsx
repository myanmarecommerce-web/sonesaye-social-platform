/**
 * VerificationStatusCard Component Tests
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { VerificationStatusCard } from '../VerificationStatusCard';

describe('VerificationStatusCard', () => {
  it('renders pending status', () => {
    render(
      <VerificationStatusCard
        status="pending"
        onViewDetails={vi.fn()}
      />
    );
    expect(screen.getByText('Not Started')).toBeDefined();
    expect(screen.getByText(/Complete your business verification/)).toBeDefined();
  });

  it('renders submitted status', () => {
    render(
      <VerificationStatusCard
        status="submitted"
        submittedAt={new Date()}
        onViewDetails={vi.fn()}
      />
    );
    expect(screen.getByText('Submitted')).toBeDefined();
  });

  it('renders under review status', () => {
    render(
      <VerificationStatusCard
        status="under_review"
        submittedAt={new Date()}
        onViewDetails={vi.fn()}
      />
    );
    expect(screen.getByText('Under Review')).toBeDefined();
  });

  it('renders approved status', () => {
    render(
      <VerificationStatusCard
        status="approved"
        approvedAt={new Date()}
        onViewDetails={vi.fn()}
      />
    );
    expect(screen.getByText('Approved')).toBeDefined();
  });

  it('renders rejected status with reason', () => {
    const rejectionReason = 'Invalid documents provided';
    render(
      <VerificationStatusCard
        status="rejected"
        rejectionReason={rejectionReason}
        onResubmit={vi.fn()}
      />
    );
    expect(screen.getByText('Rejected')).toBeDefined();
    expect(screen.getByText(rejectionReason)).toBeDefined();
  });

  it('displays additional documents needed', () => {
    const docs = ['Business License', 'Tax Certificate'];
    render(
      <VerificationStatusCard
        status="rejected"
        additionalDocumentsNeeded={docs}
        onResubmit={vi.fn()}
      />
    );
    docs.forEach((doc) => {
      expect(screen.getByText(doc)).toBeDefined();
    });
  });

  it('calls onResubmit when resubmit button is clicked', () => {
    const onResubmit = vi.fn();
    render(
      <VerificationStatusCard
        status="rejected"
        onResubmit={onResubmit}
      />
    );
    const resubmitButton = screen.getByText(/Resubmit/);
    fireEvent.click(resubmitButton);
    expect(onResubmit).toHaveBeenCalled();
  });

  it('expands and collapses details', () => {
    render(
      <VerificationStatusCard
        status="pending"
        onViewDetails={vi.fn()}
      />
    );
    const detailsButton = screen.getByText('Show Details');
    fireEvent.click(detailsButton);
    expect(screen.getByText('Hide Details')).toBeDefined();
  });

  it('disables button when loading', () => {
    render(
      <VerificationStatusCard
        status="rejected"
        isLoading={true}
        onResubmit={vi.fn()}
      />
    );
    const resubmitButton = screen.getByText(/Processing/);
    expect(resubmitButton.hasAttribute('disabled')).toBe(true);
  });
});
