'use client';

import { useEffect } from 'react';
import { Link2 } from 'lucide-react';
import { toast } from 'sonner';
import { serializePortfolioToQuery, usePortfolioStore } from '@/entities/portfolio';
import { trackEvent } from '@/shared/lib';

let hasBootstrappedPortfolio = false;

export function ShareSimulationButton() {
  const handleShare = async () => {
    const state = usePortfolioStore.getState();
    const queryString = serializePortfolioToQuery(state);
    const shareUrl = `${window.location.origin}/?${queryString}`;

    trackEvent('share_simulation', {
      region: state.selectedRegionId,
      strategy: state.investmentStrategy,
      age: state.advanced.currentAge,
    });

    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('현재 조건의 링크를 복사했어요', {
        description: '공유받은 사람도 같은 자산·가구원·지역 조건으로 바로 볼 수 있습니다.',
      });
    } catch {
      window.history.replaceState(null, '', `?${queryString}`);
      toast.info('주소창에 현재 시뮬레이션 조건이 반영되었습니다.');
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="h-9 inline-flex items-center gap-1.5 rounded-[10px] bg-[#F2EFE9] hover:bg-[#E6E3DC] px-2.5 sm:px-3 text-[12.5px] sm:text-[13px] font-semibold text-[#2B2D33] transition-colors cursor-pointer"
    >
      <Link2 className="size-3.5 text-[#4A4D55]" />
      <span className="hidden xs:inline sm:inline">조건 공유</span>
      <span className="inline sm:hidden">공유</span>
    </button>
  );
}

export function PortfolioUrlHydrator() {
  const hydrateFromSearchParams = usePortfolioStore((s) => s.hydrateFromSearchParams);

  useEffect(() => {
    if (typeof window === 'undefined' || hasBootstrappedPortfolio) return;
    hasBootstrappedPortfolio = true;

    // 1. 최초 1회만 localStorage 저장값 복원 (탭 이동 시 최신 수정값이 덮어써지지 않도록 보장)
    void usePortfolioStore.persist.rehydrate();

    // 2. 외부 공유 링크(?nw=... 등)로 진입한 경우 최초 1회 적용 후 URL 쿼리 정리
    const params = new URLSearchParams(window.location.search);
    if (params.has('nw') || params.has('region') || params.has('sav') || params.has('exp')) {
      hydrateFromSearchParams(params);
      window.history.replaceState(null, '', window.location.pathname);
    }
  }, [hydrateFromSearchParams]);

  return null;
}
