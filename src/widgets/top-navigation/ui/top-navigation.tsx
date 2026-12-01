'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CurrentAgeInput, HouseholdTypeToggle } from '@/features/select-household-type';
import { PortfolioUrlHydrator, ShareSimulationButton } from '@/features/share-simulation-url';
import { cn } from '@/shared/lib';

const NAV_TABS = [
  { href: '/', label: '은퇴 시뮬레이션' },
  { href: '/projection', label: '미래 자산 · IRP/ISA 계산기' },
  { href: '/backtest', label: '과거 수익률 백테스트' },
  { href: '/arbitrage', label: '전국 17개 시도 비교' },
  { href: '/methodology', label: '계산 기준' },
] as const;

export function TopNavigation() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 w-full bg-white border-b border-[#E5E8EB] no-print">
      <PortfolioUrlHydrator />
      <div className="max-w-[1680px] mx-auto px-4 sm:px-5 h-[52px] flex items-center justify-between gap-4">
        {/* 좌측 브랜드 워드마크 및 메인 네비게이션 */}
        <div className="flex items-center gap-6 min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <span className="inline-flex size-6.5 items-center justify-center rounded-[8px] bg-[#191F28] text-white font-black text-[12px] tracking-tighter">
              HF
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15px] font-bold tracking-[-0.03em] text-[#191F28]">
                호라이즌 파이어
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-0.5 h-[52px]">
            {NAV_TABS.map((tab) => {
              const isActive =
                tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    'relative h-full inline-flex items-center px-3.5 text-[14px] transition-colors',
                    isActive
                      ? 'font-bold text-[#191F28]'
                      : 'font-medium text-[#6B7684] hover:text-[#191F28]'
                  )}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-3.5 right-3.5 h-[2px] bg-[#191F28]" />
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* 우측 실제 기능 컨트롤 */}
        <div className="flex items-center gap-2 shrink-0">
          <CurrentAgeInput variant="header" />
          <HouseholdTypeToggle />
          <ShareSimulationButton />
        </div>
      </div>

      {/* 모바일 네비게이션 */}
      <div className="flex md:hidden items-center px-4 h-10 border-t border-[#F2F4F6] bg-white overflow-x-auto gap-4">
        {NAV_TABS.map((tab) => {
          const isActive =
            tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'relative h-full inline-flex items-center text-[13px] whitespace-nowrap',
                isActive ? 'font-bold text-[#191F28]' : 'font-medium text-[#8B95A1]'
              )}
            >
              {tab.label}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#191F28]" />
              )}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
