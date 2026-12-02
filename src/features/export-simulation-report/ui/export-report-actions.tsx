'use client';

import { Download, Printer } from 'lucide-react';
import { toast } from 'sonner';
import type { FireSimulationResult } from '@/entities/fire-simulation';
import { downloadCsvFile } from '@/shared/lib';

interface ExportReportActionsProps {
  simulation: FireSimulationResult;
}

export function ExportReportActions({ simulation }: ExportReportActionsProps) {
  const handleDownloadCsv = () => {
    const headers = [
      '연차',
      '연도',
      '나이(세)',
      '기초 순자산(원)',
      '연간 저축·세액공제 재투자(원)',
      '연간 실질 투자수익(원)',
      '기말 순자산(원)',
      '목표 은퇴자산(원)',
      '달성률(%)',
      '달성여부',
    ];

    const rows = simulation.yearlyProjections.map((row) => [
      `${row.yearOffset}년차`,
      row.calendarYear,
      row.age,
      row.startNetWorth,
      row.annualContribution,
      row.investmentReturn,
      row.endNetWorth,
      row.targetCorpus,
      row.progressPercent,
      row.isFireAchieved ? '달성' : '진행중',
    ]);

    const filename = `horizon-fire-${simulation.selectedRegion.id}-${new Date().toISOString().slice(0, 10)}.csv`;
    downloadCsvFile(filename, headers, rows);
    toast.success('연도별 자산 추이 CSV 파일을 저장했어요.');
  };

  return (
    <div className="mt-2.5 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11.5px] text-[#8A8D93]">
      <button
        type="button"
        onClick={handleDownloadCsv}
        className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
      >
        <Download className="size-3.5" />
        <span>엑셀(CSV) 저장</span>
      </button>

      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex items-center gap-1.5 hover:text-white transition-colors cursor-pointer"
      >
        <Printer className="size-3.5" />
        <span>리포트 인쇄</span>
      </button>
    </div>
  );
}
