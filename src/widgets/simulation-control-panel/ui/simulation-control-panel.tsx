'use client';

import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import {
  STRATEGY_PRESETS,
  type FireSimulationResult,
  type StrategyPresetId,
} from '@/entities/fire-simulation';
import { usePortfolioStore } from '@/entities/portfolio';
import { getRegionGradeBadge } from '@/entities/region';
import { PortfolioSlidersGroup } from '@/features/adjust-portfolio-sliders';
import { CurrentAgeInput } from '@/features/select-household-type';
import { cn, formatKoreanCurrency } from '@/shared/lib';

interface SimulationControlPanelProps {
  simulation: FireSimulationResult;
  currentNetWorth: number;
}

const QUICK_STRATEGY_ORDER: StrategyPresetId[] = [
  'deposit',
  'balanced',
  'sp500',
  'nasdaq100',
  'dividend',
];

export function SimulationControlPanel({
  simulation,
  currentNetWorth,
}: SimulationControlPanelProps) {
  const investmentStrategy = usePortfolioStore((s) => s.investmentStrategy);
  const setInvestmentStrategy = usePortfolioStore((s) => s.setInvestmentStrategy);
  const advanced = usePortfolioStore((s) => s.advanced);
  const setAdvancedField = usePortfolioStore((s) => s.setAdvancedField);

  const strategyMeta = STRATEGY_PRESETS[investmentStrategy];
  const grade = getRegionGradeBadge(simulation.yearsToFire);

  const {
    ageGroupLabel,
    overallTopPercent,
    peerTopPercent,
    currentTier,
    projected10YrTier,
  } = simulation.wealthRank;
  const currentBarPos = Math.min(98, Math.max(4, 100 - peerTopPercent));
  const tierUpgraded = projected10YrTier.id !== currentTier.id;

  return (
    <div className="space-y-2.5 shrink-0">
      {/* 1. 은퇴 예측 요약 + 내 수저 등급/상위 % 통합 컴팩트 카드 */}
      <div className="service-card p-3.5 print-break-inside-avoid">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-[#4E5968]">
            {simulation.selectedRegion.name} · {strategyMeta.shortLabel}
          </span>
          <span
            className={
              grade.tone === 'optimal' || grade.tone === 'good'
                ? 'rounded-full bg-[#E8F7F1] px-2 py-0.5 text-[10.5px] font-semibold text-[#007A52]'
                : 'rounded-full bg-[#FFF4E6] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]'
            }
          >
            {grade.label}
          </span>
        </div>

        <div className="mt-0.5 flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[28px] leading-tight font-bold tracking-[-0.03em] text-[#191F28] font-numeric">
              {simulation.yearsToFire <= 0
                ? '즉시 가능'
                : simulation.yearsToFire >= 49.9
                  ? '50년 이상'
                  : `${simulation.yearsToFire.toFixed(1)}년`}
            </span>
            {simulation.yearsToFire > 0 && simulation.yearsToFire < 49.9 && (
              <span className="text-[12.5px] font-medium text-[#6B7684]">남았어요</span>
            )}
          </div>

          <span className="text-[11.5px] text-[#6B7684] font-numeric">
            <strong className="font-semibold text-[#191F28]">{simulation.targetDateLabel}</strong> (만{' '}
            {simulation.retirementAge}세)
          </span>
        </div>

        {/* 달성률 바 */}
        <div className="mt-2 space-y-1">
          <div className="h-1.5 w-full rounded-full bg-[#F2F4F6] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#009966] transition-all duration-300 ease-out"
              style={{ width: `${Math.min(100, Math.max(2, simulation.progressPercent))}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] font-numeric">
            <span className="text-[#6B7684]">
              현재 <strong className="text-[#333D4B]">{formatKoreanCurrency(currentNetWorth)}</strong>
            </span>
            <span className="text-[#6B7684]">
              목표{' '}
              <strong className="text-[#191F28]">
                {formatKoreanCurrency(simulation.targetFireCorpus)}
              </strong>{' '}
              <span className="text-[#009966] font-bold">
                ({simulation.progressPercent.toFixed(1)}%)
              </span>
            </span>
          </div>
        </div>

        {/* 통계청 기준 내 수저 등급 · 상위 % 컴팩트 배너 */}
        <div className="mt-2.5 pt-2.5 border-t border-[#F2F4F6] space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11.5px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="rounded px-1.5 py-0.5 text-[11px] font-extrabold shrink-0"
                style={{
                  backgroundColor: currentTier.badgeBg,
                  color: currentTier.badgeText,
                }}
              >
                {currentTier.name}
              </span>
              <strong className="text-[#191F28] font-bold font-numeric truncate">
                {ageGroupLabel} 상위 {peerTopPercent}%
              </strong>
              <span className="text-[11px] text-[#8B95A1] font-numeric hidden sm:inline">
                (전체 {overallTopPercent}%)
              </span>
            </div>

            <div className="shrink-0 flex items-center gap-1 text-[11px] font-semibold text-[#008A5C] font-numeric">
              <span className="text-[#8B95A1] font-normal">10년 뒤</span>
              {tierUpgraded ? (
                <>
                  <span>{projected10YrTier.name}</span>
                  <ArrowRight className="size-2.5" />
                </>
              ) : (
                <span>{projected10YrTier.name} 유지</span>
              )}
            </div>
          </div>

          <div className="relative h-1.5 w-full rounded-full bg-gradient-to-r from-[#E5E8EB] via-[#A7F3D0] to-[#009966]">
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-2.5 rounded-full bg-[#191F28] border border-white shadow-xs transition-all duration-300"
              style={{ left: `${currentBarPos}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. 운용 방식 + 나이 + 3대 슬라이더 + 절세계좌 스위치 통합 카드 */}
      <div className="service-card p-3.5 space-y-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-bold text-[#191F28]">운용 방식 · 내 조건</span>
            <div className="flex items-center gap-2 text-[11px] font-semibold">
              <Link
                href="/projection"
                className="text-[#008A5C] hover:underline inline-flex items-center"
              >
                미래자산·IRP <ChevronRight className="size-3" />
              </Link>
              <span className="text-[#D1D6DB]">|</span>
              <Link
                href="/backtest"
                className="text-[#4E5968] hover:text-[#191F28] inline-flex items-center"
              >
                백테스트 <ChevronRight className="size-3" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1">
            {QUICK_STRATEGY_ORDER.map((id) => {
              const item = STRATEGY_PRESETS[id];
              const active = investmentStrategy === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setInvestmentStrategy(id)}
                  className={cn(
                    'rounded-[7px] py-1 px-1 text-[11px] transition-all cursor-pointer text-center truncate',
                    active
                      ? 'bg-[#191F28] text-white font-semibold'
                      : 'bg-[#F2F4F6] text-[#4E5968] font-medium hover:bg-[#E5E8EB]'
                  )}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="border-t border-[#F2F4F6]">
            <CurrentAgeInput variant="panel" />
          </div>
          <PortfolioSlidersGroup
            householdLabel={simulation.householdLabel}
            regionBaselineLivingCost={simulation.regionBaselineLivingCost}
            savingsRatePercent={simulation.savingsRatePercent}
          />
        </div>

        {/* 절세계좌 원클릭 칩 */}
        <div className="pt-2 border-t border-[#F2F4F6] flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-[#6B7684]">절세계좌 반영</span>
          <div className="flex items-center gap-1">
            {(
              [
                { key: 'usePensionSavings', label: '연금저축' },
                { key: 'useIrp', label: 'IRP' },
                { key: 'useIsaTaxFree', label: 'ISA' },
              ] as const
            ).map(({ key, label }) => {
              const on = advanced[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setAdvancedField(key, !on)}
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[10.5px] font-semibold transition-colors cursor-pointer border',
                    on
                      ? 'bg-[#E8F7F1] border-[#009966]/30 text-[#007A52]'
                      : 'bg-white border-[#E5E8EB] text-[#8B95A1]'
                  )}
                >
                  {label} {on ? 'ON' : 'OFF'}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
