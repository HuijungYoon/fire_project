'use client';

import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import {
  resolveAllocationWeights,
  STRATEGY_PRESETS,
  type BacktestHorizonYears,
  type FireSimulationResult,
  type StrategyPresetId,
} from '@/entities/fire-simulation';
import {
  usePortfolioStore,
  type AssetAllocationWeights,
  type PortfolioValues,
} from '@/entities/portfolio';
import { getRegionGradeBadge, type RegionId } from '@/entities/region';
import { cn, formatKoreanCurrency, formatMonthlyManwon } from '@/shared/lib';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Slider,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui';

export type DashboardModalKey =
  | 'survival'
  | 'projection'
  | 'backtest'
  | 'booster'
  | 'methodology'
  | null;

interface DashboardDetailModalsProps {
  activeModal: DashboardModalKey;
  onClose: () => void;
  simulation: FireSimulationResult;
  portfolio: PortfolioValues;
  survivalSlot?: ReactNode;
  boosterSlot?: ReactNode;
  checklistSlot?: ReactNode;
}

const QUICK_HORIZONS = [5, 10, 15, 20, 30] as const;
const BACKTEST_HORIZONS: { years: BacktestHorizonYears; label: string }[] = [
  { years: 5, label: '최근 5년 (2020~2024)' },
  { years: 10, label: '최근 10년 (2015~2024)' },
  { years: 15, label: '최근 15년 (2010~2024)' },
  { years: 20, label: '최근 20년 (2005~2024 · 금융위기 포함)' },
];
const QUICK_STRATEGIES: StrategyPresetId[] = [
  'deposit',
  'balanced',
  'sp500',
  'nasdaq100',
  'dividend',
];
const ALL_STRATEGIES: StrategyPresetId[] = [
  'deposit',
  'balanced',
  'sp500',
  'nasdaq100',
  'dividend',
  'custom',
];
const WEIGHT_FIELDS: { key: keyof AssetAllocationWeights; label: string; color: string }[] = [
  { key: 'deposit', label: '시중은행 예·적금', color: '#8A8D93' },
  { key: 'sp500', label: '미국 S&P 500', color: '#0D6E52' },
  { key: 'nasdaq', label: '미국 나스닥 100', color: '#2563EB' },
  { key: 'dividendBond', label: '미국 배당성장·채권', color: '#D9822B' },
];

export function DashboardDetailModals({
  activeModal,
  onClose,
  simulation,
  portfolio,
  survivalSlot,
  boosterSlot,
  checklistSlot,
}: DashboardDetailModalsProps) {
  return (
    <Dialog open={activeModal !== null} onOpenChange={(open) => !open && onClose()}>
      {activeModal === 'survival' && (
        <DialogContent>
          <DialogHeader>
            <DialogTitle>은퇴 자산 생존확률 · 은퇴 후 현금흐름 시뮬레이션</DialogTitle>
            <DialogDescription>
              몬테카를로 변동성 스트레스 테스트, 주거 형태 및 3층 연금 현금흐름 상세 분석 (메인 조건과 실시간 연동)
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">{survivalSlot}</div>
        </DialogContent>
      )}

      {activeModal === 'projection' && (
        <ProjectionModalBody
          simulation={simulation}
          portfolio={portfolio}
          checklistSlot={checklistSlot}
        />
      )}

      {activeModal === 'backtest' && (
        <BacktestModalBody simulation={simulation} portfolio={portfolio} />
      )}

      {activeModal === 'booster' && (
        <BoosterAndArbitrageModalBody
          simulation={simulation}
          boosterSlot={boosterSlot}
          onClose={onClose}
        />
      )}

      {activeModal === 'methodology' && <MethodologyModalBody />}
    </Dialog>
  );
}

function ProjectionModalBody({
  simulation,
  portfolio,
  checklistSlot,
}: {
  simulation: FireSimulationResult;
  portfolio: PortfolioValues;
  checklistSlot?: ReactNode;
}) {
  const setProjectionHorizonYears = usePortfolioStore((s) => s.setProjectionHorizonYears);
  const setInvestmentStrategy = usePortfolioStore((s) => s.setInvestmentStrategy);
  const setAdvancedField = usePortfolioStore((s) => s.setAdvancedField);

  const [valueMode, setValueMode] = useState<'nominal' | 'real'>('nominal');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const proj = simulation.forwardProjection;
  const split = proj.accountSplit;
  const isNominal = valueMode === 'nominal';
  const finalTaxAdv = isNominal ? proj.taxAdvantagedFinalNominal : proj.taxAdvantagedFinalReal;
  const finalGeneral = isNominal ? proj.generalFinalNominal : proj.generalFinalReal;
  const totalBonus = isNominal ? proj.totalBonusNominal : proj.totalBonusReal;
  const refundBenefit = isNominal ? proj.taxRefundBenefitNominal : proj.taxRefundBenefitReal;
  const deferralBenefit = isNominal ? proj.taxDeferralBenefitNominal : proj.taxDeferralBenefitReal;

  const anyTaxShelterOn =
    portfolio.advanced.usePensionSavings ||
    portfolio.advanced.useIrp ||
    portfolio.advanced.useIsaTaxFree;

  const chartData = [
    {
      yearOffset: 0,
      calendarYear: proj.points[0] ? proj.points[0].calendarYear - 1 : 2026,
      age: portfolio.advanced.currentAge,
      principal: portfolio.currentNetWorth,
      general: portfolio.currentNetWorth,
      taxAdv: portfolio.currentNetWorth,
      bonus: 0,
    },
    ...proj.points.map((p) => ({
      yearOffset: p.yearOffset,
      calendarYear: p.calendarYear,
      age: p.age,
      principal: p.principalCumulative,
      general: isNominal ? p.generalNominal : p.generalReal,
      taxAdv: isNominal ? p.taxAdvantagedNominal : p.taxAdvantagedReal,
      bonus: isNominal ? p.bonusNominal : p.bonusReal,
    })),
  ];

  const maxChartVal = Math.max(
    ...chartData.map((d) => Math.max(d.taxAdv, d.general, d.principal)),
    100_000_000
  );
  const svgW = 820;
  const svgH = 230;
  const padL = 14;
  const padR = 14;
  const padT = 18;
  const padB = 26;

  const getX = (idx: number) =>
    padL + (idx / Math.max(1, chartData.length - 1)) * (svgW - padL - padR);
  const getY = (val: number) =>
    svgH - padB - (val / Math.max(1, maxChartVal * 1.06)) * (svgH - padT - padB);

  const taxAdvLine = chartData
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(d.taxAdv).toFixed(1)}`)
    .join(' ');
  const generalLine = chartData
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(d.general).toFixed(1)}`)
    .join(' ');
  const principalLine = chartData
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(d.principal).toFixed(1)}`)
    .join(' ');
  const generalReverse = [...chartData]
    .reverse()
    .map((d, revIdx) => {
      const origIdx = chartData.length - 1 - revIdx;
      return `L${getX(origIdx).toFixed(1)},${getY(d.general).toFixed(1)}`;
    })
    .join(' ');
  const bonusBandArea = `${taxAdvLine} ${generalReverse} Z`;
  const activePoint =
    hoveredIdx !== null ? chartData[hoveredIdx] : chartData[chartData.length - 1];

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>미래 자산 · 연금저축 / IRP / ISA 절세 계산기</DialogTitle>
        <DialogDescription>
          현재 순자산 {formatKoreanCurrency(portfolio.currentNetWorth)} · 월 저축{' '}
          {formatKoreanCurrency(portfolio.monthlySavings)} 기준 (변경 시 메인 화면에 즉시 동기화)
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 service-card p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-bold text-[#141518]">모을 기간 · 금액 기준</span>
              <div className="inline-flex rounded-[8px] bg-[#F2EFE9] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setValueMode('nominal')}
                  className={cn(
                    'rounded-[6px] px-2 py-1 cursor-pointer',
                    isNominal ? 'bg-white text-[#141518] font-semibold shadow-2xs' : 'text-[#666970]'
                  )}
                >
                  통장 예상액
                </button>
                <button
                  type="button"
                  onClick={() => setValueMode('real')}
                  className={cn(
                    'rounded-[6px] px-2 py-1 cursor-pointer',
                    !isNominal ? 'bg-white text-[#141518] font-semibold shadow-2xs' : 'text-[#666970]'
                  )}
                >
                  물가차감 가치
                </button>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-1">
              {QUICK_HORIZONS.map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setProjectionHorizonYears(yr)}
                  className={cn(
                    'rounded-[8px] py-1.5 text-[11.5px] font-numeric cursor-pointer',
                    portfolio.projectionHorizonYears === yr
                      ? 'bg-[#141518] text-white font-semibold'
                      : 'bg-[#F2EFE9] text-[#4A4D55] hover:bg-[#E6E3DC]'
                  )}
                >
                  {yr}년 뒤
                </button>
              ))}
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[12px]">
                <span className="text-[#666970]">직접 기간 선택</span>
                <strong className="text-[#0D6E52] font-numeric">
                  {portfolio.projectionHorizonYears}년 뒤 (만{' '}
                  {portfolio.advanced.currentAge + portfolio.projectionHorizonYears}세)
                </strong>
              </div>
              <Slider
                value={[portfolio.projectionHorizonYears]}
                min={1}
                max={35}
                step={1}
                onValueChange={([v]) => setProjectionHorizonYears(v)}
              />
            </div>

            <div className="pt-2 border-t border-[#EFECE6] space-y-1.5">
              <div className="text-[12px] font-semibold text-[#3D4047]">운용 상품</div>
              <div className="grid grid-cols-5 gap-1">
                {QUICK_STRATEGIES.map((id) => {
                  const st = STRATEGY_PRESETS[id];
                  const active = portfolio.investmentStrategy === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInvestmentStrategy(id)}
                      className={cn(
                        'rounded-[8px] py-1.5 px-1 text-[11px] cursor-pointer truncate',
                        active
                          ? 'bg-[#E7F3EE] border border-[#0D6E52]/30 text-[#09523D] font-bold'
                          : 'bg-[#FAF9F6] border border-[#EFECE6] text-[#4A4D55]'
                      )}
                    >
                      {st.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 service-card p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[14px] font-bold text-[#141518]">은퇴·절세계좌 활용 옵션</span>
              <div className="inline-flex rounded-[8px] bg-[#F2EFE9] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setAdvancedField('isLowIncomeTaxBracket', true)}
                  className={cn(
                    'rounded-[6px] px-2 py-1 cursor-pointer',
                    portfolio.advanced.isLowIncomeTaxBracket
                      ? 'bg-white text-[#141518] font-semibold shadow-2xs'
                      : 'text-[#666970]'
                  )}
                >
                  총급여 5,500만 이하 (16.5%)
                </button>
                <button
                  type="button"
                  onClick={() => setAdvancedField('isLowIncomeTaxBracket', false)}
                  className={cn(
                    'rounded-[6px] px-2 py-1 cursor-pointer',
                    !portfolio.advanced.isLowIncomeTaxBracket
                      ? 'bg-white text-[#141518] font-semibold shadow-2xs'
                      : 'text-[#666970]'
                  )}
                >
                  5,500만 초과 (13.2%)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="rounded-[12px] border border-[#E6E3DC] p-3 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-[#141518]">연금저축</span>
                  <Switch
                    checked={portfolio.advanced.usePensionSavings}
                    onCheckedChange={(v) => setAdvancedField('usePensionSavings', v)}
                  />
                </div>
                <div className="text-[11px] text-[#666970]">
                  연 600만 공제 ·{' '}
                  <strong className="text-[#09523D] font-numeric">
                    +{formatKoreanCurrency(proj.pensionSavingsBonusNominal)}
                  </strong>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#E6E3DC] p-3 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-[#141518]">퇴직연금 IRP</span>
                  <Switch
                    checked={portfolio.advanced.useIrp}
                    onCheckedChange={(v) => setAdvancedField('useIrp', v)}
                  />
                </div>
                <div className="text-[11px] text-[#666970]">
                  합산 900만 공제 ·{' '}
                  <strong className="text-[#09523D] font-numeric">
                    +{formatKoreanCurrency(proj.irpBonusNominal)}
                  </strong>
                </div>
              </div>

              <div className="rounded-[12px] border border-[#E6E3DC] p-3 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-[#141518]">중개형 ISA</span>
                  <Switch
                    checked={portfolio.advanced.useIsaTaxFree}
                    onCheckedChange={(v) => setAdvancedField('useIsaTaxFree', v)}
                  />
                </div>
                <div className="text-[11px] text-[#666970]">
                  연 2,000만 비과세 ·{' '}
                  <strong className="text-[#09523D] font-numeric">
                    +{formatKoreanCurrency(proj.isaBonusNominal)}
                  </strong>
                </div>
              </div>
            </div>

            <div className="rounded-[11px] bg-[#FAF9F6] border border-[#EFECE6] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-numeric">
              <span className="font-semibold text-[#3D4047]">
                월 {formatKoreanCurrency(portfolio.monthlySavings)} 추천 배분: 연금저축{' '}
                {formatMonthlyManwon(split.monthlyPensionSavings)} · IRP{' '}
                {formatMonthlyManwon(split.monthlyIrp)} · ISA {formatMonthlyManwon(split.monthlyIsa)}{' '}
                · 일반 {formatMonthlyManwon(split.monthlyGeneral)}
              </span>
              <span className="font-bold text-[#09523D]">
                연말정산 매년 +{formatKoreanCurrency(split.annualTaxCreditRefund)} 환급
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="service-card p-4">
            <div className="text-[12px] text-[#666970]">{proj.horizonYears}년 뒤 예상 자산 (절세 적용)</div>
            <div className="mt-1 text-[23px] font-bold text-[#141518] font-numeric">
              {formatKoreanCurrency(finalTaxAdv)}
            </div>
            <div className="text-[11.5px] text-[#8A8D93] font-numeric mt-0.5">
              일반계좌만 이용 시 {formatKoreanCurrency(finalGeneral)}
            </div>
          </div>

          <div className="rounded-[16px] bg-[#141518] text-white p-4">
            <div className="text-[12px] text-[#9CA3AF]">연금저축 · IRP · ISA 총 추가 이득</div>
            <div className="mt-1 text-[23px] font-bold text-[#6EE7B7] font-numeric">
              {anyTaxShelterOn ? `+${formatKoreanCurrency(totalBonus)}` : '0원 (미선택)'}
            </div>
            <div className="text-[11.5px] text-[#D1D5DB] mt-0.5">
              같은 금액을 저축하고 세금 절감으로 더 모이는 돈
            </div>
          </div>

          <div className="service-card p-4 flex flex-col justify-center space-y-1.5 text-[12px] font-numeric">
            <div className="flex justify-between">
              <span className="text-[#666970]">세액공제 환급+재투자 복리</span>
              <strong className="text-[#09523D]">+{formatKoreanCurrency(refundBenefit)}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[#666970]">15.4% 과세이연·비과세 복리</span>
              <strong className="text-[#09523D]">+{formatKoreanCurrency(deferralBenefit)}</strong>
            </div>
          </div>
        </div>

        <div className="service-card p-4 sm:p-5">
          <div className="mb-3 rounded-[10px] bg-[#FAF9F6] border border-[#EFECE6] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] font-numeric">
            <strong className="text-[#141518]">
              {activePoint.yearOffset === 0
                ? '현재 시작 시점'
                : `${activePoint.yearOffset}년 뒤 (${activePoint.calendarYear}년 · 만 ${activePoint.age}세)`}
            </strong>
            <div className="flex items-center gap-3">
              <span>
                절세계좌 <strong className="text-[#0D6E52]">{formatKoreanCurrency(activePoint.taxAdv)}</strong>
              </span>
              <span>
                일반계좌 <strong className="text-[#4A4D55]">{formatKoreanCurrency(activePoint.general)}</strong>
              </span>
              {activePoint.bonus > 0 && (
                <span className="text-[#09523D] font-bold">
                  +{formatKoreanCurrency(activePoint.bonus)}
                </span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto" onMouseLeave={() => setHoveredIdx(null)}>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[500px] h-auto select-none">
              <path d={bonusBandArea} fill="#0D6E52" fillOpacity="0.16" />
              <path d={principalLine} fill="none" stroke="#D5D1C8" strokeWidth="1.4" strokeDasharray="3 3" />
              <path d={generalLine} fill="none" stroke="#666970" strokeWidth="2" />
              <path d={taxAdvLine} fill="none" stroke="#0D6E52" strokeWidth="2.5" />
              {chartData.map((row, idx) => {
                const x = getX(idx);
                const colWidth = (svgW - padL - padR) / Math.max(1, chartData.length - 1);
                const stepMod = Math.max(1, Math.floor(chartData.length / 6));
                const showLabel = idx === 0 || idx === chartData.length - 1 || idx % stepMod === 0;
                return (
                  <g key={row.yearOffset}>
                    {(hoveredIdx === idx || idx === chartData.length - 1) && (
                      <circle
                        cx={x}
                        cy={getY(row.taxAdv)}
                        r="4"
                        fill="#FFFFFF"
                        stroke="#0D6E52"
                        strokeWidth="2.5"
                      />
                    )}
                    {showLabel && (
                      <text
                        x={x}
                        y={svgH - 6}
                        textAnchor="middle"
                        className="fill-[#8A8D93] text-[10px] font-numeric"
                      >
                        {row.yearOffset === 0 ? '현재' : `${row.yearOffset}년`}
                      </text>
                    )}
                    <rect
                      x={x - colWidth / 2}
                      y={0}
                      width={colWidth}
                      height={svgH}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {checklistSlot}
      </div>
    </DialogContent>
  );
}

function BacktestModalBody({
  simulation,
  portfolio,
}: {
  simulation: FireSimulationResult;
  portfolio: PortfolioValues;
}) {
  const setInvestmentStrategy = usePortfolioStore((s) => s.setInvestmentStrategy);
  const setCustomAllocationField = usePortfolioStore((s) => s.setCustomAllocationField);
  const setBacktestHorizon = usePortfolioStore((s) => s.setBacktestHorizon);

  const [valueMode, setValueMode] = useState<'real' | 'nominal'>('real');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const { backtest } = simulation;
  const activeStrategyMeta = STRATEGY_PRESETS[portfolio.investmentStrategy];
  const normalizedWeights = resolveAllocationWeights(
    portfolio.investmentStrategy,
    portfolio.customAllocation
  );

  const isReal = valueMode === 'real';
  const stratFinal = isReal ? backtest.strategyFinalReal : backtest.strategyFinalNominal;
  const depFinal = isReal ? backtest.depositFinalReal : backtest.depositFinalNominal;
  const diffFinal = stratFinal - depFinal;

  const chartRows = [
    {
      year: backtest.startYear - 1,
      strat: portfolio.currentNetWorth,
      dep: portfolio.currentNetWorth,
      principal: portfolio.currentNetWorth,
      event: '시작 시점',
    },
    ...backtest.points.map((p) => ({
      year: p.year,
      strat: isReal ? p.strategyRealBalance : p.strategyNominalBalance,
      dep: isReal ? p.depositRealBalance : p.depositNominalBalance,
      principal: p.principalCumulative,
      event: p.marketEvent,
    })),
  ];

  const maxChartVal = Math.max(
    simulation.targetFireCorpus * 1.05,
    ...chartRows.map((r) => Math.max(r.strat, r.dep, r.principal)),
    100_000_000
  );
  const svgW = 820;
  const svgH = 230;
  const padL = 14;
  const padR = 14;
  const padT = 18;
  const padB = 26;
  const getX = (idx: number) =>
    padL + (idx / Math.max(1, chartRows.length - 1)) * (svgW - padL - padR);
  const getY = (val: number) =>
    svgH - padB - (val / Math.max(1, maxChartVal * 1.06)) * (svgH - padT - padB);

  const stratLine = chartRows
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(r.strat).toFixed(1)}`)
    .join(' ');
  const depLine = chartRows
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(r.dep).toFixed(1)}`)
    .join(' ');
  const principalLine = chartRows
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(r.principal).toFixed(1)}`)
    .join(' ');
  const activePoint =
    hoveredIdx !== null ? chartRows[hoveredIdx] : chartRows[chartRows.length - 1];

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>예·적금 vs 미국주식 과거 실데이터 백테스팅 (2005~2024)</DialogTitle>
        <DialogDescription>
          한국은행 예금금리 · 원/달러 환율 쿠션이 반영된 S&amp;P 500 · 나스닥 100 실제 역사적 수익률 비교
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        <div className="service-card p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {BACKTEST_HORIZONS.map((h) => (
                <button
                  key={h.years}
                  type="button"
                  onClick={() => setBacktestHorizon(h.years)}
                  className={cn(
                    'rounded-[8px] px-2.5 py-1.5 text-[11.5px] cursor-pointer',
                    portfolio.backtestHorizon === h.years
                      ? 'bg-[#141518] text-white font-semibold'
                      : 'bg-[#F2EFE9] text-[#4A4D55] hover:bg-[#E6E3DC]'
                  )}
                >
                  {h.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-[8px] bg-[#F2EFE9] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setValueMode('real')}
                className={cn(
                  'rounded-[6px] px-2 py-1 cursor-pointer',
                  isReal ? 'bg-white text-[#141518] font-semibold shadow-2xs' : 'text-[#666970]'
                )}
              >
                물가차감 실질가치
              </button>
              <button
                type="button"
                onClick={() => setValueMode('nominal')}
                className={cn(
                  'rounded-[6px] px-2 py-1 cursor-pointer',
                  !isReal ? 'bg-white text-[#141518] font-semibold shadow-2xs' : 'text-[#666970]'
                )}
              >
                명목 잔고
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
            {ALL_STRATEGIES.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setInvestmentStrategy(id)}
                className={cn(
                  'rounded-[8px] py-1.5 px-2 text-[12px] cursor-pointer',
                  portfolio.investmentStrategy === id
                    ? 'bg-[#E7F3EE] border border-[#0D6E52]/30 text-[#09523D] font-bold'
                    : 'bg-[#FAF9F6] border border-[#EFECE6] text-[#4A4D55]'
                )}
              >
                {STRATEGY_PRESETS[id].shortLabel}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#EFECE6]">
            {WEIGHT_FIELDS.map(({ key, label, color }) => {
              const rawVal =
                portfolio.investmentStrategy === 'custom'
                  ? portfolio.customAllocation[key]
                  : activeStrategyMeta.weights[key];
              return (
                <div key={key} className="space-y-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span className="inline-flex items-center gap-1 text-[#4A4D55]">
                      <i className="size-2 rounded-full" style={{ backgroundColor: color }} />
                      {label}
                    </span>
                    <strong className="font-numeric text-[#141518]">
                      {Math.round(normalizedWeights[key])}%
                    </strong>
                  </div>
                  <Slider
                    value={[rawVal]}
                    min={0}
                    max={100}
                    step={5}
                    onValueChange={([val]) => {
                      if (portfolio.investmentStrategy !== 'custom') {
                        usePortfolioStore.setState({
                          investmentStrategy: 'custom',
                          customAllocation: { ...activeStrategyMeta.weights, [key]: val },
                        });
                      } else {
                        setCustomAllocationField(key, val);
                      }
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="service-card p-4">
            <div className="text-[12px] text-[#666970]">{activeStrategyMeta.shortLabel} 최종 자산</div>
            <div className="mt-1 text-[23px] font-bold text-[#141518] font-numeric">
              {formatKoreanCurrency(stratFinal)}
            </div>
            <div className="text-[11.5px] font-semibold text-[#09523D] font-numeric mt-0.5">
              {portfolio.investmentStrategy === 'deposit'
                ? `투입 원금 ${formatKoreanCurrency(backtest.totalPrincipal)}`
                : `예·적금(${formatKoreanCurrency(depFinal)}) 대비 ${diffFinal >= 0 ? '+' : ''}${formatKoreanCurrency(diffFinal)}`}
            </div>
          </div>

          <div className="service-card p-4">
            <div className="text-[12px] text-[#666970]">연평균 복리수익률 (CAGR)</div>
            <div className="mt-1 text-[23px] font-bold text-[#0D6E52] font-numeric">
              연 {(backtest.strategyCagrNominal * 100).toFixed(1)}%
            </div>
            <div className="text-[11.5px] text-[#8A8D93] font-numeric mt-0.5">
              물가 차감 실질 연 {(backtest.strategyCagrReal * 100).toFixed(1)}%
            </div>
          </div>

          <div className="rounded-[16px] bg-[#141518] text-white p-4">
            <div className="text-[12px] text-[#9CA3AF]">하락장 최대 낙폭 (MDD)</div>
            <div className="mt-1 text-[23px] font-bold text-white font-numeric">
              {backtest.strategyMaxDrawdown === 0
                ? '원금 손실 없음'
                : `${(backtest.strategyMaxDrawdown * 100).toFixed(1)}%`}
            </div>
            <div className="text-[11.5px] text-[#D1D5DB] font-numeric mt-0.5">
              {backtest.worstYear
                ? `최악의 해: ${backtest.worstYear.year}년 (${(backtest.worstYear.returnRate * 100).toFixed(1)}%)`
                : '-'}
            </div>
          </div>
        </div>

        <div className="service-card p-4 sm:p-5">
          <div className="mb-3 rounded-[10px] bg-[#FAF9F6] border border-[#EFECE6] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] font-numeric">
            <div className="flex items-center gap-2">
              <strong className="text-[#141518]">{activePoint.year}년 말</strong>
              {activePoint.event && (
                <span className="rounded bg-[#E7F3EE] px-1.5 py-0.5 text-[11px] font-semibold text-[#09523D]">
                  {activePoint.event}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <span>
                {activeStrategyMeta.shortLabel}{' '}
                <strong className="text-[#0D6E52]">{formatKoreanCurrency(activePoint.strat)}</strong>
              </span>
              <span>
                예·적금 <strong className="text-[#4A4D55]">{formatKoreanCurrency(activePoint.dep)}</strong>
              </span>
            </div>
          </div>

          <div className="overflow-x-auto" onMouseLeave={() => setHoveredIdx(null)}>
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[500px] h-auto select-none">
              <path d={principalLine} fill="none" stroke="#D5D1C8" strokeWidth="1.4" strokeDasharray="3 3" />
              <path d={depLine} fill="none" stroke="#666970" strokeWidth="2" />
              <path d={stratLine} fill="none" stroke="#0D6E52" strokeWidth="2.5" />
              {chartRows.map((row, idx) => {
                const x = getX(idx);
                const colWidth = (svgW - padL - padR) / Math.max(1, chartRows.length - 1);
                const stepMod = Math.max(1, Math.floor(chartRows.length / 6));
                const showLabel = idx === 0 || idx === chartRows.length - 1 || idx % stepMod === 0;
                return (
                  <g key={row.year}>
                    {(hoveredIdx === idx || idx === chartRows.length - 1) && (
                      <circle
                        cx={x}
                        cy={getY(row.strat)}
                        r="4"
                        fill="#FFFFFF"
                        stroke="#0D6E52"
                        strokeWidth="2.5"
                      />
                    )}
                    {showLabel && (
                      <text
                        x={x}
                        y={svgH - 6}
                        textAnchor="middle"
                        className="fill-[#8A8D93] text-[10px] font-numeric"
                      >
                        {row.year}
                      </text>
                    )}
                    <rect
                      x={x - colWidth / 2}
                      y={0}
                      width={colWidth}
                      height={svgH}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </DialogContent>
  );
}

function BoosterAndArbitrageModalBody({
  simulation,
  boosterSlot,
  onClose,
}: {
  simulation: FireSimulationResult;
  boosterSlot?: ReactNode;
  onClose: () => void;
}) {
  const selectRegion = usePortfolioStore((s) => s.selectRegion);

  const handleSelectRegion = (regionId: RegionId, name: string) => {
    selectRegion(regionId);
    toast.success(`${name} 기준으로 반영되었어요.`);
    onClose();
  };

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>자산 가속 가이드 &amp; 전국 17개 시도 은퇴 비교</DialogTitle>
        <DialogDescription>
          자산을 더 빠르게 불리는 방법과 17개 광역시·도별 필요 은퇴자금을 한눈에 비교합니다
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
        {boosterSlot}

        <div className="service-card overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EFECE6] flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-[#141518]">
              전국 17개 시·도 은퇴 소요기간 순위 ({simulation.householdLabel})
            </h3>
            <span className="text-[11.5px] text-[#8A8D93]">지역 선택 시 메인 지도에 즉시 반영</span>
          </div>
          <div className="p-2 sm:p-3">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF9F6] border-[#EFECE6]">
                  <TableHead>순위</TableHead>
                  <TableHead>지역 (주요 거점)</TableHead>
                  <TableHead>평가</TableHead>
                  <TableHead className="text-right">평균 주거비</TableHead>
                  <TableHead className="text-right">필요 은퇴자금</TableHead>
                  <TableHead className="text-right">남은 기간</TableHead>
                  <TableHead className="text-right">서울 대비 절감</TableHead>
                  <TableHead className="text-right">적용</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {simulation.regionalRanking.map((item, idx) => {
                  const isCurrent = item.region.id === simulation.selectedRegion.id;
                  const grade = getRegionGradeBadge(item.yearsToFire);
                  return (
                    <TableRow
                      key={item.region.id}
                      className={isCurrent ? 'bg-[#E7F3EE]/60' : 'hover:bg-[#FAF9F6]'}
                    >
                      <TableCell className="font-bold font-numeric text-[#4A4D55]">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <span className="font-bold text-[#141518]">{item.region.name}</span>
                        <span className="ml-1.5 text-[11px] text-[#8A8D93]">
                          {item.region.subHubLabel}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="rounded bg-[#F2EFE9] px-2 py-0.5 text-[11px] font-medium text-[#4A4D55]">
                          {grade.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#4A4D55]">
                        {formatMonthlyManwon(item.scaledHousingCost)}
                      </TableCell>
                      <TableCell className="text-right font-bold font-numeric text-[#141518]">
                        {formatKoreanCurrency(item.targetCorpus)}
                      </TableCell>
                      <TableCell className="text-right font-bold font-numeric text-[#0D6E52]">
                        {item.yearsToFire.toFixed(1)}년
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#3D4047]">
                        {item.region.id === 'seoul'
                          ? '-'
                          : formatKoreanCurrency(item.savedCorpusVsSeoul)}
                      </TableCell>
                      <TableCell className="text-right">
                        {isCurrent ? (
                          <span className="text-[11.5px] font-bold text-[#0D6E52]">적용중</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSelectRegion(item.region.id, item.region.name)}
                            className="rounded-md bg-[#F2EFE9] hover:bg-[#E6E3DC] px-2.5 py-1 text-[11px] font-semibold text-[#2B2D33] cursor-pointer"
                          >
                            선택
                          </button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </DialogContent>
  );
}

function MethodologyModalBody() {
  return (
    <DialogContent className="max-w-3xl">
      <DialogHeader>
        <DialogTitle>시뮬레이션 및 수저 등급 산출 기준</DialogTitle>
        <DialogDescription>
          통계청 · 한국은행 · 국토교통부 공개 통계를 기반으로 산출합니다
        </DialogDescription>
      </DialogHeader>

      <div className="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="service-card p-4 space-y-1.5">
          <h3 className="text-[14.5px] font-bold text-[#141518]">1. 물가 차감 실질가치 &amp; 몬테카를로</h3>
          <p className="text-[12.5px] text-[#4A4D55] leading-relaxed">
            지역별 생활물가지수(CPI)를 차감한 오늘의 구매력 기준으로 계산하며, 시장 변동성과 은퇴 직후
            하락장(수익률 순서 위험)까지 반영해 은퇴 자산 생존 확률을 산출합니다.
          </p>
        </div>

        <div className="service-card p-4 space-y-1.5">
          <h3 className="text-[14.5px] font-bold text-[#141518]">2. 수저 등급 &amp; 또래 상위 %</h3>
          <p className="text-[12.5px] text-[#4A4D55] leading-relaxed">
            통계청 가계금융복지조사 순자산 분위와 가구주 연령대별(20대~60대+) 자산 분포를 기준으로
            동일 연령대 상위 %와 전체 가구 상위 %를 함께 보여줍니다.
          </p>
        </div>

        <div className="service-card p-4 space-y-1.5">
          <h3 className="text-[14.5px] font-bold text-[#141518]">3. 연금저축 · IRP · ISA 절세 복리</h3>
          <p className="text-[12.5px] text-[#4A4D55] leading-relaxed">
            연금저축(연 600만)·IRP(합산 900만) 세액공제 환급과 운용 중 15.4% 과세이연, 중개형 ISA
            비과세·9.9% 분리과세 효과를 일반 과세계좌와 비교합니다.
          </p>
        </div>

        <div className="service-card p-4 space-y-1.5">
          <h3 className="text-[14.5px] font-bold text-[#141518]">4. 20년 백테스트 &amp; 환쿠션</h3>
          <p className="text-[12.5px] text-[#4A4D55] leading-relaxed">
            2005~2024년 실제 시중은행 예금금리와 원/달러 환율이 반영된 미국 S&amp;P 500 · 나스닥 100
            원화 환산 수익률을 적용해 경제위기 구간까지 검증합니다.
          </p>
        </div>
      </div>
    </DialogContent>
  );
}
