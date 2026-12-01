import { ImageResponse } from 'next/og';

export const alt = '호라이즌 파이어 — 내 자산 상위 몇 % · 몇 년 뒤 은퇴할까?';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          background: 'linear-gradient(135deg, #191F28 0%, #111827 65%, #064E3B 100%)',
          color: '#FFFFFF',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Brand Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: '#009966',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '24px',
                fontWeight: 900,
                color: '#FFFFFF',
              }}
            >
              HF
            </div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#E5E8EB' }}>
              호라이즌 파이어
            </div>
          </div>

          <div
            style={{
              padding: '10px 22px',
              borderRadius: '999px',
              background: 'rgba(52, 211, 153, 0.16)',
              border: '1px solid rgba(52, 211, 153, 0.35)',
              color: '#6EE7B7',
              fontSize: '20px',
              fontWeight: 700,
            }}
          >
            통계청 · 국토부 실거래 데이터 반영
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div
            style={{
              fontSize: '64px',
              fontWeight: 800,
              lineHeight: 1.18,
              letterSpacing: '-0.03em',
              color: '#FFFFFF',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <span>내 나이·순자산은 상위 몇 %일까?</span>
            <span style={{ color: '#34D399' }}>전국 17개 시도별 은퇴 시점 계산기</span>
          </div>
          <div style={{ fontSize: '26px', color: '#9CA6B2', fontWeight: 500 }}>
            수저 등급 진단 · 예적금 vs 미국주식 백테스트 · 연금저축·IRP·ISA 절세 복리 비교
          </div>
        </div>

        {/* Bottom Feature Pills */}
        <div style={{ display: 'flex', gap: '16px' }}>
          {[
            '또래 대비 순자산 상위 %',
            '서울 vs 지방 은퇴자금 비교',
            '20년 S&P500 · 나스닥 백테스트',
            'IRP · ISA 추가 복리 계산',
          ].map((label) => (
            <div
              key={label}
              style={{
                padding: '14px 24px',
                borderRadius: '16px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                fontSize: '20px',
                fontWeight: 600,
                color: '#F3F4F6',
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
