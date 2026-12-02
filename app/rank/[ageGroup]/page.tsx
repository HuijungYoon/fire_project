import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { dehydrate, HydrationBoundary } from '@tanstack/react-query';
import {
  FALLBACK_MACRO_PRESETS,
  FALLBACK_REGIONS_RESPONSE,
  regionKeys,
} from '@/entities/region';
import { createQueryClient } from '@/shared/api';
import { SimulationMapView } from '@/views/simulation-map';

interface AgeGroupConfig {
  slug: string;
  label: string;
  representativeAge: number;
  medianLabel: string;
  top30Label: string;
  top10Label: string;
  top1Label: string;
  summary: string;
}

const AGE_GROUPS: AgeGroupConfig[] = [
  {
    slug: '20s',
    label: '20대',
    representativeAge: 27,
    medianLabel: '약 6,000만원',
    top30Label: '약 1.1억원',
    top10Label: '약 2.5억원',
    top1Label: '약 8.3억원',
    summary: '사회초년생 시기의 종잣돈 형성 속도와 ISA·연금저축 조기 세팅이 10년 뒤 격차를 만듭니다.',
  },
  {
    slug: '30s',
    label: '30대',
    representativeAge: 34,
    medianLabel: '약 1.85억원',
    top30Label: '약 2.8억원',
    top10Label: '약 6.1억원',
    top1Label: '약 20.5억원',
    summary: '주거비와 투자 자산 비중이 본격적으로 갈리는 시기로, 월 저축률과 운용 수익률 효과가 가장 큽니다.',
  },
  {
    slug: '40s',
    label: '40대',
    representativeAge: 44,
    medianLabel: '약 2.85억원',
    top30Label: '약 4.7억원',
    top10Label: '약 10.3억원',
    top1Label: '약 34.7억원',
    summary: '소득 정점 구간과 가족 생활비가 동시에 커지는 시기로, 세액공제 한도(연 900만원) 활용이 핵심입니다.',
  },
  {
    slug: '50s',
    label: '50대',
    representativeAge: 54,
    medianLabel: '약 3.4억원',
    top30Label: '약 5.8억원',
    top10Label: '약 12.5억원',
    top1Label: '약 42.2억원',
    summary: '은퇴 시점이 가시권에 들어오는 시기로, 거주 지역 생활비 최적화와 현금흐름(배당·연금) 설계가 중요합니다.',
  },
  {
    slug: '60s',
    label: '60대 이상',
    representativeAge: 63,
    medianLabel: '약 3.15억원',
    top30Label: '약 5.4억원',
    top10Label: '약 11.8억원',
    top1Label: '약 39.6억원',
    summary: '자산 인출률(SWR)과 의료 인프라·지역 물가 방어력을 함께 점검해야 안정적인 은퇴 생활이 가능합니다.',
  },
];

interface RankLandingPageProps {
  params: Promise<{ ageGroup: string }>;
}

export function generateStaticParams() {
  return AGE_GROUPS.map((group) => ({ ageGroup: group.slug }));
}

export async function generateMetadata({ params }: RankLandingPageProps): Promise<Metadata> {
  const { ageGroup } = await params;
  const group = AGE_GROUPS.find((g) => g.slug === ageGroup);
  if (!group) {
    return {};
  }

  const title = `${group.label} 순자산 상위 몇 % 계산기 · 통계청 수저 등급표`;
  const description = `통계청 가계금융복지조사 기준 ${group.label} 순자산 중위값(${group.medianLabel}), 상위 10%(${group.top10Label}), 상위 1%(${group.top1Label}) 기준과 내 자산 위치를 5초 만에 확인하세요.`;
  const ogUrl = `/api/og?age=${group.representativeAge}`;

  return {
    title,
    description,
    keywords: [
      `${group.label} 순자산 상위`,
      `${group.label} 평균 자산`,
      `${group.label} 수저 등급`,
      '순자산 상위 퍼센트 계산기',
      '통계청 가계금융복지조사',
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

export default async function RankLandingPage({ params }: RankLandingPageProps) {
  const { ageGroup } = await params;
  const group = AGE_GROUPS.find((g) => g.slug === ageGroup);

  if (!group) {
    notFound();
  }

  const queryClient = createQueryClient();
  queryClient.setQueryData(regionKeys.lists(), FALLBACK_REGIONS_RESPONSE);
  queryClient.setQueryData(regionKeys.macro(), FALLBACK_MACRO_PRESETS);

  const seoBanner = (
    <section className="rounded-2xl border border-[#E6E3DC] bg-[#FAF9F6] p-4 sm:p-5 space-y-3.5 no-print">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <span className="text-[11.5px] font-semibold text-[#09523D]">
            통계청 가계금융복지조사 연령대별 기준
          </span>
          <h2 className="text-[18px] sm:text-[20px] font-bold tracking-[-0.025em] text-[#141518] mt-0.5">
            {group.label} 순자산 상위 몇 % · 수저 등급 계산기
          </h2>
          <p className="text-[12.5px] text-[#666970] mt-0.5">{group.summary}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 shrink-0 font-numeric">
          {[
            { label: '중위 (50%)', value: group.medianLabel },
            { label: '상위 30% (은)', value: group.top30Label },
            { label: '상위 10% (금)', value: group.top10Label },
            { label: '상위 1% (다이아)', value: group.top1Label },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-white border border-[#E6E3DC] px-3 py-2 text-right"
            >
              <span className="text-[10.5px] text-[#8A8D93] block">{stat.label}</span>
              <strong className="text-[13px] font-bold text-[#141518]">{stat.value}</strong>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1 border-t border-[#EFECE6]">
        <span className="text-[11px] font-semibold text-[#8A8D93] shrink-0 mr-1">연령대별 보기:</span>
        {AGE_GROUPS.map((item) => (
          <Link
            key={item.slug}
            href={`/rank/${item.slug}`}
            className={
              item.slug === group.slug
                ? 'shrink-0 rounded-full bg-[#141518] text-white px-3 py-1 text-[11.5px] font-semibold'
                : 'shrink-0 rounded-full bg-white border border-[#E6E3DC] text-[#4A4D55] hover:border-[#0D6E52]/50 hover:text-[#09523D] px-3 py-1 text-[11.5px] font-medium transition-colors'
            }
          >
            {item.label}
          </Link>
        ))}
      </div>
    </section>
  );

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SimulationMapView initialAge={group.representativeAge} seoBanner={seoBanner} />
    </HydrationBoundary>
  );
}
