'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Check } from 'lucide-react';
import { useFireSimulation } from '@/entities/fire-simulation';
import { usePortfolioStore } from '@/entities/portfolio';
import { getRegionGradeBadge, type RegionId } from '@/entities/region';
import { formatKoreanCurrency, formatMonthlyManwon } from '@/shared/lib';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/ui';
import { SystemFooter } from '@/widgets/system-footer';
import { TopNavigation } from '@/widgets/top-navigation';
import { toast } from 'sonner';

export function GeoArbitrageView() {
  const router = useRouter();
  const { simulation, portfolio } = useFireSimulation();
  const selectRegion = usePortfolioStore((s) => s.selectRegion);

  const topOptimal = simulation.regionalRanking[0];
  const seoulSnap = simulation.regionalRanking.find((s) => s.region.id === 'seoul');

  const handleSelectAndGo = (regionId: RegionId, regionName: string) => {
    selectRegion(regionId);
    toast.success(`${regionName} 기준으로 전환했어요.`);
    router.push('/');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2]">
      <TopNavigation />

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[13px] font-semibold text-[#0D6E52]">
              {simulation.householdLabel} · 순자산 {formatKoreanCurrency(portfolio.currentNetWorth)} 기준
            </p>
            <h1 className="text-[24px] font-bold tracking-[-0.03em] text-[#141518] mt-0.5">
              전국 17개 시·도 은퇴 소요기간 비교
            </h1>
          </div>

          <Link
            href="/"
            className="h-9 self-start sm:self-auto inline-flex items-center gap-1.5 rounded-[10px] bg-white border border-[#E6E3DC] px-3.5 text-[13px] font-semibold text-[#2B2D33] hover:bg-[#FAF9F6] transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>지도로 돌아가기</span>
          </Link>
        </div>

        {/* 요약 3열 카드 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="service-card p-5">
            <div className="text-[13px] font-medium text-[#666970]">
              현재 선택한 {simulation.selectedRegion.name}
            </div>
            <div className="mt-1.5 text-[28px] font-bold text-[#141518] font-numeric">
              {simulation.yearsToFire.toFixed(1)}년{' '}
              <span className="text-[14px] font-semibold text-[#0D6E52]">
                ({simulation.targetDateLabel})
              </span>
            </div>
            <p className="mt-1 text-[12.5px] text-[#8A8D93] font-numeric">
              필요 은퇴자금 {formatKoreanCurrency(simulation.targetFireCorpus)}
            </p>
          </div>

          <div className="service-card p-5">
            <div className="text-[13px] font-medium text-[#666970]">
              서울특별시에서 같은 생활 유지 시
            </div>
            <div className="mt-1.5 text-[28px] font-bold text-[#141518] font-numeric">
              {seoulSnap ? `${seoulSnap.yearsToFire.toFixed(1)}년` : '-'}
            </div>
            <p className="mt-1 text-[12.5px] text-[#8A8D93] font-numeric">
              필요 은퇴자금 {seoulSnap ? formatKoreanCurrency(seoulSnap.targetCorpus) : '-'}
            </p>
          </div>

          <div className="rounded-[20px] bg-[#141518] text-white p-5">
            <div className="text-[13px] font-medium text-[#8A8D93]">가장 빠른 은퇴 가능 지역</div>
            <div className="mt-1.5 text-[26px] font-bold text-white">
              {topOptimal.region.name}{' '}
              <span className="text-[#58C49B] font-numeric">
                {topOptimal.yearsToFire.toFixed(1)}년
              </span>
            </div>
            <p className="mt-1 text-[12.5px] text-[#B0B8C1] font-numeric">
              서울 대비 {formatKoreanCurrency(topOptimal.savedCorpusVsSeoul)} 절약
            </p>
          </div>
        </div>

        {/* 전체 비교 테이블 */}
        <div className="service-card overflow-hidden">
          <div className="px-6 py-4 border-b border-[#F2EFE9]">
            <h2 className="text-[16px] font-bold text-[#141518]">시·도별 예상 은퇴자금 및 세제 혜택</h2>
          </div>
          <div className="p-2 sm:p-4">
            <Table>
              <TableHeader>
                <TableRow className="bg-[#FAF9F6] border-[#F2EFE9]">
                  <TableHead>순위</TableHead>
                  <TableHead>지역 (주요 생활권)</TableHead>
                  <TableHead>평가</TableHead>
                  <TableHead className="text-right">평균 주거비</TableHead>
                  <TableHead className="text-right">환산 생활비</TableHead>
                  <TableHead className="text-right">지역 물가</TableHead>
                  <TableHead className="text-right">필요 은퇴자금</TableHead>
                  <TableHead className="text-right">남은 기간</TableHead>
                  <TableHead className="text-right">서울 대비 절감액</TableHead>
                  <TableHead>주요 세제·인프라 특징</TableHead>
                  <TableHead className="text-right">선택</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {simulation.regionalRanking.map((item, idx) => {
                  const isCurrent = item.region.id === simulation.selectedRegion.id;
                  const grade = getRegionGradeBadge(item.yearsToFire);
                  return (
                    <TableRow
                      key={item.region.id}
                      className={isCurrent ? 'bg-[#E7F3EE]/55' : 'hover:bg-[#FAF9F6]'}
                    >
                      <TableCell className="font-bold font-numeric text-[#4A4D55]">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        <span className="font-bold text-[#141518]">{item.region.name}</span>
                        <span className="ml-1.5 text-[11.5px] text-[#8A8D93]">
                          {item.region.subHubLabel}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span
                          className={
                            grade.tone === 'optimal' || grade.tone === 'good'
                              ? 'rounded-md bg-[#E7F3EE] px-2 py-0.5 text-[11px] font-semibold text-[#09523D]'
                              : 'rounded-md bg-[#F7F6F2] px-2 py-0.5 text-[11px] font-medium text-[#4A4D55]'
                          }
                        >
                          {grade.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#4A4D55]">
                        {formatMonthlyManwon(item.scaledHousingCost)}
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#4A4D55]">
                        {formatMonthlyManwon(item.estimatedMonthlyExpense)}
                      </TableCell>
                      <TableCell className="text-right font-numeric text-[#666970]">
                        {(item.autoInflationRate * 100).toFixed(1)}%
                      </TableCell>
                      <TableCell className="text-right font-bold font-numeric text-[#141518]">
                        {formatKoreanCurrency(item.targetCorpus)}
                      </TableCell>
                      <TableCell className="text-right font-bold font-numeric text-[#0D6E52]">
                        {item.yearsToFire.toFixed(1)}년
                      </TableCell>
                      <TableCell className="text-right font-medium font-numeric text-[#2B2D33]">
                        {item.region.id === 'seoul'
                          ? '-'
                          : `${formatKoreanCurrency(item.savedCorpusVsSeoul)}`}
                      </TableCell>
                      <TableCell
                        className="max-w-[240px] truncate text-[#666970]"
                        title={item.region.taxBenefitSummary}
                      >
                        {item.region.taxBenefitSummary}
                      </TableCell>
                      <TableCell className="text-right">
                        {isCurrent ? (
                          <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#0D6E52]">
                            <Check className="size-3.5" /> 적용중
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleSelectAndGo(item.region.id, item.region.name)}
                            className="rounded-[8px] bg-[#F7F6F2] hover:bg-[#E6E3DC] px-2.5 py-1 text-[11.5px] font-semibold text-[#2B2D33] transition-colors cursor-pointer"
                          >
                            선택
                          </button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </main>

      <SystemFooter />
    </div>
  );
}
