import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import {
  FALLBACK_MACRO_PRESETS,
  FALLBACK_REGIONS_RESPONSE,
  REGIONS_DATASET,
  regionKeys,
  type RegionId,
} from '@/entities/region';
import { createQueryClient } from '@/shared/api';
import { formatKoreanCurrency } from '@/shared/lib';
import { SimulationMapView } from '@/views/simulation-map';

interface RegionLandingPageProps {
  params: Promise<{ regionId: string }>;
}

export function generateStaticParams() {
  return REGIONS_DATASET.map((region) => ({ regionId: region.id }));
}

export async function generateMetadata({ params }: RegionLandingPageProps): Promise<Metadata> {
  const { regionId } = await params;
  const region = REGIONS_DATASET.find((r) => r.id === regionId);
  if (!region) {
    return {};
  }

  const title = `${region.name} 은퇴 자금 계산기 · 평균 생활비 & 파이어 소요기간`;
  const description = `${region.name} 1인 가구 월 평균 생활비 ${formatKoreanCurrency(region.monthlyLivingCost1P)}(주거비 ${formatKoreanCurrency(region.monthlyHousingCost1P)}) 기준 은퇴 필요 자산과 소요기간을 5초 만에 계산해보세요.`;
  const ogUrl = `/api/og?region=${region.id}`;

  return {
    title,
    description,
    keywords: [
      `${region.name} 은퇴 자금`,
      `${region.shortName} 은퇴 계산기`,
      `${region.shortName} 생활비`,
      `${region.shortName} 파이어족`,
      '지역별 은퇴 계산기',
    ],
    openGraph: {
      title,
      description,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogUrl],
    },
  };
}

export default async function RegionLandingPage({ params }: RegionLandingPageProps) {
  const { regionId } = await params;
  const region = REGIONS_DATASET.find((r) => r.id === regionId);

  if (!region) {
    notFound();
  }

  const queryClient = createQueryClient();
  queryClient.setQueryData(regionKeys.lists(), FALLBACK_REGIONS_RESPONSE);
  queryClient.setQueryData(regionKeys.macro(), FALLBACK_MACRO_PRESETS);

  const seoBanner = (
    <section className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F6] p-4 sm:p-5 space-y-3 no-print">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="text-[11.5px] font-semibold text-[#09523D]">
            지역별 은퇴 리포트 · {region.highlightBadge}
          </span>
          <h2 className="text-[18px] sm:text-[20px] font-bold tracking-[-0.025em] text-[#141518] mt-0.5">
            {region.name} 은퇴 자금 · 생활비 시뮬레이션
          </h2>
          <p className="text-[12.5px] text-[#666970] mt-0.5">{region.tagline}</p>
        </div>

        <div className="flex items-center gap-3 shrink-0 font-numeric">
          <div className="rounded-xl bg-white border border-[#E6E3DC] px-3 py-2 text-right">
            <span className="text-[11px] text-[#8A8D93] block">1인 월 평균 생활비</span>
            <strong className="text-[14px] font-bold text-[#141518]">
              {formatKoreanCurrency(region.monthlyLivingCost1P)}
            </strong>
          </div>
          <div className="rounded-xl bg-white border border-[#E6E3DC] px-3 py-2 text-right">
            <span className="text-[11px] text-[#8A8D93] block">월 주거비 기준</span>
            <strong className="text-[14px] font-bold text-[#141518]">
              {formatKoreanCurrency(region.monthlyHousingCost1P)}
            </strong>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-[#EFECE6]">
        <span className="text-[11px] font-semibold text-[#8A8D93] shrink-0 mr-1">다른 지역:</span>
        {REGIONS_DATASET.map((item) => (
          <Link
            key={item.id}
            href={`/region/${item.id}`}
            className={
              item.id === region.id
                ? 'shrink-0 rounded-full bg-[#141518] text-white px-2.5 py-1 text-[11.5px] font-semibold'
                : 'shrink-0 rounded-full bg-white border border-[#E6E3DC] text-[#4A4D55] hover:border-[#0D6E52]/50 hover:text-[#09523D] px-2.5 py-1 text-[11.5px] font-medium transition-colors'
            }
          >
            {item.shortName}
          </Link>
        ))}
      </div>
    </section>
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SimulationMapView initialRegionId={region.id as RegionId} seoBanner={seoBanner} />
    </HydrationBoundary>
  );
}
