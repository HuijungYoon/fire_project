'use client';

import { useEffect, useMemo } from 'react';
import type { FireSimulationResult } from '@/entities/fire-simulation';
import { usePortfolioStore } from '@/entities/portfolio';
import {
  getRegionPolygonFill,
  matchesRegionFilter,
  RegionFloatingCard,
  useMapUiStore,
  type RegionId,
} from '@/entities/region';
import { RegionSearchFilterBar } from '@/features/filter-regions';
import { MapToolbarControls } from '@/features/switch-map-layer';
import { trackEvent } from '@/shared/lib';
import { toast } from 'sonner';

interface KoreaCartogramMapProps {
  simulation: FireSimulationResult;
  updatedQuarter: string;
}

// 밀집 광역시 마커가 겹치지 않도록 앵커 오프셋 미세 보정
const CALLOUT_OFFSET: Partial<Record<RegionId, { dx: number; dy: number }>> = {
  seoul: { dx: 0, dy: -8 },
  incheon: { dx: -18, dy: 0 },
  gyeonggi: { dx: 12, dy: 8 },
  sejong: { dx: -14, dy: -6 },
  daejeon: { dx: 12, dy: 8 },
  gwangju: { dx: -12, dy: -4 },
  daegu: { dx: 0, dy: -2 },
  ulsan: { dx: 16, dy: -2 },
  busan: { dx: 14, dy: 10 },
};

export function KoreaCartogramMap({ simulation, updatedQuarter }: KoreaCartogramMapProps) {
  const selectRegion = usePortfolioStore((s) => s.selectRegion);
  const setMonthlyTargetExpense = usePortfolioStore((s) => s.setMonthlyTargetExpense);

  const searchQuery = useMapUiStore((s) => s.searchQuery);
  const selectedQuickTags = useMapUiStore((s) => s.selectedQuickTags);
  const mapLayer = useMapUiStore((s) => s.mapLayer);
  const zoom = useMapUiStore((s) => s.zoom);
  const isFloatingCardOpen = useMapUiStore((s) => s.isFloatingCardOpen);
  const setFloatingCardOpen = useMapUiStore((s) => s.setFloatingCardOpen);

  useEffect(() => {
    if (!isFloatingCardOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFloatingCardOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFloatingCardOpen, setFloatingCardOpen]);

  const yearsByRegionId = useMemo(() => {
    const map = new Map<string, number>();
    for (const snap of simulation.regionalRanking) {
      map.set(snap.region.id, snap.yearsToFire);
    }
    return map;
  }, [simulation.regionalRanking]);

  const orderedRegions = useMemo(() => {
    const list = simulation.regionalRanking.map((s) => s.region);
    return [...list].sort((a, b) => {
      if (a.id === simulation.selectedRegion.id) return 1;
      if (b.id === simulation.selectedRegion.id) return -1;
      return 0;
    });
  }, [simulation.regionalRanking, simulation.selectedRegion.id]);

  const handleApplyBaseline = (livingCost: number) => {
    setMonthlyTargetExpense(livingCost);
    toast.success(`${simulation.selectedRegion.shortName} 평균 생활비가 적용되었습니다.`);
  };

  const handlePolygonClick = (regionId: RegionId) => {
    selectRegion(regionId);
    setFloatingCardOpen(true);
    trackEvent('region_select', { regionId });
  };

  return (
    <section className="relative flex flex-col justify-between h-full min-h-[540px] lg:min-h-0 rounded-[20px] border border-[#E5E8EB] map-canvas-surface overflow-hidden p-3.5 sm:p-4">
      {/* 상단 좌측 검색 및 레이어 컨트롤 */}
      <div
        className={
          isFloatingCardOpen
            ? 'relative z-20 space-y-2 no-print lg:max-w-[calc(100%-256px)]'
            : 'relative z-20 space-y-2 no-print lg:pr-36'
        }
      >
        <RegionSearchFilterBar />
        <MapToolbarControls />

        {/* 모바일 전용: 한 손가락으로 빠르게 지역을 고를 수 있는 가로 스크롤 칩 바 */}
        <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5 pb-1">
          {simulation.regionalRanking.map((snap) => {
            const active = snap.region.id === simulation.selectedRegion.id;
            return (
              <button
                key={snap.region.id}
                type="button"
                onClick={() => handlePolygonClick(snap.region.id)}
                className={
                  active
                    ? 'shrink-0 rounded-full bg-[#191F28] text-white px-2.5 py-1 text-[11.5px] font-semibold font-numeric cursor-pointer'
                    : 'shrink-0 rounded-full bg-white border border-[#D1D6DB]/80 text-[#4E5968] px-2.5 py-1 text-[11.5px] font-medium font-numeric cursor-pointer'
                }
              >
                {snap.region.shortName} {snap.yearsToFire.toFixed(1)}년
              </button>
            );
          })}
        </div>
      </div>

      {/* 우측 상단: 선택 지역 요약 카드 (닫혔을 때는 같은 위치에 열기 버튼 표시) */}
      <div className="relative z-20 mt-2.5 lg:mt-0 lg:absolute lg:top-3.5 lg:right-3.5">
        {isFloatingCardOpen ? (
          <RegionFloatingCard
            region={simulation.selectedRegion}
            householdLabel={simulation.householdLabel}
            scaledHousingCost={simulation.regionBaselineHousingCost}
            scaledLivingCost={simulation.regionBaselineLivingCost}
            yearsToFire={simulation.yearsToFire}
            onApplyRegionBaseline={handleApplyBaseline}
            onClose={() => setFloatingCardOpen(false)}
          />
        ) : (
          <button
            type="button"
            onClick={() => setFloatingCardOpen(true)}
            className="h-8 inline-flex items-center gap-1.5 rounded-[10px] bg-white border border-[#D1D6DB]/80 px-3 text-[11.5px] font-semibold text-[#333D4B] shadow-[0_2px_6px_rgba(0,0,0,0.04)] hover:bg-[#F9FAFB] transition-colors cursor-pointer no-print"
          >
            <span>{simulation.selectedRegion.shortName} 요약 카드</span>
          </button>
        )}
      </div>

      {/* 중앙 한반도 17개 시·도 행정지도 + 시세형 콜아웃 마커 */}
      <div
        className="relative z-10 flex-1 min-h-0 flex items-center justify-center lg:pr-10 my-1 select-none"
        onClick={(e) => {
          if (e.target === e.currentTarget && isFloatingCardOpen) {
            setFloatingCardOpen(false);
          }
        }}
      >
        <svg
          viewBox="115 88 330 495"
          className="h-full max-h-full w-auto max-w-full overflow-visible transition-transform duration-200 ease-out"
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
          role="img"
          aria-label="전국 17개 시·도 은퇴 시뮬레이션 지도"
          onClick={(e) => {
            if (e.target === e.currentTarget && isFloatingCardOpen) {
              setFloatingCardOpen(false);
            }
          }}
        >
          <defs>
            <filter id="landMassShadow" x="-10%" y="-10%" width="125%" height="125%">
              <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#0f172a" floodOpacity="0.06" />
            </filter>
            <filter id="pinShadow" x="-25%" y="-25%" width="150%" height="160%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#191f28" floodOpacity="0.16" />
            </filter>
          </defs>

          {/* 해역 표기 */}
          <text x="122" y="242" className="fill-[#9CA6B2] text-[8.5px] font-medium pointer-events-none">
            서해
          </text>
          <text x="404" y="276" className="fill-[#9CA6B2] text-[8.5px] font-medium pointer-events-none">
            동해
          </text>
          <text x="312" y="518" className="fill-[#9CA6B2] text-[8.5px] font-medium pointer-events-none">
            남해
          </text>

          {/* 울릉도·독도 */}
          <g className="pointer-events-none">
            <circle cx="416" cy="218" r="2.6" fill="#B0BAC5" />
            <circle cx="425" cy="222" r="1.5" fill="#B0BAC5" />
            <text x="411" y="233" className="fill-[#8B95A1] text-[7.5px] font-medium">
              울릉·독도
            </text>
          </g>

          {/* 1단계: 17개 시·도 행정구역 면 폴리곤 */}
          <g filter="url(#landMassShadow)">
            {orderedRegions.map((region) => {
              const isSelected = region.id === simulation.selectedRegion.id;
              const isMatched = matchesRegionFilter(region, searchQuery, selectedQuickTags);
              const regYears = yearsByRegionId.get(region.id) ?? 7.5;
              const fill = getRegionPolygonFill(region, regYears, mapLayer);

              return (
                <polygon
                  key={region.id}
                  points={region.polygonPoints}
                  fill={fill}
                  stroke={isSelected ? '#191F28' : '#FFFFFF'}
                  strokeWidth={isSelected ? 2 : 1.4}
                  strokeLinejoin="round"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePolygonClick(region.id);
                  }}
                  className="cursor-pointer transition-all duration-150 hover:brightness-97"
                  style={{ opacity: isMatched ? 1 : 0.25 }}
                />
              );
            })}
          </g>

          {/* 2단계: 호갱노노/부동산 앱 스타일 시세형 마커 핀 */}
          {orderedRegions.map((region) => {
            const isSelected = region.id === simulation.selectedRegion.id;
            const isMatched = matchesRegionFilter(region, searchQuery, selectedQuickTags);
            const regYears = yearsByRegionId.get(region.id) ?? 7.5;
            const offset = CALLOUT_OFFSET[region.id] ?? { dx: 0, dy: 0 };
            const cx = region.labelCenter.x + offset.dx;
            const cy = region.labelCenter.y + offset.dy;

            const metricText =
              mapLayer === 'living_cost'
                ? `${regYears.toFixed(1)}년`
                : mapLayer === 'medical_infra'
                  ? `${region.medicalInfraScore}점`
                  : `${region.taxBenefitScore}점`;

            const pillWidth = region.shortName.length >= 3 ? 58 : 50;
            const pillHeight = 20;

            return (
              <g
                key={`pin-${region.id}`}
                transform={`translate(${cx}, ${cy})`}
                onClick={(e) => {
                  e.stopPropagation();
                  handlePolygonClick(region.id);
                }}
                className="cursor-pointer transition-opacity duration-150"
                style={{ opacity: isMatched ? 1 : 0.2 }}
                filter="url(#pinShadow)"
              >
                <rect
                  x={-pillWidth / 2}
                  y={-pillHeight / 2}
                  width={pillWidth}
                  height={pillHeight}
                  rx={6}
                  fill={isSelected ? '#191F28' : '#FFFFFF'}
                  stroke={isSelected ? '#191F28' : '#D1D6DB'}
                  strokeWidth={0.8}
                />
                {isSelected && (
                  <polygon points="-3.5,10 3.5,10 0,14" fill="#191F28" />
                )}
                <text
                  x={0}
                  y={0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  style={{ fontSize: '8.2px' }}
                  className="pointer-events-none font-numeric"
                >
                  <tspan
                    fill={isSelected ? '#FFFFFF' : '#333D4B'}
                    fontWeight={700}
                  >
                    {region.shortName}
                  </tspan>
                  <tspan
                    dx="2.5"
                    fill={
                      isSelected
                        ? '#5EEAD4'
                        : regYears <= 6.5 && mapLayer === 'living_cost'
                          ? '#008A5C'
                          : regYears >= 9.0 && mapLayer === 'living_cost'
                            ? '#D95C26'
                            : '#4E5968'
                    }
                    fontWeight={700}
                  >
                    {metricText}
                  </tspan>
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* 하단 심플 범례 및 데이터 기준 */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 pt-2">
        <div className="inline-flex items-center gap-3 rounded-[12px] bg-white/95 border border-[#E5E8EB] px-3.5 py-2 text-[11.5px] text-[#4E5968]">
          <span className="font-semibold text-[#191F28]">
            {mapLayer === 'living_cost'
              ? '예상 소요기간'
              : mapLayer === 'medical_infra'
                ? '의료 접근성 점수'
                : '세제 혜택 점수'}
          </span>
          {mapLayer === 'living_cost' ? (
            <div className="flex items-center gap-2.5 text-[11px] text-[#6B7684]">
              <span className="inline-flex items-center gap-1">
                <i className="size-2.5 rounded-[3px] bg-[#9BE4C8] inline-block" /> 6년대 이하
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="size-2.5 rounded-[3px] bg-[#F7E3C6] inline-block" /> 7~8년대
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="size-2.5 rounded-[3px] bg-[#F4B393] inline-block" /> 9년 이상
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-[11px] text-[#6B7684]">
              <span className="inline-flex items-center gap-1">
                <i className="size-2.5 rounded-[3px] bg-[#8CE0C2] inline-block" /> 우수(85+)
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="size-2.5 rounded-[3px] bg-[#EFE9D8] inline-block" /> 보통
              </span>
            </div>
          )}
        </div>

        <span className="text-[11.5px] font-medium text-[#6B7684] bg-white/85 rounded-[10px] px-2.5 py-1.5 border border-[#E5E8EB]/80">
          통계청 KOSIS 생활물가 · 국토부 실거래 ({updatedQuarter})
        </span>
      </div>
    </section>
  );
}
