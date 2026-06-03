/**
 * Admin Routes Configuration
 * Routes for admin dashboard and verification review
 */

import { Route } from 'wouter';
import { AdminVerificationQueue } from './AdminVerificationQueue';
import { AdminVerificationDetail } from './AdminVerificationDetail';

export function AdminRoutes() {
  return (
    <>
      <Route path="/admin/verifications" component={AdminVerificationQueue} />
      <Route path="/admin/verifications/:id" component={AdminVerificationDetail} />
    </>
  );
}
