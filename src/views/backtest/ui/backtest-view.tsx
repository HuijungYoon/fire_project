'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import {
  resolveAllocationWeights,
  STRATEGY_PRESETS,
  useFireSimulation,
  type BacktestHorizonYears,
  type StrategyPresetId,
} from '@/entities/fire-simulation';
import { usePortfolioStore, type AssetAllocationWeights } from '@/entities/portfolio';
import { cn, formatKoreanCurrency } from '@/shared/lib';
import {
  Slider,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui';
import { SystemFooter } from '@/widgets/system-footer';
import { TopNavigation } from '@/widgets/top-navigation';

const HORIZON_OPTIONS: { years: BacktestHorizonYears; label: string; sub: string }[] = [
  { years: 5, label: '최근 5년', sub: '2020~2024' },
  { years: 10, label: '최근 10년', sub: '2015~2024' },
  { years: 15, label: '최근 15년', sub: '2010~2024' },
  { years: 20, label: '최근 20년', sub: '2005~2024 (금융위기 포함)' },
];

const STRATEGY_LIST: StrategyPresetId[] = [
  'deposit',
  'balanced',
  'sp500',
  'nasdaq100',
  'dividend',
  'custom',
];

const WEIGHT_FIELDS: { key: keyof AssetAllocationWeights; label: string; color: string }[] = [
  { key: 'deposit', label: '시중은행 예·적금', color: '#8B95A1' },
  { key: 'sp500', label: '미국 S&P 500', color: '#009966' },
  { key: 'nasdaq', label: '미국 나스닥 100', color: '#2563EB' },
  { key: 'dividendBond', label: '미국 배당성장·채권', color: '#D97706' },
];

export function BacktestView() {
  const { simulation, portfolio } = useFireSimulation();
  const setInvestmentStrategy = usePortfolioStore((s) => s.setInvestmentStrategy);
  const setCustomAllocationField = usePortfolioStore((s) => s.setCustomAllocationField);
  const setBacktestHorizon = usePortfolioStore((s) => s.setBacktestHorizon);
  const setCurrentNetWorth = usePortfolioStore((s) => s.setCurrentNetWorth);
  const setMonthlySavings = usePortfolioStore((s) => s.setMonthlySavings);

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

  // 차트 좌표 계산 (초기 시점 + 각 연도)
  const chartRows = [
    {
      year: backtest.startYear - 1,
      strat: portfolio.currentNetWorth,
      dep: portfolio.currentNetWorth,
      principal: portfolio.currentNetWorth,
      stratRet: 0,
      depRet: 0,
      cpi: 0,
      event: '투자 시작 시점',
    },
    ...backtest.points.map((p) => ({
      year: p.year,
      strat: isReal ? p.strategyRealBalance : p.strategyNominalBalance,
      dep: isReal ? p.depositRealBalance : p.depositNominalBalance,
      principal: p.principalCumulative,
      stratRet: p.strategyAnnualReturn,
      depRet: p.depositAnnualReturn,
      cpi: p.koreaCpi,
      event: p.marketEvent,
    })),
  ];

  const maxChartVal = Math.max(
    simulation.targetFireCorpus * 1.08,
    ...chartRows.map((r) => Math.max(r.strat, r.dep, r.principal)),
    100_000_000
  );
  const minChartVal = 0;
  const chartRange = Math.max(1, maxChartVal - minChartVal);

  const svgW = 860;
  const svgH = 300;
  const padL = 16;
  const padR = 16;
  const padT = 20;
  const padB = 28;

  const getX = (idx: number) =>
    padL + (idx / Math.max(1, chartRows.length - 1)) * (svgW - padL - padR);
  const getY = (val: number) =>
    svgH - padB - ((val - minChartVal) / chartRange) * (svgH - padT - padB);

  const stratLine = chartRows
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(r.strat).toFixed(1)}`)
    .join(' ');
  const stratArea = `${stratLine} L${getX(chartRows.length - 1).toFixed(1)},${svgH - padB} L${getX(0).toFixed(1)},${svgH - padB} Z`;

  const depLine = chartRows
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(r.dep).toFixed(1)}`)
    .join(' ');

  const principalLine = chartRows
    .map((r, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(r.principal).toFixed(1)}`)
    .join(' ');

  const targetY = getY(simulation.targetFireCorpus);
  const activePoint =
    hoveredIdx !== null ? chartRows[hoveredIdx] : chartRows[chartRows.length - 1];

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F4F6]">
      <TopNavigation />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* 상단 타이틀 및 복귀 버튼 */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold text-[#009966]">
              2005~2024년 실제 금리 · S&amp;P500 · 나스닥 · 원/달러 환율 반영
            </p>
            <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[#191F28] mt-0.5">
              예·적금 vs 미국주식 과거 백테스팅
            </h1>
          </div>

          <Link
            href="/"
            className="h-9 self-start sm:self-auto inline-flex items-center gap-1.5 rounded-[10px] bg-white border border-[#E5E8EB] px-3.5 text-[13px] font-semibold text-[#333D4B] hover:bg-[#F9FAFB] transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>은퇴 지도로 돌아가기</span>
          </Link>
        </div>

        {/* 상단 컨트롤 그리드 (좌: 전략·비중 설정 / 우: 기간·원금 설정) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 전략 선택 & 비중 커스텀 */}
          <div className="lg:col-span-7 service-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#191F28]">투자 포트폴리오 선택</h2>
              <span className="text-[12px] text-[#6B7684]">{activeStrategyMeta.riskLabel}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
              {STRATEGY_LIST.map((id) => {
                const item = STRATEGY_PRESETS[id];
                const active = portfolio.investmentStrategy === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setInvestmentStrategy(id)}
                    className={cn(
                      'rounded-[10px] py-2 px-2 text-[12.5px] transition-all cursor-pointer',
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

            <p className="text-[12.5px] text-[#4E5968] leading-relaxed">
              {activeStrategyMeta.summary}
            </p>

            {/* 자산군 비중 바 + 슬라이더 (조작 시 자동으로 '직접 배분' 모드로 전환) */}
            <div className="pt-2 border-t border-[#F2F4F6] space-y-3">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[#333D4B]">자산군 구성 비중</span>
                <span className="text-[#8B95A1]">슬라이더 조절 시 내 마음대로 조합 가능</span>
              </div>

              {/* 누적 스택 바 */}
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#F2F4F6]">
                {WEIGHT_FIELDS.map(({ key, color }) => {
                  const pct = normalizedWeights[key];
                  if (pct <= 0) return null;
                  return (
                    <div
                      key={key}
                      style={{ width: `${pct}%`, backgroundColor: color }}
                      className="h-full transition-all duration-200"
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-1">
                {WEIGHT_FIELDS.map(({ key, label, color }) => {
                  const rawValue =
                    portfolio.investmentStrategy === 'custom'
                      ? portfolio.customAllocation[key]
                      : activeStrategyMeta.weights[key];
                  const normalizedPct = normalizedWeights[key];

                  return (
                    <div key={key} className="space-y-0.5">
                      <div className="flex items-center justify-between text-[12px]">
                        <span className="inline-flex items-center gap-1.5 text-[#4E5968]">
                          <i
                            className="size-2 rounded-full inline-block"
                            style={{ backgroundColor: color }}
                          />
                          {label}
                        </span>
                        <span className="font-bold text-[#191F28] font-numeric">
                          {Math.round(normalizedPct)}%
                        </span>
                      </div>
                      <Slider
                        value={[rawValue]}
                        min={0}
                        max={100}
                        step={5}
                        onValueChange={([val]) => {
                          if (portfolio.investmentStrategy !== 'custom') {
                            // 현재 프리셋 비중을 복사한 뒤 변경 필드 반영
                            const base = activeStrategyMeta.weights;
                            usePortfolioStore.setState({
                              investmentStrategy: 'custom',
                              customAllocation: { ...base, [key]: val },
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
          </div>

          {/* 백테스트 기간 & 투입 금액 설정 */}
          <div className="lg:col-span-5 service-card p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-bold text-[#191F28]">백테스트 기간 · 금액</h2>
                <div className="inline-flex rounded-[9px] bg-[#F2F4F6] p-0.5 text-[11.5px]">
                  <button
                    type="button"
                    onClick={() => setValueMode('real')}
                    className={cn(
                      'rounded-[7px] px-2.5 py-1 transition-colors cursor-pointer',
                      isReal
                        ? 'bg-white text-[#191F28] font-semibold shadow-2xs'
                        : 'text-[#6B7684]'
                    )}
                  >
                    물가 차감 실질가치
                  </button>
                  <button
                    type="button"
                    onClick={() => setValueMode('nominal')}
                    className={cn(
                      'rounded-[7px] px-2.5 py-1 transition-colors cursor-pointer',
                      !isReal
                        ? 'bg-white text-[#191F28] font-semibold shadow-2xs'
                        : 'text-[#6B7684]'
                    )}
                  >
                    명목 통장잔고
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {HORIZON_OPTIONS.map((opt) => {
                  const active = portfolio.backtestHorizon === opt.years;
                  return (
                    <button
                      key={opt.years}
                      type="button"
                      onClick={() => setBacktestHorizon(opt.years)}
                      className={cn(
                        'rounded-[10px] py-2 px-2 text-center transition-all cursor-pointer',
                        active
                          ? 'bg-[#E8F7F1] border border-[#009966]/30 text-[#007A52] font-bold'
                          : 'bg-[#F9FAFB] border border-[#F2F4F6] text-[#4E5968] hover:bg-[#F2F4F6]'
                      )}
                    >
                      <div className="text-[12.5px]">{opt.label}</div>
                      <div className="text-[10px] opacity-75 font-numeric">{opt.sub.slice(0, 9)}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#F2F4F6]">
              <div>
                <div className="flex justify-between text-[12.5px] mb-1">
                  <span className="text-[#4E5968]">시작 거치 자금 (내 순자산 연동)</span>
                  <strong className="text-[#191F28] font-numeric">
                    {formatKoreanCurrency(portfolio.currentNetWorth)}
                  </strong>
                </div>
                <Slider
                  value={[Math.min(5_000_000_000, portfolio.currentNetWorth)]}
                  min={0}
                  max={5_000_000_000}
                  step={10_000_000}
                  onValueChange={([v]) => setCurrentNetWorth(v)}
                />
              </div>

              <div>
                <div className="flex justify-between text-[12.5px] mb-1">
                  <span className="text-[#4E5968]">매월 적립 금액 (내 저축액 연동)</span>
                  <strong className="text-[#191F28] font-numeric">
                    월 {formatKoreanCurrency(portfolio.monthlySavings)}
                  </strong>
                </div>
                <Slider
                  value={[portfolio.monthlySavings]}
                  min={0}
                  max={15_000_000}
                  step={50_000}
                  onValueChange={([v]) => setMonthlySavings(v)}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 핵심 백테스트 결과 KPI 4열 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="service-card p-5">
            <div className="text-[12.5px] text-[#6B7684]">
              {activeStrategyMeta.shortLabel} 최종 자산 ({backtest.endYear}년 말)
            </div>
            <div className="mt-1.5 text-[24px] font-bold text-[#191F28] font-numeric">
              {formatKoreanCurrency(stratFinal)}
            </div>
            <p className="mt-1 text-[12px] font-numeric">
              {portfolio.investmentStrategy === 'deposit' ? (
                <span className="text-[#8B95A1]">
                  총 투입 원금 {formatKoreanCurrency(backtest.totalPrincipal)}
                </span>
              ) : diffFinal >= 0 ? (
                <span className="text-[#008A5C] font-semibold">
                  예·적금만 했을 때보다 +{formatKoreanCurrency(diffFinal)}
                </span>
              ) : (
                <span className="text-[#D95C26] font-semibold">
                  예·적금 대비 {formatKoreanCurrency(diffFinal)}
                </span>
              )}
            </p>
          </div>

          <div className="service-card p-5">
            <div className="text-[12.5px] text-[#6B7684]">연평균 복리수익률 (CAGR)</div>
            <div className="mt-1.5 text-[24px] font-bold text-[#009966] font-numeric">
              연 {(backtest.strategyCagrNominal * 100).toFixed(1)}%
            </div>
            <p className="mt-1 text-[12px] text-[#8B95A1] font-numeric">
              물가 차감 실질 연 {(backtest.strategyCagrReal * 100).toFixed(1)}% (예금 실질{' '}
              {(backtest.depositCagrReal * 100).toFixed(1)}%)
            </p>
          </div>

          <div className="service-card p-5">
            <div className="text-[12.5px] text-[#6B7684]">하락장 최대 낙폭 · 최악의 해</div>
            <div className="mt-1.5 text-[24px] font-bold text-[#191F28] font-numeric">
              {backtest.strategyMaxDrawdown === 0
                ? '원금 손실 없음'
                : `${(backtest.strategyMaxDrawdown * 100).toFixed(1)}%`}
            </div>
            <p className="mt-1 text-[12px] text-[#8B95A1] font-numeric">
              {backtest.worstYear
                ? `${backtest.worstYear.year}년 수익률 ${(backtest.worstYear.returnRate * 100).toFixed(1)}%`
                : '-'}
            </p>
          </div>

          <div className="rounded-[20px] bg-[#191F28] text-white p-5">
            <div className="text-[12.5px] text-[#8B95A1]">
              {simulation.selectedRegion.shortName} 은퇴목표(
              {formatKoreanCurrency(simulation.targetFireCorpus)}) 돌파
            </div>
            <div className="mt-1.5 text-[24px] font-bold text-white font-numeric">
              {backtest.fireAchievedYearStrategy
                ? `${backtest.fireAchievedYearStrategy}년 달성`
                : '기간 내 미달성'}
            </div>
            <p className="mt-1 text-[12px] text-[#B0B8C1] font-numeric">
              예·적금 100% 기준:{' '}
              {backtest.fireAchievedYearDeposit
                ? `${backtest.fireAchievedYearDeposit}년 달성`
                : '기간 내 미달성'}
            </p>
          </div>
        </div>

        {/* 인터랙티브 비교 차트 */}
        <div className="service-card p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[16px] font-bold text-[#191F28]">
                {backtest.startYear}년 ~ {backtest.endYear}년 자산 성장 비교 ({isReal ? '물가 차감 현재가치' : '명목 금액'})
              </h2>
              <p className="text-[12px] text-[#8B95A1] mt-0.5">
                차트에 마우스를 올리면 연도별 실제 수익률과 경제 위기·강세장 기록을 확인할 수 있습니다
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#009966]">
                <i className="w-3 h-[2.5px] bg-[#009966] inline-block rounded-full" />
                {activeStrategyMeta.shortLabel}
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#6B7684]">
                <i className="w-3 h-[2px] bg-[#6B7684] inline-block rounded-full" />
                시중은행 예·적금
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#8B95A1]">
                <i className="w-3 h-[1.5px] bg-[#CBD5E1] inline-block" />
                누적 투입 원금
              </span>
            </div>
          </div>

          {/* 선택/호버 연도 상세 바 */}
          <div className="mb-4 rounded-[12px] bg-[#F9FAFB] border border-[#F2F4F6] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
            <div className="flex items-center gap-2">
              <strong className="text-[14px] font-bold text-[#191F28] font-numeric">
                {activePoint.year}년 말
              </strong>
              {activePoint.event && (
                <span className="rounded-md bg-[#E8F7F1] px-2 py-0.5 text-[11px] font-semibold text-[#007A52]">
                  {activePoint.event}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 font-numeric">
              <span>
                <span className="text-[#6B7684] mr-1.5">{activeStrategyMeta.shortLabel}</span>
                <strong className="text-[#009966] font-bold">
                  {formatKoreanCurrency(activePoint.strat)}
                </strong>
                {activePoint.year >= backtest.startYear && (
                  <span
                    className={cn(
                      'ml-1 text-[11.5px] font-semibold',
                      activePoint.stratRet >= 0 ? 'text-[#008A5C]' : 'text-[#F04452]'
                    )}
                  >
                    ({activePoint.stratRet >= 0 ? '+' : ''}
                    {(activePoint.stratRet * 100).toFixed(1)}%)
                  </span>
                )}
              </span>

              <span>
                <span className="text-[#6B7684] mr-1.5">예·적금</span>
                <strong className="text-[#333D4B]">
                  {formatKoreanCurrency(activePoint.dep)}
                </strong>
              </span>

              <span>
                <span className="text-[#8B95A1] mr-1.5">투입원금</span>
                <span className="text-[#6B7684]">
                  {formatKoreanCurrency(activePoint.principal)}
                </span>
              </span>
            </div>
          </div>

          <div
            className="relative w-full overflow-x-auto"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[560px] h-auto select-none">
              <defs>
                <linearGradient id="btStratGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#009966" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#009966" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* 수평 가이드라인 4줄 */}
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = getY(maxChartVal * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="#F2F4F6"
                      strokeWidth="1"
                    />
                    <text
                      x={padL + 2}
                      y={y - 4}
                      className="fill-[#B0B8C1] text-[9.5px] font-numeric"
                    >
                      {formatKoreanCurrency(maxChartVal * ratio)}
                    </text>
                  </g>
                );
              })}

              {/* 은퇴 목표선 */}
              {targetY >= padT && targetY <= svgH - padB && (
                <g>
                  <line
                    x1={padL}
                    y1={targetY}
                    x2={svgW - padR}
                    y2={targetY}
                    stroke="#009966"
                    strokeOpacity="0.45"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={svgW - padR}
                    y={Math.max(12, targetY - 5)}
                    textAnchor="end"
                    className="fill-[#007A52] text-[10px] font-semibold"
                  >
                    {simulation.selectedRegion.shortName} 은퇴 목표선 (
                    {formatKoreanCurrency(simulation.targetFireCorpus)})
                  </text>
                </g>
              )}

              {/* 원금 점선 */}
              <path
                d={principalLine}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />

              {/* 예·적금 실선 */}
              <path
                d={depLine}
                fill="none"
                stroke="#6B7684"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* 선택 전략 에어리어 & 실선 */}
              <path d={stratArea} fill="url(#btStratGrad)" />
              <path
                d={stratLine}
                fill="none"
                stroke="#009966"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* 연도 라벨 및 마우스 인터랙션 컬럼 */}
              {chartRows.map((row, idx) => {
                const x = getX(idx);
                const isHovered = hoveredIdx === idx;
                const showYearLabel =
                  idx === 0 ||
                  idx === chartRows.length - 1 ||
                  idx % Math.max(1, Math.floor(chartRows.length / 6)) === 0;

                const colWidth = (svgW - padL - padR) / Math.max(1, chartRows.length - 1);

                return (
                  <g key={row.year}>
                    {isHovered && (
                      <line
                        x1={x}
                        y1={padT}
                        x2={x}
                        y2={svgH - padB}
                        stroke="#191F28"
                        strokeOpacity="0.2"
                        strokeWidth="1"
                      />
                    )}

                    {(isHovered || idx === chartRows.length - 1) && (
                      <>
                        <circle
                          cx={x}
                          cy={getY(row.dep)}
                          r="3.5"
                          fill="#FFFFFF"
                          stroke="#6B7684"
                          strokeWidth="2"
                        />
                        <circle
                          cx={x}
                          cy={getY(row.strat)}
                          r="4.5"
                          fill="#FFFFFF"
                          stroke="#009966"
                          strokeWidth="2.5"
                        />
                      </>
                    )}

                    {showYearLabel && (
                      <text
                        x={x}
                        y={svgH - 8}
                        textAnchor="middle"
                        className="fill-[#8B95A1] text-[10px] font-numeric"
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

        {/* 연도별 백테스트 상세 기록표 */}
        <div className="service-card overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F2F4F6] flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#191F28]">연도별 상세 수익률 및 잔액 내역</h2>
            <span className="text-[12px] text-[#8B95A1]">원화(KRW) 환산 · 세후 예금금리 반영</span>
          </div>
          <div className="p-2 sm:p-4">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F9FAFB] border-[#F2F4F6]">
                  <TableHead>연도</TableHead>
                  <TableHead className="text-right">누적 원금</TableHead>
                  <TableHead className="text-right">선택 전략 수익률</TableHead>
                  <TableHead className="text-right">예·적금 실효금리</TableHead>
                  <TableHead className="text-right">한국 물가(CPI)</TableHead>
                  <TableHead className="text-right">{activeStrategyMeta.shortLabel} 잔액</TableHead>
                  <TableHead className="text-right">예·적금 잔액</TableHead>
                  <TableHead className="text-right">예·적금 대비 차이</TableHead>
                  <TableHead>주요 시장 이슈</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {backtest.points.map((p) => {
                  const stratVal = isReal ? p.strategyRealBalance : p.strategyNominalBalance;
                  const depVal = isReal ? p.depositRealBalance : p.depositNominalBalance;
                  const gap = stratVal - depVal;

                  return (
                    <TableRow key={p.year} className="hover:bg-[#F9FAFB]">
                      <TableCell className="font-bold font-numeric text-[#191F28]">
                        {p.year}년
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#6B7684]">
                        {formatKoreanCurrency(p.principalCumulative)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'text-right font-bold font-numeric',
                          p.strategyAnnualReturn >= 0 ? 'text-[#008A5C]' : 'text-[#F04452]'
                        )}
                      >
                        {p.strategyAnnualReturn >= 0 ? '+' : ''}
                        {(p.strategyAnnualReturn * 100).toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#4E5968]">
                        +{(p.depositAnnualReturn * 100).toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#8B95A1]">
                        {(p.koreaCpi * 100).toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right font-bold font-numeric text-[#191F28]">
                        {formatKoreanCurrency(stratVal)}
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#4E5968]">
                        {formatKoreanCurrency(depVal)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'text-right font-semibold font-numeric',
                          gap >= 0 ? 'text-[#008A5C]' : 'text-[#D95C26]'
                        )}
                      >
                        {gap >= 0 ? `+${formatKoreanCurrency(gap)}` : formatKoreanCurrency(gap)}
                      </TableCell>
                      <TableCell className="text-[#6B7684]">{p.marketEvent ?? '-'}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </main>

      <SystemFooter />
    </div>
  );
}
