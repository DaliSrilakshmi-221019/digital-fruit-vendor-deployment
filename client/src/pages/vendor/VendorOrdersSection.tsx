import React, { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { StatusBadge } from '../../components/StatusBadge';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../services/api';
import { Order, OrderStatus } from '../../types';

const NEXT_STATUS_ACTIONS: Partial<Record<OrderStatus, Array<{ label: string; next: OrderStatus }>>> = {
  PENDING: [{ label: 'Accept & Confirm', next: 'CONFIRMED' }],
  CONFIRMED: [{ label: 'Start Processing', next: 'PROCESSING' }],
  PROCESSING: [
    { label: 'Mark Ready for Pickup', next: 'READY_FOR_PICKUP' },
    { label: 'Mark Shipped', next: 'SHIPPED' },
  ],
  READY_FOR_PICKUP: [
    { label: 'Mark Shipped', next: 'SHIPPED' },
    { label: 'Mark Delivered', next: 'DELIVERED' },
  ],
  SHIPPED: [{ label: 'Mark Delivered', next: 'DELIVERED' }],
};

export const VendorOrdersSection: React.FC<{ isApproved: boolean }> = ({ isApproved }) => {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [rejectTarget, setRejectTarget] = useState<Order | null>(null);
  const [rejectReason, setRejectReason] = useState('Insufficient fresh stock in morning harvest');

  const loadOrders = useCallback(async () => {
    const res = await api.get<{ success: boolean; data: { items: Order[] } }>(
      `/orders?status=${statusFilter}`
    );
    setOrders(res.data.data.items);
  }, [statusFilter]);

  useEffect(() => {
    if (isApproved) void loadOrders();
  }, [isApproved, loadOrders]);

  const updateStatus = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      showToast(`Order moved to ${nextStatus.replace(/_/g, ' ')}`);
      await loadOrders();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not update order status'), 'error');
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    try {
      await api.patch(`/orders/${rejectTarget._id}/status`, {
        status: 'CANCELLED',
        rejectionReason: rejectReason,
      });
      showToast(`Order ${rejectTarget.orderNumber} rejected and stock restored`, 'info');
      setRejectTarget(null);
      await loadOrders();
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not reject order'), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#202824]">Order Fulfillment</h2>
          <p className="text-xs text-[#526058]">
            Accept, pack, dispatch, or reject customer orders with automated stock updates.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter vendor orders"
          className="rounded-xl border border-[#D8DDD3] bg-white px-3.5 py-2 text-sm font-medium"
        >
          <option value="ALL">All Orders</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="PROCESSING">Processing</option>
          <option value="READY_FOR_PICKUP">Ready for Pickup</option>
          <option value="SHIPPED">Shipped</option>
          <option value="DELIVERED">Delivered</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title="No orders in this filter"
          description="Incoming customer orders for your store will appear here."
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const actions = NEXT_STATUS_ACTIONS[order.status] || [];
            const canReject = ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status);
            return (
              <div
                key={order._id}
                className="rounded-2xl border border-[#E4E7DF] bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7DF] pb-3">
                  <div>
                    <p className="font-display text-lg font-bold text-[#202824]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#526058]">
                      Customer: {order.deliveryAddress.fullName} ({order.deliveryAddress.phone}) •{' '}
                      {order.deliveryAddress.street}, {order.deliveryAddress.city} -{' '}
                      {order.deliveryAddress.pincode}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={order.status} />
                    <span className="tabular-nums font-display text-lg font-bold text-[#087F5B]">
                      ₹{order.totalAmount}
                    </span>
                  </div>
                </div>

                <div className="mt-3 space-y-1.5 text-sm">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>
                        {item.productName} × {item.quantity} {item.unit}
                      </span>
                      <span className="tabular-nums font-semibold">₹{item.lineTotal}</span>
                    </div>
                  ))}
                </div>

                {(actions.length > 0 || canReject) && (
                  <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-[#E4E7DF] pt-3">
                    {canReject && (
                      <button
                        type="button"
                        onClick={() => setRejectTarget(order)}
                        className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        Reject Order
                      </button>
                    )}
                    {actions.map((act) => (
                      <button
                        key={act.next}
                        type="button"
                        onClick={() => void updateStatus(order._id, act.next)}
                        className="rounded-xl bg-[#087F5B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#066448]"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(rejectTarget)}
        title={`Reject ${rejectTarget?.orderNumber}?`}
        description="Rejecting will restore reserved inventory and notify the customer."
        confirmLabel="Reject Order"
        onConfirm={() => void confirmReject()}
        onCancel={() => setRejectTarget(null)}
      >
        <label className="text-xs font-semibold">Reason for Rejection</label>
        <input
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          className="mt-1 w-full rounded-xl border border-[#D8DDD3] px-3 py-2 text-sm"
        />
      </ConfirmDialog>
    </div>
  );
};
