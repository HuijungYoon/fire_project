'use client';

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { HouseholdSize, RegionId } from '@/entities/region';
import {
  DEFAULT_CUSTOM_ALLOCATION,
  DEFAULT_PERSONAL_ASSUMPTIONS,
  DEFAULT_PORTFOLIO_VALUES,
  type AssetAllocationWeights,
  type BacktestHorizonYears,
  type PersonalAssumptions,
  type PortfolioValues,
  type ReturnScenarioId,
  type StrategyPresetId,
} from './types';

const VALID_HOUSEHOLD_SIZES: HouseholdSize[] = ['1', '2', '3', '4', '4+'];
const VALID_STRATEGIES: StrategyPresetId[] = [
  'deposit',
  'balanced',
  'sp500',
  'nasdaq100',
  'dividend',
  'custom',
];
const VALID_RETURN_SCENARIOS: ReturnScenarioId[] = [
  'conservative',
  'moderate',
  'optimistic',
  'strategy',
];

interface PortfolioStore extends PortfolioValues {
  selectRegion: (regionId: RegionId) => void;
  setHouseholdSize: (size: HouseholdSize, expenseScaleRatio?: number) => void;
  setInvestmentStrategy: (strategy: StrategyPresetId) => void;
  setCustomAllocationField: (key: keyof AssetAllocationWeights, value: number) => void;
  setBacktestHorizon: (years: BacktestHorizonYears) => void;
  setProjectionHorizonYears: (years: number) => void;
  setCurrentNetWorth: (amount: number) => void;
  setMonthlyTargetExpense: (amount: number) => void;
  setMonthlySavings: (amount: number) => void;
  setAdvancedField: <K extends keyof PersonalAssumptions>(
    key: K,
    value: PersonalAssumptions[K]
  ) => void;
  hydrateFromSearchParams: (params: URLSearchParams) => void;
  applyScenarioPreset: (preset: {
    selectedRegionId?: RegionId;
    householdSize?: HouseholdSize;
    investmentStrategy?: StrategyPresetId;
    currentNetWorth?: number;
    monthlyTargetExpense?: number;
    monthlySavings?: number;
    currentAge?: number;
  }) => void;
  resetPortfolio: () => void;
}

export const usePortfolioStore = create<PortfolioStore>()(
  devtools(
    persist(
      (set) => ({
      ...DEFAULT_PORTFOLIO_VALUES,

      selectRegion: (selectedRegionId) =>
        set({ selectedRegionId }, false, 'portfolio/selectRegion'),

      setHouseholdSize: (householdSize, expenseScaleRatio) =>
        set(
          (state) => {
            if (state.householdSize === householdSize) return state;
            let nextExpense = state.monthlyTargetExpense;
            if (typeof expenseScaleRatio === 'number' && expenseScaleRatio > 0) {
              nextExpense =
                Math.round((state.monthlyTargetExpense * expenseScaleRatio) / 50_000) * 50_000;
              nextExpense = Math.min(20_000_000, Math.max(1_000_000, nextExpense));
            }
            return { householdSize, monthlyTargetExpense: nextExpense };
          },
          false,
          'portfolio/setHouseholdSize'
        ),

      setInvestmentStrategy: (investmentStrategy) =>
        set(
          (state) => ({
            investmentStrategy,
            advanced: {
              ...state.advanced,
              returnScenario: 'strategy',
            },
          }),
          false,
          'portfolio/setInvestmentStrategy'
        ),

      setCustomAllocationField: (key, value) =>
        set(
          (state) => ({
            investmentStrategy: 'custom',
            customAllocation: {
              ...state.customAllocation,
              [key]: Math.max(0, Math.min(100, value)),
            },
          }),
          false,
          `portfolio/setCustomAllocationField:${String(key)}`
        ),

      setBacktestHorizon: (backtestHorizon) =>
        set({ backtestHorizon }, false, 'portfolio/setBacktestHorizon'),

      setProjectionHorizonYears: (years) =>
        set(
          { projectionHorizonYears: Math.min(35, Math.max(1, Math.round(years))) },
          false,
          'portfolio/setProjectionHorizonYears'
        ),

      setCurrentNetWorth: (currentNetWorth) =>
        set({ currentNetWorth }, false, 'portfolio/setCurrentNetWorth'),

      setMonthlyTargetExpense: (monthlyTargetExpense) =>
        set({ monthlyTargetExpense }, false, 'portfolio/setMonthlyTargetExpense'),

      setMonthlySavings: (monthlySavings) =>
        set({ monthlySavings }, false, 'portfolio/setMonthlySavings'),

      setAdvancedField: (key, value) =>
        set(
          (state) => {
            const nextAdvanced: PersonalAssumptions = {
              ...state.advanced,
              [key]: value,
            };
            // 연금저축 또는 IRP 중 하나라도 켜져 있으면 세액공제 활성 상태 동기화
            if (key === 'usePensionSavings' || key === 'useIrp') {
              nextAdvanced.usePensionTaxCredit =
                nextAdvanced.usePensionSavings || nextAdvanced.useIrp;
              nextAdvanced.annualPensionContribution = nextAdvanced.useIrp
                ? 9_000_000
                : nextAdvanced.usePensionSavings
                  ? 6_000_000
                  : 0;
            } else if (key === 'usePensionTaxCredit') {
              const boolVal = Boolean(value);
              nextAdvanced.usePensionSavings = boolVal;
              nextAdvanced.useIrp = boolVal;
              nextAdvanced.annualPensionContribution = boolVal ? 9_000_000 : 0;
            }
            return { advanced: nextAdvanced };
          },
          false,
          `portfolio/setAdvancedField:${String(key)}`
        ),

      hydrateFromSearchParams: (params) =>
        set(
          (state) => {
            const region = params.get('region') as RegionId | null;
            const rawHh = params.get('hh');
            const normalizedHh: HouseholdSize | null =
              rawHh === 'single'
                ? '1'
                : rawHh === 'dink'
                  ? '2'
                  : VALID_HOUSEHOLD_SIZES.includes(rawHh as HouseholdSize)
                    ? (rawHh as HouseholdSize)
                    : null;

            const rawStrat = params.get('strat') as StrategyPresetId | null;
            const rawScen = params.get('scen') as ReturnScenarioId | null;
            const nw = Number(params.get('nw'));
            const exp = Number(params.get('exp'));
            const sav = Number(params.get('sav'));
            const age = Number(params.get('age'));
            const py = Number(params.get('py'));
            const life = Number(params.get('life'));

            return {
              ...state,
              ...(region ? { selectedRegionId: region } : {}),
              ...(normalizedHh ? { householdSize: normalizedHh } : {}),
              ...(rawStrat && VALID_STRATEGIES.includes(rawStrat)
                ? { investmentStrategy: rawStrat }
                : {}),
              ...(!Number.isNaN(nw) && params.has('nw') ? { currentNetWorth: nw } : {}),
              ...(!Number.isNaN(exp) && params.has('exp') ? { monthlyTargetExpense: exp } : {}),
              ...(!Number.isNaN(sav) && params.has('sav') ? { monthlySavings: sav } : {}),
              ...(!Number.isNaN(py) && params.has('py')
                ? { projectionHorizonYears: Math.min(35, Math.max(1, py)) }
                : {}),
              advanced: {
                ...state.advanced,
                ...(!Number.isNaN(age) && params.has('age') ? { currentAge: age } : {}),
                ...(!Number.isNaN(life) && params.has('life')
                  ? { targetLifespan: Math.min(100, Math.max(75, life)) }
                  : {}),
                ...(rawScen && VALID_RETURN_SCENARIOS.includes(rawScen)
                  ? { returnScenario: rawScen }
                  : {}),
              },
            };
          },
          false,
          'portfolio/hydrateFromSearchParams'
        ),

      applyScenarioPreset: (preset) =>
        set(
          (state) => ({
            ...(preset.selectedRegionId ? { selectedRegionId: preset.selectedRegionId } : {}),
            ...(preset.householdSize ? { householdSize: preset.householdSize } : {}),
            ...(preset.investmentStrategy ? { investmentStrategy: preset.investmentStrategy } : {}),
            ...(typeof preset.currentNetWorth === 'number'
              ? { currentNetWorth: preset.currentNetWorth }
              : {}),
            ...(typeof preset.monthlyTargetExpense === 'number'
              ? { monthlyTargetExpense: preset.monthlyTargetExpense }
              : {}),
            ...(typeof preset.monthlySavings === 'number'
              ? { monthlySavings: preset.monthlySavings }
              : {}),
            advanced: {
              ...state.advanced,
              ...(typeof preset.currentAge === 'number' ? { currentAge: preset.currentAge } : {}),
            },
          }),
          false,
          'portfolio/applyScenarioPreset'
        ),

      resetPortfolio: () =>
        set(
          {
            ...DEFAULT_PORTFOLIO_VALUES,
            customAllocation: { ...DEFAULT_CUSTOM_ALLOCATION },
            advanced: { ...DEFAULT_PERSONAL_ASSUMPTIONS },
          },
          false,
          'portfolio/resetPortfolio'
        ),
      }),
      {
        name: 'horizon-fire-portfolio-v1',
        skipHydration: true,
        partialize: (state) => ({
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
        }),
        merge: (persistedState, currentState) => {
          const persisted = (persistedState ?? {}) as Partial<PortfolioValues>;
          return {
            ...currentState,
            ...persisted,
            customAllocation: {
              ...DEFAULT_CUSTOM_ALLOCATION,
              ...(persisted.customAllocation ?? {}),
            },
            advanced: {
              ...DEFAULT_PERSONAL_ASSUMPTIONS,
              ...(persisted.advanced ?? {}),
            },
          };
        },
      }
    ),
    { name: 'HorizonPortfolioStore' }
  )
);

export function serializePortfolioToQuery(values: PortfolioValues): string {
  const params = new URLSearchParams();
  params.set('region', values.selectedRegionId);
  params.set('hh', values.householdSize);
  params.set('strat', values.investmentStrategy);
  params.set('scen', values.advanced.returnScenario);
  params.set('nw', String(values.currentNetWorth));
  params.set('exp', String(values.monthlyTargetExpense));
  params.set('sav', String(values.monthlySavings));
  params.set('py', String(values.projectionHorizonYears));
  params.set('age', String(values.advanced.currentAge));
  params.set('life', String(values.advanced.targetLifespan));
  return params.toString();
}
