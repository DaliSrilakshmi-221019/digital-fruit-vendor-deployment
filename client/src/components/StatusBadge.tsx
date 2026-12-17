import React from 'react';

const STATUS_STYLES: Record<string, string> = {
  APPROVED: 'bg-emerald-50 text-[#087F5B] border-emerald-200',
  ACTIVE: 'bg-emerald-50 text-[#087F5B] border-emerald-200',
  DELIVERED: 'bg-emerald-50 text-[#087F5B] border-emerald-200',
  PAID_SIMULATED: 'bg-emerald-50 text-[#087F5B] border-emerald-200',
  RESOLVED: 'bg-emerald-50 text-[#087F5B] border-emerald-200',
  LOW: 'bg-emerald-50 text-[#087F5B] border-emerald-200',

  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  CONFIRMED: 'bg-sky-50 text-sky-800 border-sky-200',
  PROCESSING: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  READY_FOR_PICKUP: 'bg-teal-50 text-teal-800 border-teal-200',
  SHIPPED: 'bg-blue-50 text-blue-800 border-blue-200',
  IN_REVIEW: 'bg-amber-50 text-amber-800 border-amber-200',
  LOW_STOCK: 'bg-amber-50 text-amber-800 border-amber-200',
  MEDIUM: 'bg-amber-50 text-amber-800 border-amber-200',

  NEAR_EXPIRY: 'bg-orange-50 text-orange-800 border-orange-200',
  HIGH: 'bg-orange-50 text-orange-800 border-orange-200',
  OPEN: 'bg-orange-50 text-orange-800 border-orange-200',

  REJECTED: 'bg-red-50 text-red-800 border-red-200',
  SUSPENDED: 'bg-red-50 text-red-800 border-red-200',
  CANCELLED: 'bg-red-50 text-red-800 border-red-200',
  EXPIRED: 'bg-red-50 text-red-800 border-red-200',
  CRITICAL: 'bg-red-50 text-red-800 border-red-200',
  REFUND_SIMULATED: 'bg-purple-50 text-purple-800 border-purple-200',
  DEPLETED: 'bg-gray-100 text-gray-700 border-gray-200',
};

export const StatusBadge: React.FC<{ status: string; className?: string }> = ({
  status,
  className = '',
}) => {
  const style = STATUS_STYLES[status] || 'bg-gray-100 text-gray-700 border-gray-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide ${style} ${className}`}
    >
      {status.replace(/_/g, ' ')}
    </span>
  );
};
