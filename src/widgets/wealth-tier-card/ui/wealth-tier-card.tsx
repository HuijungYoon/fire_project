'use client';

import { ArrowRight } from 'lucide-react';
import type { WealthRankAnalysis } from '@/entities/fire-simulation';
import { formatKoreanCurrency } from '@/shared/lib';

interface WealthTierCardProps {
  wealthRank: WealthRankAnalysis;
}

export function WealthTierCard({ wealthRank }: WealthTierCardProps) {
  const {
    ageGroupLabel,
    overallTopPercent,
    peerTopPercent,
    savingsTopPercent,
    peerMedianNetWorth,
    currentTier,
    nextTier,
    projected10YrPeerTopPercent,
    projected10YrTier,
  } = wealthRank;

  const currentBarPos = Math.min(98, Math.max(4, 100 - peerTopPercent));
  const futureBarPos = Math.min(99, Math.max(currentBarPos, 100 - projected10YrPeerTopPercent));
  const tierUpgraded = projected10YrTier.id !== currentTier.id;

  return (
    <div className="service-card p-4 space-y-2.5 shrink-0 print-break-inside-avoid">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-medium text-[#8B95A1]">
            통계청 가계금융복지조사 기준 내 자산 위치
          </span>
          <div className="mt-0.5 flex items-center gap-2 flex-wrap">
            <span
              className="rounded-md px-2 py-0.5 text-[12px] font-extrabold"
              style={{
                backgroundColor: currentTier.badgeBg,
                color: currentTier.badgeText,
              }}
            >
              {currentTier.name}
            </span>
            <h3 className="text-[17px] font-bold tracking-[-0.025em] text-[#191F28] font-numeric">
              {ageGroupLabel} 상위 {peerTopPercent}%
            </h3>
          </div>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[10.5px] text-[#8B95A1]">전체 가구</div>
          <div className="text-[13px] font-bold text-[#333D4B] font-numeric">
            상위 {overallTopPercent}%
          </div>
        </div>
      </div>

      {/* 상위 % 시각적 분포 게이지 바 */}
      <div className="pt-1">
        <div className="relative h-2 w-full rounded-full bg-gradient-to-r from-[#E5E8EB] via-[#A7F3D0] to-[#009966]">
          {futureBarPos > currentBarPos + 3 && (
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-3 rounded-full bg-white border-2 border-[#2563EB] shadow-xs transition-all duration-300"
              style={{ left: `${futureBarPos}%` }}
              title={`10년 뒤 예상: 상위 ${projected10YrPeerTopPercent}%`}
            />
          )}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-3.5 rounded-full bg-[#191F28] border-2 border-white shadow-sm transition-all duration-300"
            style={{ left: `${currentBarPos}%` }}
          />
        </div>

        <div className="mt-1 flex items-center justify-between text-[10px] text-[#8B95A1] font-numeric">
          <span>씨앗·동수저</span>
          <span>중위({formatKoreanCurrency(peerMedianNetWorth)})</span>
          <span>은(30%)</span>
          <span>금·다이아(10%~1%)</span>
        </div>
      </div>

      {/* 저축력 상위 % & 10년 뒤 예상 등급 요약 */}
      <div className="grid grid-cols-2 gap-2 rounded-[11px] bg-[#F9FAFB] border border-[#F2F4F6] px-3 py-2 text-[11.5px]">
        <div>
          <span className="text-[#8B95A1] text-[10.5px] block">월 저축 속도</span>
          <strong className="text-[#191F28] font-bold font-numeric block">
            상위 {savingsTopPercent}%
          </strong>
        </div>

        <div>
          <span className="text-[#8B95A1] text-[10.5px] block">10년 뒤 예상</span>
          <div className="flex items-center gap-1 font-bold text-[#008A5C] font-numeric">
            {tierUpgraded ? (
              <>
                <span className="text-[#6B7684] font-medium">{currentTier.name}</span>
                <ArrowRight className="size-3 text-[#8B95A1]" />
                <span>{projected10YrTier.name}</span>
              </>
            ) : (
              <span>
                {projected10YrTier.name} (상위 {projected10YrPeerTopPercent}%)
              </span>
            )}
          </div>
        </div>
      </div>

      {nextTier && (
        <div className="text-[11px] text-[#6B7684] flex items-center justify-between">
          <span>다음 등급({nextTier.tier.name})까지</span>
          <strong className="text-[#191F28] font-semibold font-numeric">
            +{formatKoreanCurrency(nextTier.shortfall)} 남음
          </strong>
        </div>
      )}
    </div>
  );
}
