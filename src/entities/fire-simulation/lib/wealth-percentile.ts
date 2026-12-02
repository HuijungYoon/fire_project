import type { PortfolioValues } from '@/entities/portfolio';
import type { ForwardProjectionSummary } from './forward-projector';

export type SpoonTierId = 'diamond' | 'platinum' | 'gold' | 'silver' | 'bronze' | 'seed';

export interface SpoonTierInfo {
  id: SpoonTierId;
  name: string; // 예: "다이아수저", "금수저", "은수저"
  badgeBg: string;
  badgeText: string;
  accentColor: string;
  description: string;
}

export interface WealthRankAnalysis {
  ageGroupLabel: string; // 예: "30대", "40대"
  overallTopPercent: number; // 대한민국 전체 가구 상위 % (예: 36.8)
  peerTopPercent: number; // 동일 연령대 가구 상위 % (예: 22.8)
  savingsTopPercent: number; // 월 저축액 상위 % (예: 12.4)
  peerMedianNetWorth: number; // 동일 연령대 중위 순자산
  currentTier: SpoonTierInfo;
  nextTier: {
    tier: SpoonTierInfo;
    requiredNetWorth: number;
    shortfall: number;
  } | null;
  projected10YrPeerTopPercent: number;
  projected10YrTier: SpoonTierInfo;
}

export interface ActionableWealthTip {
  id: 'tax_shelter' | 'expense_diet' | 'strategy_upgrade' | 'region_cost';
  title: string;
  detail: string;
  gainAmount10Yr: number; // 10년 뒤 추가 자산 증식(또는 자금 절감) 효과
  shortenedYears?: number;
  isAlreadyApplied?: boolean;
  actionType: 'enable_tax_accounts' | 'shift_10pct_expense' | 'switch_balanced' | 'switch_sp500' | 'open_projection' | 'open_arbitrage';
  actionLabel: string;
}

export const SPOON_TIERS: Record<SpoonTierId, SpoonTierInfo> = {
  diamond: {
    id: 'diamond',
    name: '다이아수저',
    badgeBg: '#EFF6FF',
    badgeText: '#1D4ED8',
    accentColor: '#2563EB',
    description: '대한민국 최상위 1% 이내 초고액 자산 그룹',
  },
  platinum: {
    id: 'platinum',
    name: '플래티넘수저',
    badgeBg: '#ECFEFF',
    badgeText: '#0E7490',
    accentColor: '#0891B2',
    description: '자산 소득만으로도 여유로운 상위 4% 자산 계층',
  },
  gold: {
    id: 'gold',
    name: '금수저',
    badgeBg: '#FEF3C7',
    badgeText: '#B45309',
    accentColor: '#D97706',
    description: '또래 상위 10% 이내의 탄탄한 상위 자산 계층',
  },
  silver: {
    id: 'silver',
    name: '은수저',
    badgeBg: '#F1F5F9',
    badgeText: '#334155',
    accentColor: '#0D6E52',
    description: '평균을 훌쩍 앞서는 안정적인 중상위 자산 계층',
  },
  bronze: {
    id: 'bronze',
    name: '동수저',
    badgeBg: '#FFF7ED',
    badgeText: '#9A3412',
    accentColor: '#EA580C',
    description: '대한민국 중위권에서 성실히 시드머니를 불리는 단계',
  },
  seed: {
    id: 'seed',
    name: '씨앗수저',
    badgeBg: '#E7F3EE',
    badgeText: '#09523D',
    accentColor: '#0D6E52',
    description: '종잣돈 스노우볼을 막 굴리기 시작한 성장 단계',
  },
};

/**
 * 통계청·한국은행 가계금융복지조사 순자산 분위 분포 근사 커브 [순자산(원), 상위 %]
 */
const OVERALL_NET_WORTH_CURVE: [number, number][] = [
  [0, 96.0],
  [10_000_000, 91.0],
  [35_000_000, 84.0],
  [80_000_000, 74.0],
  [150_000_000, 62.0],
  [240_000_000, 50.0], // 전체 가구 중위 순자산 약 2.4억
  [350_000_000, 36.8],
  [500_000_000, 26.0],
  [700_000_000, 17.5],
  [980_000_000, 10.0], // 상위 10% 약 9.8억
  [1_450_000_000, 5.0], // 상위 5% 약 14.5억
  [2_100_000_000, 2.5],
  [3_300_000_000, 1.0], // 상위 1% 약 33억
  [5_500_000_000, 0.4],
  [10_000_000_000, 0.1],
  [20_000_000_000, 0.03],
];

/**
 * 연령대별 순자산 스케일 계수 (전체 중위 2.4억원 대비 연령대별 자산 형성 수준 반영)
 */
function getAgeGroupScale(age: number): { label: string; scale: number; median: number } {
  if (age < 30) {
    return { label: '20대', scale: 0.25, median: 60_000_000 };
  }
  if (age < 40) {
    return { label: '30대', scale: 0.62, median: 185_000_000 };
  }
  if (age < 50) {
    return { label: '40대', scale: 1.05, median: 285_000_000 };
  }
  if (age < 60) {
    return { label: '50대', scale: 1.28, median: 340_000_000 };
  }
  return { label: '60대 이상', scale: 1.2, median: 315_000_000 };
}

function interpolateTopPercent(amount: number, curve: [number, number][]): number {
  if (amount <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [x1, y1] = curve[i];
    const [x0, y0] = curve[i - 1];
    if (amount <= x1) {
      const ratio = (amount - x0) / Math.max(1, x1 - x0);
      return +(y0 + ratio * (y1 - y0)).toFixed(1);
    }
  }
  return curve[curve.length - 1][1];
}

function interpolateAmountForTopPercent(targetTopPct: number, scale: number): number {
  // 역보간으로 특정 상위 % 달성에 필요한 순자산 산출
  for (let i = 1; i < OVERALL_NET_WORTH_CURVE.length; i++) {
    const [x1, y1] = OVERALL_NET_WORTH_CURVE[i];
    const [x0, y0] = OVERALL_NET_WORTH_CURVE[i - 1];
    if (targetTopPct >= y1 && targetTopPct <= y0) {
      const ratio = (y0 - targetTopPct) / Math.max(0.01, y0 - y1);
      const baseAmount = x0 + ratio * (x1 - x0);
      return Math.round((baseAmount * scale) / 10_000_000) * 10_000_000;
    }
  }
  return Math.round((3_300_000_000 * scale) / 10_000_000) * 10_000_000;
}

const MONTHLY_SAVINGS_CURVE: [number, number][] = [
  [0, 92.0],
  [300_000, 76.0],
  [700_000, 56.0],
  [1_200_000, 38.0],
  [2_000_000, 21.0],
  [2_800_000, 12.4],
  [4_000_000, 5.4],
  [6_000_000, 2.0],
  [10_000_000, 0.5],
];

function classifySpoonTier(peerTopPct: number, overallTopPct: number): SpoonTierInfo {
  const effectivePct = Math.min(peerTopPct, overallTopPct * 0.95);
  if (overallTopPct <= 1.5 || effectivePct <= 1.2) return SPOON_TIERS.diamond;
  if (overallTopPct <= 5.0 || effectivePct <= 4.0) return SPOON_TIERS.platinum;
  if (effectivePct <= 11.5) return SPOON_TIERS.gold;
  if (effectivePct <= 30.0) return SPOON_TIERS.silver;
  if (effectivePct <= 62.0) return SPOON_TIERS.bronze;
  return SPOON_TIERS.seed;
}

function getNextTierThreshold(currentTierId: SpoonTierId, ageScale: number): {
  tier: SpoonTierInfo;
  peerTopPctTarget: number;
  requiredNetWorth: number;
} | null {
  switch (currentTierId) {
    case 'seed':
      return {
        tier: SPOON_TIERS.bronze,
        peerTopPctTarget: 58,
        requiredNetWorth: interpolateAmountForTopPercent(58, ageScale),
      };
    case 'bronze':
      return {
        tier: SPOON_TIERS.silver,
        peerTopPctTarget: 28,
        requiredNetWorth: interpolateAmountForTopPercent(28, ageScale),
      };
    case 'silver':
      return {
        tier: SPOON_TIERS.gold,
        peerTopPctTarget: 11,
        requiredNetWorth: interpolateAmountForTopPercent(11, ageScale),
      };
    case 'gold':
      return {
        tier: SPOON_TIERS.platinum,
        peerTopPctTarget: 4,
        requiredNetWorth: interpolateAmountForTopPercent(4, ageScale),
      };
    case 'platinum':
      return {
        tier: SPOON_TIERS.diamond,
        peerTopPctTarget: 1.2,
        requiredNetWorth: Math.max(
          interpolateAmountForTopPercent(1.2, ageScale),
          3_000_000_000
        ),
      };
    case 'diamond':
      return null;
  }
}

export function analyzeWealthRank(
  portfolio: PortfolioValues,
  forwardProjection: ForwardProjectionSummary
): WealthRankAnalysis {
  const ageGroup = getAgeGroupScale(portfolio.advanced.currentAge);
  const overallTopPercent = interpolateTopPercent(
    portfolio.currentNetWorth,
    OVERALL_NET_WORTH_CURVE
  );

  // 연령대 스케일로 환산하여 또래 대비 백분위 산출
  const ageAdjustedEquivalent = portfolio.currentNetWorth / ageGroup.scale;
  const peerTopPercent = interpolateTopPercent(ageAdjustedEquivalent, OVERALL_NET_WORTH_CURVE);

  const savingsTopPercent = interpolateTopPercent(
    portfolio.monthlySavings,
    MONTHLY_SAVINGS_CURVE
  );

  const currentTier = classifySpoonTier(peerTopPercent, overallTopPercent);
  const nextTarget = getNextTierThreshold(currentTier.id, ageGroup.scale);

  // 10년 뒤 연령대 기준 예상 상위 % 및 수저 승급 예측 (실질가치 기준 공정 비교)
  const future10YrReal =
    forwardProjection.points.find((p) => p.yearOffset === 10)?.taxAdvantagedReal ??
    forwardProjection.taxAdvantagedFinalReal;
  const futureAgeGroup = getAgeGroupScale(portfolio.advanced.currentAge + 10);
  const futureOverallTop = interpolateTopPercent(future10YrReal, OVERALL_NET_WORTH_CURVE);
  const futurePeerTop = interpolateTopPercent(
    future10YrReal / futureAgeGroup.scale,
    OVERALL_NET_WORTH_CURVE
  );
  const projected10YrTier = classifySpoonTier(futurePeerTop, futureOverallTop);

  return {
    ageGroupLabel: ageGroup.label,
    overallTopPercent,
    peerTopPercent,
    savingsTopPercent,
    peerMedianNetWorth: ageGroup.median,
    currentTier,
    nextTier:
      nextTarget && nextTarget.requiredNetWorth > portfolio.currentNetWorth
        ? {
            tier: nextTarget.tier,
            requiredNetWorth: nextTarget.requiredNetWorth,
            shortfall: nextTarget.requiredNetWorth - portfolio.currentNetWorth,
          }
        : null,
    projected10YrPeerTopPercent: futurePeerTop,
    projected10YrTier,
  };
}

/**
 * 사용자의 현재 설정을 분석하여 "이렇게 바꾸면 10년 뒤 돈을 더 모을 수 있어요" 맞춤 액션 플랜 산출
 */
export function buildActionableWealthTips(params: {
  portfolio: PortfolioValues;
  forward10YrTaxBonusNominal: number;
  fullTaxShelter10YrBonusNominal: number;
  expectedNominalReturn: number;
  savedCorpusByArbitrage: number;
}): ActionableWealthTip[] {
  const {
    portfolio,
    forward10YrTaxBonusNominal,
    fullTaxShelter10YrBonusNominal,
    expectedNominalReturn,
    savedCorpusByArbitrage,
  } = params;

  const tips: ActionableWealthTip[] = [];
  const allTaxOn =
    portfolio.advanced.usePensionSavings &&
    portfolio.advanced.useIrp &&
    portfolio.advanced.useIsaTaxFree;

  // 1. 연금저축 · IRP · ISA 절세계좌 코칭
  if (!allTaxOn) {
    const additionalUnlock = Math.max(
      12_000_000,
      fullTaxShelter10YrBonusNominal - forward10YrTaxBonusNominal
    );
    tips.push({
      id: 'tax_shelter',
      title: '연금저축 · IRP · ISA 3종 절세계좌 모두 켜기',
      detail: '같은 금액을 저축해도 세액공제 환급과 15.4% 과세이연 복리로 순수익이 늘어납니다.',
      gainAmount10Yr: additionalUnlock,
      isAlreadyApplied: false,
      actionType: 'enable_tax_accounts',
      actionLabel: '절세계좌 한번에 켜기',
    });
  } else {
    tips.push({
      id: 'tax_shelter',
      title: '연금저축 · IRP · ISA 절세 혜택 챙기는 중',
      detail: '일반 계좌만 쓸 때보다 세금 환급과 과세이연으로 10년간 추가 복리 자산을 만들고 있어요.',
      gainAmount10Yr: Math.max(10_000_000, fullTaxShelter10YrBonusNominal),
      isAlreadyApplied: true,
      actionType: 'open_projection',
      actionLabel: '절세계좌 배분 상세 보기',
    });
  }

  // 2. 생활비 10% 절약 → 투자 전환 스노우볼 효과
  const tenPctExpense = Math.max(100_000, Math.round((portfolio.monthlyTargetExpense * 0.1) / 50_000) * 50_000);
  const r = Math.max(0.03, expectedNominalReturn);
  // 월 적립금 증가 시 10년 복리 원리금: PMT * (((1 + r/12)^120 - 1) / (r/12))
  const rm = r / 12;
  const tenYrExtraFromSaving = Math.round(
    tenPctExpense * ((Math.pow(1 + rm, 120) - 1) / rm)
  );
  tips.push({
    id: 'expense_diet',
    title: `월 생활비 10%(${Math.round(tenPctExpense / 10_000)}만원) 줄여 투자금으로 옮기기`,
    detail: `매월 ${Math.round(tenPctExpense / 10_000)}만원만 더 적립해도 10년 복리로 목돈이 불어나고 목표 은퇴자금도 함께 줄어들어요.`,
    gainAmount10Yr: tenYrExtraFromSaving,
    actionType: 'shift_10pct_expense',
    actionLabel: `월 ${Math.round(tenPctExpense / 10_000)}만원 저축 늘리기`,
  });

  // 3. 투자 수익률 개선 (예·적금 중일 때 vs 이미 투자 중일 때)
  if (portfolio.investmentStrategy === 'deposit' || portfolio.investmentStrategy === 'dividend') {
    const rTarget = 0.0915 / 12;
    const rCurr = expectedNominalReturn / 12;
    const futTarget =
      portfolio.currentNetWorth * Math.pow(1 + rTarget, 120) +
      portfolio.monthlySavings * ((Math.pow(1 + rTarget, 120) - 1) / rTarget);
    const futCurr =
      portfolio.currentNetWorth * Math.pow(1 + rCurr, 120) +
      portfolio.monthlySavings * ((Math.pow(1 + rCurr, 120) - 1) / Math.max(0.0001, rCurr));
    const diffGain = Math.max(20_000_000, Math.round(futTarget - futCurr));

    tips.push({
      id: 'strategy_upgrade',
      title: '예·적금 편중에서 글로벌 분산(미국지수+채권)으로 전환',
      detail: '장기 적립 자금의 일부만 미국 대표지수로 분산해도 물가상승률을 이기는 복리 효과가 커집니다.',
      gainAmount10Yr: diffGain,
      actionType: 'switch_balanced',
      actionLabel: '글로벌 분산 적용해보기',
    });
  } else if (portfolio.investmentStrategy === 'balanced') {
    const rSp = 0.108 / 12;
    const rBal = 0.0915 / 12;
    const futSp =
      portfolio.currentNetWorth * Math.pow(1 + rSp, 120) +
      portfolio.monthlySavings * ((Math.pow(1 + rSp, 120) - 1) / rSp);
    const futBal =
      portfolio.currentNetWorth * Math.pow(1 + rBal, 120) +
      portfolio.monthlySavings * ((Math.pow(1 + rBal, 120) - 1) / rBal);
    const diffSp = Math.max(15_000_000, Math.round(futSp - futBal));

    tips.push({
      id: 'strategy_upgrade',
      title: '장기 여유자금은 미국 S&P 500 적립 비중 높이기',
      detail: '10년 이상 묶어둘 은퇴자금은 우량 주식 비중을 높일수록 기대 복리 자산이 커집니다.',
      gainAmount10Yr: diffSp,
      actionType: 'switch_sp500',
      actionLabel: 'S&P 500 기준 비교하기',
    });
  } else {
    tips.push({
      id: 'region_cost',
      title: '은퇴기 주거 고정비 낮춰 여유 자금 확보하기',
      detail: '수도권 대비 주거·생활물가가 낮은 권역을 활용하면 필요한 은퇴자금 자체를 크게 아낄 수 있어요.',
      gainAmount10Yr: Math.max(30_000_000, Math.abs(savedCorpusByArbitrage)),
      actionType: 'open_arbitrage',
      actionLabel: '17개 시도 고정비 비교',
    });
  }

  return tips;
}
