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
    <div className="shrink-0 rounded-[18px] bg-[#191F28] text-white p-3.5 space-y-2.5 shadow-xs print-break-inside-avoid">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13.5px] font-bold tracking-[-0.02em] text-white">
          이렇게 바꾸면 돈을 더 모아요
        </h3>
        <span className="text-[10.5px] text-[#8B95A1] font-numeric">향후 10년 기준</span>
      </div>

      {/* 자그맣고 알찬 1줄형 액션 리스트 */}
      <div className="space-y-1.5">
        {tips.map((tip) => (
          <div
            key={tip.id}
            className="rounded-[10px] bg-white/[0.06] border border-white/[0.07] px-2.5 py-2 flex items-center justify-between gap-2"
          >
            <span className="text-[11.5px] font-medium text-[#E5E8EB] truncate min-w-0">
              {tip.title}
            </span>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[11.5px] font-bold text-[#34D399] font-numeric">
                +{formatKoreanCurrency(tip.gainAmount10Yr)}
              </span>
              <button
                type="button"
                onClick={() => handleTipAction(tip)}
                className={
                  tip.isAlreadyApplied
                    ? 'inline-flex items-center gap-0.5 rounded bg-[#009966]/25 px-1.5 py-0.5 text-[10.5px] font-semibold text-[#5EEAD4] hover:bg-[#009966]/35 cursor-pointer no-print'
                    : 'rounded bg-white/15 hover:bg-white/25 px-1.5 py-0.5 text-[10.5px] font-semibold text-white transition-colors cursor-pointer no-print'
                }
              >
                {tip.isAlreadyApplied ? (
                  <>
                    <Check className="size-2.5" />
                    <span>적용중</span>
                  </>
                ) : (
                  <span>적용</span>
                )}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* 하단 슬림 액션 한 줄 */}
      <div className="flex items-center gap-1.5 pt-0.5 no-print">
        <Link
          href="/projection"
          className="flex-1 h-8 rounded-[9px] bg-[#009966] hover:bg-[#008558] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-0.5 transition-colors"
        >
          <span>미래 자산 · IRP/ISA 계산기</span>
          <ChevronRight className="size-3.5" />
        </Link>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="h-8 rounded-[9px] bg-white/10 hover:bg-white/16 px-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#D1D6DB] transition-colors cursor-pointer"
          title="엑셀(CSV) 저장"
        >
          <Download className="size-3" />
          <span>CSV</span>
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          className="h-8 rounded-[9px] bg-white/10 hover:bg-white/16 px-2.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#D1D6DB] transition-colors cursor-pointer"
          title="리포트 인쇄"
        >
          <Printer className="size-3" />
          <span>인쇄</span>
        </button>
      </div>
    </div>
  );
}
