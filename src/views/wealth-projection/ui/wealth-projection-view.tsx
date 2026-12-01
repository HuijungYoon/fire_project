'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import {
  STRATEGY_PRESETS,
  useFireSimulation,
  type StrategyPresetId,
} from '@/entities/fire-simulation';
import { usePortfolioStore } from '@/entities/portfolio';
import { cn, formatKoreanCurrency, formatMonthlyManwon } from '@/shared/lib';
import {
  Slider,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui';
import { SystemFooter } from '@/widgets/system-footer';
import { TaxAccountChecklistSection } from '@/widgets/tax-account-checklist';
import { TopNavigation } from '@/widgets/top-navigation';

const QUICK_HORIZONS = [5, 10, 15, 20, 30] as const;
const QUICK_STRATEGIES: StrategyPresetId[] = [
  'deposit',
  'balanced',
  'sp500',
  'nasdaq100',
  'dividend',
];

export function WealthProjectionView() {
  const { simulation, portfolio } = useFireSimulation();
  const setCurrentNetWorth = usePortfolioStore((s) => s.setCurrentNetWorth);
  const setMonthlySavings = usePortfolioStore((s) => s.setMonthlySavings);
  const setProjectionHorizonYears = usePortfolioStore((s) => s.setProjectionHorizonYears);
  const setInvestmentStrategy = usePortfolioStore((s) => s.setInvestmentStrategy);
  const setAdvancedField = usePortfolioStore((s) => s.setAdvancedField);

  // 미래 통장 잔고 체감을 위해 기본값은 '명목 예상 금액', 버튼으로 '물가 차감 현재가치' 전환 가능
  const [valueMode, setValueMode] = useState<'nominal' | 'real'>('nominal');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const proj = simulation.forwardProjection;
  const split = proj.accountSplit;
  const activeStrategy = STRATEGY_PRESETS[portfolio.investmentStrategy];

  const isNominal = valueMode === 'nominal';
  const finalTaxAdv = isNominal ? proj.taxAdvantagedFinalNominal : proj.taxAdvantagedFinalReal;
  const finalGeneral = isNominal ? proj.generalFinalNominal : proj.generalFinalReal;
  const totalBonus = isNominal ? proj.totalBonusNominal : proj.totalBonusReal;
  const refundBenefit = isNominal ? proj.taxRefundBenefitNominal : proj.taxRefundBenefitReal;
  const deferralBenefit = isNominal ? proj.taxDeferralBenefitNominal : proj.taxDeferralBenefitReal;

  const anyTaxShelterOn =
    portfolio.advanced.usePensionSavings ||
    portfolio.advanced.useIrp ||
    portfolio.advanced.useIsaTaxFree;

  // 차트 데이터 구성 (0년차 시작점 포함)
  const chartData = [
    {
      yearOffset: 0,
      calendarYear: proj.points[0] ? proj.points[0].calendarYear - 1 : 2026,
      age: portfolio.advanced.currentAge,
      principal: portfolio.currentNetWorth,
      general: portfolio.currentNetWorth,
      taxAdv: portfolio.currentNetWorth,
      bonus: 0,
    },
    ...proj.points.map((p) => ({
      yearOffset: p.yearOffset,
      calendarYear: p.calendarYear,
      age: p.age,
      principal: p.principalCumulative,
      general: isNominal ? p.generalNominal : p.generalReal,
      taxAdv: isNominal ? p.taxAdvantagedNominal : p.taxAdvantagedReal,
      bonus: isNominal ? p.bonusNominal : p.bonusReal,
    })),
  ];

  const maxChartVal = Math.max(
    ...chartData.map((d) => Math.max(d.taxAdv, d.general, d.principal)),
    100_000_000
  );
  const svgW = 860;
  const svgH = 290;
  const padL = 16;
  const padR = 16;
  const padT = 20;
  const padB = 28;

  const getX = (idx: number) =>
    padL + (idx / Math.max(1, chartData.length - 1)) * (svgW - padL - padR);
  const getY = (val: number) =>
    svgH - padB - (val / Math.max(1, maxChartVal * 1.06)) * (svgH - padT - padB);

  const taxAdvLine = chartData
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(d.taxAdv).toFixed(1)}`)
    .join(' ');
  const generalLine = chartData
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(d.general).toFixed(1)}`)
    .join(' ');
  const principalLine = chartData
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${getX(i).toFixed(1)},${getY(d.principal).toFixed(1)}`)
    .join(' ');

  // 절세 보너스 면적 (절세계좌 곡선과 일반계좌 곡선 사이 영역 색칠)
  const generalReverse = [...chartData]
    .reverse()
    .map((d, revIdx) => {
      const origIdx = chartData.length - 1 - revIdx;
      return `L${getX(origIdx).toFixed(1)},${getY(d.general).toFixed(1)}`;
    })
    .join(' ');
  const bonusBandArea = `${taxAdvLine} ${generalReverse} Z`;

  const activePoint =
    hoveredIdx !== null ? chartData[hoveredIdx] : chartData[chartData.length - 1];

  const totalMonthlySplitSum = Math.max(
    1,
    split.monthlyPensionSavings + split.monthlyIrp + split.monthlyIsa + split.monthlyGeneral
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F4F6]">
      <TopNavigation />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* 상단 타이틀 */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold text-[#009966]">
              적립식 미래 자산 예측 · 연금저축 · IRP · 중개형 ISA 절세 비교
            </p>
            <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[#191F28] mt-0.5">
              지금 자금으로 매월 모으면 앞으로 얼마가 될까요?
            </h1>
          </div>

          <Link
            href="/"
            className="h-9 self-start sm:self-auto inline-flex items-center gap-1.5 rounded-[10px] bg-white border border-[#E5E8EB] px-3.5 text-[13px] font-semibold text-[#333D4B] hover:bg-[#F9FAFB] transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>은퇴 지도로 돌아가기</span>
          </Link>
        </div>

        {/* 상단 설정 2열 그리드 (좌: 금액·기간·투자방식 / 우: 연금저축·IRP·ISA 절세계좌 옵션) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 좌측: 현재 자금 · 매월 납입액 · 투자 기간 · 투자 상품 */}
          <div className="lg:col-span-6 service-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-bold text-[#191F28]">1. 얼마씩 몇 년 동안 모을까요?</h2>
              <div className="inline-flex rounded-[9px] bg-[#F2F4F6] p-0.5 text-[11.5px]">
                <button
                  type="button"
                  onClick={() => setValueMode('nominal')}
                  className={cn(
                    'rounded-[7px] px-2.5 py-1 transition-colors cursor-pointer',
                    isNominal
                      ? 'bg-white text-[#191F28] font-semibold shadow-2xs'
                      : 'text-[#6B7684]'
                  )}
                >
                  통장 예상 금액
                </button>
                <button
                  type="button"
                  onClick={() => setValueMode('real')}
                  className={cn(
                    'rounded-[7px] px-2.5 py-1 transition-colors cursor-pointer',
                    !isNominal
                      ? 'bg-white text-[#191F28] font-semibold shadow-2xs'
                      : 'text-[#6B7684]'
                  )}
                >
                  물가 차감 현재가치
                </button>
              </div>
            </div>

            {/* 기간 선택 버튼 + 슬라이더 */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="text-[#4E5968] font-medium">앞으로 모을 기간</span>
                <strong className="text-[15px] font-bold text-[#009966] font-numeric">
                  {portfolio.projectionHorizonYears}년 뒤 (만{' '}
                  {portfolio.advanced.currentAge + portfolio.projectionHorizonYears}세)
                </strong>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {QUICK_HORIZONS.map((yr) => {
                  const active = portfolio.projectionHorizonYears === yr;
                  return (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => setProjectionHorizonYears(yr)}
                      className={cn(
                        'rounded-[9px] py-1.5 text-[12px] transition-all cursor-pointer font-numeric',
                        active
                          ? 'bg-[#191F28] text-white font-semibold'
                          : 'bg-[#F2F4F6] text-[#4E5968] font-medium hover:bg-[#E5E8EB]'
                      )}
                    >
                      {yr}년 뒤
                    </button>
                  );
                })}
              </div>

              <Slider
                value={[portfolio.projectionHorizonYears]}
                min={1}
                max={35}
                step={1}
                onValueChange={([v]) => setProjectionHorizonYears(v)}
              />
            </div>

            {/* 현재 자금 & 월 적립액 */}
            <div className="space-y-3 pt-2 border-t border-[#F2F4F6]">
              <div>
                <div className="flex justify-between text-[13px] mb-1">
                  <span className="text-[#4E5968]">현재 보유 자금 (시작 원금)</span>
                  <strong className="text-[#191F28] font-numeric">
                    {formatKoreanCurrency(portfolio.currentNetWorth)}
                  </strong>
                </div>
                <Slider
                  value={[Math.min(5_000_000_000, portfolio.currentNetWorth)]}
                  min={0}
                  max={5_000_000_000}
                  step={10_000_000}
                  onValueChange={([v]) => setCurrentNetWorth(v)}
                />
              </div>

              <div>
                <div className="flex justify-between text-[13px] mb-1">
                  <span className="text-[#4E5968]">앞으로 매월 넣을 금액</span>
                  <strong className="text-[#191F28] font-numeric">
                    월 {formatKoreanCurrency(portfolio.monthlySavings)}
                  </strong>
                </div>
                <Slider
                  value={[portfolio.monthlySavings]}
                  min={0}
                  max={15_000_000}
                  step={50_000}
                  onValueChange={([v]) => setMonthlySavings(v)}
                />
              </div>
            </div>

            {/* 투자 상품 선택 */}
            <div className="pt-2 border-t border-[#F2F4F6] space-y-2">
              <div className="flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-[#4E5968]">운용할 자산 종류</span>
                <span className="font-semibold text-[#191F28] font-numeric">
                  기대 연 {(proj.expectedNominalReturn * 100).toFixed(1)}% ({activeStrategy.shortLabel})
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {QUICK_STRATEGIES.map((id) => {
                  const st = STRATEGY_PRESETS[id];
                  const active = portfolio.investmentStrategy === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setInvestmentStrategy(id)}
                      className={cn(
                        'rounded-[9px] py-1.5 px-1 text-[11.5px] transition-all cursor-pointer',
                        active
                          ? 'bg-[#E8F7F1] border border-[#009966]/30 text-[#007A52] font-bold'
                          : 'bg-[#F9FAFB] border border-[#F2F4F6] text-[#4E5968] hover:bg-[#F2F4F6]'
                      )}
                    >
                      {st.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 우측: 연금저축 · IRP · ISA 은퇴절세계좌 활용 옵션 */}
          <div className="lg:col-span-6 service-card p-5 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-[15px] font-bold text-[#191F28]">
                  2. 은퇴·절세 계좌를 함께 활용할까요?
                </h2>
                <div className="inline-flex rounded-[9px] bg-[#F2F4F6] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAdvancedField('isLowIncomeTaxBracket', true)}
                    className={cn(
                      'rounded-[7px] px-2 py-1 transition-colors cursor-pointer',
                      portfolio.advanced.isLowIncomeTaxBracket
                        ? 'bg-white text-[#191F28] font-semibold shadow-2xs'
                        : 'text-[#6B7684]'
                    )}
                  >
                    총급여 5,500만 이하 (16.5%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdvancedField('isLowIncomeTaxBracket', false)}
                    className={cn(
                      'rounded-[7px] px-2 py-1 transition-colors cursor-pointer',
                      !portfolio.advanced.isLowIncomeTaxBracket
                        ? 'bg-white text-[#191F28] font-semibold shadow-2xs'
                        : 'text-[#6B7684]'
                    )}
                  >
                    5,500만 초과 (13.2%)
                  </button>
                </div>
              </div>

              {/* 3대 절세계좌 개별 토글 박스 */}
              <div className="space-y-2">
                <div className="rounded-[13px] border border-[#E5E8EB] bg-white px-3.5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[13.5px] font-bold text-[#191F28]">연금저축펀드 계좌</span>
                      <span className="rounded-md bg-[#E8F7F1] px-1.5 py-0.5 text-[11px] font-semibold text-[#007A52] font-numeric">
                        단독 +{formatKoreanCurrency(proj.pensionSavingsBonusNominal)}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#6B7684] mt-0.5">
                      연 600만원(월 50만원)까지 세액공제 환급 + 운용 수익 15.4% 과세이연
                    </p>
                  </div>
                  <Switch
                    checked={portfolio.advanced.usePensionSavings}
                    onCheckedChange={(v) => setAdvancedField('usePensionSavings', v)}
                  />
                </div>

                <div className="rounded-[13px] border border-[#E5E8EB] bg-white px-3.5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[13.5px] font-bold text-[#191F28]">
                        개인형 퇴직연금 (IRP)
                      </span>
                      <span className="rounded-md bg-[#E8F7F1] px-1.5 py-0.5 text-[11px] font-semibold text-[#007A52] font-numeric">
                        추가 +{formatKoreanCurrency(proj.irpBonusNominal)}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#6B7684] mt-0.5">
                      연금저축 합산 연 900만원(+월 25만원)까지 추가 세액공제 + 과세이연 복리
                    </p>
                  </div>
                  <Switch
                    checked={portfolio.advanced.useIrp}
                    onCheckedChange={(v) => setAdvancedField('useIrp', v)}
                  />
                </div>

                <div className="rounded-[13px] border border-[#E5E8EB] bg-white px-3.5 py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[13.5px] font-bold text-[#191F28]">중개형 ISA 계좌</span>
                      <span className="rounded-md bg-[#E8F7F1] px-1.5 py-0.5 text-[11px] font-semibold text-[#007A52] font-numeric">
                        단독 +{formatKoreanCurrency(proj.isaBonusNominal)}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#6B7684] mt-0.5">
                      연 2,000만원(월 167만원) 한도 비과세 · 초과분 9.9% 분리과세 혜택
                    </p>
                  </div>
                  <Switch
                    checked={portfolio.advanced.useIsaTaxFree}
                    onCheckedChange={(v) => setAdvancedField('useIsaTaxFree', v)}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between px-1 pt-1">
                <span className="text-[12.5px] text-[#4E5968]">
                  매년 돌려받는 연말정산 환급금(연{' '}
                  <strong className="text-[#191F28] font-numeric">
                    {formatKoreanCurrency(split.annualTaxCreditRefund)}
                  </strong>
                  )도 다시 투자하기
                </span>
                <Switch
                  checked={portfolio.advanced.reinvestTaxCredit}
                  onCheckedChange={(v) => setAdvancedField('reinvestTaxCredit', v)}
                />
              </div>
            </div>

            {/* 자동 최적 월 저축 배분 가이드 */}
            <div className="rounded-[13px] bg-[#F9FAFB] border border-[#F2F4F6] p-3.5 space-y-2">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold text-[#333D4B]">
                  월 {formatKoreanCurrency(portfolio.monthlySavings)} 추천 계좌 배분
                </span>
                <span className="text-[#008A5C] font-semibold font-numeric">
                  연말정산 매년 +{formatKoreanCurrency(split.annualTaxCreditRefund)} 환급
                </span>
              </div>

              {portfolio.monthlySavings > 0 && (
                <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-[#E5E8EB]">
                  {split.monthlyPensionSavings > 0 && (
                    <div
                      style={{
                        width: `${(split.monthlyPensionSavings / totalMonthlySplitSum) * 100}%`,
                      }}
                      className="bg-[#009966] h-full"
                    />
                  )}
                  {split.monthlyIrp > 0 && (
                    <div
                      style={{ width: `${(split.monthlyIrp / totalMonthlySplitSum) * 100}%` }}
                      className="bg-[#10B981] h-full"
                    />
                  )}
                  {split.monthlyIsa > 0 && (
                    <div
                      style={{ width: `${(split.monthlyIsa / totalMonthlySplitSum) * 100}%` }}
                      className="bg-[#2563EB] h-full"
                    />
                  )}
                  {split.monthlyGeneral > 0 && (
                    <div
                      style={{ width: `${(split.monthlyGeneral / totalMonthlySplitSum) * 100}%` }}
                      className="bg-[#94A3B8] h-full"
                    />
                  )}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11.5px] font-numeric pt-0.5">
                <div>
                  <span className="text-[#6B7684] block">연금저축</span>
                  <strong className="text-[#191F28]">
                    {formatMonthlyManwon(split.monthlyPensionSavings)}
                  </strong>
                </div>
                <div>
                  <span className="text-[#6B7684] block">퇴직연금 IRP</span>
                  <strong className="text-[#191F28]">{formatMonthlyManwon(split.monthlyIrp)}</strong>
                </div>
                <div>
                  <span className="text-[#6B7684] block">중개형 ISA</span>
                  <strong className="text-[#191F28]">{formatMonthlyManwon(split.monthlyIsa)}</strong>
                </div>
                <div>
                  <span className="text-[#6B7684] block">일반 계좌</span>
                  <strong className="text-[#4E5968]">
                    {formatMonthlyManwon(split.monthlyGeneral)}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 핵심 예측 결과 KPI 4열 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="service-card p-5">
            <div className="text-[12.5px] text-[#6B7684]">
              {proj.horizonYears}년 뒤 예상 자산 (절세계좌 적용)
            </div>
            <div className="mt-1.5 text-[26px] font-bold text-[#191F28] font-numeric">
              {formatKoreanCurrency(finalTaxAdv)}
            </div>
            <p className="mt-1 text-[12px] text-[#8B95A1] font-numeric">
              총 투입 원금 {formatKoreanCurrency(proj.totalPrincipal)} 기준
            </p>
          </div>

          <div className="service-card p-5">
            <div className="text-[12.5px] text-[#6B7684]">일반 계좌로만 모았을 때</div>
            <div className="mt-1.5 text-[26px] font-bold text-[#4E5968] font-numeric">
              {formatKoreanCurrency(finalGeneral)}
            </div>
            <p className="mt-1 text-[12px] text-[#8B95A1]">
              이자·배당·매매차익 일반 과세(15.4%) 차감 후
            </p>
          </div>

          <div className="rounded-[20px] bg-[#191F28] text-white p-5">
            <div className="text-[12.5px] text-[#8B95A1]">연금저축 · IRP · ISA 추가 혜택</div>
            <div className="mt-1.5 text-[26px] font-bold text-[#34D399] font-numeric">
              {anyTaxShelterOn ? `+${formatKoreanCurrency(totalBonus)}` : '0원 (미선택)'}
            </div>
            <p className="mt-1 text-[12px] text-[#B0B8C1]">
              같은 돈을 넣고도 세금 절감으로 더 모이는 금액
            </p>
          </div>

          <div className="service-card p-5 flex flex-col justify-between">
            <div className="text-[12.5px] text-[#6B7684]">추가 혜택 상세 내역</div>
            <div className="space-y-1.5 mt-2 text-[12.5px] font-numeric">
              <div className="flex items-center justify-between">
                <span className="text-[#4E5968]">세액공제 환급+복리</span>
                <strong className="text-[#008A5C]">+{formatKoreanCurrency(refundBenefit)}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#4E5968]">과세이연·비과세 복리</span>
                <strong className="text-[#008A5C]">+{formatKoreanCurrency(deferralBenefit)}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* 인터랙티브 미래 자산 성장 & 절세 보너스 차트 */}
        <div className="service-card p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[16px] font-bold text-[#191F28]">
                앞으로 {proj.horizonYears}년간 자산 증식 비교 ({isNominal ? '통장 예상 금액' : '물가 차감 현재가치'})
              </h2>
              <p className="text-[12px] text-[#8B95A1] mt-0.5">
                초록색 음영 구간이 일반 계좌 대신 연금저축·IRP·ISA를 활용했을 때 추가로 불어나는 절세 복리 자산입니다
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[12px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#009966]">
                <i className="w-3 h-[2.5px] bg-[#009966] inline-block rounded-full" />
                절세계좌 활용 시
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium text-[#6B7684]">
                <i className="w-3 h-[2px] bg-[#6B7684] inline-block rounded-full" />
                일반 계좌만 이용 시
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#8B95A1]">
                <i className="w-3 h-[1.5px] bg-[#CBD5E1] inline-block" />
                내가 넣은 원금
              </span>
            </div>
          </div>

          {/* 호버 연차 요약 바 */}
          <div className="mb-4 rounded-[12px] bg-[#F9FAFB] border border-[#F2F4F6] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-[12.5px] font-numeric">
            <div className="flex items-center gap-2">
              <strong className="text-[14px] font-bold text-[#191F28]">
                {activePoint.yearOffset === 0
                  ? '현재 시작 시점'
                  : `${activePoint.yearOffset}년 뒤 (${activePoint.calendarYear}년 · 만 ${activePoint.age}세)`}
              </strong>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <span>
                <span className="text-[#6B7684] mr-1.5">절세계좌 활용</span>
                <strong className="text-[#009966] font-bold">
                  {formatKoreanCurrency(activePoint.taxAdv)}
                </strong>
              </span>
              <span>
                <span className="text-[#6B7684] mr-1.5">일반계좌</span>
                <strong className="text-[#333D4B]">
                  {formatKoreanCurrency(activePoint.general)}
                </strong>
              </span>
              {activePoint.bonus > 0 && (
                <span className="rounded-md bg-[#E8F7F1] px-2 py-0.5 text-[11.5px] font-bold text-[#007A52]">
                  +{formatKoreanCurrency(activePoint.bonus)} 더 많음
                </span>
              )}
            </div>
          </div>

          <div
            className="relative w-full overflow-x-auto"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full min-w-[560px] h-auto select-none">
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = getY(maxChartVal * ratio);
                return (
                  <g key={ratio}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={svgW - padR}
                      y2={y}
                      stroke="#F2F4F6"
                      strokeWidth="1"
                    />
                    <text
                      x={padL + 2}
                      y={y - 4}
                      className="fill-[#B0B8C1] text-[9.5px] font-numeric"
                    >
                      {formatKoreanCurrency(maxChartVal * ratio)}
                    </text>
                  </g>
                );
              })}

              {/* 절세 보너스 면적 밴드 */}
              <path d={bonusBandArea} fill="#009966" fillOpacity="0.15" />

              {/* 원금 점선 */}
              <path
                d={principalLine}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />

              {/* 일반 계좌 실선 */}
              <path
                d={generalLine}
                fill="none"
                stroke="#6B7684"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* 절세계좌 활용 실선 */}
              <path
                d={taxAdvLine}
                fill="none"
                stroke="#009966"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {chartData.map((row, idx) => {
                const x = getX(idx);
                const isHovered = hoveredIdx === idx;
                const stepMod = Math.max(1, Math.floor(chartData.length / 6));
                const showLabel =
                  idx === 0 || idx === chartData.length - 1 || idx % stepMod === 0;
                const colWidth = (svgW - padL - padR) / Math.max(1, chartData.length - 1);

                return (
                  <g key={row.yearOffset}>
                    {isHovered && (
                      <line
                        x1={x}
                        y1={padT}
                        x2={x}
                        y2={svgH - padB}
                        stroke="#191F28"
                        strokeOpacity="0.2"
                        strokeWidth="1"
                      />
                    )}

                    {(isHovered || idx === chartData.length - 1) && (
                      <>
                        <circle
                          cx={x}
                          cy={getY(row.general)}
                          r="3.5"
                          fill="#FFFFFF"
                          stroke="#6B7684"
                          strokeWidth="2"
                        />
                        <circle
                          cx={x}
                          cy={getY(row.taxAdv)}
                          r="4.5"
                          fill="#FFFFFF"
                          stroke="#009966"
                          strokeWidth="2.5"
                        />
                      </>
                    )}

                    {showLabel && (
                      <text
                        x={x}
                        y={svgH - 8}
                        textAnchor="middle"
                        className="fill-[#8B95A1] text-[10px] font-numeric"
                      >
                        {row.yearOffset === 0 ? '현재' : `${row.yearOffset}년 뒤`}
                      </text>
                    )}

                    <rect
                      x={x - colWidth / 2}
                      y={0}
                      width={colWidth}
                      height={svgH}
                      fill="transparent"
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* 연차별 상세 적립·절세 비교 테이블 */}
        <div className="service-card overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F2F4F6] flex items-center justify-between">
            <h2 className="text-[16px] font-bold text-[#191F28]">연차별 예상 자산 및 절세 혜택 표</h2>
            <span className="text-[12px] text-[#8B95A1]">
              {isNominal ? '세후 통장 예상 금액 기준' : '물가상승률 차감 현재가치 기준'}
            </span>
          </div>
          <div className="p-2 sm:p-4">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#F9FAFB] border-[#F2F4F6]">
                  <TableHead>시점 (나이)</TableHead>
                  <TableHead className="text-right">누적 투입 원금</TableHead>
                  <TableHead className="text-right">일반 계좌만 이용 시</TableHead>
                  <TableHead className="text-right">연금저축·IRP·ISA 활용 시</TableHead>
                  <TableHead className="text-right">절세계좌 추가 이득</TableHead>
                  <TableHead className="text-right">누적 세액공제 환급원금</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {proj.points.map((p) => {
                  const genVal = isNominal ? p.generalNominal : p.generalReal;
                  const taxVal = isNominal ? p.taxAdvantagedNominal : p.taxAdvantagedReal;
                  const bonusVal = isNominal ? p.bonusNominal : p.bonusReal;

                  return (
                    <TableRow key={p.yearOffset} className="hover:bg-[#F9FAFB]">
                      <TableCell className="font-bold font-numeric text-[#191F28]">
                        {p.yearOffset}년 뒤 ({p.age}세)
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#6B7684]">
                        {formatKoreanCurrency(p.principalCumulative)}
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#4E5968]">
                        {formatKoreanCurrency(genVal)}
                      </TableCell>
                      <TableCell className="text-right font-bold font-numeric text-[#191F28]">
                        {formatKoreanCurrency(taxVal)}
                      </TableCell>
                      <TableCell className="text-right font-bold font-numeric text-[#008A5C]">
                        +{formatKoreanCurrency(Math.max(0, bonusVal))}
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#6B7684]">
                        {formatKoreanCurrency(p.cumulativeRefundNominal)}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* 절세계좌 선택 체크포인트 & 제휴 확장 슬롯 */}
        <TaxAccountChecklistSection />
      </main>

      <SystemFooter />
    </div>
  );
}
