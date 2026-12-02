export function SystemFooter() {
  return (
    <footer className="w-full border-t border-[#E6E3DC] bg-[#FAF9F6] py-2.5 px-4 sm:px-6 text-[11.5px] text-[#8A8D93] shrink-0 no-print">
      <div className="max-w-[1680px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <span className="font-semibold text-[#3D4047]">호라이즌 파이어 · Horizon FIRE</span>
        <span className="text-[#8A8D93] truncate">
          통계청 가계금융복지조사·생활물가지수 및 국토교통부 실거래가 기반 참고 시뮬레이션입니다.
        </span>
      </div>
    </footer>
  );
}
