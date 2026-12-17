import React from 'react';

export const SkeletonCard: React.FC = () => (
  <div className="animate-pulse overflow-hidden rounded-2xl border border-[#E4E7DF] bg-white p-4">
    <div className="h-44 w-full rounded-xl bg-gray-200" />
    <div className="mt-4 h-4 w-1/3 rounded bg-gray-200" />
    <div className="mt-2 h-5 w-3/4 rounded bg-gray-200" />
    <div className="mt-3 h-4 w-1/2 rounded bg-gray-200" />
    <div className="mt-4 flex items-center justify-between">
      <div className="h-6 w-20 rounded bg-gray-200" />
      <div className="h-9 w-24 rounded-xl bg-gray-200" />
    </div>
  </div>
);

export const SkeletonStat: React.FC = () => (
  <div className="animate-pulse rounded-2xl border border-[#E4E7DF] bg-white p-5">
    <div className="h-4 w-24 rounded bg-gray-200" />
    <div className="mt-3 h-8 w-28 rounded bg-gray-200" />
    <div className="mt-2 h-3 w-36 rounded bg-gray-200" />
  </div>
);
