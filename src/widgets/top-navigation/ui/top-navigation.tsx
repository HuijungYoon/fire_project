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
    <header className="sticky top-0 z-30 w-full bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E6E3DC] no-print">
      <PortfolioUrlHydrator />
      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 h-[56px] flex items-center justify-between gap-4">
        {/* 좌측 브랜드 워드마크 및 메인 네비게이션 */}
        <div className="flex items-center gap-7 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="shrink-0"
              aria-hidden="true"
            >
              <path
                d="M4.5 15.5C4.5 11.3579 7.85786 8 12 8C16.1421 8 19.5 11.3579 19.5 15.5"
                fill="#0D6E52"
                fillOpacity="0.16"
              />
              <path
                d="M7 15.5C7 12.7386 9.23858 10.5 12 10.5C14.7614 10.5 17 12.7386 17 15.5"
                fill="#0D6E52"
              />
              <line
                x1="2.5"
                y1="16.5"
                x2="21.5"
                y2="16.5"
                stroke="#141518"
                strokeWidth="1.75"
                strokeLinecap="round"
              />
            </svg>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[15.5px] font-bold tracking-[-0.03em] text-[#141518]">
                호라이즌 파이어
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1 h-[56px]">
            {NAV_TABS.map((tab) => {
              const isActive =
                tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    'relative h-full inline-flex items-center px-3 text-[13.5px] transition-colors',
                    isActive
                      ? 'font-semibold text-[#141518]'
                      : 'font-medium text-[#666970] hover:text-[#141518]'
                  )}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#0D6E52] rounded-full" />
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
      <div className="flex md:hidden items-center px-4 h-10 border-t border-[#EFECE6] bg-[#FAF9F6] overflow-x-auto no-scrollbar gap-4">
        {NAV_TABS.map((tab) => {
          const isActive =
            tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'relative h-full inline-flex items-center text-[13px] whitespace-nowrap',
                isActive ? 'font-semibold text-[#141518]' : 'font-medium text-[#8A8D93]'
              )}
            >
              {tab.label}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0D6E52] rounded-full" />
              )}
            </Link>
          );
        })}
      </div>
    </header>
  );
}
