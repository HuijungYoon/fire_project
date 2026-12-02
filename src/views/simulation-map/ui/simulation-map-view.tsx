'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, ChevronRight, MapPin } from 'lucide-react';
import { STRATEGY_PRESETS, useFireSimulation } from '@/entities/fire-simulation';
import { usePortfolioStore } from '@/entities/portfolio';
import { getRegionGradeBadge, type RegionId } from '@/entities/region';
import { ReportCardShareModal, ShareSimulationButton } from '@/features/share-simulation-url';
import { cn, formatKRW, formatKoreanCurrency, trackEvent } from '@/shared/lib';
import {
  DashboardDetailModals,
  type DashboardModalKey,
} from '@/widgets/dashboard-detail-modals';
import { GeoArbitrageCard } from '@/widgets/geo-arbitrage-card';
import { KoreaCartogramMap } from '@/widgets/korea-cartogram-map';
import { RetirementSurvivalPanel } from '@/widgets/retirement-survival-panel';
import { SimulationControlPanel } from '@/widgets/simulation-control-panel';
import { SystemFooter } from '@/widgets/system-footer';
import { TaxAccountChecklistSection } from '@/widgets/tax-account-checklist';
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
  const [activeModal, setActiveModal] = useState<DashboardModalKey>(null);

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

  const openModal = (modal: DashboardModalKey) => {
    setActiveModal(modal);
    if (modal) {
      trackEvent('page_view', { path: `/modal/${modal}` });
    }
  };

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

  const fastestRegion = simulation.regionalRanking[0];
  const yearsSavedAtFastest =
    fastestRegion && fastestRegion.region.id !== simulation.selectedRegion.id
      ? +(simulation.yearsToFire - fastestRegion.yearsToFire).toFixed(1)
      : 0;

  const proj = simulation.forwardProjection;
  const bt = simulation.backtest;
  const mc = simulation.monteCarlo;
  const strategyMeta = STRATEGY_PRESETS[portfolio.investmentStrategy];
  const anyTaxShelter =
    portfolio.advanced.usePensionSavings ||
    portfolio.advanced.useIrp ||
    portfolio.advanced.useIsaTaxFree;
  const topBoosterTip =
    simulation.wealthTips.find((t) => !t.isAlreadyApplied) ?? simulation.wealthTips[0];

  const isOneScreen = !seoBanner;

  return (
    <div
      className={cn(
        'min-h-screen flex flex-col bg-[#F7F6F2]',
        isOneScreen && 'lg:h-dvh lg:max-h-dvh lg:overflow-hidden'
      )}
    >
      <TopNavigation onOpenModal={(key) => openModal(key)} />

      <main
        className={cn(
          'flex-1 w-full max-w-[1640px] mx-auto px-3.5 sm:px-5 py-2.5 flex flex-col gap-2.5 pb-20 lg:pb-2.5',
          isOneScreen && 'min-h-0'
        )}
      >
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

        {/* 1. 슬림 에디토리얼 핵심 진단 바 (원스크린 최상단) */}
        <section className="shrink-0 service-card px-4 sm:px-5 py-3 print-break-inside-avoid">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 items-center">
            {/* 좌측: 은퇴 시점 + 달성률 */}
            <div className="lg:col-span-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11.5px] font-semibold text-[#666970]">
                    {simulation.selectedRegion.name} · {simulation.householdLabel}
                  </span>
                  <span
                    className={
                      grade.tone === 'optimal' || grade.tone === 'good'
                        ? 'rounded-full bg-[#E7F3EE] px-2 py-0.5 text-[10.5px] font-semibold text-[#09523D]'
                        : 'rounded-full bg-[#FDF3E3] px-2 py-0.5 text-[10.5px] font-semibold text-[#9A5B13]'
                    }
                  >
                    {grade.label}
                  </span>
                  <button
                    type="button"
                    onClick={() => openModal('survival')}
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[10.5px] font-semibold font-numeric cursor-pointer border transition-opacity hover:opacity-85',
                      mc.survivalProbability >= 85
                        ? 'bg-[#E7F3EE] border-[#0D6E52]/25 text-[#09523D]'
                        : mc.survivalProbability >= 70
                          ? 'bg-[#FDF3E3] border-[#D9822B]/25 text-[#9A5B13]'
                          : 'bg-[#FDECEC] border-[#D92D20]/25 text-[#B42318]'
                    )}
                  >
                    {mc.retirementDurationYears}년 유지 확률 {mc.survivalProbability.toFixed(0)}%
                  </button>
                </div>

                <div className="flex items-baseline gap-2.5 flex-wrap">
                  <h1 className="text-[26px] sm:text-[30px] leading-none font-bold tracking-[-0.035em] text-[#141518] font-numeric">
                    {simulation.yearsToFire <= 0
                      ? '지금 은퇴 가능'
                      : simulation.yearsToFire >= 49.9
                        ? '50년 이상 소요'
                        : `${simulation.yearsToFire.toFixed(1)}년 뒤 은퇴`}
                  </h1>
                  {simulation.yearsToFire > 0 && simulation.yearsToFire < 49.9 && (
                    <span className="text-[13px] font-medium text-[#666970] font-numeric">
                      <strong className="font-semibold text-[#141518]">
                        {simulation.targetDateLabel}
                      </strong>{' '}
                      · 만 {simulation.retirementAge}세
                    </span>
                  )}
                </div>
              </div>

              <div className="w-full sm:w-[260px] shrink-0 space-y-1">
                <div className="h-1.5 w-full rounded-full bg-[#EFECE6] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0D6E52] transition-all duration-300 ease-out"
                    style={{
                      width: `${Math.min(100, Math.max(2, simulation.progressPercent))}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] font-numeric text-[#666970]">
                  <span>현재 {formatKoreanCurrency(portfolio.currentNetWorth)}</span>
                  <span>
                    목표 {formatKoreanCurrency(simulation.targetFireCorpus)}{' '}
                    <strong className="text-[#0D6E52]">({simulation.progressPercent.toFixed(0)}%)</strong>
                  </span>
                </div>
                {yearsSavedAtFastest >= 0.5 && fastestRegion && (
                  <button
                    type="button"
                    onClick={() => selectRegion(fastestRegion.region.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#09523D] hover:underline cursor-pointer no-print"
                  >
                    <MapPin className="size-3" />
                    <span>
                      {fastestRegion.region.shortName} 이동 시 {yearsSavedAtFastest}년 단축
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* 우측: 내 수저 등급 · 상위 % + 단톡방 카드 공유 */}
            <div className="lg:col-span-5 rounded-xl bg-[#FAF9F6] border border-[#EFECE6] px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className="rounded px-1.5 py-0.5 text-[11px] font-bold shrink-0"
                    style={{
                      backgroundColor: currentTier.badgeBg,
                      color: currentTier.badgeText,
                    }}
                  >
                    {currentTier.name}
                  </span>
                  <span className="text-[14.5px] font-bold text-[#141518] font-numeric">
                    {ageGroupLabel} 상위 {peerTopPercent}%
                  </span>
                  <span className="text-[11px] text-[#8A8D93] font-numeric">
                    (전체 {overallTopPercent}%)
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative h-1.5 flex-1 rounded-full bg-gradient-to-r from-[#E6E3DC] via-[#9FD6BE] to-[#0D6E52]">
                    <div
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 size-2.5 rounded-full bg-[#141518] border border-white"
                      style={{ left: `${currentBarPos}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-[#09523D] shrink-0 inline-flex items-center gap-0.5 font-numeric">
                    10년 뒤 {projected10YrTier.name}
                    {tierUpgraded && <ArrowRight className="size-2.5" />}
                  </span>
                </div>
              </div>

              <div className="shrink-0 no-print">
                <ReportCardShareModal
                  simulation={simulation}
                  currentNetWorth={portfolio.currentNetWorth}
                />
              </div>
            </div>
          </div>
        </section>

        {/* 2. 중앙 메인 영역: 좌측 지도 + 우측 단일 사이드바 */}
        <section className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
          <aside className="lg:col-span-5 xl:col-span-4 lg:order-2 min-h-0 lg:h-full lg:overflow-y-auto no-scrollbar">
            <SimulationControlPanel
              simulation={simulation}
              currentNetWorth={portfolio.currentNetWorth}
            />
          </aside>

          <div className="lg:col-span-7 xl:col-span-8 lg:order-1 min-h-[480px] lg:min-h-0 lg:h-full">
            <KoreaCartogramMap simulation={simulation} updatedQuarter={updatedQuarter} />
          </div>
        </section>

        {/* 3. 하단 간결 요약 바 (나머지 아래 화면들을 한 줄 카드로 압축 · 클릭 시 모달 상세 보기) */}
        <section
          aria-label="상세 시뮬레이션 요약"
          className="shrink-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 no-print"
        >
          {/* 카드 1: 몬테카를로 은퇴 생존확률 & 현금흐름 */}
          <button
            type="button"
            onClick={() => openModal('survival')}
            className="service-card px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:border-[#0D6E52]/50 transition-all cursor-pointer group"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#666970] truncate">
                은퇴 생존확률 · 연금 현금흐름
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5 font-numeric">
                <strong className="text-[15px] font-bold text-[#141518]">
                  유지 확률 {mc.survivalProbability.toFixed(0)}%
                </strong>
                <span className="text-[11px] text-[#09523D] font-medium truncate">
                  {mc.targetLifespan}세까지 검증
                </span>
              </div>
            </div>
            <span className="shrink-0 inline-flex items-center gap-0.5 rounded-lg bg-[#F2EFE9] group-hover:bg-[#E7F3EE] group-hover:text-[#09523D] px-2 py-1 text-[11px] font-semibold text-[#4A4D55] transition-colors">
              자세히 <ChevronRight className="size-3" />
            </span>
          </button>

          {/* 카드 2: 미래 자산 & 연금저축/IRP/ISA 절세 */}
          <button
            type="button"
            onClick={() => openModal('projection')}
            className="service-card px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:border-[#0D6E52]/50 transition-all cursor-pointer group"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#666970] truncate">
                미래 자산 · IRP/ISA ({proj.horizonYears}년 뒤)
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5 font-numeric truncate">
                <strong className="text-[15px] font-bold text-[#141518]">
                  {formatKoreanCurrency(proj.taxAdvantagedFinalNominal)}
                </strong>
                {anyTaxShelter && (
                  <span className="text-[11px] font-semibold text-[#09523D] truncate">
                    (+{formatKoreanCurrency(proj.totalBonusNominal)})
                  </span>
                )}
              </div>
            </div>
            <span className="shrink-0 inline-flex items-center gap-0.5 rounded-lg bg-[#F2EFE9] group-hover:bg-[#E7F3EE] group-hover:text-[#09523D] px-2 py-1 text-[11px] font-semibold text-[#4A4D55] transition-colors">
              자세히 <ChevronRight className="size-3" />
            </span>
          </button>

          {/* 카드 3: 예·적금 vs 미국주식 과거 백테스트 */}
          <button
            type="button"
            onClick={() => openModal('backtest')}
            className="service-card px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:border-[#0D6E52]/50 transition-all cursor-pointer group"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#666970] truncate">
                예·적금 vs {strategyMeta.shortLabel} ({bt.horizonYears}년)
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5 font-numeric truncate">
                <strong className="text-[15px] font-bold text-[#141518]">
                  연평균 {(bt.strategyCagrNominal * 100).toFixed(1)}%
                </strong>
                {portfolio.investmentStrategy !== 'deposit' && (
                  <span className="text-[11px] font-semibold text-[#09523D] truncate">
                    ({bt.extraGainVsDepositReal >= 0 ? '+' : ''}
                    {formatKoreanCurrency(bt.extraGainVsDepositReal)})
                  </span>
                )}
              </div>
            </div>
            <span className="shrink-0 inline-flex items-center gap-0.5 rounded-lg bg-[#F2EFE9] group-hover:bg-[#E7F3EE] group-hover:text-[#09523D] px-2 py-1 text-[11px] font-semibold text-[#4A4D55] transition-colors">
              자세히 <ChevronRight className="size-3" />
            </span>
          </button>

          {/* 카드 4: 맞춤 자산 부스터 & 17개 시도 비교 */}
          <button
            type="button"
            onClick={() => openModal('booster')}
            className="rounded-2xl bg-[#141518] text-white px-3.5 py-2.5 text-left flex items-center justify-between gap-2 hover:bg-[#22242A] transition-all cursor-pointer group"
          >
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#6EE7B7] truncate">
                맞춤 자산 부스터 · 17개 시도 비교
              </div>
              <div className="mt-0.5 flex items-baseline gap-1.5 font-numeric truncate">
                <span className="text-[12px] text-[#E5E7EB] truncate">
                  {topBoosterTip ? topBoosterTip.title : '추가 자산 증식'}
                </span>
                {topBoosterTip && (
                  <strong className="text-[13.5px] font-bold text-[#6EE7B7] shrink-0">
                    +{formatKoreanCurrency(topBoosterTip.gainAmount10Yr)}
                  </strong>
                )}
              </div>
            </div>
            <span className="shrink-0 inline-flex items-center gap-0.5 rounded-lg bg-white/12 group-hover:bg-[#0D6E52] px-2 py-1 text-[11px] font-semibold text-white transition-colors">
              자세히 <ChevronRight className="size-3" />
            </span>
          </button>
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

      {/* 클릭 시 열리는 5종 상세 분석 모달 */}
      <DashboardDetailModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
        simulation={simulation}
        portfolio={portfolio}
        survivalSlot={<RetirementSurvivalPanel simulation={simulation} />}
        boosterSlot={<GeoArbitrageCard simulation={simulation} />}
        checklistSlot={<TaxAccountChecklistSection />}
      />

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
