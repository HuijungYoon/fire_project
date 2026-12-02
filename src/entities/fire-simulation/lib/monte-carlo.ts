import type { PortfolioValues, ReturnScenarioId, StrategyPresetId } from '@/entities/portfolio';

export interface ReturnScenarioMeta {
  id: Exclude<ReturnScenarioId, 'strategy'>;
  label: string;
  shortLabel: string;
  realReturn: number; // 물가·세금 반영 실질 연수익률
  volatility: number; // 연간 수익률 표준편차
  description: string;
}

export const RETURN_SCENARIOS: Record<Exclude<ReturnScenarioId, 'strategy'>, ReturnScenarioMeta> = {
  conservative: {
    id: 'conservative',
    label: '보수적 (실질 연 3%)',
    shortLabel: '보수적 3%',
    realReturn: 0.03,
    volatility: 0.065,
    description: '채권·예금·배당 중심의 보수적 운용 가정 (물가·세금 차감 후 실질 3%)',
  },
  moderate: {
    id: 'moderate',
    label: '중립적 (실질 연 5%)',
    shortLabel: '중립적 5%',
    realReturn: 0.05,
    volatility: 0.115,
    description: '글로벌 주식·채권 분산투자의 표준 장기 가정 (물가·세금 차감 후 실질 5%)',
  },
  optimistic: {
    id: 'optimistic',
    label: '낙관적 (실질 연 8%)',
    shortLabel: '낙관적 8%',
    realReturn: 0.08,
    volatility: 0.16,
    description: '미국 주식 비중이 높은 적극적 장기 복리 가정 (물가·세금 차감 후 실질 8%)',
  },
};

export const STRATEGY_VOLATILITY: Record<StrategyPresetId, number> = {
  deposit: 0.015,
  balanced: 0.115,
  sp500: 0.155,
  nasdaq100: 0.21,
  dividend: 0.095,
  custom: 0.125,
};

export interface LifecycleYearPoint {
  yearOffset: number;
  age: number;
  phase: 'accumulation' | 'retirement';
  p10Wealth: number;
  p50Wealth: number;
  p90Wealth: number;
  annualExpense: number;
  annualMortgage: number;
  annualChildExpense: number;
  annualMedical: number;
  annualNationalPension: number;
  annualPrivatePension: number;
  annualPensionTotal: number;
  netWithdrawal: number;
}

export interface ScenarioComparisonItem {
  id: Exclude<ReturnScenarioId, 'strategy'>;
  label: string;
  shortLabel: string;
  realReturn: number;
  nominalReturnApprox: number;
  yearsToFire: number;
  retirementAge: number;
  targetCorpus: number;
  survivalProbability: number;
  crashStressProbability: number;
}

export interface MonteCarloSurvivalResult {
  trials: number;
  activeRealReturn: number;
  activeVolatility: number;
  retirementAge: number;
  targetLifespan: number;
  retirementDurationYears: number;
  recommendedSwr: number;
  swrRationale: string;
  survivalProbability: number; // 0 ~ 100
  crashStressProbability: number; // 은퇴 첫해 -30% 하락 스트레스 테스트 생존 확률 (0 ~ 100)
  medianEndingWealth: number;
  p10EndingWealth: number;
  p90EndingWealth: number;
  medianDepletionAge: number | null;
  p10DepletionAge: number | null;
  effectiveMonthlyNationalPension: number;
  yearlyPaths: LifecycleYearPoint[];
  scenarioComparison: ScenarioComparisonItem[];
}

/**
 * 은퇴 후 예상 유지 기간(기대수명 - 은퇴나이)에 따른 적정 안전인출률(SWR) 산출
 */
export function getRecommendedSwrByDuration(retirementDurationYears: number): {
  swr: number;
  rationale: string;
} {
  if (retirementDurationYears <= 25) {
    return {
      swr: 0.042,
      rationale: '은퇴 기간 25년 이하 · 표준 4% 룰 대비 여유 인출(4.2%) 적용',
    };
  }
  if (retirementDurationYears <= 33) {
    return {
      swr: 0.04,
      rationale: '은퇴 기간 약 30년 · 트리니티 스터디 표준 4.0% 안전인출률 적용',
    };
  }
  if (retirementDurationYears <= 42) {
    return {
      swr: 0.036,
      rationale: '은퇴 기간 35~42년 · 장기 고갈 방지를 위해 3.6% 보수적 인출률 적용',
    };
  }
  if (retirementDurationYears <= 50) {
    return {
      swr: 0.033,
      rationale: '은퇴 기간 43~50년 · 조기은퇴(FIRE) 장기 생존용 3.3% 인출률 적용',
    };
  }
  return {
    swr: 0.03,
    rationale: '은퇴 기간 50년 초과 · 초장기 자산 보전용 3.0% 안전인출률 적용',
  };
}

/**
 * 결정적 시드 기반 PRNG (Mulberry32) — 동일 입력 시 UI 깜빡임 없이 일관된 확률 산출
 */
function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleStandardNormal(rng: () => number): number {
  const u1 = Math.max(1e-7, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function getPercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * p)));
  return sorted[idx];
}

export interface CoreMonteCarloInput {
  currentNetWorth: number;
  currentAge: number;
  targetLifespan: number;
  retirementYearOffset: number; // 몇 년 뒤 은퇴하는지 (정수 반올림)
  effectiveMonthlySavings: number;
  baseMonthlyExpense: number;
  housingStatus: PortfolioValues['advanced']['housingStatus'];
  monthlyMortgagePayment: number;
  mortgageRemainingYears: number;
  monthlyChildExpense: number;
  childExpenseRemainingYears: number;
  monthlyPrivatePension: number;
  monthlyNationalPension: number;
  postRetirementMedicalMonthly: number;
  annualRealReturn: number;
  annualVolatility: number;
  trials?: number;
  forceRetirementYearCrash?: number | null; // 예: -0.30 (은퇴 첫해 -30% 하락)
}

interface SingleRunSummary {
  survivalProbability: number;
  medianEndingWealth: number;
  p10EndingWealth: number;
  p90EndingWealth: number;
  medianDepletionAge: number | null;
  p10DepletionAge: number | null;
  yearlyPaths: LifecycleYearPoint[];
}

export function runLifecycleMonteCarloCore(input: CoreMonteCarloInput): SingleRunSummary {
  const trials = input.trials ?? 400;
  const totalYears = Math.max(10, Math.min(75, input.targetLifespan - input.currentAge));
  const retireOffset = Math.max(0, Math.min(totalYears, input.retirementYearOffset));

  // 연도별 모든 트라이얼의 자산 스냅샷 저장
  const wealthMatrix: number[][] = Array.from({ length: totalYears + 1 }, () =>
    new Array<number>(trials).fill(0)
  );

  // 연도별 확정 현금흐름 테이블 (실질 현재가치 기준)
  const cashflows = Array.from({ length: totalYears + 1 }, (_, y) => {
    const age = input.currentAge + y;
    const phase: 'accumulation' | 'retirement' = y < retireOffset ? 'accumulation' : 'retirement';

    const annualMortgage =
      input.housingStatus === 'mortgage' && y < input.mortgageRemainingYears
        ? input.monthlyMortgagePayment * 12
        : 0;
    const annualChildExpense =
      y < input.childExpenseRemainingYears ? input.monthlyChildExpense * 12 : 0;
    const annualMedical = age >= 65 ? input.postRetirementMedicalMonthly * 12 : 0;

    // 자가(무대출) 또는 주담대 완납 이후에는 주거비 여유를 감안하되, 사용자가 입력한 기본 생활비 + 추가 항목으로 투명하게 계산
    const annualExpense =
      input.baseMonthlyExpense * 12 + annualMortgage + annualChildExpense + annualMedical;

    const annualPrivatePension =
      age >= 55 && age < 75 ? input.monthlyPrivatePension * 12 : 0;
    const annualNationalPension = age >= 65 ? input.monthlyNationalPension * 12 : 0;
    const annualPensionTotal = annualPrivatePension + annualNationalPension;

    const netWithdrawal =
      phase === 'retirement' ? Math.max(0, annualExpense - annualPensionTotal) : 0;

    return {
      yearOffset: y,
      age,
      phase,
      annualExpense: Math.round(annualExpense),
      annualMortgage: Math.round(annualMortgage),
      annualChildExpense: Math.round(annualChildExpense),
      annualMedical: Math.round(annualMedical),
      annualNationalPension: Math.round(annualNationalPension),
      annualPrivatePension: Math.round(annualPrivatePension),
      annualPensionTotal: Math.round(annualPensionTotal),
      netWithdrawal: Math.round(netWithdrawal),
    };
  });

  const rng = createSeededRng(20261202);
  const mu = Math.log(1 + input.annualRealReturn);
  const sigma = input.annualVolatility;
  const drift = mu - 0.5 * sigma * sigma;
  const annualSavings = input.effectiveMonthlySavings * 12;

  let survivedCount = 0;

  for (let t = 0; t < trials; t++) {
    let wealth = Math.max(0, input.currentNetWorth);
    wealthMatrix[0][t] = wealth;
    let depleted = false;

    for (let y = 1; y <= totalYears; y++) {
      const cf = cashflows[y];
      const z = sampleStandardNormal(rng);
      let annualReturn = Math.exp(drift + sigma * z) - 1;
      annualReturn = Math.min(0.55, Math.max(-0.45, annualReturn));

      // 은퇴 첫해 -30% 폭락 스트레스 테스트
      if (
        typeof input.forceRetirementYearCrash === 'number' &&
        y === Math.max(1, retireOffset + 1)
      ) {
        annualReturn = input.forceRetirementYearCrash;
      }

      if (cf.phase === 'accumulation') {
        wealth = Math.max(0, wealth * (1 + annualReturn) + annualSavings);
      } else {
        // 인출기: 연초 생활비 인출 후 잔여 자산 운용 (보수적 순서 반영)
        const netFlow = cf.annualPensionTotal - cf.annualExpense; // 음수면 인출, 양수면 흑자
        const nextWealth = (wealth + netFlow * 0.5) * (1 + annualReturn) + netFlow * 0.5;
        if (nextWealth <= 0) {
          wealth = 0;
          depleted = true;
        } else {
          wealth = nextWealth;
        }
      }

      wealthMatrix[y][t] = wealth;
    }

    if (!depleted && wealth > 0) {
      survivedCount++;
    }
  }

  let medianDepletionAge: number | null = null;
  let p10DepletionAge: number | null = null;

  const yearlyPaths: LifecycleYearPoint[] = cashflows.map((cf, y) => {
    const sorted = [...wealthMatrix[y]].sort((a, b) => a - b);
    const p10 = Math.round(getPercentile(sorted, 0.1));
    const p50 = Math.round(getPercentile(sorted, 0.5));
    const p90 = Math.round(getPercentile(sorted, 0.9));

    if (y > retireOffset) {
      if (p10DepletionAge === null && p10 <= 0) {
        p10DepletionAge = cf.age;
      }
      if (medianDepletionAge === null && p50 <= 0) {
        medianDepletionAge = cf.age;
      }
    }

    return {
      ...cf,
      p10Wealth: p10,
      p50Wealth: p50,
      p90Wealth: p90,
    };
  });

  const lastPoint = yearlyPaths[yearlyPaths.length - 1];
  const survivalProbability = +((survivedCount / trials) * 100).toFixed(1);

  return {
    survivalProbability,
    medianEndingWealth: lastPoint?.p50Wealth ?? 0,
    p10EndingWealth: lastPoint?.p10Wealth ?? 0,
    p90EndingWealth: lastPoint?.p90Wealth ?? 0,
    medianDepletionAge,
    p10DepletionAge,
    yearlyPaths,
  };
}

export function getActiveVolatility(portfolio: PortfolioValues): number {
  const scen = portfolio.advanced.returnScenario;
  if (scen !== 'strategy') {
    return RETURN_SCENARIOS[scen].volatility;
  }
  if (portfolio.investmentStrategy === 'custom') {
    const w = portfolio.customAllocation;
    const sum = Math.max(1, w.deposit + w.sp500 + w.nasdaq + w.dividendBond);
    return (
      (w.deposit * STRATEGY_VOLATILITY.deposit +
        w.sp500 * STRATEGY_VOLATILITY.sp500 +
        w.nasdaq * STRATEGY_VOLATILITY.nasdaq100 +
        w.dividendBond * STRATEGY_VOLATILITY.dividend) /
      sum
    );
  }
  return STRATEGY_VOLATILITY[portfolio.investmentStrategy];
}

export function runFullMonteCarloAnalysis(params: {
  portfolio: PortfolioValues;
  inflationRate: number;
  activeRealReturn: number;
  activeSwr: number;
  effectiveMonthlySavings: number;
  yearsToFire: number;
  estimatedMonthlyNationalPension: number;
  simulateYearsForScenario: (realReturn: number, swr: number) => {
    yearsToFire: number;
    targetCorpus: number;
  };
}): MonteCarloSurvivalResult {
  const { portfolio } = params;
  const adv = portfolio.advanced;
  const targetLifespan = Math.min(100, Math.max(adv.currentAge + 15, adv.targetLifespan));
  const retireOffset = Math.min(
    targetLifespan - adv.currentAge,
    Math.max(0, Math.round(params.yearsToFire))
  );
  const retirementAge = +(adv.currentAge + params.yearsToFire).toFixed(1);
  const retirementDurationYears = Math.max(10, Math.round(targetLifespan - retirementAge));
  const { swr: recommendedSwr, rationale: swrRationale } =
    getRecommendedSwrByDuration(retirementDurationYears);

  const effectiveMonthlyNationalPension =
    adv.customNationalPension !== null
      ? Math.max(0, adv.customNationalPension)
      : params.estimatedMonthlyNationalPension;

  const activeVolatility = getActiveVolatility(portfolio);

  const baseInput: CoreMonteCarloInput = {
    currentNetWorth: portfolio.currentNetWorth,
    currentAge: adv.currentAge,
    targetLifespan,
    retirementYearOffset: retireOffset,
    effectiveMonthlySavings: params.effectiveMonthlySavings,
    baseMonthlyExpense: portfolio.monthlyTargetExpense,
    housingStatus: adv.housingStatus,
    monthlyMortgagePayment: adv.monthlyMortgagePayment,
    mortgageRemainingYears: adv.mortgageRemainingYears,
    monthlyChildExpense: adv.monthlyChildExpense,
    childExpenseRemainingYears: adv.childExpenseRemainingYears,
    monthlyPrivatePension: adv.monthlyPrivatePension,
    monthlyNationalPension: effectiveMonthlyNationalPension,
    postRetirementMedicalMonthly: adv.postRetirementMedicalMonthly,
    annualRealReturn: params.activeRealReturn,
    annualVolatility: activeVolatility,
    trials: 400,
    forceRetirementYearCrash: null,
  };

  const mainRun = runLifecycleMonteCarloCore(baseInput);
  const crashRun = runLifecycleMonteCarloCore({
    ...baseInput,
    trials: 300,
    forceRetirementYearCrash: -0.3,
  });

  // 3가지 수익률 시나리오(보수적 3% / 중립적 5% / 낙관적 8%) 동시 비교
  const scenarioIds: Exclude<ReturnScenarioId, 'strategy'>[] = [
    'conservative',
    'moderate',
    'optimistic',
  ];

  const scenarioComparison: ScenarioComparisonItem[] = scenarioIds.map((id) => {
    const meta = RETURN_SCENARIOS[id];
    const sim = params.simulateYearsForScenario(meta.realReturn, params.activeSwr);
    const scenRetireOffset = Math.min(
      targetLifespan - adv.currentAge,
      Math.max(0, Math.round(sim.yearsToFire))
    );
    const scenMain = runLifecycleMonteCarloCore({
      ...baseInput,
      retirementYearOffset: scenRetireOffset,
      annualRealReturn: meta.realReturn,
      annualVolatility: meta.volatility,
      trials: 250,
      forceRetirementYearCrash: null,
    });
    const scenCrash = runLifecycleMonteCarloCore({
      ...baseInput,
      retirementYearOffset: scenRetireOffset,
      annualRealReturn: meta.realReturn,
      annualVolatility: meta.volatility,
      trials: 200,
      forceRetirementYearCrash: -0.3,
    });

    return {
      id,
      label: meta.label,
      shortLabel: meta.shortLabel,
      realReturn: meta.realReturn,
      nominalReturnApprox: +((1 + meta.realReturn) * (1 + params.inflationRate) - 1).toFixed(4),
      yearsToFire: sim.yearsToFire,
      retirementAge: +(adv.currentAge + sim.yearsToFire).toFixed(1),
      targetCorpus: Math.round(sim.targetCorpus),
      survivalProbability: scenMain.survivalProbability,
      crashStressProbability: scenCrash.survivalProbability,
    };
  });

  return {
    trials: 400,
    activeRealReturn: params.activeRealReturn,
    activeVolatility,
    retirementAge,
    targetLifespan,
    retirementDurationYears,
    recommendedSwr,
    swrRationale,
    survivalProbability: mainRun.survivalProbability,
    crashStressProbability: crashRun.survivalProbability,
    medianEndingWealth: mainRun.medianEndingWealth,
    p10EndingWealth: mainRun.p10EndingWealth,
    p90EndingWealth: mainRun.p90EndingWealth,
    medianDepletionAge: mainRun.medianDepletionAge,
    p10DepletionAge: mainRun.p10DepletionAge,
    effectiveMonthlyNationalPension,
    yearlyPaths: mainRun.yearlyPaths,
    scenarioComparison,
  };
}
