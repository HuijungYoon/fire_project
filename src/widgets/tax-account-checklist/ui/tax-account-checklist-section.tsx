'use client';

import Link from 'next/link';
import { ArrowUpRight, CheckCircle2, ChevronRight } from 'lucide-react';
import { MONETIZATION_CONFIG } from '@/shared/config';
import { trackEvent } from '@/shared/lib';

export function TaxAccountChecklistSection() {
  return (
    <section className="service-card p-5 sm:p-6 space-y-4 no-print">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <span className="text-[12px] font-semibold text-[#009966]">
            계좌 개설 전 실전 체크포인트
          </span>
          <h2 className="text-[17px] font-bold text-[#191F28] mt-0.5">
            절세 계좌 3종, 증권사 고를 때 이것만 확인하세요
          </h2>
        </div>
        <span className="text-[11.5px] text-[#8B95A1]">
          비대면 개설 시 수수료 조건 비교 권장
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {MONETIZATION_CONFIG.offers.map((offer) => (
          <div
            key={offer.id}
            className="rounded-[15px] bg-[#F9FAFB] border border-[#F2F4F6] p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-[#E8F7F1] px-2 py-0.5 text-[11px] font-bold text-[#007A52]">
                  {offer.category}
                </span>
              </div>

              <h3 className="text-[14.5px] font-bold text-[#191F28]">{offer.title}</h3>
              <p className="text-[12px] font-semibold text-[#333D4B]">{offer.keyBenefit}</p>

              <ul className="space-y-1.5 pt-1">
                {offer.checklist.map((line) => (
                  <li key={line} className="flex items-start gap-1.5 text-[11.5px] text-[#6B7684] leading-snug">
                    <CheckCircle2 className="size-3.5 text-[#009966] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            {offer.isExternal ? (
              <a
                href={offer.href}
                target="_blank"
                rel="noopener noreferrer sponsored"
                onClick={() =>
                  trackEvent('partner_cta_click', { partnerId: offer.id, external: true })
                }
                className="h-9 rounded-[10px] bg-[#191F28] hover:bg-[#333D4B] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
              >
                <span>{offer.ctaLabel}</span>
                <ArrowUpRight className="size-3.5" />
              </a>
            ) : (
              <Link
                href={offer.href}
                onClick={() =>
                  trackEvent('partner_cta_click', { partnerId: offer.id, external: false })
                }
                className="h-9 rounded-[10px] bg-white border border-[#E5E8EB] hover:bg-[#F2F4F6] text-[#333D4B] text-[12px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
              >
                <span>{offer.ctaLabel}</span>
                <ChevronRight className="size-3.5" />
              </Link>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
