import type { AssetAllocationWeights, StrategyPresetId } from '@/entities/portfolio';

export type { AssetAllocationWeights, StrategyPresetId };

export interface StrategyPresetMeta {
  id: StrategyPresetId;
  label: string;
  shortLabel: string;
  summary: string;
  riskLabel: string;
  expectedNominalReturn: number; // 전방 시뮬레이션용 장기 기대 연수익률
  weights: AssetAllocationWeights;
}

export const STRATEGY_PRESETS: Record<StrategyPresetId, StrategyPresetMeta> = {
  deposit: {
    id: 'deposit',
    label: '시중은행 예·적금',
    shortLabel: '예·적금',
    summary: '원금 손실 위험은 없지만 이자소득세(15.4%)와 물가상승률 차감 시 실질 자산 증식이 느립니다.',
    riskLabel: '초저위험 · 원금보장',
    expectedNominalReturn: 0.032, // 세후 실효 약 2.8~3.2%
    weights: { deposit: 100, sp500: 0, nasdaq: 0, dividendBond: 0 },
  },
  balanced: {
    id: 'balanced',
    label: '글로벌 자산배분 (기본)',
    shortLabel: '글로벌 분산',
    summary: '미국 대표지수(60%)와 예금·채권(40%)을 혼합해 하락장 방어력과 장기 복리를 함께 추구합니다.',
    riskLabel: '중위험 · 표준형',
    expectedNominalReturn: 0.0915,
    weights: { deposit: 20, sp500: 50, nasdaq: 10, dividendBond: 20 },
  },
  sp500: {
    id: 'sp500',
    label: '미국 S&P 500 지수',
    shortLabel: '미국 S&P500',
    summary: '미국 대형 우량주 500개에 투자합니다. 경제 위기 시 달러 강세(환쿠션)가 원화 기준 하락폭을 줄여줍니다.',
    riskLabel: '중고위험 · 장기우상향',
    expectedNominalReturn: 0.108,
    weights: { deposit: 0, sp500: 100, nasdaq: 0, dividendBond: 0 },
  },
  nasdaq100: {
    id: 'nasdaq100',
    label: '미국 나스닥 100',
    shortLabel: '미국 나스닥',
    summary: '미국 빅테크·기술주 중심 고성장 전략입니다. 장기 수익률이 가장 높지만 하락장 변동성이 큽니다.',
    riskLabel: '고위험 · 고수익',
    expectedNominalReturn: 0.128,
    weights: { deposit: 0, sp500: 0, nasdaq: 100, dividendBond: 0 },
  },
  dividend: {
    id: 'dividend',
    label: '미국 배당성장 · 채권',
    shortLabel: '배당·채권',
    summary: '배당성장 ETF(SCHD 등)와 국채·예금을 결합해 은퇴 전후 안정적인 현금흐름을 만듭니다.',
    riskLabel: '중저위험 · 인컴형',
    expectedNominalReturn: 0.078,
    weights: { deposit: 20, sp500: 20, nasdaq: 0, dividendBond: 60 },
  },
  custom: {
    id: 'custom',
    label: '직접 비중 설정',
    shortLabel: '직접 배분',
    summary: '예·적금, 미국 S&P 500, 나스닥 100, 배당·채권 비중을 직접 조합해 시뮬레이션합니다.',
    riskLabel: '사용자 맞춤',
    expectedNominalReturn: 0.0915,
    weights: { deposit: 30, sp500: 40, nasdaq: 20, dividendBond: 10 },
  },
};

export interface HistoricalYearReturn {
  year: number;
  depositReturn: number; // 한국 시중은행 정기예금 연평균 금리 (세전 기준, 한국은행 ECOS 참고)
  sp500KrwReturn: number; // S&P 500 총수익률 (배당재투자 + 원/달러 환율 변동 반영 원화 수익률)
  nasdaqKrwReturn: number; // 나스닥 100 총수익률 (원/달러 환율 변동 반영 원화 수익률)
  dividendBondKrwReturn: number; // 미국 배당성장 + 중기국채 혼합 원화 수익률
  koreaCpi: number; // 통계청 연간 소비자물가상승률
  marketEvent?: string;
}

/**
 * 2005 ~ 2024년 (20개년) 한국 투자자 원화(KRW) 환산 실제 역사적 수익률 근사 시계열
 * - 2008 금융위기 당시 S&P500 달러 기준 -37%였으나 원/달러 환율 급등(+34%)으로 원화 기준 손실이 크게 완화된 실제 환쿠션 현상 반영
 * - 2022 금리인상기, 2020 코로나 팬데믹, 2023~2024 AI 강세장 실제 흐름 반영
 */
export const HISTORICAL_RETURNS_2005_2024: HistoricalYearReturn[] = [
  {
    year: 2005,
    depositReturn: 0.037,
    sp500KrwReturn: 0.024,
    nasdaqKrwReturn: -0.008,
    dividendBondKrwReturn: 0.029,
    koreaCpi: 0.028,
  },
  {
    year: 2006,
    depositReturn: 0.044,
    sp500KrwReturn: 0.068,
    nasdaqKrwReturn: -0.012,
    dividendBondKrwReturn: 0.052,
    koreaCpi: 0.022,
  },
  {
    year: 2007,
    depositReturn: 0.051,
    sp500KrwReturn: 0.063,
    nasdaqKrwReturn: 0.198,
    dividendBondKrwReturn: 0.064,
    koreaCpi: 0.025,
  },
  {
    year: 2008,
    depositReturn: 0.057,
    sp500KrwReturn: -0.158,
    nasdaqKrwReturn: -0.224,
    dividendBondKrwReturn: -0.035,
    koreaCpi: 0.047,
    marketEvent: '글로벌 금융위기 (환율 방어 작동)',
  },
  {
    year: 2009,
    depositReturn: 0.035,
    sp500KrwReturn: 0.168,
    nasdaqKrwReturn: 0.425,
    dividendBondKrwReturn: 0.112,
    koreaCpi: 0.028,
    marketEvent: '금융위기 이후 반등장',
  },
  {
    year: 2010,
    depositReturn: 0.032,
    sp500KrwReturn: 0.121,
    nasdaqKrwReturn: 0.169,
    dividendBondKrwReturn: 0.098,
    koreaCpi: 0.029,
  },
  {
    year: 2011,
    depositReturn: 0.037,
    sp500KrwReturn: 0.038,
    nasdaqKrwReturn: 0.054,
    dividendBondKrwReturn: 0.089,
    koreaCpi: 0.04,
    marketEvent: '유럽 재정위기 · 미국 신용등급 강등',
  },
  {
    year: 2012,
    depositReturn: 0.034,
    sp500KrwReturn: 0.078,
    nasdaqKrwReturn: 0.096,
    dividendBondKrwReturn: 0.064,
    koreaCpi: 0.022,
  },
  {
    year: 2013,
    depositReturn: 0.027,
    sp500KrwReturn: 0.304,
    nasdaqKrwReturn: 0.348,
    dividendBondKrwReturn: 0.152,
    koreaCpi: 0.013,
  },
  {
    year: 2014,
    depositReturn: 0.024,
    sp500KrwReturn: 0.182,
    nasdaqKrwReturn: 0.241,
    dividendBondKrwReturn: 0.136,
    koreaCpi: 0.013,
  },
  {
    year: 2015,
    depositReturn: 0.018,
    sp500KrwReturn: 0.086,
    nasdaqKrwReturn: 0.172,
    dividendBondKrwReturn: 0.068,
    koreaCpi: 0.007,
  },
  {
    year: 2016,
    depositReturn: 0.015,
    sp500KrwReturn: 0.151,
    nasdaqKrwReturn: 0.104,
    dividendBondKrwReturn: 0.118,
    koreaCpi: 0.01,
  },
  {
    year: 2017,
    depositReturn: 0.016,
    sp500KrwReturn: 0.082,
    nasdaqKrwReturn: 0.184,
    dividendBondKrwReturn: 0.065,
    koreaCpi: 0.019,
  },
  {
    year: 2018,
    depositReturn: 0.019,
    sp500KrwReturn: -0.004,
    nasdaqKrwReturn: 0.039,
    dividendBondKrwReturn: 0.018,
    koreaCpi: 0.015,
    marketEvent: '미·중 무역분쟁',
  },
  {
    year: 2019,
    depositReturn: 0.017,
    sp500KrwReturn: 0.358,
    nasdaqKrwReturn: 0.436,
    dividendBondKrwReturn: 0.214,
    koreaCpi: 0.004,
  },
  {
    year: 2020,
    depositReturn: 0.01,
    sp500KrwReturn: 0.116,
    nasdaqKrwReturn: 0.402,
    dividendBondKrwReturn: 0.088,
    koreaCpi: 0.005,
    marketEvent: '코로나19 팬데믹 · 제로금리',
  },
  {
    year: 2021,
    depositReturn: 0.012,
    sp500KrwReturn: 0.394,
    nasdaqKrwReturn: 0.386,
    dividendBondKrwReturn: 0.242,
    koreaCpi: 0.025,
  },
  {
    year: 2022,
    depositReturn: 0.028,
    sp500KrwReturn: -0.128,
    nasdaqKrwReturn: -0.284,
    dividendBondKrwReturn: -0.046,
    koreaCpi: 0.051,
    marketEvent: '고물가 · 미국 기준금리 급등기',
  },
  {
    year: 2023,
    depositReturn: 0.036,
    sp500KrwReturn: 0.286,
    nasdaqKrwReturn: 0.568,
    dividendBondKrwReturn: 0.114,
    koreaCpi: 0.036,
    marketEvent: '생성형 AI 랠리 시작',
  },
  {
    year: 2024,
    depositReturn: 0.034,
    sp500KrwReturn: 0.382,
    nasdaqKrwReturn: 0.415,
    dividendBondKrwReturn: 0.186,
    koreaCpi: 0.023,
    marketEvent: '미국 대형주 · 환율 강세 지속',
  },
];
