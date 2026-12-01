'use client';

import { useFireSimulation } from '@/entities/fire-simulation';
import { ShareSimulationButton } from '@/features/share-simulation-url';
import { formatKRW, formatKoreanCurrency } from '@/shared/lib';
import { GeoArbitrageCard } from '@/widgets/geo-arbitrage-card';
import { KoreaCartogramMap } from '@/widgets/korea-cartogram-map';
import { SimulationControlPanel } from '@/widgets/simulation-control-panel';
import { SystemFooter } from '@/widgets/system-footer';
import { TopNavigation } from '@/widgets/top-navigation';

export function SimulationMapView() {
  const { simulation, portfolio, updatedQuarter } = useFireSimulation();

  return (
    <div className="min-h-screen lg:h-dvh lg:max-h-dvh lg:overflow-hidden flex flex-col bg-[#F2F4F6]">
      <TopNavigation />

      <main className="flex-1 min-h-0 max-w-[1600px] w-full mx-auto px-3.5 sm:px-5 py-2.5 flex flex-col">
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

        {/* 2단 레이아웃: 모바일에서는 내 조건·결과를 먼저 확인하거나 하단 고정 바로 즉시 공유 가능, 데스크톱은 좌측 지도 + 우측 단일 사이드바 */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row gap-3.5 items-stretch pb-16 lg:pb-0">
          {/* 좌측 메인 지도 영역 */}
          <div className="flex-1 min-w-0 min-h-[520px] lg:min-h-0 lg:h-full">
            <KoreaCartogramMap simulation={simulation} updatedQuarter={updatedQuarter} />
          </div>

          {/* 우측 단일 사이드바 */}
          <aside className="w-full lg:w-[420px] xl:w-[436px] shrink-0 min-h-0 lg:h-full flex flex-col gap-2.5 lg:overflow-y-auto no-scrollbar">
            <SimulationControlPanel
              simulation={simulation}
              currentNetWorth={portfolio.currentNetWorth}
            />
            <GeoArbitrageCard simulation={simulation} />
          </aside>
        </div>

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
      <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-white/95 backdrop-blur-md border-t border-[#E5E8EB] px-4 py-2.5 flex items-center justify-between gap-2 shadow-[0_-4px_16px_rgba(0,0,0,0.06)] no-print">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className="rounded px-1.5 py-0.5 text-[10.5px] font-extrabold shrink-0"
              style={{
                backgroundColor: simulation.wealthRank.currentTier.badgeBg,
                color: simulation.wealthRank.currentTier.badgeText,
              }}
            >
              {simulation.wealthRank.currentTier.name}
            </span>
            <span className="text-[12px] font-bold text-[#191F28] font-numeric truncate">
              {simulation.wealthRank.ageGroupLabel} 상위 {simulation.wealthRank.peerTopPercent}%
            </span>
          </div>
          <div className="text-[11.5px] text-[#4E5968] font-numeric mt-0.5 truncate">
            {simulation.selectedRegion.shortName} 은퇴까지{' '}
            <strong className="text-[#009966] font-bold">
              {simulation.yearsToFire <= 0 ? '즉시 가능' : `${simulation.yearsToFire.toFixed(1)}년`}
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
