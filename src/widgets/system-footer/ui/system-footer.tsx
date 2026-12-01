export function SystemFooter() {
  return (
    <footer className="w-full border-t border-[#E5E8EB] bg-white py-2 px-4 sm:px-5 text-[11px] text-[#8B95A1] shrink-0 no-print">
      <div className="max-w-[1680px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <span className="font-semibold text-[#4E5968]">호라이즌 파이어 (Horizon FIRE)</span>
        <span className="text-[#8B95A1] truncate">
          통계청 가계금융복지조사·생활물가지수 및 국토교통부 실거래가 기반 참고 시뮬레이션입니다.
        </span>
      </div>
    </footer>
  );
}
