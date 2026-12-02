'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { SystemFooter } from '@/widgets/system-footer';
import { TopNavigation } from '@/widgets/top-navigation';

export function MethodologyView() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <TopNavigation />

      <main className="flex-1 max-w-[1040px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold text-[#0D6E52]">시뮬레이션 산출 기준</p>
            <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[#141518] mt-0.5">
              어떻게 은퇴 시점과 필요 자금을 계산하나요?
            </h1>
          </div>

          <Link
            href="/"
            className="h-9 self-start sm:self-auto inline-flex items-center gap-1.5 rounded-[10px] bg-white border border-[#E6E3DC] px-3.5 text-[13px] font-semibold text-[#2B2D33] hover:bg-[#FAF9F6] transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>지도로 돌아가기</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="service-card p-6 space-y-2.5">
            <h2 className="text-[16px] font-bold text-[#141518]">
              1. 물가상승률을 차감한 현재 가치로 계산해요
            </h2>
            <p className="text-[13px] text-[#4A4D55] leading-relaxed">
              20년 뒤의 명목 금액은 물가 때문에 실제 체감 가치가 크게 떨어집니다. 호라이즌 파이어는
              통계청 지역별 생활물가지수(CPI)를 반영한 장기 물가상승률을 미리 차감해, 모든 금액을{' '}
              <strong className="text-[#141518]">오늘의 구매력 기준</strong>으로 보여줍니다.
            </p>
            <div className="rounded-[12px] bg-[#FAF9F6] p-3.5 text-[12px] text-[#2B2D33] font-mono leading-relaxed">
              필요 은퇴자금 = (희망 월 생활비 × 12개월) ÷ 안전인출률(3.8%)
            </div>
          </div>

          <div className="service-card p-6 space-y-2.5">
            <h2 className="text-[16px] font-bold text-[#141518]">
              2. 가구원 수와 전세환산 주거비를 함께 반영해요
            </h2>
            <p className="text-[13px] text-[#4A4D55] leading-relaxed">
              1인 가구부터 4+인 가구까지 통계청 가계동향조사의 가구원수별 균등화 지수와 주택 평형
              확장에 따른 전세환산 주거비를 지역별로 다르게 적용합니다. 가구원 수가 많을수록 수도권과
              지방 거점 도시 간의 은퇴자금 격차가 더 크게 벌어집니다.
            </p>
          </div>

          <div className="service-card p-6 space-y-2.5">
            <h2 className="text-[16px] font-bold text-[#141518]">
              3. 연금저축·IRP·ISA 절세 효과를 자동으로 더해요
            </h2>
            <p className="text-[13px] text-[#4A4D55] leading-relaxed">
              일반 과세 계좌만 이용할 때보다 연금저축·IRP 세액공제(연 13.2% 환급 재투자)와 중개형 ISA
              비과세·분리과세 혜택을 활용하면 은퇴 시점을 앞당길 수 있습니다. 계좌 활용 스위치만 켜면
              세법에 맞춰 자동으로 복리 계산에 반영됩니다.
            </p>
          </div>

          <div className="service-card p-6 space-y-2.5">
            <h2 className="text-[16px] font-bold text-[#141518]">
              4. 은퇴 후 건보료와 3층 연금 인출 순서 팁
            </h2>
            <p className="text-[13px] text-[#4A4D55] leading-relaxed">
              직장 퇴사 후 지역가입자 건강보험료 부담을 줄이려면 만 55세 이전에는 ISA 만기자금과
              비과세 원금 위주로 인출하고, 만 55세부터는 사적연금(연금저축·IRP), 만 65세부터는
              물가연동 국민연금을 연결하는 브릿지 전략이 유리합니다.
            </p>
          </div>
        </div>
      </main>

      <SystemFooter />
    </div>
  );
}
