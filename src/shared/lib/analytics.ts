export type AnalyticsEventName =
  | 'page_view'
  | 'region_select'
  | 'strategy_change'
  | 'share_simulation'
  | 'share_report_card_download'
  | 'share_report_card_native'
  | 'booster_tip_click'
  | 'partner_cta_click'
  | 'csv_download';

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export function trackEvent(
  name: AnalyticsEventName,
  params: Record<string, string | number | boolean> = {}
) {
  if (typeof window === 'undefined') return;

  try {
    // Google Analytics 4 (NEXT_PUBLIC_GA_ID 설정 시 자동 전송, 기본 트래픽은 Vercel Analytics가 수집)
    if (typeof window.gtag === 'function') {
      window.gtag('event', name, params);
    }
  } catch {
    // 분석 이벤트 실패가 서비스 동작에 영향을 주지 않도록 무시
  }
}
