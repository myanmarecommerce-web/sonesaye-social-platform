/**
 * Wallet Balance Component
 * Displays user wallet balance and quick actions
 */

import React, { useState } from 'react';
import { useAuth } from '@/_core/hooks/useAuth';
import { trpc } from '@/lib/trpc';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Wallet, Plus, History } from 'lucide-react';
import { Spinner } from '@/components/ui/spinner';

interface WalletBalanceProps {
  compact?: boolean;
  showHistory?: boolean;
}

export function WalletBalance({ compact = false, showHistory = true }: WalletBalanceProps) {
  const { user } = useAuth();
  const [showTopupDialog, setShowTopupDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [topupAmount, setTopupAmount] = useState('');

  // Fetch wallet balance
  const { data: walletBalance, isLoading: isLoadingBalance, refetch: refetchBalance } =
    trpc.checkout.getWalletBalance.useQuery(
      { userId: user?.id || '' },
      { enabled: !!user?.id }
    );

  // Fetch wallet transactions
  const { data: transactions, isLoading: isLoadingTransactions } =
    trpc.checkout.getWalletTransactions.useQuery(
      { userId: user?.id || '', limit: 10 },
      { enabled: !!user?.id }
    );

  if (!user) {
    return null;
  }

  if (isLoadingBalance) {
    return (
      <div className="flex items-center justify-center p-4">
        <Spinner />
      </div>
    );
  }

  const balance = walletBalance?.balance || 0;
  const status = walletBalance?.status || 'active';

  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-md bg-accent">
        <Wallet className="h-4 w-4" />
        <span className="font-medium">₭{balance.toLocaleString()}</span>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setShowTopupDialog(true)}
          className="ml-auto"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            My Wallet
          </CardTitle>
          <CardDescription>Manage your wallet balance</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Balance Display */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 p-6 rounded-lg">
            <p className="text-sm text-muted-foreground mb-1">Current Balance</p>
            <p className="text-4xl font-bold mb-2">₭{balance.toLocaleString()}</p>
            <p className={`text-sm ${status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
              {status === 'active' ? '✓ Active' : '⚠ Frozen'}
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-2 gap-3">
            <Button
              onClick={() => setShowTopupDialog(true)}
              className="gap-2"
              disabled={status !== 'active'}
            >
              <Plus className="h-4 w-4" />
              Top Up
            </Button>
            {showHistory && (
              <Button
                variant="outline"
                onClick={() => setShowHistoryDialog(true)}
                className="gap-2"
              >
                <History className="h-4 w-4" />
                History
              </Button>
            )}
          </div>

          {/* Recent Transactions Preview */}
          {showHistory && transactions && transactions.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium">Recent Transactions</h4>
              <div className="space-y-2">
                {transactions.slice(0, 3).map((txn: any) => (
                  <div key={txn.id} className="flex justify-between text-sm py-2 border-b last:border-0">
                    <div>
                      <p className="font-medium capitalize">{txn.type}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(txn.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <p className={`font-medium ${txn.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                      {txn.type === 'credit' ? '+' : '-'}₭{Math.abs(parseFloat(txn.amount?.toString() || '0')).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
              {transactions.length > 3 && (
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => setShowHistoryDialog(true)}
                  className="w-full"
                >
                  View All Transactions
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Top Up Dialog */}
      <Dialog open={showTopupDialog} onOpenChange={setShowTopupDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Top Up Wallet</DialogTitle>
            <DialogDescription>Add funds to your wallet</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Amount (MMK)</label>
              <input
                type="number"
                placeholder="Enter amount"
                value={topupAmount}
                onChange={(e) => setTopupAmount(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-md"
              />
            </div>

            {/* Quick amount buttons */}
            <div className="grid grid-cols-3 gap-2">
              {[10000, 50000, 100000].map((amount) => (
                <Button
                  key={amount}
                  variant="outline"
                  size="sm"
                  onClick={() => setTopupAmount(amount.toString())}
                >
                  ₭{(amount / 1000).toFixed(0)}K
                </Button>
              ))}
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowTopupDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  // Handle top-up logic
                  setShowTopupDialog(false);
                  setTopupAmount('');
                }}
                className="flex-1"
                disabled={!topupAmount || parseFloat(topupAmount) <= 0}
              >
                Top Up
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Transaction History Dialog */}
      <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Transaction History</DialogTitle>
            <DialogDescription>View all your wallet transactions</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {isLoadingTransactions ? (
              <div className="flex justify-center p-4">
                <Spinner />
              </div>
            ) : transactions && transactions.length > 0 ? (
              <div className="space-y-2">
                {transactions.map((txn: any) => (
                  <div
                    key={txn.id}
                    className="flex justify-between items-center p-3 border rounded-md hover:bg-accent"
                  >
                    <div>
                      <p className="font-medium capitalize">{txn.type}</p>
                      <p className="text-sm text-muted-foreground">
                        {new Date(txn.createdAt).toLocaleString()}
                      </p>
                      {txn.description && (
                        <p className="text-xs text-muted-foreground">{txn.description}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className={`font-bold text-lg ${txn.type === 'credit' ? 'text-green-600' : 'text-red-600'}`}>
                        {txn.type === 'credit' ? '+' : '-'}₭{Math.abs(parseFloat(txn.amount?.toString() || '0')).toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Balance: ₭{parseFloat(txn.balanceAfter?.toString() || '0').toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">No transactions yet</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default WalletBalance;
