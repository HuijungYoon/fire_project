'use client';

import { Search, X } from 'lucide-react';
import { QUICK_TAG_META, useMapUiStore, type RegionQuickTag } from '@/entities/region';
import { cn } from '@/shared/lib';

const QUICK_TAG_ORDER: RegionQuickTag[] = [
  'inflation_hedge',
  'housing_value',
  'marine_tax_zone',
  'capital_1hr',
];

export function RegionSearchFilterBar() {
  const searchQuery = useMapUiStore((s) => s.searchQuery);
  const selectedQuickTags = useMapUiStore((s) => s.selectedQuickTags);
  const setSearchQuery = useMapUiStore((s) => s.setSearchQuery);
  const toggleQuickTag = useMapUiStore((s) => s.toggleQuickTag);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[200px] sm:max-w-[240px]">
        <Search className="size-4 text-[#8A8D93] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="시·도 또는 거점 도시 검색"
          className="h-9 w-full rounded-[11px] bg-white border border-[#D5D1C8]/80 pl-9 pr-8 text-[13px] text-[#141518] placeholder:text-[#8A8D93] shadow-[0_2px_6px_rgba(0,0,0,0.04)] outline-none focus:border-[#141518] transition-colors"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8A8D93] hover:text-[#2B2D33] cursor-pointer"
            aria-label="검색어 지우기"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {QUICK_TAG_ORDER.map((tag) => {
          const isActive = selectedQuickTags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleQuickTag(tag)}
              className={cn(
                'h-9 rounded-[11px] px-3 text-[12px] font-semibold transition-all cursor-pointer shadow-[0_2px_6px_rgba(0,0,0,0.03)]',
                isActive
                  ? 'bg-[#141518] text-white'
                  : 'bg-white text-[#4A4D55] border border-[#D5D1C8]/80 hover:bg-[#FAF9F6] hover:text-[#141518]'
              )}
            >
              {QUICK_TAG_META[tag].label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
