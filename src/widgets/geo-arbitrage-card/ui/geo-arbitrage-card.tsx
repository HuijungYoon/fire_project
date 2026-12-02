'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ChevronRight, Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import type { ActionableWealthTip, FireSimulationResult } from '@/entities/fire-simulation';
import { usePortfolioStore } from '@/entities/portfolio';
import { downloadCsvFile, formatKoreanCurrency, trackEvent } from '@/shared/lib';

interface GeoArbitrageCardProps {
  simulation: FireSimulationResult;
}

export function GeoArbitrageCard({ simulation }: GeoArbitrageCardProps) {
  const router = useRouter();
  const setAdvancedField = usePortfolioStore((s) => s.setAdvancedField);
  const setMonthlyTargetExpense = usePortfolioStore((s) => s.setMonthlyTargetExpense);
  const setMonthlySavings = usePortfolioStore((s) => s.setMonthlySavings);
  const setInvestmentStrategy = usePortfolioStore((s) => s.setInvestmentStrategy);
  const monthlyTargetExpense = usePortfolioStore((s) => s.monthlyTargetExpense);
  const monthlySavings = usePortfolioStore((s) => s.monthlySavings);

  const tips = simulation.wealthTips;

  const handleTipAction = (tip: ActionableWealthTip) => {
    trackEvent('booster_tip_click', { tipId: tip.id, actionType: tip.actionType });
    switch (tip.actionType) {
      case 'enable_tax_accounts': {
        setAdvancedField('usePensionSavings', true);
        setAdvancedField('useIrp', true);
        setAdvancedField('useIsaTaxFree', true);
        setAdvancedField('reinvestTaxCredit', true);
        toast.success('연금저축 · IRP · 중개형 ISA 절세 혜택이 모두 켜졌어요.');
        break;
      }
      case 'shift_10pct_expense': {
        const delta = Math.max(
          100_000,
          Math.round((monthlyTargetExpense * 0.1) / 50_000) * 50_000
        );
        if (monthlyTargetExpense - delta >= 1_000_000) {
          setMonthlyTargetExpense(monthlyTargetExpense - delta);
          setMonthlySavings(Math.min(15_000_000, monthlySavings + delta));
          toast.success(
            `생활비 ${Math.round(delta / 10_000)}만원을 줄여 월 저축액에 더했어요.`
          );
        } else {
          setMonthlySavings(Math.min(15_000_000, monthlySavings + delta));
          toast.success(`월 저축액을 ${Math.round(delta / 10_000)}만원 늘렸어요.`);
        }
        break;
      }
      case 'switch_balanced': {
        setInvestmentStrategy('balanced');
        toast.success('글로벌 분산 포트폴리오로 전환했어요.');
        break;
      }
      case 'switch_sp500': {
        setInvestmentStrategy('sp500');
        toast.success('미국 S&P 500 적립 기준으로 전환했어요.');
        break;
      }
      case 'open_projection': {
        router.push('/projection');
        break;
      }
      case 'open_arbitrage': {
        router.push('/arbitrage');
        break;
      }
    }
  };

  const handleDownloadCsv = () => {
    const headers = [
      '연차',
      '연도',
      '나이(세)',
      '기초 순자산(원)',
      '연간 저축·세액공제 재투자(원)',
      '연간 실질 투자수익(원)',
      '기말 순자산(원)',
      '목표 은퇴자산(원)',
      '달성률(%)',
      '달성여부',
    ];
    const rows = simulation.yearlyProjections.map((row) => [
      `${row.yearOffset}년차`,
      row.calendarYear,
      row.age,
      row.startNetWorth,
      row.annualContribution,
      row.investmentReturn,
      row.endNetWorth,
      row.targetCorpus,
      row.progressPercent,
      row.isFireAchieved ? '달성' : '진행중',
    ]);
    const filename = `horizon-fire-${simulation.selectedRegion.id}-${new Date().toISOString().slice(0, 10)}.csv`;
    downloadCsvFile(filename, headers, rows);
    trackEvent('csv_download', { regionId: simulation.selectedRegion.id });
    toast.success('연도별 자산 추이 CSV 파일을 저장했어요.');
  };

  return (
    <div className="rounded-2xl bg-[#17191C] text-white p-5 sm:p-6 space-y-4 border border-white/[0.06] shadow-[0_2px_10px_rgba(20,21,24,0.08)] print-break-inside-avoid">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[11.5px] font-medium text-[#9A9DA3]">
            향후 10년 자산 가속 시나리오
          </span>
          <h2 className="text-[17px] sm:text-[18px] font-bold tracking-[-0.025em] text-white mt-0.5">
            이렇게 바꾸면 돈을 더 모아요
          </h2>
        </div>

        <div className="flex items-center gap-2 no-print">
          <Link
            href="/projection"
            className="h-9 rounded-xl bg-[#0D6E52] hover:bg-[#0A5841] text-white px-3.5 text-[12.5px] font-semibold inline-flex items-center gap-1 transition-colors"
          >
            <span>미래 자산 · IRP/ISA 상세 보기</span>
            <ChevronRight className="size-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="h-9 rounded-xl bg-white/10 hover:bg-white/16 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#D5D1C8] transition-colors cursor-pointer"
            title="엑셀(CSV) 저장"
          >
            <Download className="size-3.5" />
            <span className="hidden sm:inline">CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 rounded-xl bg-white/10 hover:bg-white/16 px-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#D5D1C8] transition-colors cursor-pointer"
            title="리포트 인쇄"
          >
            <Printer className="size-3.5" />
            <span className="hidden sm:inline">인쇄</span>
          </button>
        </div>
      </div>

      {/* 여유 있는 3단 액션 카드 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {tips.map((tip) => (
          <div
            key={tip.id}
            className="rounded-xl bg-white/[0.05] border border-white/[0.08] p-3.5 flex flex-col justify-between gap-3"
          >
            <span className="text-[13px] font-medium text-[#EAE8E3] leading-snug">
              {tip.title}
            </span>

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-white/[0.07]">
              <span className="text-[14px] font-bold text-[#58C49B] font-numeric">
                +{formatKoreanCurrency(tip.gainAmount10Yr)}
              </span>
              <button
                type="button"
                onClick={() => handleTipAction(tip)}
                className={
                  tip.isAlreadyApplied
                    ? 'inline-flex items-center gap-1 rounded-lg bg-[#0D6E52]/35 px-2.5 py-1 text-[11.5px] font-semibold text-[#8AD9B8] hover:bg-[#0D6E52]/45 cursor-pointer no-print'
                    : 'rounded-lg bg-white/12 hover:bg-white/20 px-2.5 py-1 text-[11.5px] font-semibold text-white transition-colors cursor-pointer no-print'
                }
              >
                {tip.isAlreadyApplied ? (
                  <>
                    <Check className="size-3" />
                    <span>적용중</span>
                  </>
                ) : (
                  <span>바로 적용</span>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
