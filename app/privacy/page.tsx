import type { Metadata } from 'next';
import Link from 'next/link';
import { SystemFooter } from '@/widgets/system-footer';
import { TopNavigation } from '@/widgets/top-navigation';

export const metadata: Metadata = {
  title: '개인정보처리방침',
  description:
    '호라이즌 파이어(Horizon FIRE)의 개인정보 처리, 브라우저 로컬 저장(localStorage), 분석 및 광고 쿠키 사용 기준을 안내합니다.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <TopNavigation />

      <main className="flex-1 w-full max-w-[860px] mx-auto px-4 sm:px-6 py-8 sm:py-10">
        <article className="service-card p-6 sm:p-8 space-y-6 text-[#2B2D33] leading-relaxed">
          <header className="border-b border-[#EFECE6] pb-4 space-y-1.5">
            <h1 className="text-[24px] sm:text-[28px] font-bold tracking-[-0.03em] text-[#141518]">
              개인정보처리방침
            </h1>
            <p className="text-[12.5px] text-[#8A8D93]">시행일: 2026년 12월 2일</p>
          </header>

          <section className="space-y-2 text-[14px]">
            <h2 className="text-[16px] font-bold text-[#141518]">
              1. 개인정보의 수집 및 서버 저장 여부
            </h2>
            <p>
              호라이즌 파이어(이하 &ldquo;서비스&rdquo;)는 회원가입이나 로그인을 요구하지 않으며,
              이용자가 시뮬레이션을 위해 입력하는 나이, 순자산, 월 생활비, 월 저축액, 주택담보대출,
              연금 등의 재무 정보는 <strong>서버로 전송되거나 저장되지 않습니다.</strong> 모든
              계산은 이용자의 브라우저 내에서만 처리됩니다.
            </p>
          </section>

          <section className="space-y-2 text-[14px]">
            <h2 className="text-[16px] font-bold text-[#141518]">
              2. 브라우저 로컬 저장소(localStorage) 이용
            </h2>
            <p>
              서비스는 재방문 시 입력 편의를 제공하기 위해 이용자가 설정한 시뮬레이션 조건을
              브라우저의 로컬 저장소(<code>localStorage</code>)에 자동 저장합니다. 이용자는
              브라우저 설정에서 저장 데이터를 언제든 삭제하거나, 화면의 초기화 기능을 통해 기본값으로
              되돌릴 수 있습니다.
            </p>
          </section>

          <section className="space-y-2 text-[14px]">
            <h2 className="text-[16px] font-bold text-[#141518]">
              3. 접속 통계 및 제3자 광고·분석 서비스
            </h2>
            <p>
              서비스 품질 개선과 운영을 위해 아래와 같은 비식별 접속 통계 및 광고 서비스가 사용될
              수 있습니다.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-[#4A4D55]">
              <li>
                <strong>Vercel Web Analytics</strong>: 쿠키 없이 개인을 식별할 수 없는 페이지뷰 및
                유입 경로 통계를 집계합니다.
              </li>
              <li>
                <strong>Google Analytics / Google AdSense</strong>: 서비스 운영 및 맞춤형 광고
                게재를 위해 쿠키(Cookie)를 사용할 수 있습니다. 이용자는 Google 광고 설정(
                <a
                  href="https://adssettings.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#0D6E52] underline underline-offset-2"
                >
                  adssettings.google.com
                </a>
                ) 또는 브라우저 쿠키 차단 기능을 통해 맞춤형 광고를 거부할 수 있습니다.
              </li>
            </ul>
          </section>

          <section className="space-y-2 text-[14px]">
            <h2 className="text-[16px] font-bold text-[#141518]">4. 공유 링크 이용 시 유의사항</h2>
            <p>
              &ldquo;조건 공유&rdquo; 기능을 사용하면 현재 입력한 시뮬레이션 수치가 URL
              쿼리스트링에 포함됩니다. 외부에 링크를 공유할 때는 본인의 실제 재무 수치가 노출되지
              않도록 주의하시기 바라며, 금액 비공개가 필요한 경우 &ldquo;금액 숨기고 공유&rdquo;
              리포트 카드 기능을 이용해 주세요.
            </p>
          </section>

          <section className="space-y-2 text-[14px]">
            <h2 className="text-[16px] font-bold text-[#141518]">5. 문의 및 방침 변경</h2>
            <p>
              개인정보 처리와 관련한 문의나 오류 제보는 프로젝트 공식 저장소 이슈(GitHub)를 통해
              접수하실 수 있으며, 법령 또는 서비스 변경에 따라 본 방침이 개정되는 경우 본 페이지를
              통해 공지합니다.
            </p>
          </section>

          <div className="pt-4 border-t border-[#EFECE6] flex items-center gap-4 text-[13px]">
            <Link href="/" className="font-semibold text-[#0D6E52] hover:underline">
              ← 시뮬레이션으로 돌아가기
            </Link>
            <Link href="/terms" className="text-[#666970] hover:text-[#141518] hover:underline">
              이용약관 보기
            </Link>
          </div>
        </article>
      </main>

      <SystemFooter />
    </div>
  );
}
