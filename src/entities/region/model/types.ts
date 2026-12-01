export type RegionId =
  | 'seoul'
  | 'gyeonggi'
  | 'incheon'
  | 'gangwon'
  | 'chungbuk'
  | 'chungnam'
  | 'sejong'
  | 'daejeon'
  | 'jeonbuk'
  | 'gwangju'
  | 'jeonnam'
  | 'gyeongbuk'
  | 'daegu'
  | 'ulsan'
  | 'busan'
  | 'gyeongnam'
  | 'jeju';

export type RegionQuickTag =
  | 'inflation_hedge' // 인플레 방어 지역
  | 'housing_value' // 주거비 가성비 우수
  | 'marine_tax_zone' // 해양·비과세 특구
  | 'capital_1hr'; // 수도권 1시간권

export type MapLayerMode =
  | 'living_cost' // 생활물가 지수 (조기은퇴 소요 기간 히트맵)
  | 'medical_infra' // 의료 인프라 지수
  | 'tax_benefit'; // 세제 혜택

export type HouseholdSize = '1' | '2' | '3' | '4' | '4+';

export interface RegionProfile {
  id: RegionId;
  name: string;
  subHubLabel: string;
  shortName: string;
  tagline: string;
  highlightBadge: string;
  monthlyHousingCost1P: number;
  monthlyLivingCost1P: number;
  dinkMultiplier: number;
  recommendedSwr: number;
  cpiIndex: number;
  medicalInfraScore: number;
  taxBenefitScore: number;
  taxBenefitSummary: string;
  tags: RegionQuickTag[];
  polygonPoints: string;
  labelCenter: { x: number; y: number };
}

export interface RegionsApiResponse {
  updatedQuarter: string;
  source: string;
  regions: RegionProfile[];
}

export interface MacroPresetsApiResponse {
  updatedAt: string;
  benchmarkCpi: number;
  pensionTaxCreditLimit: number;
  pensionTaxCreditRate: number;
  isaAnnualAlpha: number;
  defaultSwr: number;
}
