export interface PartnerOfferItem {
  id: 'pension_savings' | 'irp' | 'isa';
  category: string;
  title: string;
  keyBenefit: string;
  checklist: string[];
  ctaLabel: string;
  href: string;
  isExternal: boolean;
}

const pensionUrl = process.env.NEXT_PUBLIC_PARTNER_PENSION_URL;
const irpUrl = process.env.NEXT_PUBLIC_PARTNER_IRP_URL;
const isaUrl = process.env.NEXT_PUBLIC_PARTNER_ISA_URL;

export const MONETIZATION_CONFIG = {
  adsenseClientId: process.env.NEXT_PUBLIC_ADSENSE_ID || '',
  offers: [
    {
      id: 'pension_savings',
      category: '연금저축펀드',
      title: '국내상장 미국 ETF 적립용 연금저축',
      keyBenefit: '연 최대 600만원 세액공제 · 중도인출 유연',
      checklist: [
        '국내상장 S&P500·나스닥100 ETF 매매수수료 우대 여부',
        '배당금 15.4% 원천징수 없이 전액 재투자 가능한지 확인',
      ],
      ctaLabel: pensionUrl ? '수수료 우대 혜택 확인' : '활용 방법 자세히 보기',
      href: pensionUrl || '/methodology',
      isExternal: Boolean(pensionUrl),
    },
    {
      id: 'irp',
      category: '개인형 퇴직연금 (IRP)',
      title: '연말정산 환급 한도 채우는 비대면 IRP',
      keyBenefit: '합산 900만원 세액공제 · 관리수수료 면제 체크',
      checklist: [
        '비대면 개설 시 운용·자산관리 수수료 평생 무료 여부 필수 확인',
        '위험자산(주식형) 70% + 안전자산(TDF·채권) 30% 조합 가능 여부',
      ],
      ctaLabel: irpUrl ? '비대면 수수료 무료 확인' : '인출·절세 전략 보기',
      href: irpUrl || '/methodology',
      isExternal: Boolean(irpUrl),
    },
    {
      id: 'isa',
      category: '중개형 ISA',
      title: '3년 만기 비과세 · 분리과세 만능 계좌',
      keyBenefit: '순이익 비과세 + 초과분 9.9% 분리과세',
      checklist: [
        '만기 자금 연금계좌 이체 시 이체액 10%(최대 300만) 추가 공제 활용',
        '국내 고배당주 및 해외지수 ETF 매매 우대 수수료 적용 여부',
      ],
      ctaLabel: isaUrl ? '개설 이벤트 확인하기' : '건보료 방어 팁 보기',
      href: isaUrl || '/methodology',
      isExternal: Boolean(isaUrl),
    },
  ] satisfies PartnerOfferItem[],
} as const;
