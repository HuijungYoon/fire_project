'use client';

import { X } from 'lucide-react';
import type { RegionProfile } from '../model/types';
import { formatMonthlyManwon } from '@/shared/lib';

interface RegionFloatingCardProps {
  region: RegionProfile;
  householdLabel: string;
  scaledHousingCost: number;
  scaledLivingCost: number;
  yearsToFire: number;
  onApplyRegionBaseline?: (baselineLivingCost: number) => void;
  onClose?: () => void;
}

export function RegionFloatingCard({
  region,
  householdLabel,
  scaledHousingCost,
  scaledLivingCost,
  yearsToFire,
  onApplyRegionBaseline,
  onClose,
}: RegionFloatingCardProps) {
  return (
    <div className="relative w-full sm:w-[244px] rounded-[16px] bg-white/97 backdrop-blur-sm border border-[#E5E8EB] shadow-[0_8px_24px_rgba(25,31,40,0.10)] p-3.5 transition-all">
      <div className="flex items-start justify-between gap-1.5">
        <div className="min-w-0">
          <div className="text-[10.5px] font-semibold text-[#009966] truncate">
            {region.highlightBadge} · {householdLabel}
          </div>
          <h3 className="mt-0.5 text-[14.5px] font-bold text-[#191F28] tracking-[-0.02em] truncate">
            {region.name}
          </h3>
          <div className="text-[11px] text-[#8B95A1] truncate">{region.subHubLabel}</div>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="size-6 -mr-1 -mt-0.5 inline-flex items-center justify-center rounded-full text-[#8B95A1] hover:text-[#191F28] hover:bg-[#F2F4F6] transition-colors cursor-pointer shrink-0"
            aria-label="닫기"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div className="mt-2.5 rounded-[11px] bg-[#F9FAFB] border border-[#F2F4F6] divide-x divide-[#E5E8EB] grid grid-cols-3 py-2 text-center">
        <div className="px-1">
          <div className="text-[10px] text-[#8B95A1]">주거비</div>
          <div className="mt-0.5 text-[11.5px] font-bold text-[#191F28] font-numeric">
            {formatMonthlyManwon(scaledHousingCost)}
          </div>
        </div>
        <div className="px-1">
          <div className="text-[10px] text-[#8B95A1]">생활비</div>
          <div className="mt-0.5 text-[11.5px] font-bold text-[#191F28] font-numeric">
            {formatMonthlyManwon(scaledLivingCost)}
          </div>
        </div>
        <div className="px-1">
          <div className="text-[10px] text-[#8B95A1]">소요기간</div>
          <div className="mt-0.5 text-[11.5px] font-bold text-[#009966] font-numeric">
            {yearsToFire.toFixed(1)}년
          </div>
        </div>
      </div>

      {onApplyRegionBaseline && (
        <button
          type="button"
          onClick={() => onApplyRegionBaseline(scaledLivingCost)}
          className="mt-2.5 w-full h-8 rounded-[9px] bg-[#E8F7F1] hover:bg-[#D5F0E5] text-[#007A52] text-[11.5px] font-semibold transition-colors cursor-pointer"
        >
          평균 생활비({formatMonthlyManwon(scaledLivingCost)}) 맞추기
        </button>
      )}
    </div>
  );
}
