import type { Metadata } from 'next';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import { calculateFireSimulation } from '@/entities/fire-simulation';
import {
  DEFAULT_PORTFOLIO_VALUES,
  type HouseholdSize,
  type StrategyPresetId,
} from '@/entities/portfolio';
import {
  FALLBACK_MACRO_PRESETS,
  FALLBACK_REGIONS_RESPONSE,
  REGIONS_DATASET,
  regionKeys,
  type RegionId,
} from '@/entities/region';
import { createQueryClient } from '@/shared/api';
import { SimulationMapView } from '@/views/simulation-map';

interface HomePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const params = await searchParams;
  const hasSharedParams = params.nw !== undefined || params.region !== undefined;

  if (!hasSharedParams) {
    return {};
  }

  const regionId = (typeof params.region === 'string' ? params.region : 'gangwon') as RegionId;
  const nw = Number(params.nw ?? DEFAULT_PORTFOLIO_VALUES.currentNetWorth);
  const exp = Number(params.exp ?? DEFAULT_PORTFOLIO_VALUES.monthlyTargetExpense);
  const sav = Number(params.sav ?? DEFAULT_PORTFOLIO_VALUES.monthlySavings);
  const age = Number(params.age ?? DEFAULT_PORTFOLIO_VALUES.advanced.currentAge);
  const hh = (typeof params.hh === 'string' ? params.hh : '1') as HouseholdSize;
  const strat = (typeof params.strat === 'string' ? params.strat : 'balanced') as StrategyPresetId;

  const sim = calculateFireSimulation(
    {
      ...DEFAULT_PORTFOLIO_VALUES,
      selectedRegionId: REGIONS_DATASET.some((r) => r.id === regionId) ? regionId : 'gangwon',
      householdSize: ['1', '2', '3', '4', '4+'].includes(hh) ? hh : '1',
      investmentStrategy: ['deposit', 'balanced', 'sp500', 'nasdaq100', 'dividend', 'custom'].includes(
        strat
      )
        ? strat
        : 'balanced',
      currentNetWorth: Number.isFinite(nw) && nw >= 0 ? nw : DEFAULT_PORTFOLIO_VALUES.currentNetWorth,
      monthlyTargetExpense:
        Number.isFinite(exp) && exp >= 1_000_000 ? exp : DEFAULT_PORTFOLIO_VALUES.monthlyTargetExpense,
      monthlySavings:
        Number.isFinite(sav) && sav >= 0 ? sav : DEFAULT_PORTFOLIO_VALUES.monthlySavings,
      advanced: {
        ...DEFAULT_PORTFOLIO_VALUES.advanced,
        currentAge: Number.isFinite(age) && age >= 19 && age <= 80 ? age : 35,
      },
    },
    REGIONS_DATASET,
    FALLBACK_MACRO_PRESETS
  );

  const timeText =
    sim.yearsToFire <= 0 ? '즉시 은퇴 가능' : `은퇴까지 ${sim.yearsToFire.toFixed(1)}년`;
  const customTitle = `${sim.wealthRank.currentTier.name}(${sim.wealthRank.ageGroupLabel} 상위 ${sim.wealthRank.peerTopPercent}%) · ${sim.selectedRegion.shortName} ${timeText}`;
  const customDesc = `만 ${age}세 기준 목표 달성 시기 ${sim.targetDateLabel} — 내 조건도 5초 만에 계산해보세요.`;

  const ogQuery = new URLSearchParams();
  ogQuery.set('region', sim.selectedRegion.id);
  ogQuery.set('hh', hh);
  ogQuery.set('strat', strat);
  ogQuery.set('nw', String(Number.isFinite(nw) && nw >= 0 ? nw : DEFAULT_PORTFOLIO_VALUES.currentNetWorth));
  ogQuery.set(
    'exp',
    String(
      Number.isFinite(exp) && exp >= 1_000_000 ? exp : DEFAULT_PORTFOLIO_VALUES.monthlyTargetExpense
    )
  );
  ogQuery.set(
    'sav',
    String(Number.isFinite(sav) && sav >= 0 ? sav : DEFAULT_PORTFOLIO_VALUES.monthlySavings)
  );
  ogQuery.set('age', String(Number.isFinite(age) && age >= 19 && age <= 80 ? age : 35));
  const dynamicOgUrl = `/api/og?${ogQuery.toString()}`;

  return {
    title: customTitle,
    description: customDesc,
    openGraph: {
      title: customTitle,
      description: customDesc,
      images: [{ url: dynamicOgUrl, width: 1200, height: 630, alt: customTitle }],
    },
    twitter: {
      card: 'summary_large_image',
      title: customTitle,
      description: customDesc,
      images: [dynamicOgUrl],
    },
  };
}

export default function HomePage() {
  const queryClient = createQueryClient();
  queryClient.setQueryData(regionKeys.lists(), FALLBACK_REGIONS_RESPONSE);
  queryClient.setQueryData(regionKeys.macro(), FALLBACK_MACRO_PRESETS);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SimulationMapView />
    </HydrationBoundary>
  );
}
