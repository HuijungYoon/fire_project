import { ImageResponse } from 'next/og';
import { calculateFireSimulation } from '@/entities/fire-simulation';
import {
  DEFAULT_PORTFOLIO_VALUES,
  type HouseholdSize,
  type ReturnScenarioId,
  type StrategyPresetId,
} from '@/entities/portfolio';
import {
  FALLBACK_MACRO_PRESETS,
  REGIONS_DATASET,
  type RegionId,
} from '@/entities/region';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const rawRegion = searchParams.get('region') ?? DEFAULT_PORTFOLIO_VALUES.selectedRegionId;
  const regionId: RegionId = REGIONS_DATASET.some((r) => r.id === rawRegion)
    ? (rawRegion as RegionId)
    : DEFAULT_PORTFOLIO_VALUES.selectedRegionId;

  const rawHh = searchParams.get('hh') ?? DEFAULT_PORTFOLIO_VALUES.householdSize;
  const householdSize: HouseholdSize = ['1', '2', '3', '4', '4+'].includes(rawHh)
    ? (rawHh as HouseholdSize)
    : DEFAULT_PORTFOLIO_VALUES.householdSize;

  const rawStrat = searchParams.get('strat') ?? DEFAULT_PORTFOLIO_VALUES.investmentStrategy;
  const investmentStrategy: StrategyPresetId = [
    'deposit',
    'balanced',
    'sp500',
    'nasdaq100',
    'dividend',
    'custom',
  ].includes(rawStrat)
    ? (rawStrat as StrategyPresetId)
    : DEFAULT_PORTFOLIO_VALUES.investmentStrategy;

  const nwParam = searchParams.get('nw');
  const expParam = searchParams.get('exp');
  const savParam = searchParams.get('sav');
  const ageParam = searchParams.get('age');
  const lifeParam = searchParams.get('life');
  const rawScen = searchParams.get('scen') ?? DEFAULT_PORTFOLIO_VALUES.advanced.returnScenario;
  const returnScenario: ReturnScenarioId = [
    'conservative',
    'moderate',
    'optimistic',
    'strategy',
  ].includes(rawScen)
    ? (rawScen as ReturnScenarioId)
    : DEFAULT_PORTFOLIO_VALUES.advanced.returnScenario;

  const nw = nwParam !== null ? Number(nwParam) : DEFAULT_PORTFOLIO_VALUES.currentNetWorth;
  const exp = expParam !== null ? Number(expParam) : DEFAULT_PORTFOLIO_VALUES.monthlyTargetExpense;
  const sav = savParam !== null ? Number(savParam) : DEFAULT_PORTFOLIO_VALUES.monthlySavings;
  const age = ageParam !== null ? Number(ageParam) : DEFAULT_PORTFOLIO_VALUES.advanced.currentAge;
  const life =
    lifeParam !== null ? Number(lifeParam) : DEFAULT_PORTFOLIO_VALUES.advanced.targetLifespan;

  const sim = calculateFireSimulation(
    {
      ...DEFAULT_PORTFOLIO_VALUES,
      selectedRegionId: regionId,
      householdSize,
      investmentStrategy,
      currentNetWorth: Number.isFinite(nw) && nw >= 0 ? nw : DEFAULT_PORTFOLIO_VALUES.currentNetWorth,
      monthlyTargetExpense:
        Number.isFinite(exp) && exp >= 1_000_000
          ? exp
          : DEFAULT_PORTFOLIO_VALUES.monthlyTargetExpense,
      monthlySavings:
        Number.isFinite(sav) && sav >= 0 ? sav : DEFAULT_PORTFOLIO_VALUES.monthlySavings,
      advanced: {
        ...DEFAULT_PORTFOLIO_VALUES.advanced,
        currentAge: Number.isFinite(age) && age >= 19 && age <= 80 ? age : 35,
        targetLifespan: Number.isFinite(life) && life >= 75 && life <= 100 ? life : 90,
        returnScenario,
      },
    },
    REGIONS_DATASET,
    FALLBACK_MACRO_PRESETS
  );

  const timeHeadline =
    sim.yearsToFire <= 0
      ? '지금 은퇴 가능'
      : sim.yearsToFire >= 49.9
        ? '50년 이상 소요'
        : `${sim.yearsToFire.toFixed(1)}년 뒤 은퇴`;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          padding: '44px',
          background: '#F7F6F2',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: '#FFFFFF',
            borderRadius: '28px',
            border: '2px solid #E6E3DC',
            borderTop: '12px solid #0D6E52',
            padding: '48px 56px',
          }}
        >
          {/* Top Brand & Context */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: '#0D6E52',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#FFFFFF',
                  fontSize: '18px',
                  fontWeight: 800,
                }}
              >
                H
              </div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: '#141518' }}>
                호라이즌 파이어
              </div>
            </div>

            <div
              style={{
                padding: '8px 20px',
                borderRadius: '999px',
                background: '#E7F3EE',
                color: '#09523D',
                fontSize: '20px',
                fontWeight: 700,
              }}
            >
              {sim.selectedRegion.name} · {sim.householdLabel} 기준
            </div>
          </div>

          {/* Center Core Result */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div
                style={{
                  padding: '8px 18px',
                  borderRadius: '10px',
                  background: sim.wealthRank.currentTier.badgeBg,
                  color: sim.wealthRank.currentTier.badgeText,
                  fontSize: '24px',
                  fontWeight: 800,
                }}
              >
                {sim.wealthRank.currentTier.name}
              </div>
              <div style={{ fontSize: '24px', fontWeight: 600, color: '#666970' }}>
                전체 가구 상위 {sim.wealthRank.overallTopPercent}%
              </div>
            </div>

            <div
              style={{
                fontSize: '64px',
                fontWeight: 800,
                lineHeight: 1.15,
                letterSpacing: '-0.03em',
                color: '#141518',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <span>
                {sim.wealthRank.ageGroupLabel} 상위 {sim.wealthRank.peerTopPercent}%
              </span>
              <span style={{ color: '#0D6E52' }}>
                {sim.selectedRegion.shortName} {timeHeadline}
              </span>
            </div>

            <div style={{ fontSize: '24px', color: '#4A4D55', fontWeight: 600 }}>
              목표 달성 {sim.targetDateLabel} (만 {sim.retirementAge}세) · 현재 달성률{' '}
              {sim.progressPercent.toFixed(1)}%
            </div>
          </div>

          {/* Bottom Editorial Strip */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '20px',
              borderTop: '2px solid #EFECE6',
            }}
          >
            <div style={{ display: 'flex', gap: '12px' }}>
              <div
                style={{
                  padding: '10px 20px',
                  borderRadius: '12px',
                  background: '#0D6E52',
                  color: '#FFFFFF',
                  fontSize: '20px',
                  fontWeight: 700,
                }}
              >
                은퇴 후 {sim.monteCarlo.retirementDurationYears}년 유지 확률{' '}
                {sim.monteCarlo.survivalProbability.toFixed(0)}%
              </div>
              <div
                style={{
                  padding: '10px 20px',
                  borderRadius: '12px',
                  background: '#17191C',
                  color: '#FFFFFF',
                  fontSize: '20px',
                  fontWeight: 700,
                }}
              >
                10년 뒤: {sim.wealthRank.projected10YrTier.name} (상위{' '}
                {sim.wealthRank.projected10YrPeerTopPercent}%)
              </div>
            </div>

            <div style={{ fontSize: '20px', fontWeight: 600, color: '#8A8D93' }}>
              통계청 가계금융복지조사 기준 · 내 조건도 5초 만에 계산하기
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      },
    }
  );
}
