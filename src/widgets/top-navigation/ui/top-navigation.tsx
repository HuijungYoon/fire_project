'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { CurrentAgeInput, HouseholdTypeToggle } from '@/features/select-household-type';
import { PortfolioUrlHydrator, ShareSimulationButton } from '@/features/share-simulation-url';
import { cn } from '@/shared/lib';

export type NavModalKey = 'survival' | 'projection' | 'backtest' | 'booster' | 'methodology';

interface TopNavigationProps {
  onOpenModal?: (modal: NavModalKey) => void;
}

const NAV_TABS: { href: string; modalKey?: NavModalKey; label: string }[] = [
  { href: '/', label: '은퇴 시뮬레이션' },
  { href: '/#survival', modalKey: 'survival', label: '생존확률 · 현금흐름' },
  { href: '/projection', modalKey: 'projection', label: '미래 자산 · IRP/ISA' },
  { href: '/backtest', modalKey: 'backtest', label: '과거 백테스트' },
  { href: '/arbitrage', modalKey: 'booster', label: '17개 시도 비교' },
  { href: '/methodology', modalKey: 'methodology', label: '계산 기준' },
];

export function TopNavigation({ onOpenModal }: TopNavigationProps = {}) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 w-full bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E6E3DC] shrink-0 no-print">
      <PortfolioUrlHydrator />
      <div className="max-w-[1680px] mx-auto px-4 sm:px-5 h-[50px] flex items-center justify-between gap-4">
        {/* 좌측 브랜드 워드마크 및 메인 네비게이션 */}
        <div className="flex items-center gap-6 min-w-0">
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <svg
              width="22"
              height="22"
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
            <span className="text-[15px] font-bold tracking-[-0.03em] text-[#141518]">
              호라이즌 파이어
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-0.5 h-[50px]">
            {NAV_TABS.map((tab) => {
              const isActive =
                tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);

              if (onOpenModal && tab.modalKey) {
                return (
                  <button
                    key={tab.label}
                    type="button"
                    onClick={() => onOpenModal(tab.modalKey!)}
                    className="h-8 rounded-lg px-2.5 text-[13px] font-medium text-[#666970] hover:text-[#141518] hover:bg-[#EFECE6]/70 transition-colors cursor-pointer"
                  >
                    {tab.label}
                  </button>
                );
              }

              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    'relative h-full inline-flex items-center px-2.5 text-[13px] transition-colors',
                    isActive
                      ? 'font-semibold text-[#141518]'
                      : 'font-medium text-[#666970] hover:text-[#141518]'
                  )}
                >
                  {tab.label}
                  {isActive && (
                    <span className="absolute bottom-0 left-2.5 right-2.5 h-[2px] bg-[#0D6E52] rounded-full" />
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
      <div className="flex lg:hidden items-center px-4 h-9 border-t border-[#EFECE6] bg-[#FAF9F6] overflow-x-auto no-scrollbar gap-3.5">
        {NAV_TABS.map((tab) => {
          const isActive =
            tab.href === '/' ? pathname === '/' : pathname.startsWith(tab.href);

          if (onOpenModal && tab.modalKey) {
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => onOpenModal(tab.modalKey!)}
                className="text-[12.5px] font-medium text-[#666970] hover:text-[#141518] whitespace-nowrap cursor-pointer"
              >
                {tab.label}
              </button>
            );
          }

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                'relative h-full inline-flex items-center text-[12.5px] whitespace-nowrap',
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
