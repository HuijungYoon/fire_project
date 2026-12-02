import Link from 'next/link';

export function SystemFooter() {
  return (
    <footer className="w-full border-t border-[#E6E3DC] bg-[#FAF9F6] py-3 px-4 sm:px-6 text-[11.5px] text-[#8A8D93] shrink-0 no-print">
      <div className="max-w-[1680px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-[#3D4047]">호라이즌 파이어 · Horizon FIRE</span>
          <span className="text-[#D2CEC6] hidden sm:inline">|</span>
          <nav className="flex items-center gap-3" aria-label="푸터 링크">
            <Link href="/methodology" className="hover:text-[#141518] transition-colors">
              계산 기준
            </Link>
            <Link href="/privacy" className="hover:text-[#141518] transition-colors">
              개인정보처리방침
            </Link>
            <Link href="/terms" className="hover:text-[#141518] transition-colors">
              이용약관
            </Link>
          </nav>
        </div>
        <span className="text-[#8A8D93] truncate">
          통계청 가계금융복지조사·생활물가지수 및 국토교통부 실거래가 기반 참고 시뮬레이션입니다.
        </span>
      </div>
    </footer>
  );
}
