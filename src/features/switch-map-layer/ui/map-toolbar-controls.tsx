'use client';

import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useMapUiStore, type MapLayerMode } from '@/entities/region';
import { cn } from '@/shared/lib';

const LAYER_ITEMS: { id: MapLayerMode; label: string }[] = [
  { id: 'living_cost', label: '은퇴 소요기간' },
  { id: 'medical_infra', label: '의료 접근성' },
  { id: 'tax_benefit', label: '세제 혜택' },
];

export function MapToolbarControls() {
  const mapLayer = useMapUiStore((s) => s.mapLayer);
  const setMapLayer = useMapUiStore((s) => s.setMapLayer);
  const zoomIn = useMapUiStore((s) => s.zoomIn);
  const zoomOut = useMapUiStore((s) => s.zoomOut);
  const resetViewport = useMapUiStore((s) => s.resetViewport);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center rounded-[11px] bg-white border border-[#D5D1C8]/80 p-0.5 shadow-[0_2px_6px_rgba(0,0,0,0.04)]">
        {LAYER_ITEMS.map(({ id, label }) => {
          const active = mapLayer === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMapLayer(id)}
              className={cn(
                'rounded-[9px] px-3 py-1.5 text-[12px] transition-all cursor-pointer',
                active
                  ? 'bg-[#141518] text-white font-semibold'
                  : 'text-[#666970] font-medium hover:text-[#141518]'
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="inline-flex items-center rounded-[11px] bg-white border border-[#D5D1C8]/80 p-0.5 shadow-[0_2px_6px_rgba(0,0,0,0.04)]">
        <button
          type="button"
          onClick={zoomIn}
          className="size-7 inline-flex items-center justify-center rounded-[8px] text-[#4A4D55] hover:bg-[#F2EFE9] hover:text-[#141518] transition-colors cursor-pointer"
          aria-label="지도 확대"
          title="확대"
        >
          <Plus className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={zoomOut}
          className="size-7 inline-flex items-center justify-center rounded-[8px] text-[#4A4D55] hover:bg-[#F2EFE9] hover:text-[#141518] transition-colors cursor-pointer"
          aria-label="지도 축소"
          title="축소"
        >
          <Minus className="size-3.5" />
        </button>
        <button
          type="button"
          onClick={resetViewport}
          className="size-7 inline-flex items-center justify-center rounded-[8px] text-[#4A4D55] hover:bg-[#F2EFE9] hover:text-[#141518] transition-colors cursor-pointer"
          aria-label="지도 초기화"
          title="초기화"
        >
          <RotateCcw className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
