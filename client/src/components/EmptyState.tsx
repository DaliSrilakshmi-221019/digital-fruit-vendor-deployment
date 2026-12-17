import React from 'react';
import { PackageOpen } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ title, description, action, icon }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8DDD3] bg-white px-6 py-12 text-center">
    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F4EF] text-[#087F5B]">
      {icon || <PackageOpen className="h-6 w-6" />}
    </div>
    <h3 className="mt-4 text-lg font-bold text-[#202824]">{title}</h3>
    <p className="mt-1.5 max-w-md text-sm text-[#526058]">{description}</p>
    {action && <div className="mt-5">{action}</div>}
  </div>
);
