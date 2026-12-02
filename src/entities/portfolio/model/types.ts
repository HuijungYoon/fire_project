import type { HouseholdSize, RegionId } from '@/entities/region';

export type { HouseholdSize };

export type StrategyPresetId =
  | 'deposit'
  | 'balanced'
  | 'sp500'
  | 'nasdaq100'
  | 'dividend'
  | 'custom';

export type ReturnScenarioId = 'conservative' | 'moderate' | 'optimistic' | 'strategy';

export type HousingStatus = 'own_paid' | 'mortgage' | 'rent';

export type BacktestHorizonYears = 5 | 10 | 15 | 20;

export interface AssetAllocationWeights {
  deposit: number;
  sp500: number;
  nasdaq: number;
  dividendBond: number;
}

export interface PersonalAssumptions {
  currentAge: number;
  targetLifespan: number; // 기대수명 (은퇴 유지 기간 산출 기준, 기본 90세)
  returnScenario: ReturnScenarioId; // 보수적(실질 3%) / 중립적(실질 5%) / 낙관적(실질 8%) / 전략기반
  housingStatus: HousingStatus; // 주거 형태 (자가 무대출 / 주담대 / 전월세)
  monthlyMortgagePayment: number; // 월 주택담보대출 원리금
  mortgageRemainingYears: number; // 주담대 잔여 기간 (년)
  monthlyChildExpense: number; // 월 자녀 양육·교육비
  childExpenseRemainingYears: number; // 자녀 양육비 잔여 기간 (년)
  monthlyPrivatePension: number; // 퇴직연금·개인연금 예상 월 수령액 (55세~75세)
  customNationalPension: number | null; // 국민연금 직접 입력값 (null이면 소득 기반 자동 추정)
  postRetirementMedicalMonthly: number; // 65세 이후 월 추가 의료·간병 예비비
  usePensionSavings: boolean; // 연금저축 (연 최대 600만원 세액공제)
  useIrp: boolean; // 개인형 퇴직연금 IRP (연금저축 합산 연 최대 900만원 세액공제)
  usePensionTaxCredit: boolean; // 하위 호환 요약 플래그
  annualPensionContribution: number;
  useIsaTaxFree: boolean; // 중개형 ISA (연 2,000만원, 총 1억원 한도 비과세·분리과세)
  isLowIncomeTaxBracket: boolean; // 총급여 5,500만원 이하 여부 (true: 16.5% 공제 / false: 13.2% 공제)
  reinvestTaxCredit: boolean; // 연말정산 세액공제 환급금 재투자 여부
  useNationalPension: boolean;
}

export interface PortfolioValues {
  selectedRegionId: RegionId;
  householdSize: HouseholdSize;
  investmentStrategy: StrategyPresetId;
  customAllocation: AssetAllocationWeights;
  backtestHorizon: BacktestHorizonYears;
  projectionHorizonYears: number; // 앞으로 모을 기간 (기본 10년, 3~30년)
  currentNetWorth: number;
  monthlyTargetExpense: number;
  monthlySavings: number;
  advanced: PersonalAssumptions;
}

export const DEFAULT_PERSONAL_ASSUMPTIONS: PersonalAssumptions = {
  currentAge: 35,
  targetLifespan: 90,
  returnScenario: 'moderate',
  housingStatus: 'rent',
  monthlyMortgagePayment: 0,
  mortgageRemainingYears: 20,
  monthlyChildExpense: 0,
  childExpenseRemainingYears: 12,
  monthlyPrivatePension: 450_000,
  customNationalPension: null,
  postRetirementMedicalMonthly: 250_000,
  usePensionSavings: true,
  useIrp: true,
  usePensionTaxCredit: true,
  annualPensionContribution: 9_000_000,
  useIsaTaxFree: true,
  isLowIncomeTaxBracket: false,
  reinvestTaxCredit: true,
  useNationalPension: true,
};

export const DEFAULT_CUSTOM_ALLOCATION: AssetAllocationWeights = {
  deposit: 30,
  sp500: 40,
  nasdaq: 20,
  dividendBond: 10,
};

export const DEFAULT_PORTFOLIO_VALUES: PortfolioValues = {
  selectedRegionId: 'gangwon',
  householdSize: '1',
  investmentStrategy: 'balanced',
  customAllocation: DEFAULT_CUSTOM_ALLOCATION,
  backtestHorizon: 10,
  projectionHorizonYears: 10,
  currentNetWorth: 350_000_000,
  monthlyTargetExpense: 2_400_000,
  monthlySavings: 2_800_000,
  advanced: DEFAULT_PERSONAL_ASSUMPTIONS,
};
