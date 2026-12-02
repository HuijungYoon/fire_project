'use client';

import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  Home,
  Info,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import type { FireSimulationResult, LifecycleYearPoint } from '@/entities/fire-simulation';
import {
  usePortfolioStore,
  type HousingStatus,
  type ReturnScenarioId,
} from '@/entities/portfolio';
import type { RegionId } from '@/entities/region';
import { cn, formatKoreanCurrency } from '@/shared/lib';

interface RetirementSurvivalPanelProps {
  simulation: FireSimulationResult;
}

const COMPARE_REGION_IDS: RegionId[] = ['seoul', 'gyeonggi', 'gangwon', 'busan'];
const LIFESPAN_OPTIONS = [85, 90, 95, 100] as const;

function getSurvivalTone(prob: number) {
  if (prob >= 85) {
    return {
      label: '안정권',
      bg: 'bg-[#E7F3EE]',
      text: 'text-[#09523D]',
      ring: 'border-[#0D6E52]/30',
      bar: 'bg-[#0D6E52]',
      Icon: ShieldCheck,
    };
  }
  if (prob >= 70) {
    return {
      label: '보통 · 보완 권장',
      bg: 'bg-[#FDF3E3]',
      text: 'text-[#9A5B13]',
      ring: 'border-[#D9822B]/30',
      bar: 'bg-[#D9822B]',
      Icon: AlertTriangle,
    };
  }
  return {
    label: '고갈 위험 높음',
    bg: 'bg-[#FDECEC]',
    text: 'text-[#B42318]',
    ring: 'border-[#D92D20]/30',
    bar: 'bg-[#D92D20]',
    Icon: ShieldAlert,
  };
}

export function RetirementSurvivalPanel({ simulation }: RetirementSurvivalPanelProps) {
  const advanced = usePortfolioStore((s) => s.advanced);
  const setAdvancedField = usePortfolioStore((s) => s.setAdvancedField);
  const selectRegion = usePortfolioStore((s) => s.selectRegion);

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showFamilyDrawer, setShowFamilyDrawer] = useState(true);

  const { monteCarlo, autoMacro } = simulation;
  const tone = getSurvivalTone(monteCarlo.survivalProbability);
  const ToneIcon = tone.Icon;

  const paths = monteCarlo.yearlyPaths;
  const activePoint: LifecycleYearPoint | null =
    hoveredIndex !== null && paths[hoveredIndex]
      ? paths[hoveredIndex]
      : paths[Math.min(paths.length - 1, Math.max(0, Math.round(simulation.yearsToFire)))] ??
        paths[0] ??
        null;

  // SVG 차트 좌표 계산 (P10, P50, P90)
  const chartModel = useMemo(() => {
    const width = 760;
    const height = 250;
    const padL = 56;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;

    const maxWealth = Math.max(
      100_000_000,
      simulation.targetFireCorpus * 1.25,
      ...paths.map((p) => p.p90Wealth)
    );
    const n = Math.max(1, paths.length - 1);

    const xOf = (idx: number) => padL + (idx / n) * plotW;
    const yOf = (val: number) => padT + plotH - (Math.max(0, val) / maxWealth) * plotH;

    const p50Points = paths.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.p50Wealth).toFixed(1)}`);
    const p10Points = paths.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.p10Wealth).toFixed(1)}`);
    const p90Points = paths.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.p90Wealth).toFixed(1)}`);

    const bandPolygon = [...p90Points, ...[...p10Points].reverse()].join(' ');

    const retireIdx = paths.findIndex((p) => p.phase === 'retirement');
    const pension65Idx = paths.findIndex((p) => p.age >= 65);

    const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      value: maxWealth * ratio,
      y: yOf(maxWealth * ratio),
    }));

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      maxWealth,
      xOf,
      yOf,
      p50Line: p50Points.join(' '),
      p10Line: p10Points.join(' '),
      bandPolygon,
      retireIdx,
      pension65Idx,
      yTicks,
    };
  }, [paths, simulation.targetFireCorpus]);

  // 주요 은퇴 지역 비교 리스트 (서울, 경기, 강원, 부산 + 현재 선택 지역)
  const regionComparisonList = useMemo(() => {
    const ids = new Set<RegionId>(COMPARE_REGION_IDS);
    ids.add(simulation.selectedRegion.id);
    return simulation.regionalRanking.filter((r) => ids.has(r.region.id));
  }, [simulation.regionalRanking, simulation.selectedRegion.id]);

  const handleSelectScenario = (scenarioId: Exclude<ReturnScenarioId, 'strategy'>) => {
    setAdvancedField('returnScenario', scenarioId);
  };

  const monthlyTotalPensionAt65 =
    monteCarlo.effectiveMonthlyNationalPension + advanced.monthlyPrivatePension;

  return (
    <section className="space-y-5 print-break-inside-avoid">
      {/* 1. 은퇴 가능성 확률 시뮬레이션 메인 카드 */}
      <div className="service-card p-5 sm:p-6 space-y-6">
        {/* 헤더 */}
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 border-b border-[#EFECE6] pb-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141518] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <Activity className="size-3" />
                몬테카를로 {monteCarlo.trials}회 확률 시뮬레이션
              </span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border',
                  tone.bg,
                  tone.text,
                  tone.ring
                )}
              >
                <ToneIcon className="size-3" />
                {tone.label}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-[24px] sm:text-[30px] font-bold tracking-[-0.03em] text-[#141518] font-numeric">
                은퇴 후 {monteCarlo.retirementDurationYears}년 유지 확률{' '}
                <span className={tone.text}>{monteCarlo.survivalProbability.toFixed(0)}%</span>
              </h2>
              <span className="text-[13px] text-[#666970]">
                ({monteCarlo.targetLifespan}세까지 자산 고갈 없이 생존할 확률)
              </span>
            </div>

            <p className="text-[12.5px] text-[#666970] leading-relaxed max-w-3xl">
              매년 동일한 수익률이 아닌 시장 변동성(연 표준편차{' '}
              <strong className="text-[#141518] font-numeric">
                {(monteCarlo.activeVolatility * 100).toFixed(1)}%
              </strong>
              )과 은퇴 초반 하락장 위험(수익률 순서 리스크)을 {monteCarlo.trials}회 반복
              시뮬레이션했습니다. 적용 수익률은 물가(
              <span className="font-numeric">{(autoMacro.inflationRate * 100).toFixed(1)}%</span>
              )·세금을 반영한{' '}
              <strong className="text-[#09523D] font-numeric">
                실질 연 {(autoMacro.effectiveAnnualRealReturn * 100).toFixed(1)}%
              </strong>{' '}
              (명목 약{' '}
              <span className="font-numeric">
                {(autoMacro.expectedNominalReturn * 100).toFixed(1)}%
              </span>
              )입니다.
            </p>
          </div>

          {/* 우측 핵심 보조 지표 2종 */}
          <div className="grid grid-cols-2 gap-2.5 shrink-0 lg:w-[340px]">
            <div className="rounded-xl bg-[#FAF9F6] border border-[#E6E3DC] p-3 space-y-1">
              <span className="text-[11px] font-medium text-[#666970] block">
                은퇴 첫해 -30% 폭락 시
              </span>
              <div className="flex items-baseline gap-1.5">
                <span
                  className={cn(
                    'text-[20px] font-bold font-numeric',
                    monteCarlo.crashStressProbability >= 75
                      ? 'text-[#09523D]'
                      : monteCarlo.crashStressProbability >= 55
                        ? 'text-[#9A5B13]'
                        : 'text-[#B42318]'
                  )}
                >
                  {monteCarlo.crashStressProbability.toFixed(0)}%
                </span>
                <span className="text-[11px] text-[#8A8D93]">생존</span>
              </div>
              <span className="text-[10.5px] text-[#8A8D93] block">스트레스 테스트</span>
            </div>

            <div className="rounded-xl bg-[#FAF9F6] border border-[#E6E3DC] p-3 space-y-1">
              <span className="text-[11px] font-medium text-[#666970] block">
                적정 안전인출률 (SWR)
              </span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-[20px] font-bold font-numeric text-[#141518]">
                  {(autoMacro.activeSwr * 100).toFixed(1)}%
                </span>
                <span className="text-[11px] text-[#8A8D93]">
                  ({monteCarlo.retirementDurationYears}년 기준)
                </span>
              </div>
              <span className="text-[10.5px] text-[#8A8D93] block truncate" title={autoMacro.swrRationale}>
                목표 {formatKoreanCurrency(simulation.targetFireCorpus)}
              </span>
            </div>
          </div>
        </div>

        {/* 2. 3가지 수익률 시나리오 비교 (보수적 3% / 중립적 5% / 낙관적 8%) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-[13.5px] font-bold text-[#141518]">
              수익률 시나리오별 비교 (세후·물가 반영 실질수익률 기준)
            </h3>
            <span className="text-[11.5px] text-[#666970]">
              카드를 클릭하면 해당 시나리오로 전체 시뮬레이션이 전환됩니다.
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {monteCarlo.scenarioComparison.map((scen) => {
              const isSelected = advanced.returnScenario === scen.id;
              const scenTone = getSurvivalTone(scen.survivalProbability);
              return (
                <button
                  key={scen.id}
                  type="button"
                  onClick={() => handleSelectScenario(scen.id)}
                  className={cn(
                    'text-left rounded-xl p-4 border transition-all cursor-pointer space-y-2.5',
                    isSelected
                      ? 'bg-[#E7F3EE]/60 border-[#0D6E52] ring-1 ring-[#0D6E52]/30'
                      : 'bg-[#FAF9F6] border-[#E6E3DC] hover:border-[#0D6E52]/40'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-[13px] font-bold text-[#141518] block">
                        {scen.label}
                      </span>
                      <span className="text-[11px] text-[#666970] font-numeric">
                        명목 약 {(scen.nominalReturnApprox * 100).toFixed(1)}% (물가{' '}
                        {(autoMacro.inflationRate * 100).toFixed(1)}% 포함)
                      </span>
                    </div>
                    {isSelected && (
                      <span className="rounded-full bg-[#0D6E52] text-white text-[10.5px] font-semibold px-2 py-0.5 shrink-0">
                        적용중
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E6E3DC]/70 font-numeric">
                    <div>
                      <span className="text-[11px] text-[#8A8D93] block">예상 은퇴</span>
                      <span className="text-[15px] font-bold text-[#141518]">
                        {scen.yearsToFire <= 0
                          ? '지금 가능'
                          : scen.yearsToFire >= 49.9
                            ? '50년+'
                            : `${scen.yearsToFire.toFixed(1)}년 후`}
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#8A8D93] block">
                        {monteCarlo.retirementDurationYears}년 유지 확률
                      </span>
                      <span className={cn('text-[15px] font-bold', scenTone.text)}>
                        {scen.survivalProbability.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. 은퇴 이후 30~40년 자산·현금흐름 분석 차트 */}
        <div className="space-y-3 pt-2 border-t border-[#EFECE6]">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-bold text-[#141518]">
                은퇴 전·후 생애 자산 추이 및 현금흐름 ({advanced.currentAge}세 →{' '}
                {monteCarlo.targetLifespan}세)
              </h3>
              <p className="text-[12px] text-[#666970]">
                차트 위에 마우스를 올리면 해당 나이의 예상 잔액, 생활비, 연금 수입, 순인출액을
                확인할 수 있습니다.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-[#666970] shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-2 rounded-xs bg-[#0D6E52]/20 border border-[#0D6E52]/30" />
                상위10%~하위10% 구간
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#0D6E52]" />
                중앙값(50%)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-[#D9822B] border-t border-dashed" />
                하위 10%(약세장)
              </span>
            </div>
          </div>

          {/* 선택 나이 현금흐름 인스펙터 바 */}
          {activePoint && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 rounded-xl bg-[#FAF9F6] border border-[#E6E3DC] p-3 font-numeric">
              <div>
                <span className="text-[11px] text-[#8A8D93] block">
                  만 {activePoint.age}세 ({activePoint.phase === 'accumulation' ? '축적기' : '은퇴 인출기'})
                </span>
                <span className="text-[14px] font-bold text-[#141518]">
                  중앙값 {formatKoreanCurrency(activePoint.p50Wealth)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#8A8D93] block">하위 10% (약세장)</span>
                <span
                  className={cn(
                    'text-[14px] font-bold',
                    activePoint.p10Wealth <= 0 ? 'text-[#B42318]' : 'text-[#9A5B13]'
                  )}
                >
                  {activePoint.p10Wealth <= 0
                    ? '고갈 (0원)'
                    : formatKoreanCurrency(activePoint.p10Wealth)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#8A8D93] block">연 총 지출(실질)</span>
                <span className="text-[14px] font-semibold text-[#141518]">
                  {formatKoreanCurrency(activePoint.annualExpense)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#8A8D93] block">연 연금 수입</span>
                <span className="text-[14px] font-semibold text-[#09523D]">
                  {activePoint.annualPensionTotal > 0
                    ? `+${formatKoreanCurrency(activePoint.annualPensionTotal)}`
                    : '개시 전'}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#8A8D93] block">연 순인출액</span>
                <span className="text-[14px] font-semibold text-[#4A4D55]">
                  {activePoint.phase === 'accumulation'
                    ? '저축 중'
                    : formatKoreanCurrency(activePoint.netWithdrawal)}
                </span>
              </div>
            </div>
          )}

          {/* SVG 생애 자산 밴드 차트 */}
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartModel.width} ${chartModel.height}`}
              className="w-full min-w-[540px] h-auto select-none"
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* 가로 눈금선 */}
              {chartModel.yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={chartModel.padL}
                    x2={chartModel.width - chartModel.padR}
                    y1={tick.y}
                    y2={tick.y}
                    stroke="#EFECE6"
                    strokeWidth="1"
                  />
                  <text
                    x={chartModel.padL - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="fill-[#8A8D93] text-[10px] font-numeric"
                  >
                    {tick.value === 0 ? '0' : `${(tick.value / 100_000_000).toFixed(0)}억`}
                  </text>
                </g>
              ))}

              {/* P10 ~ P90 밴드 */}
              <polygon points={chartModel.bandPolygon} fill="#0D6E52" fillOpacity="0.14" />

              {/* 하위 10% 라인 */}
              <polyline
                fill="none"
                stroke="#D9822B"
                strokeWidth="1.6"
                strokeDasharray="4 3"
                points={chartModel.p10Line}
              />

              {/* 중앙값(P50) 라인 */}
              <polyline
                fill="none"
                stroke="#0D6E52"
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={chartModel.p50Line}
              />

              {/* 은퇴 시점 마커 */}
              {chartModel.retireIdx >= 0 && (
                <g>
                  <line
                    x1={chartModel.xOf(chartModel.retireIdx)}
                    x2={chartModel.xOf(chartModel.retireIdx)}
                    y1={chartModel.padT}
                    y2={chartModel.height - chartModel.padB}
                    stroke="#141518"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={chartModel.xOf(chartModel.retireIdx)}
                    y={chartModel.padT - 5}
                    textAnchor="middle"
                    className="fill-[#141518] text-[10px] font-semibold"
                  >
                    은퇴 ({paths[chartModel.retireIdx]?.age}세)
                  </text>
                </g>
              )}

              {/* 65세 국민연금 개시 마커 */}
              {chartModel.pension65Idx >= 0 &&
                chartModel.pension65Idx !== chartModel.retireIdx && (
                  <g>
                    <line
                      x1={chartModel.xOf(chartModel.pension65Idx)}
                      x2={chartModel.xOf(chartModel.pension65Idx)}
                      y1={chartModel.padT}
                      y2={chartModel.height - chartModel.padB}
                      stroke="#0D6E52"
                      strokeWidth="1"
                      strokeDasharray="2 3"
                      strokeOpacity="0.6"
                    />
                    <text
                      x={chartModel.xOf(chartModel.pension65Idx)}
                      y={chartModel.height - chartModel.padB + 24}
                      textAnchor="middle"
                      className="fill-[#09523D] text-[9.5px] font-semibold"
                    >
                      국민연금 65세
                    </text>
                  </g>
                )}

              {/* X축 나이 라벨 */}
              {paths.map((p, idx) => {
                const step = Math.max(1, Math.floor(paths.length / 8));
                if (idx !== 0 && idx !== paths.length - 1 && idx % step !== 0) return null;
                return (
                  <text
                    key={p.age}
                    x={chartModel.xOf(idx)}
                    y={chartModel.height - chartModel.padB + 14}
                    textAnchor="middle"
                    className="fill-[#8A8D93] text-[10px] font-numeric"
                  >
                    {p.age}세
                  </text>
                );
              })}

              {/* 호버 수직선 & 투명 히트영역 */}
              {hoveredIndex !== null && paths[hoveredIndex] && (
                <g>
                  <line
                    x1={chartModel.xOf(hoveredIndex)}
                    x2={chartModel.xOf(hoveredIndex)}
                    y1={chartModel.padT}
                    y2={chartModel.height - chartModel.padB}
                    stroke="#141518"
                    strokeOpacity="0.25"
                    strokeWidth="1"
                  />
                  <circle
                    cx={chartModel.xOf(hoveredIndex)}
                    cy={chartModel.yOf(paths[hoveredIndex].p50Wealth)}
                    r="4"
                    fill="#0D6E52"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                </g>
              )}

              {paths.map((p, idx) => {
                const sliceW = chartModel.plotW / Math.max(1, paths.length);
                return (
                  <rect
                    key={`hit-${p.age}`}
                    x={chartModel.xOf(idx) - sliceW / 2}
                    y={chartModel.padT}
                    width={sliceW}
                    height={chartModel.plotH}
                    fill="transparent"
                    className="cursor-crosshair"
                    onMouseEnter={() => setHoveredIndex(idx)}
                  />
                );
              })}
            </svg>
          </div>

          {/* 고갈 경고 / 최종 잔액 요약 */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] rounded-lg bg-[#FAF9F6] border border-[#EFECE6] px-3.5 py-2.5">
            <div className="flex items-center gap-2 text-[#4A4D55]">
              <Info className="size-3.5 text-[#0D6E52] shrink-0" />
              <span>
                {monteCarlo.medianDepletionAge ? (
                  <>
                    중앙값(50%) 기준{' '}
                    <strong className="text-[#B42318]">만 {monteCarlo.medianDepletionAge}세</strong>
                    에 자산 고갈 예상 — 저축액·생활비 또는 은퇴 지역 조정이 필요합니다.
                  </>
                ) : (
                  <>
                    중앙값(50%) 기준 만 {monteCarlo.targetLifespan}세 시점 예상 잔액{' '}
                    <strong className="text-[#09523D] font-numeric">
                      {formatKoreanCurrency(monteCarlo.medianEndingWealth)}
                    </strong>
                    {monteCarlo.p10DepletionAge && (
                      <span className="text-[#9A5B13]">
                        {' '}
                        (단, 하위 10% 약세장에서는 만 {monteCarlo.p10DepletionAge}세 고갈 주의)
                      </span>
                    )}
                  </>
                )}
              </span>
            </div>
            <span className="text-[11px] text-[#8A8D93] font-numeric">
              65세 이후 예상 월 연금 합계 {formatKoreanCurrency(monthlyTotalPensionAt65)}
            </span>
          </div>
        </div>
      </div>

      {/* 4. 부부·가족·주거·연금 현실 조건 설정 + 주요 은퇴 지역 비교 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 좌측: 부부·가족·주거·연금 상세 입력 */}
        <div className="lg:col-span-7 service-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-[#0D6E52]" />
              <div>
                <h3 className="text-[14.5px] font-bold text-[#141518]">
                  가족 · 주거 · 연금 현실 조건 반영
                </h3>
                <p className="text-[11.5px] text-[#666970]">
                  주담대·자녀 양육비·국민/퇴직연금을 넣으면 은퇴 유지 확률이 즉시 재계산됩니다.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowFamilyDrawer((v) => !v)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#E6E3DC] px-2.5 py-1 text-[11.5px] font-medium text-[#4A4D55] hover:bg-[#FAF9F6] cursor-pointer"
            >
              <SlidersHorizontal className="size-3.5" />
              {showFamilyDrawer ? '접기' : '펼치기'}
            </button>
          </div>

          {showFamilyDrawer && (
            <div className="space-y-4 pt-1">
              {/* 기대수명 & 주거 형태 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-[#4A4D55] block">
                    기대수명 (은퇴 유지 목표)
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {LIFESPAN_OPTIONS.map((ageOpt) => (
                      <button
                        key={ageOpt}
                        type="button"
                        onClick={() => setAdvancedField('targetLifespan', ageOpt)}
                        className={cn(
                          'rounded-lg py-1.5 text-[12px] font-numeric transition-colors cursor-pointer',
                          advanced.targetLifespan === ageOpt
                            ? 'bg-[#141518] text-white font-semibold'
                            : 'bg-[#F2EFE9] text-[#4A4D55] hover:bg-[#E8E4DC]'
                        )}
                      >
                        {ageOpt}세
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold text-[#4A4D55] flex items-center gap-1">
                    <Home className="size-3.5 text-[#666970]" />
                    주거 형태
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'own_paid', label: '자가(무대출)' },
                        { id: 'mortgage', label: '주담대 보유' },
                        { id: 'rent', label: '전·월세' },
                      ] as { id: HousingStatus; label: string }[]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setAdvancedField('housingStatus', opt.id);
                          if (opt.id === 'mortgage' && advanced.monthlyMortgagePayment === 0) {
                            setAdvancedField('monthlyMortgagePayment', 1_200_000);
                          }
                          if (opt.id !== 'mortgage') {
                            setAdvancedField('monthlyMortgagePayment', 0);
                          }
                        }}
                        className={cn(
                          'rounded-lg py-1.5 text-[11.5px] transition-colors cursor-pointer',
                          advanced.housingStatus === opt.id
                            ? 'bg-[#141518] text-white font-semibold'
                            : 'bg-[#F2EFE9] text-[#4A4D55] hover:bg-[#E8E4DC]'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 주담대 & 자녀 양육비 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EFECE6]">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#4A4D55]">주택담보대출 월 원리금</span>
                    <span className="font-numeric font-bold text-[#141518]">
                      {advanced.housingStatus === 'mortgage'
                        ? `${Math.round(advanced.monthlyMortgagePayment / 10_000)}만원 (${advanced.mortgageRemainingYears}년)`
                        : '없음'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3_500_000}
                    step={100_000}
                    disabled={advanced.housingStatus !== 'mortgage'}
                    value={advanced.monthlyMortgagePayment}
                    onChange={(e) =>
                      setAdvancedField('monthlyMortgagePayment', Number(e.target.value))
                    }
                    className="w-full accent-[#0D6E52] disabled:opacity-40 cursor-pointer"
                  />
                  {advanced.housingStatus === 'mortgage' && (
                    <div className="flex items-center justify-between text-[11px] text-[#666970]">
                      <span>잔여 상환 기간</span>
                      <div className="flex gap-1">
                        {[10, 20, 30, 40].map((yr) => (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => setAdvancedField('mortgageRemainingYears', yr)}
                            className={cn(
                              'px-1.5 py-0.5 rounded text-[10.5px] font-numeric cursor-pointer',
                              advanced.mortgageRemainingYears === yr
                                ? 'bg-[#0D6E52] text-white font-semibold'
                                : 'bg-[#F2EFE9] text-[#4A4D55]'
                            )}
                          >
                            {yr}년
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-[#4A4D55]">자녀 양육·교육비 (월)</span>
                    <span className="font-numeric font-bold text-[#141518]">
                      {advanced.monthlyChildExpense > 0
                        ? `${Math.round(advanced.monthlyChildExpense / 10_000)}만원 (${advanced.childExpenseRemainingYears}년)`
                        : '0원 (없음)'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3_000_000}
                    step={100_000}
                    value={advanced.monthlyChildExpense}
                    onChange={(e) =>
                      setAdvancedField('monthlyChildExpense', Number(e.target.value))
                    }
                    className="w-full accent-[#0D6E52] cursor-pointer"
                  />
                  {advanced.monthlyChildExpense > 0 && (
                    <div className="flex items-center justify-between text-[11px] text-[#666970]">
                      <span>남은 양육 기간</span>
                      <div className="flex gap-1">
                        {[5, 10, 15, 20].map((yr) => (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => setAdvancedField('childExpenseRemainingYears', yr)}
                            className={cn(
                              'px-1.5 py-0.5 rounded text-[10.5px] font-numeric cursor-pointer',
                              advanced.childExpenseRemainingYears === yr
                                ? 'bg-[#0D6E52] text-white font-semibold'
                                : 'bg-[#F2EFE9] text-[#4A4D55]'
                            )}
                          >
                            {yr}년
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 연금 & 65세 이후 의료비 */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#EFECE6]">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-[#4A4D55]">국민연금 (65세~)</span>
                    <span className="font-numeric font-bold text-[#09523D]">
                      월 {Math.round(monteCarlo.effectiveMonthlyNationalPension / 10_000)}만원
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3_000_000}
                    step={50_000}
                    value={monteCarlo.effectiveMonthlyNationalPension}
                    onChange={(e) =>
                      setAdvancedField('customNationalPension', Number(e.target.value))
                    }
                    className="w-full accent-[#0D6E52] cursor-pointer"
                  />
                  <span className="text-[10.5px] text-[#8A8D93] block">
                    {advanced.customNationalPension === null ? '소득 기반 자동 추정' : '사용자 직접 설정'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-[#4A4D55]">퇴직·개인연금 (55세~)</span>
                    <span className="font-numeric font-bold text-[#09523D]">
                      월 {Math.round(advanced.monthlyPrivatePension / 10_000)}만원
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={2_500_000}
                    step={50_000}
                    value={advanced.monthlyPrivatePension}
                    onChange={(e) =>
                      setAdvancedField('monthlyPrivatePension', Number(e.target.value))
                    }
                    className="w-full accent-[#0D6E52] cursor-pointer"
                  />
                  <span className="text-[10.5px] text-[#8A8D93] block">IRP·연금저축 20년 수령</span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-semibold text-[#4A4D55]">노후 의료비 (65세~)</span>
                    <span className="font-numeric font-bold text-[#141518]">
                      월 {Math.round(advanced.postRetirementMedicalMonthly / 10_000)}만원
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1_500_000}
                    step={50_000}
                    value={advanced.postRetirementMedicalMonthly}
                    onChange={(e) =>
                      setAdvancedField('postRetirementMedicalMonthly', Number(e.target.value))
                    }
                    className="w-full accent-[#0D6E52] cursor-pointer"
                  />
                  <span className="text-[10.5px] text-[#8A8D93] block">생활비 외 추가 버퍼</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 우측: 주요 은퇴 지역 비교 (서울 · 경기 · 강원 · 부산) */}
        <div className="lg:col-span-5 service-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Building2 className="size-4 text-[#0D6E52]" />
              <div>
                <h3 className="text-[14.5px] font-bold text-[#141518]">
                  주요 은퇴 지역 비교
                </h3>
                <p className="text-[11.5px] text-[#666970]">
                  서울·경기·강원·부산의 예상 생활비와 필요 은퇴 자산을 한눈에 비교하세요.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {regionComparisonList.map((item) => {
                const isCurrent = item.region.id === simulation.selectedRegion.id;
                return (
                  <button
                    key={item.region.id}
                    type="button"
                    onClick={() => selectRegion(item.region.id)}
                    className={cn(
                      'w-full text-left rounded-xl p-3 border transition-all cursor-pointer flex items-center justify-between gap-3',
                      isCurrent
                        ? 'bg-[#E7F3EE]/70 border-[#0D6E52]'
                        : 'bg-[#FAF9F6] border-[#E6E3DC] hover:border-[#0D6E52]/40'
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="size-3.5 text-[#0D6E52] shrink-0" />
                        <span className="text-[13px] font-bold text-[#141518]">
                          {item.region.name}
                        </span>
                        {isCurrent && (
                          <CheckCircle2 className="size-3.5 text-[#0D6E52] shrink-0" />
                        )}
                      </div>
                      <span className="text-[11px] text-[#666970] font-numeric block mt-0.5">
                        예상 월 생활비 {formatKoreanCurrency(item.estimatedMonthlyExpense)} · 필요{' '}
                        {formatKoreanCurrency(item.targetCorpus)}
                      </span>
                    </div>

                    <div className="text-right shrink-0 font-numeric">
                      <span className="text-[14px] font-bold text-[#141518] block">
                        {item.yearsToFire <= 0 ? '지금 가능' : `${item.yearsToFire.toFixed(1)}년`}
                      </span>
                      {item.savedCorpusVsSeoul > 0 ? (
                        <span className="text-[10.5px] font-semibold text-[#09523D]">
                          서울 대비 -{formatKoreanCurrency(item.savedCorpusVsSeoul)}
                        </span>
                      ) : (
                        <span className="text-[10.5px] text-[#8A8D93]">수도권 기준</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-[#8A8D93] leading-relaxed border-t border-[#EFECE6] pt-3">
            지역별 생활비는 통계청 가계동향조사 평균 기준이며, 자가 여부·대출·의료비·자녀
            교육비에 따라 달라지므로 좌측 가족·주거 조건으로 본인 상황에 맞게 보정하세요.
          </p>
        </div>
      </div>
    </section>
  );
}
