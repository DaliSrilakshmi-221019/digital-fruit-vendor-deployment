import React from 'react';
import { Sprout } from 'lucide-react';

export const Logo: React.FC<{ dark?: boolean; subtitle?: boolean }> = ({
  dark = false,
  subtitle = false,
}) => (
  <div className="flex items-center gap-2.5">
    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#087F5B] text-[#D9F99D] shadow-sm">
      <Sprout className="h-5 w-5" />
    </div>
    <div className="leading-tight">
      <span
        className={`font-display text-xl font-bold tracking-tight ${
          dark ? 'text-white' : 'text-[#202824]'
        }`}
      >
        Fresh<span className="text-[#087F5B]">Flow</span>
      </span>
      {subtitle && (
        <p className={`text-[11px] font-medium ${dark ? 'text-emerald-200' : 'text-[#526058]'}`}>
          Smart Fruit Platform
        </p>
      )}
    </div>
  </div>
);
