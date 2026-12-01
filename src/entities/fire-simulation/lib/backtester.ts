import type { BacktestHorizonYears } from '@/entities/portfolio';
import {
  HISTORICAL_RETURNS_2005_2024,
  STRATEGY_PRESETS,
  type AssetAllocationWeights,
  type StrategyPresetId,
} from '../model/historical-returns';

export type { BacktestHorizonYears };

export interface BacktestYearlyPoint {
  year: number;
  principalCumulative: number; // 누적 투입 원금 (초기자산 + 누적저축)
  strategyNominalBalance: number; // 선택 전략 명목 자산
  strategyRealBalance: number; // 선택 전략 실질 구매력 자산 (물가 차감)
  depositNominalBalance: number; // 시중은행 예·적금 100% 명목 자산
  depositRealBalance: number; // 시중은행 예·적금 100% 실질 구매력 자산
  sp500RealBalance: number; // 비교용 S&P 500 100% 실질 구매력 자산
  strategyAnnualReturn: number; // 해당 연도 포트폴리오 수익률
  depositAnnualReturn: number; // 해당 연도 세후 예금 수익률
  koreaCpi: number;
  marketEvent?: string;
}

export interface BacktestSummaryMetrics {
  horizonYears: BacktestHorizonYears;
  startYear: number;
  endYear: number;
  totalPrincipal: number;
  strategyFinalNominal: number;
  strategyFinalReal: number;
  depositFinalNominal: number;
  depositFinalReal: number;
  extraGainVsDepositReal: number;
  strategyCagrNominal: number;
  strategyCagrReal: number;
  depositCagrReal: number;
  strategyMaxDrawdown: number; // 연말 기준 최대 낙폭 (음수 비율, 예: -0.224)
  worstYear?: { year: number; returnRate: number };
  bestYear?: { year: number; returnRate: number };
  fireAchievedYearStrategy: number | null; // 실질자산 기준 목표 은퇴자산 최초 돌파 연도
  fireAchievedYearDeposit: number | null;
  points: BacktestYearlyPoint[];
}

export function resolveAllocationWeights(
  strategyId: StrategyPresetId,
  customWeights: AssetAllocationWeights
): AssetAllocationWeights {
  if (strategyId !== 'custom') {
    return STRATEGY_PRESETS[strategyId].weights;
  }
  const sum =
    customWeights.deposit +
    customWeights.sp500 +
    customWeights.nasdaq +
    customWeights.dividendBond;
  if (sum <= 0) {
    return { deposit: 100, sp500: 0, nasdaq: 0, dividendBond: 0 };
  }
  return {
    deposit: (customWeights.deposit / sum) * 100,
    sp500: (customWeights.sp500 / sum) * 100,
    nasdaq: (customWeights.nasdaq / sum) * 100,
    dividendBond: (customWeights.dividendBond / sum) * 100,
  };
}

export function computeExpectedNominalReturnFromWeights(
  strategyId: StrategyPresetId,
  customWeights: AssetAllocationWeights
): number {
  if (strategyId !== 'custom') {
    return STRATEGY_PRESETS[strategyId].expectedNominalReturn;
  }
  const w = resolveAllocationWeights('custom', customWeights);
  return (
    (w.deposit * STRATEGY_PRESETS.deposit.expectedNominalReturn +
      w.sp500 * STRATEGY_PRESETS.sp500.expectedNominalReturn +
      w.nasdaq * STRATEGY_PRESETS.nasdaq100.expectedNominalReturn +
      w.dividendBond * STRATEGY_PRESETS.dividend.expectedNominalReturn) /
    100
  );
}

/**
 * 과거 실제 연도별 수익률(2005~2024)을 바탕으로
 * 초기 순자산 + 매월 적립식 투자 시 선택 전략 vs 예·적금 100% 성과를 정밀 백테스팅합니다.
 */
export function runHistoricalBacktest(params: {
  initialNetWorth: number;
  monthlySavings: number;
  horizonYears: BacktestHorizonYears;
  strategyId: StrategyPresetId;
  customWeights: AssetAllocationWeights;
  targetFireCorpus: number;
  useIsaOrPensionTaxShield: boolean;
}): BacktestSummaryMetrics {
  const {
    initialNetWorth,
    monthlySavings,
    horizonYears,
    strategyId,
    customWeights,
    targetFireCorpus,
    useIsaOrPensionTaxShield,
  } = params;

  const slice = HISTORICAL_RETURNS_2005_2024.slice(-horizonYears);
  const weights = resolveAllocationWeights(strategyId, customWeights);
  const depositTaxMultiplier = useIsaOrPensionTaxShield ? 0.95 : 1 - 0.154; // 일반과세 이자소득세 15.4% vs 비과세/저율과세

  let principal = initialNetWorth;
  let stratNom = initialNetWorth;
  let depNom = initialNetWorth;
  let sp500Nom = initialNetWorth;
  let cumulativeInflationFactor = 1;

  let peakStratReal = Math.max(1, initialNetWorth);
  let maxDrawdown = 0;

  let worstYear: { year: number; returnRate: number } | undefined;
  let bestYear: { year: number; returnRate: number } | undefined;
  let fireAchievedYearStrategy: number | null =
    initialNetWorth >= targetFireCorpus ? slice[0].year - 1 : null;
  let fireAchievedYearDeposit: number | null =
    initialNetWorth >= targetFireCorpus ? slice[0].year - 1 : null;

  const points: BacktestYearlyPoint[] = [];

  for (const row of slice) {
    const netDepositRate = row.depositReturn * depositTaxMultiplier;
    const weightedReturn =
      (weights.deposit * netDepositRate +
        weights.sp500 * row.sp500KrwReturn +
        weights.nasdaq * row.nasdaqKrwReturn +
        weights.dividendBond * row.dividendBondKrwReturn) /
      100;

    const annualContribution = monthlySavings * 12;
    principal += annualContribution;

    // 연중 적립금은 연평균 절반 기간 동안 수익률에 노출되는 것으로 근사 (적립식 표준 보정)
    stratNom = stratNom * (1 + weightedReturn) + annualContribution * (1 + weightedReturn * 0.5);
    depNom = depNom * (1 + netDepositRate) + annualContribution * (1 + netDepositRate * 0.5);
    sp500Nom =
      sp500Nom * (1 + row.sp500KrwReturn) + annualContribution * (1 + row.sp500KrwReturn * 0.5);

    cumulativeInflationFactor *= 1 + row.koreaCpi;

    const stratReal = stratNom / cumulativeInflationFactor;
    const depReal = depNom / cumulativeInflationFactor;
    const sp500Real = sp500Nom / cumulativeInflationFactor;

    if (stratReal > peakStratReal) {
      peakStratReal = stratReal;
    }
    const dd = peakStratReal > 0 ? (stratReal - peakStratReal) / peakStratReal : 0;
    if (dd < maxDrawdown) {
      maxDrawdown = dd;
    }

    if (!worstYear || weightedReturn < worstYear.returnRate) {
      worstYear = { year: row.year, returnRate: weightedReturn };
    }
    if (!bestYear || weightedReturn > bestYear.returnRate) {
      bestYear = { year: row.year, returnRate: weightedReturn };
    }

    if (fireAchievedYearStrategy === null && stratReal >= targetFireCorpus) {
      fireAchievedYearStrategy = row.year;
    }
    if (fireAchievedYearDeposit === null && depReal >= targetFireCorpus) {
      fireAchievedYearDeposit = row.year;
    }

    points.push({
      year: row.year,
      principalCumulative: Math.round(principal),
      strategyNominalBalance: Math.round(stratNom),
      strategyRealBalance: Math.round(stratReal),
      depositNominalBalance: Math.round(depNom),
      depositRealBalance: Math.round(depReal),
      sp500RealBalance: Math.round(sp500Real),
      strategyAnnualReturn: weightedReturn,
      depositAnnualReturn: netDepositRate,
      koreaCpi: row.koreaCpi,
      marketEvent: row.marketEvent,
    });
  }

  const last = points[points.length - 1];

  // TWRR(시간가중 연평균 복리수익률) 산출 — 적립금 왜곡을 제거한 순수 포트폴리오 CAGR
  let compoundNominal = 1;
  let compoundReal = 1;
  let compoundDepReal = 1;
  for (const p of points) {
    compoundNominal *= 1 + p.strategyAnnualReturn;
    compoundReal *= (1 + p.strategyAnnualReturn) / (1 + p.koreaCpi);
    compoundDepReal *= (1 + p.depositAnnualReturn) / (1 + p.koreaCpi);
  }

  const strategyCagrNominal = Math.pow(Math.max(0.01, compoundNominal), 1 / horizonYears) - 1;
  const strategyCagrReal = Math.pow(Math.max(0.01, compoundReal), 1 / horizonYears) - 1;
  const depositCagrReal = Math.pow(Math.max(0.01, compoundDepReal), 1 / horizonYears) - 1;

  return {
    horizonYears,
    startYear: slice[0].year,
    endYear: slice[slice.length - 1].year,
    totalPrincipal: last.principalCumulative,
    strategyFinalNominal: last.strategyNominalBalance,
    strategyFinalReal: last.strategyRealBalance,
    depositFinalNominal: last.depositNominalBalance,
    depositFinalReal: last.depositRealBalance,
    extraGainVsDepositReal: last.strategyRealBalance - last.depositRealBalance,
    strategyCagrNominal,
    strategyCagrReal,
    depositCagrReal,
    strategyMaxDrawdown: maxDrawdown,
    worstYear,
    bestYear,
    fireAchievedYearStrategy,
    fireAchievedYearDeposit,
    points,
  };
}
