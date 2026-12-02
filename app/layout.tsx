import type { Metadata, Viewport } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { AppProvider } from '@/app/providers';
import '@/app/styles/globals.css';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://fireproject.vercel.app';
const GOOGLE_VERIFICATION = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
const NAVER_VERIFICATION =
  process.env.NEXT_PUBLIC_NAVER_SITE_VERIFICATION || '457d3a51d5a429c4ebf7f17e098cfc8d2a865138';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#F7F6F2',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: '호라이즌 파이어 — 대한민국 직장인을 위한 은퇴 가능성 분석 플랫폼',
    template: '%s | 호라이즌 파이어',
  },
  description:
    '은퇴 후 30~40년 자산 유지 확률(몬테카를로 시뮬레이션), 보수·중립·낙관 실질수익률 비교, 주담대·자녀 양육비·국민연금 현금흐름, 전국 17개 시도별 은퇴 비교까지 한눈에 분석하세요.',
  keywords: [
    '은퇴 계산기',
    '파이어족 계산기',
    '순자산 상위 퍼센트',
    '30대 순자산 상위',
    '40대 순자산 상위',
    '수저 테스트',
    '연금저축 IRP ISA 계산기',
    '미국주식 백테스트',
    'S&P500 적립식 계산기',
  ],
  openGraph: {
    type: 'website',
    locale: 'ko_KR',
    url: SITE_URL,
    siteName: '호라이즌 파이어',
    title: '내 순자산은 상위 몇 %일까? — 지역별 은퇴 & 절세계좌 계산기',
    description:
      '통계청 기준 내 수저 등급부터 17개 시도별 은퇴 시점, 예·적금 vs 미국주식 백테스트, IRP·ISA 추가 복리까지 5초 만에 확인하세요.',
  },
  twitter: {
    card: 'summary_large_image',
    title: '내 순자산은 상위 몇 %일까? — 호라이즌 파이어',
    description:
      '수저 등급 진단 · 17개 시도 은퇴 시점 · 미국주식 백테스트 · 연금저축/IRP/ISA 복리 계산기',
  },
  verification: {
    ...(GOOGLE_VERIFICATION ? { google: GOOGLE_VERIFICATION } : {}),
    ...(NAVER_VERIFICATION
      ? { other: { 'naver-site-verification': NAVER_VERIFICATION } }
      : {}),
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko">
      <head>
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body>
        <AppProvider>{children}</AppProvider>
        <Analytics />
      </body>
    </html>
  );
}
