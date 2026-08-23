import { trpc } from "@/lib/trpc";
import { useCallback } from "react";

export function useInventory(productId?: string) {
  // Query inventory data
  const getInventory = trpc.inventory.getInventory.useQuery(
    { productId: productId || "" },
    { enabled: !!productId }
  );

  const getHistory = trpc.inventory.getHistory.useQuery(
    { productId: productId || "", limit: 50, offset: 0 },
    { enabled: !!productId }
  );

  const getAlerts = trpc.inventory.getAlerts.useQuery();

  // Mutations
  const stockInMutation = trpc.inventory.stockIn.useMutation();
  const stockOutMutation = trpc.inventory.stockOut.useMutation();
  const adjustStockMutation = trpc.inventory.adjustStock.useMutation();
  const reserveStockMutation = trpc.inventory.reserveStock.useMutation();
  const releaseReservedMutation = trpc.inventory.releaseReservedStock.useMutation();

  // Helper functions
  const stockIn = useCallback(
    async (quantity: number, reason?: string, notes?: string) => {
      if (!productId) throw new Error("Product ID is required");
      return stockInMutation.mutateAsync({
        productId,
        quantity,
        reason,
        notes,
      });
    },
    [productId, stockInMutation]
  );

  const stockOut = useCallback(
    async (quantity: number, reason: string, notes?: string) => {
      if (!productId) throw new Error("Product ID is required");
      return stockOutMutation.mutateAsync({
        productId,
        quantity,
        reason,
        notes,
      });
    },
    [productId, stockOutMutation]
  );

  const adjustStock = useCallback(
    async (newQuantity: number, reason: string, notes?: string) => {
      if (!productId) throw new Error("Product ID is required");
      return adjustStockMutation.mutateAsync({
        productId,
        newQuantity,
        reason,
        notes,
      });
    },
    [productId, adjustStockMutation]
  );

  const reserveStock = useCallback(
    async (
      quantity: number,
      reason: string,
      referenceType?: string,
      referenceId?: string,
      expiresAt?: Date,
      notes?: string
    ) => {
      if (!productId) throw new Error("Product ID is required");
      return reserveStockMutation.mutateAsync({
        productId,
        quantity,
        reason,
        referenceType,
        referenceId,
        expiresAt,
        notes,
      });
    },
    [productId, reserveStockMutation]
  );

  const releaseReserved = useCallback(
    async (reservedStockId: string, reason?: string, notes?: string) => {
      return releaseReservedMutation.mutateAsync({
        reservedStockId,
        reason,
        notes,
      });
    },
    [releaseReservedMutation]
  );

  return {
    // Data
    inventory: getInventory.data,
    history: getHistory.data,
    alerts: getAlerts.data,

    // Loading states
    isLoadingInventory: getInventory.isLoading,
    isLoadingHistory: getHistory.isLoading,
    isLoadingAlerts: getAlerts.isLoading,

    // Mutation states
    isStockingIn: stockInMutation.isPending,
    isStockingOut: stockOutMutation.isPending,
    isAdjustingStock: adjustStockMutation.isPending,
    isReservingStock: reserveStockMutation.isPending,
    isReleasingReserved: releaseReservedMutation.isPending,

    // Errors
    inventoryError: getInventory.error,
    historyError: getHistory.error,
    alertsError: getAlerts.error,

    // Operations
    stockIn,
    stockOut,
    adjustStock,
    reserveStock,
    releaseReserved,

    // Refetch
    refetchInventory: getInventory.refetch,
    refetchHistory: getHistory.refetch,
    refetchAlerts: getAlerts.refetch,
  };
}
