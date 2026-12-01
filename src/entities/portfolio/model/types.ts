import type { HouseholdSize, RegionId } from '@/entities/region';

export type { HouseholdSize };

export type StrategyPresetId =
  | 'deposit'
  | 'balanced'
  | 'sp500'
  | 'nasdaq100'
  | 'dividend'
  | 'custom';

export type BacktestHorizonYears = 5 | 10 | 15 | 20;

export interface AssetAllocationWeights {
  deposit: number;
  sp500: number;
  nasdaq: number;
  dividendBond: number;
}

export interface PersonalAssumptions {
  currentAge: number;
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
