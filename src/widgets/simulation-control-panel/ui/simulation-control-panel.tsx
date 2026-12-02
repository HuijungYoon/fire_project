'use client';

import { toast } from 'sonner';
import {
  RETURN_SCENARIOS,
  STRATEGY_PRESETS,
  type FireSimulationResult,
  type StrategyPresetId,
} from '@/entities/fire-simulation';
import {
  usePortfolioStore,
  type HouseholdSize,
  type ReturnScenarioId,
} from '@/entities/portfolio';
import type { RegionId } from '@/entities/region';
import { PortfolioSlidersGroup } from '@/features/adjust-portfolio-sliders';
import { cn } from '@/shared/lib';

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

const QUICK_PERSONA_PRESETS: {
  id: string;
  label: string;
  selectedRegionId: RegionId;
  householdSize: HouseholdSize;
  investmentStrategy: StrategyPresetId;
  currentNetWorth: number;
  monthlyTargetExpense: number;
  monthlySavings: number;
  currentAge: number;
}[] = [
  {
    id: '30s-avg',
    label: '30대 직장인 평균',
    selectedRegionId: 'seoul',
    householdSize: '1',
    investmentStrategy: 'balanced',
    currentNetWorth: 150_000_000,
    monthlyTargetExpense: 2_600_000,
    monthlySavings: 1_500_000,
    currentAge: 33,
  },
  {
    id: 'newlywed',
    label: '신혼부부 맞벌이',
    selectedRegionId: 'gyeonggi',
    householdSize: '2',
    investmentStrategy: 'sp500',
    currentNetWorth: 320_000_000,
    monthlyTargetExpense: 4_200_000,
    monthlySavings: 3_500_000,
    currentAge: 32,
  },
  {
    id: 'seoul-2eok',
    label: '서울 1인 2억',
    selectedRegionId: 'seoul',
    householdSize: '1',
    investmentStrategy: 'balanced',
    currentNetWorth: 200_000_000,
    monthlyTargetExpense: 2_800_000,
    monthlySavings: 2_000_000,
    currentAge: 35,
  },
  {
    id: '40s-family',
    label: '40대 3인 가구',
    selectedRegionId: 'gyeonggi',
    householdSize: '3',
    investmentStrategy: 'balanced',
    currentNetWorth: 400_000_000,
    monthlyTargetExpense: 4_800_000,
    monthlySavings: 2_200_000,
    currentAge: 43,
  },
  {
    id: 'fire-jeju',
    label: '파이어족 고저축',
    selectedRegionId: 'jeju',
    householdSize: '1',
    investmentStrategy: 'nasdaq100',
    currentNetWorth: 250_000_000,
    monthlyTargetExpense: 2_200_000,
    monthlySavings: 3_200_000,
    currentAge: 31,
  },
];

export function SimulationControlPanel({ simulation }: SimulationControlPanelProps) {
  const investmentStrategy = usePortfolioStore((s) => s.investmentStrategy);
  const setInvestmentStrategy = usePortfolioStore((s) => s.setInvestmentStrategy);
  const advanced = usePortfolioStore((s) => s.advanced);
  const setAdvancedField = usePortfolioStore((s) => s.setAdvancedField);
  const applyScenarioPreset = usePortfolioStore((s) => s.applyScenarioPreset);

  const scenarioOrder: Exclude<ReturnScenarioId, 'strategy'>[] = [
    'conservative',
    'moderate',
    'optimistic',
  ];

  return (
    <div className="service-card p-5 flex flex-col justify-between gap-4 h-full print-break-inside-avoid">
      <div className="space-y-4">
        {/* 섹션 헤더 */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-bold tracking-[-0.02em] text-[#141518]">
              내 조건 설정
            </h2>
            <span
              className="text-[11px] font-semibold text-[#09523D] bg-[#E7F3EE] px-2 py-0.5 rounded-md font-numeric"
              title={`물가(${(simulation.autoMacro.inflationRate * 100).toFixed(1)}%)·세금 차감 후 실질수익률`}
            >
              실질 연 {(simulation.autoMacro.effectiveAnnualRealReturn * 100).toFixed(1)}% · 명목{' '}
              {(simulation.autoMacro.expectedNominalReturn * 100).toFixed(1)}%
            </span>
          </div>
          <p className="text-[12px] text-[#666970]">
            자산·생활비·수익률 시나리오를 조정하면 지도와 은퇴 유지 확률이 실시간으로 바뀝니다.
          </p>
        </div>

        {/* 1클릭 비교 프리셋 ("남들은 어떨까?") */}
        <div className="space-y-1.5 no-print">
          <span className="text-[11.5px] font-semibold text-[#666970]">
            남들은 어떨까? · 1클릭 체험
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {QUICK_PERSONA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  applyScenarioPreset(preset);
                  toast.success(`'${preset.label}' 조건으로 적용했어요.`);
                }}
                className="shrink-0 rounded-full border border-[#E6E3DC] bg-[#FAF9F6] hover:border-[#0D6E52]/50 hover:bg-[#E7F3EE]/60 hover:text-[#09523D] px-2.5 py-1 text-[11.5px] font-medium text-[#4A4D55] transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* 수익률 시나리오 (물가·세금 반영 실질수익률) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#4A4D55]">
              수익률 시나리오 (실질 기준)
            </span>
            <span className="text-[10.5px] text-[#8A8D93]">물가·세금 차감</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {scenarioOrder.map((scenId) => {
              const meta = RETURN_SCENARIOS[scenId];
              const active = advanced.returnScenario === scenId;
              return (
                <button
                  key={scenId}
                  type="button"
                  onClick={() => setAdvancedField('returnScenario', scenId)}
                  className={cn(
                    'rounded-lg py-1.5 px-2 text-[11.5px] transition-all cursor-pointer text-center font-numeric',
                    active
                      ? 'bg-[#0D6E52] text-white font-semibold shadow-2xs'
                      : 'bg-[#F2EFE9] text-[#4A4D55] font-medium hover:bg-[#E8E4DC]'
                  )}
                >
                  {meta.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* 운용 방식 선택 */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold text-[#4A4D55]">운용 방식 (자산배분)</span>
            {advanced.returnScenario !== 'strategy' && (
              <span className="text-[10.5px] text-[#8A8D93]">클릭 시 전략 수익률 적용</span>
            )}
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {QUICK_STRATEGY_ORDER.map((id) => {
              const item = STRATEGY_PRESETS[id];
              const active =
                advanced.returnScenario === 'strategy' && investmentStrategy === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setInvestmentStrategy(id)}
                  className={cn(
                    'rounded-lg py-2 px-1 text-[11.5px] transition-all cursor-pointer text-center truncate',
                    active
                      ? 'bg-[#141518] text-white font-semibold shadow-2xs'
                      : 'bg-[#F2EFE9] text-[#4A4D55] font-medium hover:bg-[#E8E4DC]'
                  )}
                >
                  {item.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3대 핵심 슬라이더 */}
        <PortfolioSlidersGroup
          householdLabel={simulation.householdLabel}
          regionBaselineLivingCost={simulation.regionBaselineLivingCost}
          savingsRatePercent={simulation.savingsRatePercent}
        />
      </div>

      {/* 절세계좌 원클릭 칩 */}
      <div className="pt-3.5 border-t border-[#EFECE6] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-[#4A4D55]">절세계좌 세액공제 반영</span>
          <span className="text-[11px] text-[#8A8D93]">클릭하여 ON/OFF</span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(
            [
              { key: 'usePensionSavings', label: '연금저축' },
              { key: 'useIrp', label: 'IRP' },
              { key: 'useIsaTaxFree', label: '중개형 ISA' },
            ] as const
          ).map(({ key, label }) => {
            const on = advanced[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => setAdvancedField(key, !on)}
                className={cn(
                  'rounded-lg px-2 py-2 text-[11.5px] font-semibold transition-colors cursor-pointer border text-center',
                  on
                    ? 'bg-[#E7F3EE] border-[#0D6E52]/30 text-[#09523D]'
                    : 'bg-[#FAF9F6] border-[#E6E3DC] text-[#8A8D93] hover:text-[#4A4D55]'
                )}
              >
                {label} · {on ? 'ON' : 'OFF'}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
