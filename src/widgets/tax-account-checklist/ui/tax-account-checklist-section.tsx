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
          <span className="text-[12px] font-semibold text-[#0D6E52]">
            계좌 개설 전 실전 체크포인트
          </span>
          <h2 className="text-[17px] font-bold text-[#141518] mt-0.5">
            절세 계좌 3종, 증권사 고를 때 이것만 확인하세요
          </h2>
        </div>
        <span className="text-[11.5px] text-[#8A8D93]">
          비대면 개설 시 수수료 조건 비교 권장
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {MONETIZATION_CONFIG.offers.map((offer) => (
          <div
            key={offer.id}
            className="rounded-[15px] bg-[#FAF9F6] border border-[#F2EFE9] p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-[#E7F3EE] px-2 py-0.5 text-[11px] font-bold text-[#09523D]">
                  {offer.category}
                </span>
              </div>

              <h3 className="text-[14.5px] font-bold text-[#141518]">{offer.title}</h3>
              <p className="text-[12px] font-semibold text-[#2B2D33]">{offer.keyBenefit}</p>

              <ul className="space-y-1.5 pt-1">
                {offer.checklist.map((line) => (
                  <li key={line} className="flex items-start gap-1.5 text-[11.5px] text-[#666970] leading-snug">
                    <CheckCircle2 className="size-3.5 text-[#0D6E52] shrink-0 mt-0.5" />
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
                className="h-9 rounded-[10px] bg-[#141518] hover:bg-[#2B2D33] text-white text-[12px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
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
                className="h-9 rounded-[10px] bg-white border border-[#E6E3DC] hover:bg-[#F2EFE9] text-[#2B2D33] text-[12px] font-semibold inline-flex items-center justify-center gap-1 transition-colors"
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
