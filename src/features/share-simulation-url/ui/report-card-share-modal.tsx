'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Download, EyeOff, Share2, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import type { FireSimulationResult } from '@/entities/fire-simulation';
import { formatKoreanCurrency, trackEvent } from '@/shared/lib';

interface ReportCardShareModalProps {
  simulation: FireSimulationResult;
  currentNetWorth: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

const FONT_STACK =
  '"Pretendard Variable", Pretendard, -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

export function ReportCardShareModal({
  simulation,
  currentNetWorth,
}: ReportCardShareModalProps) {
  const [open, setOpen] = useState(false);
  const [hideAmounts, setHideAmounts] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const {
    ageGroupLabel,
    overallTopPercent,
    peerTopPercent,
    currentTier,
    projected10YrTier,
    projected10YrPeerTopPercent,
  } = simulation.wealthRank;

  const fastestRegion = simulation.regionalRanking[0];
  const yearsSavedAtFastest =
    fastestRegion && fastestRegion.region.id !== simulation.selectedRegion.id
      ? +(simulation.yearsToFire - fastestRegion.yearsToFire).toFixed(1)
      : 0;

  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // 1. Warm editorial paper backdrop
    ctx.fillStyle = '#F7F6F2';
    ctx.fillRect(0, 0, W, H);

    // 2. Main card surface
    const pad = 56;
    const cardW = W - pad * 2;
    const cardH = H - pad * 2;
    ctx.save();
    ctx.shadowColor = 'rgba(20, 21, 24, 0.06)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 12;
    drawRoundedRect(ctx, pad, pad, cardW, cardH, 36);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.restore();

    drawRoundedRect(ctx, pad, pad, cardW, cardH, 36);
    ctx.strokeStyle = '#E6E3DC';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Top forest-green accent strip
    ctx.save();
    drawRoundedRect(ctx, pad, pad, cardW, cardH, 36);
    ctx.clip();
    ctx.fillStyle = '#0D6E52';
    ctx.fillRect(pad, pad, cardW, 14);
    ctx.restore();

    const left = pad + 64;
    const right = W - pad - 64;
    const contentW = right - left;

    // 3. Brand Header
    const headerY = pad + 78;
    // Horizon mini symbol
    ctx.beginPath();
    ctx.arc(left + 18, headerY + 4, 15, Math.PI, 0);
    ctx.fillStyle = 'rgba(13, 110, 82, 0.16)';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(left + 18, headerY + 4, 10, Math.PI, 0);
    ctx.fillStyle = '#0D6E52';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(left + 1, headerY + 6);
    ctx.lineTo(left + 35, headerY + 6);
    ctx.strokeStyle = '#141518';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.fillStyle = '#141518';
    ctx.font = `700 28px ${FONT_STACK}`;
    ctx.fillText('호라이즌 파이어', left + 48, headerY + 8);

    ctx.fillStyle = '#8A8D93';
    ctx.font = `600 22px ${FONT_STACK}`;
    ctx.textAlign = 'right';
    ctx.fillText('자산 · 은퇴 성적표', right, headerY + 6);
    ctx.textAlign = 'left';

    // Hairline
    ctx.beginPath();
    ctx.moveTo(left, headerY + 42);
    ctx.lineTo(right, headerY + 42);
    ctx.strokeStyle = '#EFECE6';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 4. Tier & Percentile Section
    const tierY = headerY + 106;
    ctx.font = `700 24px ${FONT_STACK}`;
    const badgeText = currentTier.name;
    const badgeMetrics = ctx.measureText(badgeText);
    const badgeW = badgeMetrics.width + 36;
    const badgeH = 48;

    drawRoundedRect(ctx, left, tierY - 34, badgeW, badgeH, 12);
    ctx.fillStyle = currentTier.badgeBg || '#E7F3EE';
    ctx.fill();

    ctx.fillStyle = currentTier.badgeText || '#09523D';
    ctx.fillText(badgeText, left + 18, tierY - 1);

    ctx.fillStyle = '#666970';
    ctx.font = `600 24px ${FONT_STACK}`;
    ctx.fillText(
      `전체 가구 상위 ${overallTopPercent}% · ${simulation.householdLabel}`,
      left + badgeW + 20,
      tierY - 1
    );

    // Big Percentile Headline
    ctx.fillStyle = '#141518';
    ctx.font = `800 68px ${FONT_STACK}`;
    ctx.fillText(`${ageGroupLabel} 상위 ${peerTopPercent}%`, left, tierY + 88);

    // Percentile Gauge Bar
    const barY = tierY + 124;
    const barH = 16;
    const grad = ctx.createLinearGradient(left, barY, right, barY);
    grad.addColorStop(0, '#E6E3DC');
    grad.addColorStop(0.55, '#9FD6BE');
    grad.addColorStop(1, '#0D6E52');
    drawRoundedRect(ctx, left, barY, contentW, barH, 8);
    ctx.fillStyle = grad;
    ctx.fill();

    const posRatio = Math.min(0.97, Math.max(0.04, (100 - peerTopPercent) / 100));
    const dotX = left + contentW * posRatio;
    ctx.beginPath();
    ctx.arc(dotX, barY + barH / 2, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#141518';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // 5. Retirement Countdown Card
    const fireY = barY + 64;
    const fireH = 228;
    drawRoundedRect(ctx, left, fireY, contentW, fireH, 24);
    ctx.fillStyle = '#FAF9F6';
    ctx.fill();
    ctx.strokeStyle = '#EFECE6';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#666970';
    ctx.font = `600 24px ${FONT_STACK}`;
    ctx.fillText(`${simulation.selectedRegion.name} 기준 예상 은퇴 시점`, left + 36, fireY + 52);

    // 몬테카를로 은퇴 유지 확률 배지 (우측 상단)
    const survProb = simulation.monteCarlo.survivalProbability;
    const survText = `${simulation.monteCarlo.retirementDurationYears}년 유지 확률 ${survProb.toFixed(0)}%`;
    ctx.font = `700 21px ${FONT_STACK}`;
    const survW = ctx.measureText(survText).width + 32;
    const survX = left + contentW - 36 - survW;
    drawRoundedRect(ctx, survX, fireY + 24, survW, 38, 19);
    ctx.fillStyle = survProb >= 85 ? '#E7F3EE' : survProb >= 70 ? '#FDF3E3' : '#FDECEC';
    ctx.fill();
    ctx.fillStyle = survProb >= 85 ? '#09523D' : survProb >= 70 ? '#9A5B13' : '#B42318';
    ctx.fillText(survText, survX + 16, fireY + 50);

    const yearsText =
      simulation.yearsToFire <= 0
        ? '지금 은퇴 가능'
        : simulation.yearsToFire >= 49.9
          ? '50년 이상 소요'
          : `${simulation.yearsToFire.toFixed(1)}년 뒤 은퇴`;

    ctx.fillStyle = '#0D6E52';
    ctx.font = `800 58px ${FONT_STACK}`;
    ctx.fillText(yearsText, left + 36, fireY + 128);

    if (simulation.yearsToFire > 0 && simulation.yearsToFire < 49.9) {
      const yearsWidth = ctx.measureText(yearsText).width;
      ctx.fillStyle = '#4A4D55';
      ctx.font = `600 26px ${FONT_STACK}`;
      ctx.fillText(
        `${simulation.targetDateLabel} · 만 ${simulation.retirementAge}세`,
        left + 36 + yearsWidth + 24,
        fireY + 124
      );
    }

    // Progress inside fire box
    const progY = fireY + 166;
    const progW = contentW - 72;
    drawRoundedRect(ctx, left + 36, progY, progW, 12, 6);
    ctx.fillStyle = '#E6E3DC';
    ctx.fill();

    const fillW = Math.max(24, progW * Math.min(1, Math.max(0.02, simulation.progressPercent / 100)));
    drawRoundedRect(ctx, left + 36, progY, fillW, 12, 6);
    ctx.fillStyle = '#0D6E52';
    ctx.fill();

    ctx.fillStyle = '#666970';
    ctx.font = `600 21px ${FONT_STACK}`;
    const leftSub = hideAmounts
      ? '금액 비공개 (프라이버시 모드)'
      : `현재 순자산 ${formatKoreanCurrency(currentNetWorth)} / 목표 ${formatKoreanCurrency(simulation.targetFireCorpus)}`;
    ctx.fillText(leftSub, left + 36, progY + 42);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#0D6E52';
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText(`달성률 ${simulation.progressPercent.toFixed(1)}%`, left + 36 + progW, progY + 42);
    ctx.textAlign = 'left';

    // 6. Bottom 2-column editorial boxes
    const boxY = fireY + fireH + 28;
    const boxGap = 24;
    const boxW = (contentW - boxGap) / 2;
    const boxH = 148;

    // Box 1: 10년 뒤 예상
    drawRoundedRect(ctx, left, boxY, boxW, boxH, 20);
    ctx.fillStyle = '#17191C';
    ctx.fill();

    ctx.fillStyle = '#9A9DA3';
    ctx.font = `600 21px ${FONT_STACK}`;
    ctx.fillText('10년 뒤 예상 등급', left + 30, boxY + 48);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 34px ${FONT_STACK}`;
    ctx.fillText(projected10YrTier.name, left + 30, boxY + 98);

    ctx.fillStyle = '#58C49B';
    ctx.font = `700 22px ${FONT_STACK}`;
    ctx.fillText(`동년배 상위 ${projected10YrPeerTopPercent}% 예상`, left + 30, boxY + 130);

    // Box 2: 지역 이동 단축
    const box2X = left + boxW + boxGap;
    drawRoundedRect(ctx, box2X, boxY, boxW, boxH, 20);
    ctx.fillStyle = '#E7F3EE';
    ctx.fill();

    ctx.fillStyle = '#09523D';
    ctx.font = `600 21px ${FONT_STACK}`;
    ctx.fillText('전국 17개 시도 비교', box2X + 30, boxY + 48);

    if (yearsSavedAtFastest >= 0.5 && fastestRegion) {
      ctx.fillStyle = '#141518';
      ctx.font = `800 34px ${FONT_STACK}`;
      ctx.fillText(`${fastestRegion.region.shortName} -${yearsSavedAtFastest}년`, box2X + 30, boxY + 98);

      ctx.fillStyle = '#09523D';
      ctx.font = `600 21px ${FONT_STACK}`;
      ctx.fillText('생활비 기준 가장 빠른 은퇴 지역', box2X + 30, boxY + 130);
    } else {
      ctx.fillStyle = '#141518';
      ctx.font = `800 32px ${FONT_STACK}`;
      ctx.fillText('전국 최상위 지역', box2X + 30, boxY + 98);

      ctx.fillStyle = '#09523D';
      ctx.font = `600 21px ${FONT_STACK}`;
      ctx.fillText(`${simulation.selectedRegion.shortName} 기준 최적 구간`, box2X + 30, boxY + 130);
    }

    // 7. Footer
    const footerY = H - pad - 36;
    ctx.fillStyle = '#8A8D93';
    ctx.font = `500 20px ${FONT_STACK}`;
    ctx.fillText('통계청 가계금융복지조사 기준 참고 시뮬레이션', left, footerY);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#4A4D55';
    ctx.font = `700 20px ${FONT_STACK}`;
    ctx.fillText('fireproject.vercel.app', right, footerY);
    ctx.textAlign = 'left';
  }, [
    ageGroupLabel,
    currentNetWorth,
    currentTier.badgeBg,
    currentTier.badgeText,
    currentTier.name,
    fastestRegion,
    hideAmounts,
    overallTopPercent,
    peerTopPercent,
    projected10YrPeerTopPercent,
    projected10YrTier.name,
    simulation.householdLabel,
    simulation.monteCarlo.retirementDurationYears,
    simulation.monteCarlo.survivalProbability,
    simulation.progressPercent,
    simulation.retirementAge,
    simulation.selectedRegion.name,
    simulation.selectedRegion.shortName,
    simulation.targetDateLabel,
    simulation.targetFireCorpus,
    simulation.yearsToFire,
    yearsSavedAtFastest,
  ]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      renderCanvas();
    });
    return () => cancelAnimationFrame(raf);
  }, [open, renderCanvas]);

  const handleDownloadPng = () => {
    renderCanvas();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `horizon-fire-report-${simulation.selectedRegion.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    trackEvent('share_report_card_download', {
      region: simulation.selectedRegion.id,
      hideAmounts,
    });
    toast.success('성적표 이미지를 저장했어요', {
      description: '단톡방이나 커뮤니티에 바로 올려서 공유해 보세요.',
    });
  };

  const handleNativeShare = async () => {
    renderCanvas();
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/png')
      );
      if (blob && navigator.share && navigator.canShare) {
        const file = new File([blob], `horizon-fire-report-${simulation.selectedRegion.id}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `호라이즌 파이어 — ${ageGroupLabel} 상위 ${peerTopPercent}%`,
            text: `${currentTier.name} · ${simulation.selectedRegion.shortName} 기준 ${simulation.yearsToFire.toFixed(1)}년 뒤 은퇴!`,
            files: [file],
          });
          trackEvent('share_report_card_native', { region: simulation.selectedRegion.id });
          return;
        }
      }
      handleDownloadPng();
    } catch {
      // 사용자가 공유 시트를 닫은 경우 무시
    }
  };

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#141518] hover:bg-[#2B2D33] text-white px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer no-print"
        >
          <Sparkles className="size-3.5 text-[#58C49B]" />
          <span>성적표 카드 저장</span>
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#141518]/50 backdrop-blur-xs" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-[460px] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-[#FAF9F6] border border-[#E6E3DC] p-5 shadow-2xl space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-[16px] font-bold text-[#141518]">
                공유용 자산 성적표 카드
              </Dialog.Title>
              <Dialog.Description className="text-[12px] text-[#666970] mt-0.5">
                단톡방·블라인드 등에 올리기 좋은 정사각형 이미지로 저장됩니다.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="닫기"
                className="rounded-lg p-1.5 text-[#666970] hover:bg-[#EFECE6] hover:text-[#141518] transition-colors cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </Dialog.Close>
          </div>

          {/* 실시간 캔버스 프리뷰 */}
          <div className="rounded-xl overflow-hidden border border-[#E6E3DC] bg-[#F7F6F2] aspect-square w-full">
            <canvas
              ref={canvasRef}
              className="w-full h-full block"
              aria-label="공유용 자산 성적표 카드 미리보기"
            />
          </div>

          {/* 프라이버시 모드 토글 */}
          <label className="flex items-center justify-between gap-3 rounded-xl bg-white border border-[#E6E3DC] px-3.5 py-2.5 cursor-pointer select-none">
            <div className="flex items-center gap-2 min-w-0">
              <EyeOff className="size-4 text-[#0D6E52] shrink-0" />
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-[#141518]">
                  구체적 금액 숨기기 (프라이버시 모드)
                </div>
                <div className="text-[11px] text-[#8A8D93]">
                  순자산·목표액 대신 상위 %와 은퇴 연수만 표시합니다.
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={hideAmounts}
              onChange={(e) => setHideAmounts(e.target.checked)}
              className="size-4 accent-[#0D6E52] cursor-pointer shrink-0"
            />
          </label>

          {/* 저장 / 공유 버튼 */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="h-10 rounded-xl bg-[#0D6E52] hover:bg-[#0A5841] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="size-4" />
              <span>PNG 이미지 저장</span>
            </button>
            <button
              type="button"
              onClick={handleNativeShare}
              className="h-10 rounded-xl bg-[#141518] hover:bg-[#2B2D33] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="size-4" />
              <span>바로 공유하기</span>
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
