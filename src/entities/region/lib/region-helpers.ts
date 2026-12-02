import type {
  HouseholdSize,
  MapLayerMode,
  RegionProfile,
  RegionQuickTag,
} from '../model/types';

export const HOUSEHOLD_SIZE_OPTIONS: {
  value: HouseholdSize;
  label: string;
  shortLabel: string;
}[] = [
  { value: '1', label: '1인 가구', shortLabel: '1인' },
  { value: '2', label: '2인 가구', shortLabel: '2인' },
  { value: '3', label: '3인 가구', shortLabel: '3인' },
  { value: '4', label: '4인 가구', shortLabel: '4인' },
  { value: '4+', label: '4+인 가구 (5인 이상)', shortLabel: '4+인' },
];

/**
 * 통계청 가계동향조사 가구원수별 균등화 지수 및 지역별 주거 평형 확장 비용 계수 산출
 */
export function getHouseholdMultipliers(
  region: RegionProfile,
  householdSize: HouseholdSize
): { living: number; housing: number; label: string } {
  const delta = region.dinkMultiplier - 1; // 예: 강원 0.46, 서울 0.52

  switch (householdSize) {
    case '1':
      return { living: 1, housing: 1, label: '1인 가구' };
    case '2':
      return {
        living: +(1 + delta).toFixed(3),
        housing: +(1 + delta * 0.92).toFixed(3),
        label: '2인 가구',
      };
    case '3':
      return {
        living: +(1 + delta * 1.82).toFixed(3),
        housing: +(1 + delta * 1.7).toFixed(3),
        label: '3인 가구',
      };
    case '4':
      return {
        living: +(1 + delta * 2.5).toFixed(3),
        housing: +(1 + delta * 2.3).toFixed(3),
        label: '4인 가구',
      };
    case '4+':
      return {
        living: +(1 + delta * 3.15).toFixed(3),
        housing: +(1 + delta * 2.85).toFixed(3),
        label: '4+인 가구',
      };
  }
}

export function matchesRegionFilter(
  region: RegionProfile,
  searchQuery: string,
  selectedTags: RegionQuickTag[]
): boolean {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesQuery =
    normalizedQuery.length === 0 ||
    region.name.toLowerCase().includes(normalizedQuery) ||
    region.shortName.toLowerCase().includes(normalizedQuery) ||
    region.subHubLabel.toLowerCase().includes(normalizedQuery) ||
    region.tagline.toLowerCase().includes(normalizedQuery) ||
    region.highlightBadge.toLowerCase().includes(normalizedQuery);

  const matchesTags =
    selectedTags.length === 0 || selectedTags.every((tag) => region.tags.includes(tag));

  return matchesQuery && matchesTags;
}

export function getRegionPolygonFill(
  region: RegionProfile,
  yearsToFireInRegion: number,
  layerMode: MapLayerMode
): string {
  if (layerMode === 'medical_infra') {
    if (region.medicalInfraScore >= 90) return '#7BC4A4';
    if (region.medicalInfraScore >= 82) return '#A9DAC3';
    if (region.medicalInfraScore >= 77) return '#D4EBE0';
    return '#EAE1CE';
  }

  if (layerMode === 'tax_benefit') {
    if (region.taxBenefitScore >= 90) return '#7BC4A4';
    if (region.taxBenefitScore >= 80) return '#A9DAC3';
    if (region.taxBenefitScore >= 60) return '#EBE2CE';
    return '#E5C6A8';
  }

  // 기본: 에디토리얼 카토그래피 톤 (보태니컬 세이지 -> 웜 파치먼트 -> 테라코타)
  if (yearsToFireInRegion < 6.2) return '#7BC4A4';
  if (yearsToFireInRegion < 7.2) return '#AEDAC5';
  if (yearsToFireInRegion < 8.2) return '#EDE2C8';
  if (yearsToFireInRegion < 9.2) return '#E5C39C';
  return '#D99E7B';
}

export function getRegionGradeBadge(yearsToFire: number): {
  label: string;
  tone: 'optimal' | 'good' | 'moderate' | 'long';
} {
  if (yearsToFire <= 6.5) {
    return { label: '은퇴 적합 상위', tone: 'optimal' };
  }
  if (yearsToFire <= 8.5) {
    return { label: '은퇴 양호', tone: 'good' };
  }
  if (yearsToFire <= 11.5) {
    return { label: '중기 플랜', tone: 'moderate' };
  }
  return { label: '장기 플랜', tone: 'long' };
}
