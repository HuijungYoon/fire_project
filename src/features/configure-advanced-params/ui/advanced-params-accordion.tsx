'use client';

import type { AutoMacroIndicators } from '@/entities/fire-simulation';
import { usePortfolioStore } from '@/entities/portfolio';
import type { RegionProfile } from '@/entities/region';
import { cn, formatMonthlyManwon } from '@/shared/lib';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Slider,
  Switch,
} from '@/shared/ui';

interface AdvancedParamsAccordionProps {
  autoMacro: AutoMacroIndicators;
  selectedRegion: RegionProfile;
}

export function AdvancedParamsAccordion({
  autoMacro,
  selectedRegion,
}: AdvancedParamsAccordionProps) {
  const advanced = usePortfolioStore((s) => s.advanced);
  const setAdvancedField = usePortfolioStore((s) => s.setAdvancedField);

  const activeAccountLabels = [
    advanced.usePensionSavings && '연금저축',
    advanced.useIrp && 'IRP',
    advanced.useIsaTaxFree && 'ISA',
  ].filter(Boolean);

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="advanced-assumptions" className="service-card border-0">
        <AccordionTrigger className="px-5 py-4 hover:bg-transparent rounded-[20px]">
          <div className="flex items-center justify-between w-full pr-2 gap-2">
            <span className="text-[14px] font-bold text-[#191F28]">
              연금저축 · IRP · ISA 및 자동 반영 기준
            </span>
            <span className="text-[12px] font-medium text-[#008A5C]">
              {activeAccountLabels.length > 0
                ? `${activeAccountLabels.join('·')} 적용중`
                : '절세계좌 미적용'}
            </span>
          </div>
        </AccordionTrigger>

        <AccordionContent className="px-5 pb-5 pt-2 space-y-4 border-t border-[#F2F4F6]">
          {/* 급여 구간 선택 */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12.5px] font-semibold text-[#333D4B]">연말정산 세액공제율</span>
            <div className="inline-flex rounded-[8px] bg-[#F2F4F6] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setAdvancedField('isLowIncomeTaxBracket', true)}
                className={cn(
                  'rounded-[6px] px-2 py-1 transition-colors cursor-pointer',
                  advanced.isLowIncomeTaxBracket
                    ? 'bg-white text-[#191F28] font-semibold shadow-2xs'
                    : 'text-[#6B7684]'
                )}
              >
                5,500만 이하 (16.5%)
              </button>
              <button
                type="button"
                onClick={() => setAdvancedField('isLowIncomeTaxBracket', false)}
                className={cn(
                  'rounded-[6px] px-2 py-1 transition-colors cursor-pointer',
                  !advanced.isLowIncomeTaxBracket
                    ? 'bg-white text-[#191F28] font-semibold shadow-2xs'
                    : 'text-[#6B7684]'
                )}
              >
                5,500만 초과 (13.2%)
              </button>
            </div>
          </div>

          {/* 개인 절세계좌 개별 토글 */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[13px] font-medium text-[#191F28]">
                  연금저축계좌 (연 최대 600만원)
                </div>
                <div className="text-[11px] text-[#8B95A1]">세액공제 환급 및 운용수익 과세이연</div>
              </div>
              <Switch
                checked={advanced.usePensionSavings}
                onCheckedChange={(checked) => setAdvancedField('usePensionSavings', checked)}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[13px] font-medium text-[#191F28]">
                  개인형 퇴직연금 IRP (합산 900만원)
                </div>
                <div className="text-[11px] text-[#8B95A1]">추가 +300만원 세액공제 및 과세이연</div>
              </div>
              <Switch
                checked={advanced.useIrp}
                onCheckedChange={(checked) => setAdvancedField('useIrp', checked)}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[13px] font-medium text-[#191F28]">
                  중개형 ISA (연 2,000만원 한도)
                </div>
                <div className="text-[11px] text-[#8B95A1]">비과세·9.9% 분리과세 복리 보정</div>
              </div>
              <Switch
                checked={advanced.useIsaTaxFree}
                onCheckedChange={(checked) => setAdvancedField('useIsaTaxFree', checked)}
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[13px] font-medium text-[#191F28]">65세 이후 국민연금 포함</div>
                <div className="text-[11px] text-[#8B95A1]">현재 소득 수준으로 예상 수령액 자동 추정</div>
              </div>
              <Switch
                checked={advanced.useNationalPension}
                onCheckedChange={(checked) => setAdvancedField('useNationalPension', checked)}
              />
            </div>
          </div>

          {/* 현재 나이 */}
          <div className="space-y-1 pt-2 border-t border-[#F2F4F6]">
            <div className="flex justify-between text-[13px]">
              <span className="text-[#4E5968] font-medium">현재 만 나이</span>
              <span className="font-bold text-[#191F28] font-numeric">{advanced.currentAge}세</span>
            </div>
            <Slider
              value={[advanced.currentAge]}
              min={20}
              max={60}
              step={1}
              onValueChange={([v]) => setAdvancedField('currentAge', v)}
            />
          </div>

          {/* 자동 계산된 거시경제·지역 지표 요약 */}
          <div className="rounded-[14px] bg-[#F9FAFB] p-3.5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12px] font-semibold text-[#333D4B]">
                자동 적용된 지역·시장 지표
              </span>
              <span className="text-[11px] text-[#8B95A1]">직접 입력 불필요</span>
            </div>

            <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-[#6B7684]">{selectedRegion.shortName} 장기 물가</span>
                <strong className="text-[#191F28] font-numeric">
                  연 {(autoMacro.inflationRate * 100).toFixed(1)}%
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7684]">안전인출률(SWR)</span>
                <strong className="text-[#191F28] font-numeric">
                  {(autoMacro.activeSwr * 100).toFixed(1)}%
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7684]">실질 기대수익률</span>
                <strong className="text-[#009966] font-numeric">
                  연 {(autoMacro.effectiveAnnualRealReturn * 100).toFixed(1)}%
                </strong>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#6B7684]">65세 국민연금</span>
                <strong className="text-[#191F28] font-numeric">
                  {advanced.useNationalPension
                    ? formatMonthlyManwon(autoMacro.estimatedMonthlyNationalPension)
                    : '제외'}
                </strong>
              </div>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
