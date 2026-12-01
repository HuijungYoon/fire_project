'use client';

import { usePortfolioStore } from '@/entities/portfolio';
import {
  getHouseholdMultipliers,
  HOUSEHOLD_SIZE_OPTIONS,
  REGIONS_DATASET,
  type HouseholdSize,
} from '@/entities/region';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/ui';

export function HouseholdTypeToggle() {
  const householdSize = usePortfolioStore((s) => s.householdSize);
  const selectedRegionId = usePortfolioStore((s) => s.selectedRegionId);
  const setHouseholdSize = usePortfolioStore((s) => s.setHouseholdSize);

  const handleValueChange = (nextValue: string) => {
    const nextSize = nextValue as HouseholdSize;
    const region =
      REGIONS_DATASET.find((r) => r.id === selectedRegionId) ?? REGIONS_DATASET[0];
    const prevMult = getHouseholdMultipliers(region, householdSize).living;
    const nextMult = getHouseholdMultipliers(region, nextSize).living;
    const ratio = prevMult > 0 ? nextMult / prevMult : 1;

    setHouseholdSize(nextSize, ratio);
  };

  return (
    <Select value={householdSize} onValueChange={handleValueChange}>
      <SelectTrigger
        aria-label="가구원 수 선택"
        className="h-9 rounded-[10px] border-[#E5E8EB] bg-white px-2.5 sm:px-3 text-[12.5px] sm:text-[13px] font-semibold text-[#191F28] shadow-none hover:bg-[#F9FAFB]"
      >
        <SelectValue placeholder="가구원 수" />
      </SelectTrigger>
      <SelectContent className="rounded-xl border-[#E5E8EB] shadow-lg">
        {HOUSEHOLD_SIZE_OPTIONS.map((opt) => (
          <SelectItem key={opt.value} value={opt.value} className="text-[13px] py-2">
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
