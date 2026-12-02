'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import {
  STRATEGY_PRESETS,
  type BacktestSummaryMetrics,
  type ForwardProjectionSummary,
  type StrategyPresetId,
} from '@/entities/fire-simulation';
import { usePortfolioStore } from '@/entities/portfolio';
import { cn, formatKoreanCurrency } from '@/shared/lib';

const QUICK_STRATEGY_ORDER: StrategyPresetId[] = [
  'deposit',
  'balanced',
  'sp500',
  'nasdaq100',
  'dividend',
];

interface StrategySelectorCardProps {
  backtest: BacktestSummaryMetrics;
  forwardProjection: ForwardProjectionSummary;
}

export function StrategySelectorCard({
  backtest,
  forwardProjection,
}: StrategySelectorCardProps) {
  const investmentStrategy = usePortfolioStore((s) => s.investmentStrategy);
  const advanced = usePortfolioStore((s) => s.advanced);
  const setInvestmentStrategy = usePortfolioStore((s) => s.setInvestmentStrategy);

  const activeMeta = STRATEGY_PRESETS[investmentStrategy];
  const anyTaxShelter =
    advanced.usePensionSavings || advanced.useIrp || advanced.useIsaTaxFree;

  return (
    <div className="service-card p-5 space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-[15px] font-bold text-[#141518]">어떻게 모으고 굴릴까요?</h2>
          <p className="text-[12px] text-[#8A8D93] mt-0.5">
            투자 상품과 은퇴·절세계좌 활용 여부에 따라 미래 자산이 달라집니다
          </p>
        </div>
        <span className="shrink-0 rounded-md bg-[#F2EFE9] px-2 py-0.5 text-[11px] font-semibold text-[#4A4D55]">
          {activeMeta.riskLabel}
        </span>
      </div>

      {/* 프리셋 탭 버튼 */}
      <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
        {QUICK_STRATEGY_ORDER.map((id) => {
          const item = STRATEGY_PRESETS[id];
          const isSelected = investmentStrategy === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setInvestmentStrategy(id)}
              className={cn(
                'rounded-[10px] py-2 px-1.5 text-[12px] transition-all cursor-pointer text-center',
                isSelected
                  ? 'bg-[#141518] text-white font-semibold shadow-2xs'
                  : 'bg-[#F2EFE9] text-[#4A4D55] font-medium hover:bg-[#E6E3DC] hover:text-[#141518]'
              )}
            >
              {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* 1) 앞으로 모을 미래 예상 자산 & IRP/ISA 추가 이득 박스 */}
      <div className="rounded-[13px] bg-[#FAF9F6] border border-[#F2EFE9] p-3.5 space-y-2">
        <div className="flex items-center justify-between text-[12px]">
          <span className="font-semibold text-[#2B2D33]">
            앞으로 {forwardProjection.horizonYears}년 모으면 (통장 예상액)
          </span>
          <strong className="text-[14px] font-bold text-[#141518] font-numeric">
            {formatKoreanCurrency(forwardProjection.taxAdvantagedFinalNominal)}
          </strong>
        </div>

        <div className="flex items-center justify-between text-[12px]">
          <span className="text-[#666970]">일반 계좌로만 모을 때보다</span>
          {anyTaxShelter ? (
            <span className="font-bold text-[#09523D] font-numeric">
              연금저축·IRP·ISA로 +{formatKoreanCurrency(forwardProjection.totalBonusNominal)} 더 모임
            </span>
          ) : (
            <span className="text-[#8A8D93]">절세계좌 미적용 상태</span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
          <Link
            href="/projection"
            className="inline-flex items-center justify-between rounded-[9px] bg-[#E7F3EE] hover:bg-[#D5F0E5] px-3 py-2 text-[12px] font-semibold text-[#09523D] transition-colors"
          >
            <span>미래 자산 · IRP/ISA 계산기</span>
            <ChevronRight className="size-3.5" />
          </Link>

          <Link
            href="/backtest"
            className="inline-flex items-center justify-between rounded-[9px] bg-white border border-[#E6E3DC] hover:bg-[#F2EFE9]/60 px-3 py-2 text-[12px] font-semibold text-[#2B2D33] transition-colors"
          >
            <span>과거 {backtest.horizonYears}년 백테스트 비교</span>
            <ChevronRight className="size-3.5 text-[#8A8D93]" />
          </Link>
        </div>
      </div>
    </div>
  );
}
