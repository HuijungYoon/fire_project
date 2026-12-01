import { queryOptions, useQuery } from '@tanstack/react-query';
import { apiClient } from '@/shared/api';
import { REGIONS_DATASET } from '../model/dataset';
import type { MacroPresetsApiResponse, RegionId, RegionsApiResponse } from '../model/types';
import { APP_CONFIG } from '@/shared/config';

export const regionKeys = {
  all: ['regions'] as const,
  lists: () => [...regionKeys.all, 'list'] as const,
  detail: (id: RegionId) => [...regionKeys.all, 'detail', id] as const,
  macro: () => ['macro-presets'] as const,
};

export const FALLBACK_REGIONS_RESPONSE: RegionsApiResponse = {
  updatedQuarter: APP_CONFIG.kosisQuarterLabel,
  source: '통계청 KOSIS 가계동향조사·소비자물가지수 및 국토교통부 전월세 실거래가 정규화',
  regions: REGIONS_DATASET,
};

export const FALLBACK_MACRO_PRESETS: MacroPresetsApiResponse = {
  updatedAt: '2025-Q1',
  benchmarkCpi: 0.023,
  pensionTaxCreditLimit: 9_000_000,
  pensionTaxCreditRate: 0.132,
  isaAnnualAlpha: 0.0035,
  defaultSwr: 0.038,
};

export const regionQueries = {
  list: () =>
    queryOptions({
      queryKey: regionKeys.lists(),
      queryFn: () => apiClient<RegionsApiResponse>('/api/regions'),
    }),
  macro: () =>
    queryOptions({
      queryKey: regionKeys.macro(),
      queryFn: () => apiClient<MacroPresetsApiResponse>('/api/macro-presets'),
    }),
};

export function useRegionsQuery() {
  return useQuery({
    ...regionQueries.list(),
    placeholderData: FALLBACK_REGIONS_RESPONSE,
  });
}

export function useMacroPresetsQuery() {
  return useQuery({
    ...regionQueries.macro(),
    placeholderData: FALLBACK_MACRO_PRESETS,
  });
}
