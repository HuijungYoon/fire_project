import type { PortfolioValues } from '@/entities/portfolio';
import { APP_CONFIG } from '@/shared/config';
import { computeExpectedNominalReturnFromWeights } from './backtester';

export interface OptimalAccountSplit {
  monthlyPensionSavings: number; // 연금저축 월 배분액 (최대 50만원 = 연 600만원)
  monthlyIrp: number; // IRP 월 배분액 (연금저축 병행 시 추가 25만원 = 합산 연 900만원, 단독 시 최대 75만원)
  monthlyIsa: number; // 중개형 ISA 월 배분액 (최대 166.6만원 = 연 2,000만원)
  monthlyGeneral: number; // 일반 과세계좌 월 배분액 (나머지 금액)
  annualTaxCreditEligible: number; // 연간 세액공제 대상 납입액
  annualTaxCreditRefund: number; // 매년 돌려받는 연말정산 세액공제 환급액
  taxCreditRate: number; // 16.5% 또는 13.2%
}

export interface ForwardProjectionPoint {
  yearOffset: number;
  calendarYear: number;
  age: number;
  principalCumulative: number;
  generalNominal: number; // 일반 과세계좌 단독 운용 시 세후 명목 자산
  generalReal: number; // 일반 과세계좌 단독 운용 시 세후 실질 자산
  taxAdvantagedNominal: number; // 절세계좌(연금저축·IRP·ISA) 활용 시 세후 명목 자산
  taxAdvantagedReal: number; // 절세계좌 활용 시 세후 실질 자산
  bonusNominal: number; // 절세계좌 활용 추가 이득 (명목)
  bonusReal: number; // 절세계좌 활용 추가 이득 (실질)
  cumulativeRefundNominal: number; // 누적 세액공제 환급 원금
}

export interface ForwardProjectionSummary {
  horizonYears: number;
  expectedNominalReturn: number;
  inflationRate: number;
  accountSplit: OptimalAccountSplit;
  totalPrincipal: number;
  generalFinalNominal: number;
  generalFinalReal: number;
  taxAdvantagedFinalNominal: number;
  taxAdvantagedFinalReal: number;
  // 절세계좌 활용 총 추가 이득
  totalBonusNominal: number;
  totalBonusReal: number;
  // 추가 이득 상세 분해 (명목 / 실질)
  taxRefundBenefitNominal: number; // 세액공제 환급금 + 환급금 재투자 복리 이득
  taxRefundBenefitReal: number;
  taxDeferralBenefitNominal: number; // 과세이연 · 비과세 · 저율과세 복리 이득
  taxDeferralBenefitReal: number;
  // 개별 계좌 기여도 추정 (명목 기준)
  pensionSavingsBonusNominal: number;
  irpBonusNominal: number;
  isaBonusNominal: number;
  points: ForwardProjectionPoint[];
}

const PENSION_SAVINGS_ANNUAL_LIMIT = 6_000_000; // 연금저축 세액공제 한도 연 600만원
const TOTAL_PENSION_CREDIT_ANNUAL_LIMIT = 9_000_000; // 연금저축 + IRP 합산 한도 연 900만원
const ISA_ANNUAL_LIMIT = 20_000_000; // ISA 연간 납입 한도 2,000만원
const ISA_TOTAL_PRINCIPAL_CAP = 100_000_000; // ISA 총 납입 원금 한도 1억원

/**
 * 사용자의 월 저축액과 계좌 선택 상태(연금저축, IRP, ISA)에 따른 연간·월간 최적 납입 배분 계산
 */
export function computeOptimalAccountSplit(portfolio: PortfolioValues): OptimalAccountSplit {
  const isCouple = portfolio.householdSize !== '1';
  // 다인가구(부부)는 부부 각각 계좌 개설 가능 효과를 보수적 1.5배까지 허용 가능하나, 개인 기준 직관성을 위해 1인 표준 한도 기준으로 명확히 산출
  const annualSavings = portfolio.monthlySavings * 12;
  const { usePensionSavings, useIrp, useIsaTaxFree, isLowIncomeTaxBracket } = portfolio.advanced;

  const taxCreditRate = isLowIncomeTaxBracket ? 0.165 : 0.132;
  const householdCapMultiplier = isCouple ? 1 : 1; // 명확한 세법 한도(연 600/900/2,000만) 기준 안내

  let remainingAnnual = annualSavings;

  // 1순위: 연금저축 (중도인출 유연성 및 ETF 투자 편의성 우수, 최대 600만원)
  const annualPensionSavings = usePensionSavings
    ? Math.min(remainingAnnual, PENSION_SAVINGS_ANNUAL_LIMIT * householdCapMultiplier)
    : 0;
  remainingAnnual -= annualPensionSavings;

  // 2순위: IRP (연금저축 합산 900만원까지 세액공제; 연금저축 미사용 시 단독 900만원까지 가능)
  const irpMaxCreditRoom = useIrp
    ? TOTAL_PENSION_CREDIT_ANNUAL_LIMIT * householdCapMultiplier - annualPensionSavings
    : 0;
  const annualIrp = Math.min(remainingAnnual, Math.max(0, irpMaxCreditRoom));
  remainingAnnual -= annualIrp;

  // 3순위: 중개형 ISA (연 2,000만원 비과세·9.9% 분리과세 바구니)
  const annualIsa = useIsaTaxFree
    ? Math.min(remainingAnnual, ISA_ANNUAL_LIMIT * householdCapMultiplier)
    : 0;
  remainingAnnual -= annualIsa;

  // 4순위: 한도 초과분 일반 과세계좌
  const annualGeneral = Math.max(0, remainingAnnual);

  const annualTaxCreditEligible = annualPensionSavings + annualIrp;
  const annualTaxCreditRefund = Math.round(annualTaxCreditEligible * taxCreditRate);

  return {
    monthlyPensionSavings: Math.round(annualPensionSavings / 12),
    monthlyIrp: Math.round(annualIrp / 12),
    monthlyIsa: Math.round(annualIsa / 12),
    monthlyGeneral: Math.round(annualGeneral / 12),
    annualTaxCreditEligible,
    annualTaxCreditRefund,
    taxCreditRate,
  };
}

/**
 * 단일 시나리오(선택된 계좌 활성 조합)에 대해 연차별 세후 명목/실질 자산을 시뮬레이션하는 내부 헬퍼
 */
function simulateScenarioBalances(params: {
  initialNetWorth: number;
  monthlySavings: number;
  horizonYears: number;
  grossAnnualReturn: number;
  inflationRate: number;
  isDepositStrategy: boolean;
  usePensionSavings: boolean;
  useIrp: boolean;
  useIsa: boolean;
  isLowIncome: boolean;
  reinvestRefund: boolean;
}) {
  const {
    initialNetWorth,
    monthlySavings,
    horizonYears,
    grossAnnualReturn,
    inflationRate,
    isDepositStrategy,
    usePensionSavings,
    useIrp,
    useIsa,
    isLowIncome,
    reinvestRefund,
  } = params;

  const annualSavings = monthlySavings * 12;
  const creditRate = isLowIncome ? 0.165 : 0.132;

  let rem = annualSavings;
  const annPs = usePensionSavings ? Math.min(rem, PENSION_SAVINGS_ANNUAL_LIMIT) : 0;
  rem -= annPs;
  const annIrp = useIrp
    ? Math.min(rem, Math.max(0, TOTAL_PENSION_CREDIT_ANNUAL_LIMIT - annPs))
    : 0;
  rem -= annIrp;
  const annIsa = useIsa ? Math.min(rem, ISA_ANNUAL_LIMIT) : 0;
  rem -= annIsa;
  const annGen = Math.max(0, rem);

  const annualRefund = (annPs + annIrp) * creditRate;

  // 일반계좌 유효 세율 (예금 이자소득세 15.4%, 주식/혼합 배당·매매차익 연평균 유효 세금 드래그 약 14.5%)
  const generalAnnualTaxDrag = isDepositStrategy ? 0.154 : 0.145;
  const rGeneralAfterTax = grossAnnualReturn * (1 - generalAnnualTaxDrag);

  // 연금계좌(연금저축/IRP): 운용 중 과세이연(세금 0%) 복리 후 만 55세 이후 연금수령 저율과세(평균 4.4%) 차감 실효치
  const rPensionGross = grossAnnualReturn;
  const pensionExitTaxOnGain = 0.044;

  // ISA 계좌: 운용 중 과세이연 + 비과세(200만/400만) 후 초과분 9.9% 분리과세
  const isaTaxFreeAllowance = isLowIncome ? 4_000_000 : 2_000_000;
  const isaExcessTaxRate = 0.099;

  // 초기 목돈 중 연 2,000만원 한도 내에서 여유가 있으면 ISA로 순차 이동 가능
  const initialIsaShift = useIsa ? Math.min(initialNetWorth, Math.max(0, ISA_ANNUAL_LIMIT - annIsa)) : 0;
  let genBalance = initialNetWorth - initialIsaShift;
  let isaBalance = initialIsaShift;
  let isaPrincipal = initialIsaShift;
  let pensionBalance = 0;
  let pensionPrincipal = 0;
  let refundCashBucket = 0; // 환급금 미재투자 시 별도 적립액
  let cumulativeRefund = 0;

  const yearlyResults: {
    yearOffset: number;
    nominalAfterTax: number;
    realAfterTax: number;
    principal: number;
    cumulativeRefund: number;
  }[] = [];

  for (let y = 1; y <= horizonYears; y++) {
    // 올해 기존 목돈에서도 ISA 한도(연 2,000만, 누적 1억) 여유만큼 추가 이전
    if (useIsa && y > 1 && isaPrincipal < ISA_TOTAL_PRINCIPAL_CAP && genBalance > 0) {
      const roomThisYear = Math.max(
        0,
        Math.min(ISA_ANNUAL_LIMIT - annIsa, ISA_TOTAL_PRINCIPAL_CAP - isaPrincipal, genBalance)
      );
      genBalance -= roomThisYear;
      isaBalance += roomThisYear;
      isaPrincipal += roomThisYear;
    }

    const thisYearIsaContrib =
      useIsa && isaPrincipal < ISA_TOTAL_PRINCIPAL_CAP
        ? Math.min(annIsa, ISA_TOTAL_PRINCIPAL_CAP - isaPrincipal)
        : 0;
    const overflowToGen = annIsa - thisYearIsaContrib;

    const thisYearPensionContrib = annPs + annIrp;
    const thisYearGenContrib =
      annGen + overflowToGen + (reinvestRefund ? annualRefund : 0);

    // 1) 연금저축 + IRP: 세전 수익률 그대로 과세이연 복리 성장
    pensionBalance =
      pensionBalance * (1 + rPensionGross) +
      thisYearPensionContrib * (1 + rPensionGross * 0.5);
    pensionPrincipal += thisYearPensionContrib;

    // 2) ISA: 세전 수익률 그대로 과세이연 복리 성장
    isaBalance =
      isaBalance * (1 + grossAnnualReturn) +
      thisYearIsaContrib * (1 + grossAnnualReturn * 0.5);
    isaPrincipal += thisYearIsaContrib;

    // 3) 일반계좌: 세후 수익률로 성장
    genBalance =
      genBalance * (1 + rGeneralAfterTax) +
      thisYearGenContrib * (1 + rGeneralAfterTax * 0.5);

    if (!reinvestRefund) {
      refundCashBucket += annualRefund;
    }
    cumulativeRefund += annualRefund;

    // 연말 기준 인출/만기 가정 세후 순가치 평가
    const pensionGain = Math.max(0, pensionBalance - pensionPrincipal);
    const pensionNet = pensionBalance - pensionGain * pensionExitTaxOnGain;

    const isaGain = Math.max(0, isaBalance - isaPrincipal);
    // 3년 주기 풍차돌리기 시 비과세 한도 누적 효과 반영
    const cycles = Math.max(1, Math.floor(y / 3));
    const totalTaxFreeCap = isaTaxFreeAllowance * cycles;
    const taxableIsaGain = Math.max(0, isaGain - totalTaxFreeCap);
    const isaNet = isaBalance - taxableIsaGain * isaExcessTaxRate;

    const totalNominal = genBalance + isaNet + pensionNet + refundCashBucket;
    const inflationDiscount = Math.pow(1 + inflationRate, y);
    const totalReal = totalNominal / inflationDiscount;

    yearlyResults.push({
      yearOffset: y,
      nominalAfterTax: Math.round(totalNominal),
      realAfterTax: Math.round(totalReal),
      principal: Math.round(initialNetWorth + annualSavings * y),
      cumulativeRefund: Math.round(cumulativeRefund),
    });
  }

  return yearlyResults;
}

/**
 * 앞으로 현재 자금 + 매월 저축액을 투자할 때의 미래 예상 자산 및
 * 연금저축 · IRP · ISA 절세계좌 활용에 따른 추가 이득을 정밀 산출합니다.
 */
export function runForwardWealthProjection(
  portfolio: PortfolioValues,
  inflationRate: number
): ForwardProjectionSummary {
  const horizonYears = Math.min(35, Math.max(1, portfolio.projectionHorizonYears));
  const expectedNominalReturn = computeExpectedNominalReturnFromWeights(
    portfolio.investmentStrategy,
    portfolio.customAllocation
  );
  const isDepositStrategy = portfolio.investmentStrategy === 'deposit';
  const accountSplit = computeOptimalAccountSplit(portfolio);

  const baseParams = {
    initialNetWorth: portfolio.currentNetWorth,
    monthlySavings: portfolio.monthlySavings,
    horizonYears,
    grossAnnualReturn: expectedNominalReturn,
    inflationRate,
    isDepositStrategy,
    isLowIncome: portfolio.advanced.isLowIncomeTaxBracket,
    reinvestRefund: portfolio.advanced.reinvestTaxCredit,
  };

  // 1) 일반 과세계좌 100% 기준선
  const generalSeries = simulateScenarioBalances({
    ...baseParams,
    usePensionSavings: false,
    useIrp: false,
    useIsa: false,
  });

  // 2) 현재 사용자가 켠 절세계좌 조합
  const activeSeries = simulateScenarioBalances({
    ...baseParams,
    usePensionSavings: portfolio.advanced.usePensionSavings,
    useIrp: portfolio.advanced.useIrp,
    useIsa: portfolio.advanced.useIsaTaxFree,
  });

  // 3) 세액공제 환급이 0원일 때(순수 과세이연·비과세 효과만 분리 측정용)
  const deferralOnlySeries = simulateScenarioBalances({
    ...baseParams,
    usePensionSavings: portfolio.advanced.usePensionSavings,
    useIrp: portfolio.advanced.useIrp,
    useIsa: portfolio.advanced.useIsaTaxFree,
    reinvestRefund: false,
  });

  // 4) 개별 계좌 단독 기여도 산출 (사용자가 스위치별 효과를 직관적으로 볼 수 있도록)
  const psOnly = simulateScenarioBalances({
    ...baseParams,
    usePensionSavings: true,
    useIrp: false,
    useIsa: false,
  });
  const psPlusIrp = simulateScenarioBalances({
    ...baseParams,
    usePensionSavings: true,
    useIrp: true,
    useIsa: false,
  });
  const isaOnly = simulateScenarioBalances({
    ...baseParams,
    usePensionSavings: false,
    useIrp: false,
    useIsa: true,
  });

  const points: ForwardProjectionPoint[] = activeSeries.map((act, idx) => {
    const gen = generalSeries[idx];
    return {
      yearOffset: act.yearOffset,
      calendarYear: APP_CONFIG.simulationBaseYear + act.yearOffset,
      age: portfolio.advanced.currentAge + act.yearOffset,
      principalCumulative: act.principal,
      generalNominal: gen.nominalAfterTax,
      generalReal: gen.realAfterTax,
      taxAdvantagedNominal: act.nominalAfterTax,
      taxAdvantagedReal: act.realAfterTax,
      bonusNominal: act.nominalAfterTax - gen.nominalAfterTax,
      bonusReal: act.realAfterTax - gen.realAfterTax,
      cumulativeRefundNominal: act.cumulativeRefund,
    };
  });

  const lastIdx = points.length - 1;
  const lastPoint = points[lastIdx];
  const lastGen = generalSeries[lastIdx];
  const lastDeferralRaw = deferralOnlySeries[lastIdx];

  // 순수 과세이연·비과세 이득 = (환급금 미재투자 시 총액 - 현금환급원금) - 일반계좌 총액
  const pureDeferralNom = Math.max(
    0,
    lastDeferralRaw.nominalAfterTax - lastDeferralRaw.cumulativeRefund - lastGen.nominalAfterTax
  );
  const inflationEndFactor = Math.pow(1 + inflationRate, horizonYears);
  const pureDeferralReal = Math.round(pureDeferralNom / inflationEndFactor);

  const totalBonusNominal = Math.max(0, lastPoint.bonusNominal);
  const totalBonusReal = Math.max(0, lastPoint.bonusReal);

  const taxRefundBenefitNominal = Math.max(0, totalBonusNominal - pureDeferralNom);
  const taxRefundBenefitReal = Math.max(0, totalBonusReal - pureDeferralReal);

  const pensionSavingsBonusNominal = Math.max(
    0,
    psOnly[lastIdx].nominalAfterTax - lastGen.nominalAfterTax
  );
  const irpBonusNominal = Math.max(
    0,
    psPlusIrp[lastIdx].nominalAfterTax - psOnly[lastIdx].nominalAfterTax
  );
  const isaBonusNominal = Math.max(
    0,
    isaOnly[lastIdx].nominalAfterTax - lastGen.nominalAfterTax
  );

  return {
    horizonYears,
    expectedNominalReturn,
    inflationRate,
    accountSplit,
    totalPrincipal: lastPoint.principalCumulative,
    generalFinalNominal: lastPoint.generalNominal,
    generalFinalReal: lastPoint.generalReal,
    taxAdvantagedFinalNominal: lastPoint.taxAdvantagedNominal,
    taxAdvantagedFinalReal: lastPoint.taxAdvantagedReal,
    totalBonusNominal,
    totalBonusReal,
    taxRefundBenefitNominal,
    taxRefundBenefitReal,
    taxDeferralBenefitNominal: pureDeferralNom,
    taxDeferralBenefitReal: pureDeferralReal,
    pensionSavingsBonusNominal,
    irpBonusNominal,
    isaBonusNominal,
    points,
  };
}
