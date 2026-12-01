'use client';

import { useEffect, useState } from 'react';
import { usePortfolioStore } from '@/entities/portfolio';

export function CurrentAgeInput({ variant = 'header' }: { variant?: 'header' | 'panel' }) {
  const currentAge = usePortfolioStore((s) => s.advanced.currentAge);
  const setAdvancedField = usePortfolioStore((s) => s.setAdvancedField);

  const [draft, setDraft] = useState(String(currentAge));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(currentAge));
    }
  }, [currentAge, focused]);

  const commitValue = (raw: string) => {
    const num = Number(raw.trim());
    if (!Number.isNaN(num) && raw.trim() !== '') {
      const clamped = Math.min(80, Math.max(19, Math.round(num)));
      setAdvancedField('currentAge', clamped);
      setDraft(String(clamped));
    } else {
      setDraft(String(currentAge));
    }
  };

  if (variant === 'panel') {
    return (
      <div className="py-2 flex items-center justify-between gap-2">
        <label htmlFor="panel-age-input" className="text-[12.5px] font-semibold text-[#191F28]">
          현재 나이 (만)
        </label>

        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAdvancedField('currentAge', Math.max(19, currentAge - 1))}
            className="size-7 rounded-[8px] bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[14px] font-bold text-[#333D4B] transition-colors cursor-pointer"
            aria-label="나이 1세 감소"
          >
            -
          </button>

          <div className="inline-flex items-center rounded-[8px] border border-[#D1D6DB] focus-within:border-[#009966] bg-white px-2.5 h-7">
            <input
              id="panel-age-input"
              type="text"
              inputMode="numeric"
              value={draft}
              onFocus={(e) => {
                setFocused(true);
                e.currentTarget.select();
              }}
              onChange={(e) => {
                const onlyDigits = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
                setDraft(onlyDigits);
                const parsed = Number(onlyDigits);
                if (onlyDigits.length >= 2 && parsed >= 19 && parsed <= 80) {
                  setAdvancedField('currentAge', parsed);
                }
              }}
              onBlur={() => {
                setFocused(false);
                commitValue(draft);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              className="w-8 text-center text-[16px] sm:text-[13.5px] font-bold text-[#191F28] font-numeric outline-none"
            />
            <span className="text-[12px] font-medium text-[#6B7684] ml-0.5">세</span>
          </div>

          <button
            type="button"
            onClick={() => setAdvancedField('currentAge', Math.min(80, currentAge + 1))}
            className="size-7 rounded-[8px] bg-[#F2F4F6] hover:bg-[#E5E8EB] text-[14px] font-bold text-[#333D4B] transition-colors cursor-pointer"
            aria-label="나이 1세 증가"
          >
            +
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-9 inline-flex items-center gap-1.5 rounded-[10px] border border-[#E5E8EB] bg-white px-2.5 text-[13px] focus-within:border-[#009966] transition-colors">
      <label htmlFor="header-age-input" className="text-[#6B7684] font-medium cursor-pointer">
        만
      </label>
      <input
        id="header-age-input"
        type="text"
        inputMode="numeric"
        value={draft}
        onFocus={(e) => {
          setFocused(true);
          e.currentTarget.select();
        }}
        onChange={(e) => {
          const onlyDigits = e.target.value.replace(/[^0-9]/g, '').slice(0, 2);
          setDraft(onlyDigits);
          const parsed = Number(onlyDigits);
          if (onlyDigits.length >= 2 && parsed >= 19 && parsed <= 80) {
            setAdvancedField('currentAge', parsed);
          }
        }}
        onBlur={() => {
          setFocused(false);
          commitValue(draft);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur();
          }
        }}
        aria-label="현재 만 나이 입력"
        className="w-7 text-center text-[16px] sm:text-[13px] font-bold text-[#191F28] font-numeric outline-none bg-transparent"
      />
      <span className="text-[#4E5968] font-semibold">세</span>
    </div>
  );
}
