'use client';

import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { usePortfolioStore } from '@/entities/portfolio';
import { formatKoreanCurrency } from '@/shared/lib';
import { Slider } from '@/shared/ui';

interface PortfolioSlidersGroupProps {
  householdLabel: string;
  regionBaselineLivingCost: number;
  savingsRatePercent: number;
}

const SLIDER_MAX_NET_WORTH = 5_000_000_000; // 슬라이더 최대 50억원
const DIRECT_MAX_NET_WORTH = 20_000_000_000; // 직접 입력 최대 200억원
const MAX_MONTHLY_EXPENSE = 20_000_000; // 월 최대 2,000만원
const MAX_MONTHLY_SAVINGS = 15_000_000; // 월 최대 1,500만원

export function PortfolioSlidersGroup({
  householdLabel,
  regionBaselineLivingCost,
  savingsRatePercent,
}: PortfolioSlidersGroupProps) {
  const currentNetWorth = usePortfolioStore((s) => s.currentNetWorth);
  const monthlyTargetExpense = usePortfolioStore((s) => s.monthlyTargetExpense);
  const monthlySavings = usePortfolioStore((s) => s.monthlySavings);
  const setCurrentNetWorth = usePortfolioStore((s) => s.setCurrentNetWorth);
  const setMonthlyTargetExpense = usePortfolioStore((s) => s.setMonthlyTargetExpense);
  const setMonthlySavings = usePortfolioStore((s) => s.setMonthlySavings);
  const resetPortfolio = usePortfolioStore((s) => s.resetPortfolio);

  const [isEditingNetWorth, setIsEditingNetWorth] = useState(false);
  const [netWorthManwonInput, setNetWorthManwonInput] = useState('');

  const stepNetWorth = (delta: number) =>
    setCurrentNetWorth(Math.min(DIRECT_MAX_NET_WORTH, Math.max(0, currentNetWorth + delta)));

  const stepExpense = (delta: number) =>
    setMonthlyTargetExpense(
      Math.min(MAX_MONTHLY_EXPENSE, Math.max(1_000_000, monthlyTargetExpense + delta))
    );

  const stepSavings = (delta: number) =>
    setMonthlySavings(Math.min(MAX_MONTHLY_SAVINGS, Math.max(0, monthlySavings + delta)));

  const startDirectNetWorthEdit = () => {
    setNetWorthManwonInput(String(Math.round(currentNetWorth / 10_000)));
    setIsEditingNetWorth(true);
  };

  const commitDirectNetWorthEdit = () => {
    const parsedManwon = Number(netWorthManwonInput.replace(/,/g, '').trim());
    if (!Number.isNaN(parsedManwon) && parsedManwon >= 0) {
      const nextWon = Math.min(DIRECT_MAX_NET_WORTH, Math.round(parsedManwon) * 10_000);
      setCurrentNetWorth(nextWon);
    }
    setIsEditingNetWorth(false);
  };

  return (
    <div className="divide-y divide-[#F2F4F6] border-t border-[#F2F4F6]">
      {/* 1. 현재 투자 순자산 */}
      <div className="py-2">
        <div className="flex items-center justify-between gap-2 mb-0.5">
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-medium text-[#4E5968]">현재 순자산</span>
            <button
              type="button"
              onClick={resetPortfolio}
              className="text-[10.5px] text-[#8B95A1] hover:text-[#333D4B] underline cursor-pointer"
            >
              초기화
            </button>
          </div>

          {isEditingNetWorth ? (
            <div className="inline-flex items-center gap-1">
              <input
                type="number"
                min={0}
                max={2_000_000}
                value={netWorthManwonInput}
                onChange={(e) => setNetWorthManwonInput(e.target.value)}
                onBlur={commitDirectNetWorthEdit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitDirectNetWorthEdit();
                  if (e.key === 'Escape') setIsEditingNetWorth(false);
                }}
                autoFocus
                className="w-24 h-6 rounded border border-[#009966] bg-white px-1.5 text-right text-[13px] font-bold text-[#191F28] font-numeric outline-none"
              />
              <span className="text-[11px] font-semibold text-[#4E5968]">만원</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={startDirectNetWorthEdit}
              className="inline-flex items-center gap-1 text-[14.5px] font-bold text-[#191F28] hover:text-[#009966] transition-colors font-numeric cursor-pointer"
              title="클릭하여 만원 단위 직접 입력"
            >
              <span>{formatKoreanCurrency(currentNetWorth)}</span>
              <Pencil className="size-3 text-[#8B95A1]" />
            </button>
          )}
        </div>

        <Slider
          value={[Math.min(SLIDER_MAX_NET_WORTH, currentNetWorth)]}
          min={0}
          max={SLIDER_MAX_NET_WORTH}
          step={10_000_000}
          onValueChange={([val]) => setCurrentNetWorth(val)}
          aria-label="현재 투자 순자산"
          className="py-1.5"
        />

        <div className="mt-0.5 flex items-center justify-between gap-1">
          <span className="text-[10.5px] text-[#8B95A1] font-numeric">0원 ~ 50억+</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepNetWorth(-50_000_000)}
              className="rounded bg-[#F2F4F6] hover:bg-[#E5E8EB] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4E5968] cursor-pointer"
            >
              -5천만
            </button>
            <button
              type="button"
              onClick={() => stepNetWorth(100_000_000)}
              className="rounded bg-[#F2F4F6] hover:bg-[#E5E8EB] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4E5968] cursor-pointer"
            >
              +1억
            </button>
            <button
              type="button"
              onClick={() => stepNetWorth(500_000_000)}
              className="rounded bg-[#F2F4F6] hover:bg-[#E5E8EB] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4E5968] cursor-pointer"
            >
              +5억
            </button>
          </div>
        </div>
      </div>

      {/* 2. 월 목표 생활비 */}
      <div className="py-2">
        <div className="flex items-baseline justify-between gap-2 mb-0.5">
          <span className="text-[12.5px] font-medium text-[#4E5968]">희망 월 생활비</span>
          <span className="text-[14.5px] font-bold text-[#191F28] font-numeric">
            월 {formatKoreanCurrency(monthlyTargetExpense)}
          </span>
        </div>
        <Slider
          value={[monthlyTargetExpense]}
          min={1_000_000}
          max={MAX_MONTHLY_EXPENSE}
          step={50_000}
          onValueChange={([val]) => setMonthlyTargetExpense(val)}
          aria-label="월 목표 생활비"
          className="py-1.5"
        />
        <div className="mt-0.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setMonthlyTargetExpense(regionBaselineLivingCost)}
            className="text-[10.5px] font-medium text-[#009966] hover:underline cursor-pointer font-numeric truncate"
          >
            지역 평균({householdLabel}) 월 {formatKoreanCurrency(regionBaselineLivingCost)} 맞추기
          </button>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => stepExpense(-100_000)}
              className="rounded bg-[#F2F4F6] hover:bg-[#E5E8EB] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4E5968] cursor-pointer"
            >
              -10만
            </button>
            <button
              type="button"
              onClick={() => stepExpense(100_000)}
              className="rounded bg-[#F2F4F6] hover:bg-[#E5E8EB] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4E5968] cursor-pointer"
            >
              +10만
            </button>
          </div>
        </div>
      </div>

      {/* 3. 월 저축·투자액 */}
      <div className="pt-2">
        <div className="flex items-baseline justify-between gap-2 mb-0.5">
          <div className="flex items-center gap-1.5">
            <span className="text-[12.5px] font-medium text-[#4E5968]">월 저축 · 투자액</span>
            <span className="rounded bg-[#E8F7F1] px-1.5 py-0.5 text-[10px] font-semibold text-[#007A52] font-numeric">
              저축률 {savingsRatePercent.toFixed(0)}%
            </span>
          </div>
          <span className="text-[14.5px] font-bold text-[#191F28] font-numeric">
            월 {formatKoreanCurrency(monthlySavings)}
          </span>
        </div>
        <Slider
          value={[monthlySavings]}
          min={0}
          max={MAX_MONTHLY_SAVINGS}
          step={50_000}
          onValueChange={([val]) => setMonthlySavings(val)}
          aria-label="월 저축 및 투자액"
          className="py-1.5"
        />
        <div className="mt-0.5 flex items-center justify-between">
          <span className="text-[10.5px] text-[#8B95A1] font-numeric">0원 ~ 1,500만원</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepSavings(-100_000)}
              className="rounded bg-[#F2F4F6] hover:bg-[#E5E8EB] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4E5968] cursor-pointer"
            >
              -10만
            </button>
            <button
              type="button"
              onClick={() => stepSavings(100_000)}
              className="rounded bg-[#F2F4F6] hover:bg-[#E5E8EB] px-1.5 py-0.5 text-[10.5px] font-medium text-[#4E5968] cursor-pointer"
            >
              +10만
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
