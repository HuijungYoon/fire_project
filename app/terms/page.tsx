import type { Metadata } from 'next';
import Link from 'next/link';
import { SystemFooter } from '@/widgets/system-footer';
import { TopNavigation } from '@/widgets/top-navigation';

export const metadata: Metadata = {
  title: '이용약관 및 면책 고지',
  description:
    '호라이즌 파이어(Horizon FIRE) 서비스 이용약관, 금융 시뮬레이션 면책 고지 및 제휴 표시 기준을 안내합니다.',
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <TopNavigation />

      <main className="flex-1 w-full max-w-[860px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <article className="service-card p-6 sm:p-8 space-y-6 text-[#2B2D33] leading-relaxed">
          <header className="border-b border-[#EFECE6] pb-4 space-y-1.5">
            <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[#141518]">
              이용약관 및 면책 고지
            </h1>
            <p className="text-[12.5px] text-[#8A8D93]">시행일: 2026년 12월 2일</p>
          </header>

          <section className="space-y-2 text-[14px]">
            <h2 className="text-[16px] font-bold text-[#141518]">1. 서비스의 목적 및 성격</h2>
            <p>
              호라이즌 파이어(이하 &ldquo;서비스&rdquo;)는 대한민국 직장인과 가구의 은퇴 계획
              수립을 돕기 위해 통계청 가계금융복지조사, 가계동향조사, 국토교통부 실거래가 및
              과거 시장 데이터를 기반으로 제작된 <strong>참고용 금융 시뮬레이션 도구</strong>입니다.
            </p>
          </section>

          <section className="space-y-2 text-[14px]">
            <h2 className="text-[16px] font-bold text-[#141518]">
              2. 투자 권유 아님 및 결과의 한계 (면책 고지)
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-[#4A4D55]">
              <li>
                본 서비스에서 제공하는 은퇴 예상 시점, 몬테카를로 자산 유지 확률, 과거 백테스트,
                세액공제 및 연금 추정치는 가정에 기반한 <strong>수학적 추정치</strong>이며 미래의
                수익이나 자산 보전을 보장하지 않습니다.
              </li>
              <li>
                본 서비스는 특정 금융투자상품, 예·적금, 보험, 연금 상품의 매수·매도 또는 가입을
                권유하는 투자자문·금융상품판매대리 서비스가 아닙니다.
              </li>
              <li>
                실제 세금, 건강보험료(지역가입자 전환), 국민연금 수령액은 개인별 소득·재산·법령
                개정에 따라 크게 달라질 수 있으므로, 최종 의사결정 전 국세청·국민연금공단 또는
                전문가의 확인을 권장합니다.
              </li>
              <li>
                서비스의 시뮬레이션 결과를 바탕으로 내린 투자·은퇴·이주 결정에 대한 책임은 이용자
                본인에게 있습니다.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-[14px]">
            <h2 className="text-[16px] font-bold text-[#141518]">3. 광고 및 제휴 링크 고지</h2>
            <p>
              서비스의 무료 운영을 위해 페이지 내에 Google AdSense 광고 또는 도서·금융 정보 관련
              제휴 링크가 포함될 수 있습니다. 제휴 링크가 포함된 경우 해당 영역에 제휴 사실을
              명확히 표기하며, 이용자가 제휴 링크를 통해 상품을 이용하는 경우 서비스 운영자가
              일정액의 수수료를 제공받을 수 있습니다.
            </p>
          </section>

          <section className="space-y-2 text-[14px]">
            <h2 className="text-[16px] font-bold text-[#141518]">4. 지식재산권 및 서비스 변경</h2>
            <p>
              서비스의 UI, 시뮬레이션 로직, 콘텐츠에 대한 권리는 운영자에게 있으며, 서비스의
              기능·데이터 기준은 사전 예고 없이 개선되거나 변경될 수 있습니다.
            </p>
          </section>

          <div className="pt-4 border-t border-[#EFECE6] flex items-center gap-4 text-[13px]">
            <Link href="/" className="font-semibold text-[#0D6E52] hover:underline">
              ← 시뮬레이션으로 돌아가기
            </Link>
            <Link href="/privacy" className="text-[#666970] hover:text-[#141518] hover:underline">
              개인정보처리방침 보기
            </Link>
            <Link
              href="/methodology"
              className="text-[#666970] hover:text-[#141518] hover:underline"
            >
              계산 기준 보기
            </Link>
          </div>
        </article>
      </main>

      <SystemFooter />
    </div>
  );
}
