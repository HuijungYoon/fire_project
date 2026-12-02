'use client';

import { useEffect, type ReactNode } from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { useFireSimulation } from '@/entities/fire-simulation';
import { usePortfolioStore } from '@/entities/portfolio';
import { getRegionGradeBadge, type RegionId } from '@/entities/region';
import { ReportCardShareModal, ShareSimulationButton } from '@/features/share-simulation-url';
import { formatKRW, formatKoreanCurrency } from '@/shared/lib';
import { GeoArbitrageCard } from '@/widgets/geo-arbitrage-card';
import { KoreaCartogramMap } from '@/widgets/korea-cartogram-map';
import { RetirementSurvivalPanel } from '@/widgets/retirement-survival-panel';
import { SimulationControlPanel } from '@/widgets/simulation-control-panel';
import { SystemFooter } from '@/widgets/system-footer';
import { TopNavigation } from '@/widgets/top-navigation';

interface SimulationMapViewProps {
  initialRegionId?: RegionId;
  initialAge?: number;
  seoBanner?: ReactNode;
}

export function SimulationMapView({
  initialRegionId,
  initialAge,
  seoBanner,
}: SimulationMapViewProps = {}) {
  const { simulation, portfolio, updatedQuarter } = useFireSimulation();
  const selectRegion = usePortfolioStore((s) => s.selectRegion);
  const setAdvancedField = usePortfolioStore((s) => s.setAdvancedField);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (initialRegionId && !params.has('region')) {
      selectRegion(initialRegionId);
    }
    if (typeof initialAge === 'number' && !params.has('age')) {
      setAdvancedField('currentAge', initialAge);
    }
  }, [initialRegionId, initialAge, selectRegion, setAdvancedField]);

  const grade = getRegionGradeBadge(simulation.yearsToFire);
  const {
    ageGroupLabel,
    overallTopPercent,
    peerTopPercent,
    currentTier,
    projected10YrTier,
    projected10YrPeerTopPercent,
  } = simulation.wealthRank;

  const currentBarPos = Math.min(98, Math.max(4, 100 - peerTopPercent));
  const tierUpgraded = projected10YrTier.id !== currentTier.id;

  const fastestRegion = simulation.regionalRanking[0];
  const yearsSavedAtFastest =
    fastestRegion && fastestRegion.region.id !== simulation.selectedRegion.id
      ? +(simulation.yearsToFire - fastestRegion.yearsToFire).toFixed(1)
      : 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <TopNavigation />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10 space-y-6">
        {seoBanner}

        {/* 인쇄 전용 헤더 */}
        <div className="hidden print-only mb-5 pb-3 border-b border-slate-300">
          <h1 className="text-xl font-bold text-slate-900">
            호라이즌 파이어 — 지역별 은퇴 시뮬레이션 리포트
          </h1>
          <p className="text-xs text-slate-600 mt-1">
            선택 지역: {simulation.selectedRegion.name} ({simulation.householdLabel}) | 현재 순자산:{' '}
            {formatKRW(portfolio.currentNetWorth)} | 희망 월 생활비:{' '}
            {formatKRW(portfolio.monthlyTargetExpense)} | 월 저축액:{' '}
            {formatKRW(portfolio.monthlySavings)}
          </p>
        </div>

        {/* 1. 에디토리얼 핵심 진단 히어로 (모바일·데스크톱 모두 최상단에서 즉시 결과 확인) */}
        <section className="service-card p-5 sm:p-6 print-break-inside-avoid">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
            {/* 좌측: 은퇴 시점 + 수저 등급 핵심 헤드라인 */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[12px] font-semibold text-[#666970]">
                  {simulation.selectedRegion.name} · {simulation.householdLabel} 기준
                </span>
                <span
                  className={
                    grade.tone === 'optimal' || grade.tone === 'good'
                      ? 'rounded-full bg-[#E7F3EE] px-2.5 py-0.5 text-[11px] font-semibold text-[#09523D]'
                      : 'rounded-full bg-[#FDF3E3] px-2.5 py-0.5 text-[11px] font-semibold text-[#9A5B13]'
                  }
                >
                  {grade.label}
                </span>
                <span
                  className={
                    simulation.monteCarlo.survivalProbability >= 85
                      ? 'rounded-full bg-[#E7F3EE] border border-[#0D6E52]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#09523D] font-numeric'
                      : simulation.monteCarlo.survivalProbability >= 70
                        ? 'rounded-full bg-[#FDF3E3] border border-[#D9822B]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#9A5B13] font-numeric'
                        : 'rounded-full bg-[#FDECEC] border border-[#D92D20]/25 px-2.5 py-0.5 text-[11px] font-semibold text-[#B42318] font-numeric'
                  }
                >
                  {simulation.monteCarlo.retirementDurationYears}년 유지 확률{' '}
                  {simulation.monteCarlo.survivalProbability.toFixed(0)}%
                </span>
              </div>

              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h1 className="text-[32px] sm:text-[40px] leading-[1.1] font-bold tracking-[-0.035em] text-[#141518] font-numeric">
                  {simulation.yearsToFire <= 0
                    ? '지금 은퇴 가능'
                    : simulation.yearsToFire >= 49.9
                      ? '50년 이상 소요'
                      : `${simulation.yearsToFire.toFixed(1)}년 뒤 은퇴`}
                </h1>
                {simulation.yearsToFire > 0 && simulation.yearsToFire < 49.9 && (
                  <span className="text-[14px] sm:text-[15px] font-medium text-[#666970] font-numeric">
                    <strong className="font-semibold text-[#141518]">
                      {simulation.targetDateLabel}
                    </strong>{' '}
                    · 만 {simulation.retirementAge}세
                  </span>
                )}
              </div>

              {/* 달성률 프로그레스 */}
              <div className="max-w-xl space-y-1.5 pt-0.5">
                <div className="h-2 w-full rounded-full bg-[#EFECE6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D6E52] transition-all duration-300 ease-out"
                    style={{
                      width: `${Math.min(100, Math.max(2, simulation.progressPercent))}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[12px] font-numeric">
                  <span className="text-[#666970]">
                    현재 순자산{' '}
                    <strong className="text-[#141518]">
                      {formatKoreanCurrency(portfolio.currentNetWorth)}
                    </strong>
                  </span>
                  <span className="text-[#666970]">
                    목표{' '}
                    <strong className="text-[#141518]">
                      {formatKoreanCurrency(simulation.targetFireCorpus)}
                    </strong>{' '}
                    <span className="text-[#0D6E52] font-bold">
                      ({simulation.progressPercent.toFixed(1)}%)
                    </span>
                  </span>
                </div>
              </div>

              {yearsSavedAtFastest >= 0.5 && fastestRegion && (
                <button
                  type="button"
                  onClick={() => selectRegion(fastestRegion.region.id)}
                  className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#09523D] bg-[#E7F3EE]/80 hover:bg-[#E7F3EE] px-3 py-1.5 rounded-lg transition-colors cursor-pointer no-print"
                >
                  <MapPin className="size-3.5 shrink-0" />
                  <span>
                    <strong>{fastestRegion.region.shortName}</strong> 기준으로 옮기면{' '}
                    <strong className="font-numeric">{yearsSavedAtFastest}년</strong> 더 빨라져요
                  </span>
                  <ArrowRight className="size-3.5 shrink-0" />
                </button>
              )}
            </div>

            {/* 우측: 통계청 기준 내 자산 등급 요약 패널 */}
            <div className="lg:col-span-5 rounded-xl bg-[#FAF9F6] border border-[#EFECE6] p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11.5px] font-medium text-[#8A8D93]">
                    통계청 가계금융복지조사 기준
                  </span>
                  <div className="mt-1 flex items-center gap-2 flex-wrap">
                    <span
                      className="rounded-md px-2 py-0.5 text-[12px] font-bold"
                      style={{
                        backgroundColor: currentTier.badgeBg,
                        color: currentTier.badgeText,
                      }}
                    >
                      {currentTier.name}
                    </span>
                    <span className="text-[18px] font-bold tracking-[-0.025em] text-[#141518] font-numeric">
                      {ageGroupLabel} 상위 {peerTopPercent}%
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span className="text-[11px] text-[#8A8D93] block">전체 가구</span>
                  <span className="text-[13.5px] font-bold text-[#2B2D33] font-numeric">
                    상위 {overallTopPercent}%
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="relative h-2 w-full rounded-full bg-gradient-to-r from-[#E6E3DC] via-[#9FD6BE] to-[#0D6E52]">
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-3.5 rounded-full bg-[#141518] border-2 border-white shadow-xs transition-all duration-300"
                    style={{ left: `${currentBarPos}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11.5px] font-numeric">
                  <span className="text-[#8A8D93]">10년 뒤 예상 위치</span>
                  <span className="font-semibold text-[#09523D] inline-flex items-center gap-1">
                    {tierUpgraded ? (
                      <>
                        <span className="text-[#666970] font-normal">{currentTier.name}</span>
                        <ArrowRight className="size-3" />
                        <span>
                          {projected10YrTier.name} (상위 {projected10YrPeerTopPercent}%)
                        </span>
                      </>
                    ) : (
                      <span>
                        {projected10YrTier.name} 유지 (상위 {projected10YrPeerTopPercent}%)
                      </span>
                    )}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#EFECE6] flex items-center justify-between gap-2 no-print">
                <span className="text-[11.5px] text-[#666970]">금액 숨기고 단톡방 공유</span>
                <ReportCardShareModal
                  simulation={simulation}
                  currentNetWorth={portfolio.currentNetWorth}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. 메인 인터랙션 영역: 모바일은 내 조건 입력이 먼저, 데스크톱은 좌측 지도 + 우측 조건 입력 */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* 내 조건 조정 패널 (모바일 1번, 데스크톱 우측) */}
          <aside className="lg:col-span-5 xl:col-span-4 lg:order-2 flex flex-col">
            <SimulationControlPanel
              simulation={simulation}
              currentNetWorth={portfolio.currentNetWorth}
            />
          </aside>

          {/* 전국 17개 시도 지도 (모바일 2번, 데스크톱 좌측) */}
          <div className="lg:col-span-7 xl:col-span-8 lg:order-1 min-h-[540px] lg:min-h-[620px]">
            <KoreaCartogramMap simulation={simulation} updatedQuarter={updatedQuarter} />
          </div>
        </section>

        {/* 3. 은퇴 가능성 확률 시뮬레이션 · 은퇴 후 현금흐름 · 가족/연금 조건 · 지역 비교 */}
        <RetirementSurvivalPanel simulation={simulation} />

        {/* 4. 자산 가속 액션 팁 & 리포트 내보내기 (여유 있는 전폭 섹션) */}
        <section>
          <GeoArbitrageCard simulation={simulation} />
        </section>

        {/* 인쇄 전용 연도별 자산 성장 요약표 */}
        <section className="hidden print-only mt-8">
          <h2 className="text-sm font-bold text-slate-900 mb-2">
            연도별 순자산 추이 ({simulation.selectedRegion.name} 기준)
          </h2>
          <table className="w-full text-xs border-collapse border border-slate-300 font-numeric">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-slate-300 px-2 py-1.5 text-left">연도 (나이)</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">기초 순자산</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">연간 저축·공제</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">실질 투자수익</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">기말 순자산</th>
                <th className="border border-slate-300 px-2 py-1.5 text-right">달성률</th>
              </tr>
            </thead>
            <tbody>
              {simulation.yearlyProjections.slice(0, 12).map((row) => (
                <tr key={row.calendarYear}>
                  <td className="border border-slate-300 px-2 py-1">
                    {row.calendarYear}년 ({row.age}세)
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right">
                    {formatKoreanCurrency(row.startNetWorth)}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right">
                    {formatKoreanCurrency(row.annualContribution)}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right">
                    {formatKoreanCurrency(row.investmentReturn)}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right font-semibold">
                    {formatKoreanCurrency(row.endNetWorth)}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-right">
                    {row.progressPercent}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>

      {/* 모바일 하단 고정 결과 요약 & 공유 바 */}
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#E6E3DC] px-4 py-2.5 flex items-center justify-between gap-2 shadow-[0_-4px_16px_rgba(20,21,24,0.06)] no-print">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className="rounded px-1.5 py-0.5 text-[11px] font-bold shrink-0"
              style={{
                backgroundColor: currentTier.badgeBg,
                color: currentTier.badgeText,
              }}
            >
              {currentTier.name}
            </span>
            <span className="text-[12.5px] font-bold text-[#141518] font-numeric truncate">
              {ageGroupLabel} 상위 {peerTopPercent}%
            </span>
          </div>
          <div className="text-[12px] text-[#4A4D55] font-numeric mt-0.5 truncate">
            {simulation.selectedRegion.shortName} 은퇴까지{' '}
            <strong className="text-[#0D6E52] font-bold">
              {simulation.yearsToFire <= 0
                ? '즉시 가능'
                : `${simulation.yearsToFire.toFixed(1)}년`}
            </strong>{' '}
            ({simulation.targetDateLabel})
          </div>
        </div>

        <ShareSimulationButton />
      </div>

      <SystemFooter />
    </div>
  );
}
