import type { PortfolioValues } from '@/entities/portfolio';
import {
  FALLBACK_MACRO_PRESETS,
  getHouseholdMultipliers,
  type MacroPresetsApiResponse,
  type RegionProfile,
} from '@/entities/region';
import { APP_CONFIG } from '@/shared/config';
import { formatTargetYearMonth } from '@/shared/lib';
import { STRATEGY_PRESETS } from '../model/historical-returns';
import {
  computeExpectedNominalReturnFromWeights,
  runHistoricalBacktest,
} from './backtester';
import { runForwardWealthProjection } from './forward-projector';
import {
  getRecommendedSwrByDuration,
  RETURN_SCENARIOS,
  runFullMonteCarloAnalysis,
} from './monte-carlo';
import { analyzeWealthRank, buildActionableWealthTips } from './wealth-percentile';
import type {
  AutoMacroIndicators,
  FireSimulationResult,
  GeoArbitrageSummary,
  RegionSimulationSnapshot,
  YearlyProjectionRow,
} from '../model/types';

const MAX_SIMULATION_MONTHS = 600; // 최대 50년
const NPS_INCOME_CAP = 6_170_000; // 국민연금 기준소득월액 상한액

/**
 * 선택 지역의 CPI 지수·투자 전략·가구원수·연령·추정 소득과 서버 거시지표를 기반으로
 * 장기 인플레이션율, 안전인출률(SWR), 실질수익률, 국민연금 수령액을 자동 산출합니다.
 */
export function deriveAutoMacroIndicators(
  portfolio: PortfolioValues,
  region: RegionProfile,
  macro: MacroPresetsApiResponse = FALLBACK_MACRO_PRESETS
): AutoMacroIndicators {
  const regionalCpiDelta = (region.cpiIndex - 84.2) * 0.00025;
  const householdCpiBonus =
    portfolio.householdSize === '3'
      ? 0.0005
      : portfolio.householdSize === '4' || portfolio.householdSize === '4+'
        ? 0.001
        : 0;
  const rawInflation = macro.benchmarkCpi + regionalCpiDelta + householdCpiBonus;
  const inflationRate = +Math.min(0.036, Math.max(0.018, rawInflation)).toFixed(3);

  const age = portfolio.advanced.currentAge;
  const targetLifespan = Math.min(100, Math.max(age + 15, portfolio.advanced.targetLifespan));
  // 은퇴 시점을 대략 10년 뒤로 1차 추정한 뒤 기대수명 기반 적정 안전인출률(SWR) 산출
  const approxRetireDuration = Math.max(15, targetLifespan - Math.min(65, age + 10));
  const { swr: activeSwr, rationale: swrRationale } =
    getRecommendedSwrByDuration(approxRetireDuration);

  const strategyNominalReturn = computeExpectedNominalReturnFromWeights(
    portfolio.investmentStrategy,
    portfolio.customAllocation
  );

  // 예·적금 100%는 이자 비과세 효과가 제한적이므로 절세 알파 차등 적용
  const taxAlpha = portfolio.advanced.useIsaTaxFree
    ? portfolio.investmentStrategy === 'deposit'
      ? 0.0015
      : macro.isaAnnualAlpha
    : 0;

  let expectedNominalReturn: number;
  let effectiveAnnualRealReturn: number;

  if (portfolio.advanced.returnScenario !== 'strategy') {
    const scen = RETURN_SCENARIOS[portfolio.advanced.returnScenario];
    effectiveAnnualRealReturn = scen.realReturn;
    expectedNominalReturn = +((1 + scen.realReturn) * (1 + inflationRate) - 1).toFixed(4);
  } else {
    expectedNominalReturn = strategyNominalReturn;
    effectiveAnnualRealReturn =
      (1 + expectedNominalReturn + taxAlpha) / (1 + inflationRate) - 1;
  }

  const depositNetNominal =
    STRATEGY_PRESETS.deposit.expectedNominalReturn *
    (portfolio.advanced.useIsaTaxFree ? 0.96 : 0.846);
  const depositAnnualRealReturn = (1 + depositNetNominal) / (1 + inflationRate) - 1;

  const isMultiAdult = portfolio.householdSize !== '1';
  const incomeCap = isMultiAdult ? NPS_INCOME_CAP * 1.5 : NPS_INCOME_CAP;
  const impliedMonthlyIncome = Math.min(
    incomeCap,
    Math.max(1_800_000, portfolio.monthlyTargetExpense + portfolio.monthlySavings)
  );
  const coupleBonusFactor = isMultiAdult ? 1.25 : 1;
  const autoNationalPension = portfolio.advanced.useNationalPension
    ? Math.round((impliedMonthlyIncome * 0.165 * coupleBonusFactor) / 10_000) * 10_000
    : 0;
  const estimatedMonthlyNationalPension =
    portfolio.advanced.customNationalPension !== null
      ? Math.max(0, portfolio.advanced.customNationalPension)
      : autoNationalPension;

  return {
    inflationRate,
    expectedNominalReturn,
    effectiveAnnualRealReturn,
    depositAnnualRealReturn,
    activeSwr,
    swrRationale,
    estimatedMonthlyNationalPension,
  };
}

/**
 * 목표 은퇴자산까지 소요되는 정확한 개월 수 (선형 보간 포함)
 */
export function simulateMonthsToTarget(
  initialNetWorth: number,
  targetCorpus: number,
  effectiveMonthlySavings: number,
  monthlyRealReturn: number
): number {
  if (initialNetWorth >= targetCorpus) {
    return 0;
  }

  let wealth = initialNetWorth;
  for (let m = 0; m < MAX_SIMULATION_MONTHS; m++) {
    const nextWealth = wealth * (1 + monthlyRealReturn) + effectiveMonthlySavings;
    if (nextWealth >= targetCorpus) {
      const delta = nextWealth - wealth;
      const fraction = delta > 0 ? (targetCorpus - wealth) / delta : 0;
      return m + Math.min(1, Math.max(0, fraction));
    }
    wealth = nextWealth;
  }

  return MAX_SIMULATION_MONTHS;
}

/**
 * 연도별 자산 성장 시계열 생성
 */
export function buildYearlyProjections(
  portfolio: PortfolioValues,
  targetCorpus: number,
  effectiveMonthlySavings: number,
  monthlyRealReturn: number,
  depositMonthlyRealReturn: number,
  monthsToFire: number
): YearlyProjectionRow[] {
  const horizonYears = Math.min(35, Math.max(12, Math.ceil(monthsToFire / 12) + 5));
  const rows: YearlyProjectionRow[] = [];
  let currentWealth = portfolio.currentNetWorth;
  let depositWealth = portfolio.currentNetWorth;

  for (let y = 1; y <= horizonYears; y++) {
    const startNetWorth = currentWealth;
    let yearContribution = 0;
    let yearReturn = 0;

    for (let m = 0; m < 12; m++) {
      const invGain = currentWealth * monthlyRealReturn;
      const depGain = depositWealth * depositMonthlyRealReturn;
      yearReturn += invGain;
      yearContribution += effectiveMonthlySavings;
      currentWealth = currentWealth + invGain + effectiveMonthlySavings;
      depositWealth = depositWealth + depGain + portfolio.monthlySavings;
    }

    const progressPercent = Math.min(100, (currentWealth / Math.max(1, targetCorpus)) * 100);
    rows.push({
      yearOffset: y,
      calendarYear: APP_CONFIG.simulationBaseYear + y,
      age: portfolio.advanced.currentAge + y,
      startNetWorth: Math.round(startNetWorth),
      annualContribution: Math.round(yearContribution),
      investmentReturn: Math.round(yearReturn),
      endNetWorth: Math.round(currentWealth),
      depositOnlyNetWorth: Math.round(depositWealth),
      targetCorpus: Math.round(targetCorpus),
      progressPercent: +progressPercent.toFixed(1),
      isFireAchieved: currentWealth >= targetCorpus,
    });
  }

  return rows;
}

/**
 * 전체 시뮬레이션 및 17개 시·도 Geo-Arbitrage 결과 계산 (순수 함수)
 */
export function calculateFireSimulation(
  portfolio: PortfolioValues,
  regions: RegionProfile[],
  macro: MacroPresetsApiResponse = FALLBACK_MACRO_PRESETS
): FireSimulationResult {
  const selectedRegion =
    regions.find((r) => r.id === portfolio.selectedRegionId) ??
    regions.find((r) => r.id === 'gangwon') ??
    regions[0];

  const seoulRegion = regions.find((r) => r.id === 'seoul') ?? selectedRegion;
  const gangwonRegion = regions.find((r) => r.id === 'gangwon') ?? selectedRegion;

  const autoMacro = deriveAutoMacroIndicators(portfolio, selectedRegion, macro);
  const { activeSwr, effectiveAnnualRealReturn, depositAnnualRealReturn } = autoMacro;
  const monthlyRealReturn = Math.pow(1 + effectiveAnnualRealReturn, 1 / 12) - 1;
  const depositMonthlyRealReturn = Math.pow(1 + depositAnnualRealReturn, 1 / 12) - 1;

  const taxCreditRate = portfolio.advanced.isLowIncomeTaxBracket ? 0.165 : macro.pensionTaxCreditRate;
  const activePensionCap =
    (portfolio.advanced.usePensionSavings ? 6_000_000 : 0) +
    (portfolio.advanced.useIrp
      ? portfolio.advanced.usePensionSavings
        ? 3_000_000
        : 9_000_000
      : 0);
  const eligiblePensionContribution = Math.min(portfolio.monthlySavings * 12, activePensionCap);

  const monthlyTaxCreditBonus =
    eligiblePensionContribution > 0 && portfolio.advanced.reinvestTaxCredit
      ? (eligiblePensionContribution * taxCreditRate) / 12
      : 0;
  const effectiveMonthlySavings = portfolio.monthlySavings + monthlyTaxCreditBonus;

  const selectedMults = getHouseholdMultipliers(selectedRegion, portfolio.householdSize);
  const householdMultiplier = selectedMults.living;
  const householdLabel = selectedMults.label;

  const regionBaselineLivingCost =
    Math.round((selectedRegion.monthlyLivingCost1P * selectedMults.living) / 10_000) * 10_000;
  const regionBaselineHousingCost =
    Math.round((selectedRegion.monthlyHousingCost1P * selectedMults.housing) / 10_000) * 10_000;

  const targetFireCorpus = (portfolio.monthlyTargetExpense * 12) / activeSwr;

  const progressPercent = Math.min(
    100,
    +((portfolio.currentNetWorth / Math.max(1, targetFireCorpus)) * 100).toFixed(1)
  );

  const totalImpliedIncome = portfolio.monthlyTargetExpense + portfolio.monthlySavings;
  const savingsRatePercent =
    totalImpliedIncome > 0
      ? +((portfolio.monthlySavings / totalImpliedIncome) * 100).toFixed(1)
      : 0;

  const expenseDiffFromRegion = portfolio.monthlyTargetExpense - regionBaselineLivingCost;

  const monthsToFire = simulateMonthsToTarget(
    portfolio.currentNetWorth,
    targetFireCorpus,
    effectiveMonthlySavings,
    monthlyRealReturn
  );

  const yearsToFire = +(monthsToFire / 12).toFixed(1);
  const targetDateLabel = formatTargetYearMonth(
    monthsToFire,
    APP_CONFIG.simulationBaseYear,
    APP_CONFIG.simulationBaseMonth
  );
  const retirementAge = +(portfolio.advanced.currentAge + yearsToFire).toFixed(1);

  const lifestyleRatio =
    regionBaselineLivingCost > 0
      ? portfolio.monthlyTargetExpense / regionBaselineLivingCost
      : 1;

  const seoulMults = getHouseholdMultipliers(seoulRegion, portfolio.householdSize);
  const seoulBaselineLiving = seoulRegion.monthlyLivingCost1P * seoulMults.living;
  const seoulEquivalentMonthlyExpense = seoulBaselineLiving * lifestyleRatio;
  const seoulTargetCorpus = (seoulEquivalentMonthlyExpense * 12) / activeSwr;

  const seoulHousingScaled = seoulRegion.monthlyHousingCost1P * seoulMults.housing;
  const housingCashflowDragCorpus =
    ((seoulEquivalentMonthlyExpense - (seoulHousingScaled - regionBaselineHousingCost) * 0.39) *
      12) /
    activeSwr;

  const seoulMonthsToFire = simulateMonthsToTarget(
    portfolio.currentNetWorth,
    Math.max(targetFireCorpus, housingCashflowDragCorpus),
    effectiveMonthlySavings,
    monthlyRealReturn
  );
  const seoulYearsToFire = +(seoulMonthsToFire / 12).toFixed(1);

  // 17개 전 지역 랭킹 스냅샷 산출 (가구원수별 배수 & 지역별 자동 인플레이션 반영)
  const regionalRanking: RegionSimulationSnapshot[] = regions
    .map((region) => {
      const regMacro = deriveAutoMacroIndicators(portfolio, region, macro);
      const regMonthlyReal = Math.pow(1 + regMacro.effectiveAnnualRealReturn, 1 / 12) - 1;
      const mults = getHouseholdMultipliers(region, portfolio.householdSize);
      const scaledLiving =
        Math.round((region.monthlyLivingCost1P * mults.living) / 10_000) * 10_000;
      const scaledHousing =
        Math.round((region.monthlyHousingCost1P * mults.housing) / 10_000) * 10_000;
      const estMonthlyExpense = scaledLiving * lifestyleRatio;
      const regCorpus = (estMonthlyExpense * 12) / regMacro.activeSwr;
      const regMonths = simulateMonthsToTarget(
        portfolio.currentNetWorth,
        regCorpus,
        effectiveMonthlySavings,
        regMonthlyReal
      );
      const regYears = +(regMonths / 12).toFixed(1);

      const seoulDragForReg =
        ((seoulEquivalentMonthlyExpense - (seoulHousingScaled - scaledHousing) * 0.39) * 12) /
        regMacro.activeSwr;
      const seoulMonthsForReg = simulateMonthsToTarget(
        portfolio.currentNetWorth,
        Math.max(regCorpus, seoulDragForReg),
        effectiveMonthlySavings,
        regMonthlyReal
      );

      return {
        region,
        autoInflationRate: regMacro.inflationRate,
        scaledBaselineLivingCost: scaledLiving,
        scaledHousingCost: scaledHousing,
        estimatedMonthlyExpense: Math.round(estMonthlyExpense),
        targetCorpus: Math.round(regCorpus),
        yearsToFire: regYears,
        savedCorpusVsSeoul: Math.round(seoulTargetCorpus - regCorpus),
        shortenedYearsVsSeoul: +((seoulMonthsForReg - regMonths) / 12).toFixed(1),
      };
    })
    .sort((a, b) => a.yearsToFire - b.yearsToFire);

  let arbitrage: GeoArbitrageSummary;
  if (selectedRegion.id === 'seoul') {
    const gangwonSnap =
      regionalRanking.find((r) => r.region.id === 'gangwon') ?? regionalRanking[0];
    arbitrage = {
      benchmarkRegionId: 'seoul',
      benchmarkRegionName: seoulRegion.name,
      targetRegionId: gangwonRegion.id,
      targetRegionName: gangwonRegion.name,
      isSeoulSelected: true,
      savedCorpus: Math.max(0, Math.round(targetFireCorpus - gangwonSnap.targetCorpus)),
      shortenedYears: Math.max(0, +(yearsToFire - gangwonSnap.yearsToFire).toFixed(1)),
      benchmarkYearsToFire: yearsToFire,
      benchmarkTargetCorpus: Math.round(targetFireCorpus),
    };
  } else {
    arbitrage = {
      benchmarkRegionId: 'seoul',
      benchmarkRegionName: seoulRegion.name,
      targetRegionId: selectedRegion.id,
      targetRegionName: selectedRegion.name,
      isSeoulSelected: false,
      savedCorpus: Math.round(seoulTargetCorpus - targetFireCorpus),
      shortenedYears: +(seoulYearsToFire - yearsToFire).toFixed(1),
      benchmarkYearsToFire: seoulYearsToFire,
      benchmarkTargetCorpus: Math.round(seoulTargetCorpus),
    };
  }

  const yearlyProjections = buildYearlyProjections(
    portfolio,
    targetFireCorpus,
    effectiveMonthlySavings,
    monthlyRealReturn,
    depositMonthlyRealReturn,
    monthsToFire
  );

  const backtest = runHistoricalBacktest({
    initialNetWorth: portfolio.currentNetWorth,
    monthlySavings: portfolio.monthlySavings,
    horizonYears: portfolio.backtestHorizon,
    strategyId: portfolio.investmentStrategy,
    customWeights: portfolio.customAllocation,
    targetFireCorpus: Math.round(targetFireCorpus),
    useIsaOrPensionTaxShield:
      portfolio.advanced.useIsaTaxFree ||
      portfolio.advanced.usePensionSavings ||
      portfolio.advanced.useIrp,
  });

  const forwardProjection = runForwardWealthProjection(portfolio, autoMacro.inflationRate);

  const monteCarlo = runFullMonteCarloAnalysis({
    portfolio,
    inflationRate: autoMacro.inflationRate,
    activeRealReturn: effectiveAnnualRealReturn,
    activeSwr,
    effectiveMonthlySavings,
    yearsToFire,
    estimatedMonthlyNationalPension: autoMacro.estimatedMonthlyNationalPension,
    simulateYearsForScenario: (realRet, swr) => {
      const mRet = Math.pow(1 + realRet, 1 / 12) - 1;
      const corp = (portfolio.monthlyTargetExpense * 12) / swr;
      const months = simulateMonthsToTarget(
        portfolio.currentNetWorth,
        corp,
        effectiveMonthlySavings,
        mRet
      );
      return {
        yearsToFire: +(months / 12).toFixed(1),
        targetCorpus: corp,
      };
    },
  });

  // 10년 고정 기준 절세계좌 풀가동 보너스 산출 (액션 플랜 코칭용)
  const tenYrFullTaxProjection = runForwardWealthProjection(
    {
      ...portfolio,
      projectionHorizonYears: 10,
      advanced: {
        ...portfolio.advanced,
        usePensionSavings: true,
        useIrp: true,
        useIsaTaxFree: true,
        reinvestTaxCredit: true,
      },
    },
    autoMacro.inflationRate
  );
  const tenYrCurrentProjection =
    portfolio.projectionHorizonYears === 10
      ? forwardProjection
      : runForwardWealthProjection(
          { ...portfolio, projectionHorizonYears: 10 },
          autoMacro.inflationRate
        );

  const wealthRank = analyzeWealthRank(portfolio, tenYrCurrentProjection);
  const wealthTips = buildActionableWealthTips({
    portfolio,
    forward10YrTaxBonusNominal: tenYrCurrentProjection.totalBonusNominal,
    fullTaxShelter10YrBonusNominal: tenYrFullTaxProjection.totalBonusNominal,
    expectedNominalReturn: autoMacro.expectedNominalReturn,
    savedCorpusByArbitrage: arbitrage.savedCorpus,
  });

  return {
    selectedRegion,
    autoMacro,
    householdLabel,
    householdMultiplier,
    regionBaselineLivingCost,
    regionBaselineHousingCost,
    targetFireCorpus: Math.round(targetFireCorpus),
    progressPercent,
    savingsRatePercent,
    expenseDiffFromRegion,
    effectiveAnnualRealReturn,
    effectiveMonthlySavings: Math.round(effectiveMonthlySavings),
    monthsToFire,
    yearsToFire,
    targetDateLabel,
    retirementAge,
    arbitrage,
    backtest,
    forwardProjection,
    monteCarlo,
    wealthRank,
    wealthTips,
    yearlyProjections,
    regionalRanking,
  };
}
