import type { RegionId, RegionProfile } from '@/entities/region';
import type { BacktestSummaryMetrics } from '../lib/backtester';
import type { ForwardProjectionSummary } from '../lib/forward-projector';
import type { MonteCarloSurvivalResult } from '../lib/monte-carlo';
import type { ActionableWealthTip, WealthRankAnalysis } from '../lib/wealth-percentile';

export interface AutoMacroIndicators {
  inflationRate: number; // KOSIS 기준물가 + 선택 지역 CPI 압력 자동 산출
  expectedNominalReturn: number; // 선택한 투자 전략·시나리오 기반 명목 기대수익률
  effectiveAnnualRealReturn: number; // 인플레이션·세금 반영 실질 연수익률
  depositAnnualRealReturn: number; // 비교용 예·적금 100% 실질 연수익률
  activeSwr: number; // 기대수명(은퇴 유지 기간) 기반 안전인출률
  swrRationale: string; // 안전인출률 산출 근거
  estimatedMonthlyNationalPension: number; // 추정 소득 기반 65세 국민연금 월 수령액(현재가치)
}

export interface YearlyProjectionRow {
  yearOffset: number;
  calendarYear: number;
  age: number;
  startNetWorth: number;
  annualContribution: number;
  investmentReturn: number;
  endNetWorth: number;
  depositOnlyNetWorth: number; // 예·적금만 했을 때의 실질 순자산 비교치
  targetCorpus: number;
  progressPercent: number;
  isFireAchieved: boolean;
}

export interface GeoArbitrageSummary {
  benchmarkRegionId: RegionId;
  benchmarkRegionName: string;
  targetRegionId: RegionId;
  targetRegionName: string;
  isSeoulSelected: boolean;
  savedCorpus: number;
  shortenedYears: number;
  benchmarkYearsToFire: number;
  benchmarkTargetCorpus: number;
}

export interface RegionSimulationSnapshot {
  region: RegionProfile;
  autoInflationRate: number;
  scaledBaselineLivingCost: number;
  scaledHousingCost: number;
  estimatedMonthlyExpense: number;
  targetCorpus: number;
  yearsToFire: number;
  savedCorpusVsSeoul: number;
  shortenedYearsVsSeoul: number;
}

export interface FireSimulationResult {
  selectedRegion: RegionProfile;
  autoMacro: AutoMacroIndicators;
  householdLabel: string;
  householdMultiplier: number;
  regionBaselineLivingCost: number;
  regionBaselineHousingCost: number;
  targetFireCorpus: number;
  progressPercent: number;
  savingsRatePercent: number;
  expenseDiffFromRegion: number;
  effectiveAnnualRealReturn: number;
  effectiveMonthlySavings: number;
  monthsToFire: number;
  yearsToFire: number;
  targetDateLabel: string;
  retirementAge: number;
  arbitrage: GeoArbitrageSummary;
  backtest: BacktestSummaryMetrics;
  forwardProjection: ForwardProjectionSummary;
  monteCarlo: MonteCarloSurvivalResult;
  wealthRank: WealthRankAnalysis;
  wealthTips: ActionableWealthTip[];
  yearlyProjections: YearlyProjectionRow[];
  regionalRanking: RegionSimulationSnapshot[];
}
