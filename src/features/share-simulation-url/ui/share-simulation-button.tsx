'use client';

import { useEffect } from 'react';
import { Link2 } from 'lucide-react';
import { toast } from 'sonner';
import { serializePortfolioToQuery, usePortfolioStore } from '@/entities/portfolio';
import { trackEvent } from '@/shared/lib';

export function ShareSimulationButton() {
  const handleShare = async () => {
    const state = usePortfolioStore.getState();
    const queryString = serializePortfolioToQuery(state);
    const shareUrl = `${window.location.origin}${window.location.pathname}?${queryString}`;

    window.history.replaceState(null, '', `?${queryString}`);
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
    if (typeof window === 'undefined') return;
    // 1. 먼저 브라우저 localStorage에 저장된 사용자 조건 복원
    void usePortfolioStore.persist.rehydrate();

    // 2. 공유 URL 쿼리스트링이 있으면 최우선 적용
    const params = new URLSearchParams(window.location.search);
    if (params.toString().length > 0) {
      hydrateFromSearchParams(params);
    }
  }, [hydrateFromSearchParams]);

  return null;
}
