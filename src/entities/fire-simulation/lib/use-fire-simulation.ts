'use client';

import { useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { usePortfolioStore } from '@/entities/portfolio';
import {
  FALLBACK_MACRO_PRESETS,
  REGIONS_DATASET,
  useMacroPresetsQuery,
  useRegionsQuery,
} from '@/entities/region';
import { calculateFireSimulation } from './simulator';

/**
 * TanStack Query의 지역 통계·거시지표 데이터(Server State)와
 * Zustand의 포트폴리오 입력값(Client State)을 결합하여 실시간 FIRE 시뮬레이션 결과를 반환합니다.
 */
export function useFireSimulation() {
  const { data: regionsResponse, isLoading, isFetching } = useRegionsQuery();
  const { data: macroPresets } = useMacroPresetsQuery();

  const portfolio = usePortfolioStore(
    useShallow((state) => ({
      selectedRegionId: state.selectedRegionId,
      householdSize: state.householdSize,
      investmentStrategy: state.investmentStrategy,
      customAllocation: state.customAllocation,
      backtestHorizon: state.backtestHorizon,
      projectionHorizonYears: state.projectionHorizonYears,
      currentNetWorth: state.currentNetWorth,
      monthlyTargetExpense: state.monthlyTargetExpense,
      monthlySavings: state.monthlySavings,
      advanced: state.advanced,
    }))
  );

  const regions = regionsResponse?.regions ?? REGIONS_DATASET;
  const macro = macroPresets ?? FALLBACK_MACRO_PRESETS;

  const simulation = useMemo(
    () => calculateFireSimulation(portfolio, regions, macro),
    [portfolio, regions, macro]
  );

  return {
    simulation,
    portfolio,
    regions,
    updatedQuarter: regionsResponse?.updatedQuarter ?? '2025 Q1',
    dataSource: regionsResponse?.source ?? '',
    isLoading,
    isFetching,
  };
}
