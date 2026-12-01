import { NextResponse } from 'next/server';
import { REGIONS_DATASET, type RegionsApiResponse } from '@/entities/region';
import { APP_CONFIG } from '@/shared/config';

export async function GET() {
  const payload: RegionsApiResponse = {
    updatedQuarter: APP_CONFIG.kosisQuarterLabel,
    source: '통계청 KOSIS 가계동향조사·소비자물가지수 및 국토교통부 전월세 실거래가 정규화',
    regions: REGIONS_DATASET,
  };

  return NextResponse.json(payload);
}
