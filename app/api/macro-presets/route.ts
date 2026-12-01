import { NextResponse } from 'next/server';
import type { MacroPresetsApiResponse } from '@/entities/region';

export async function GET() {
  const payload: MacroPresetsApiResponse = {
    updatedAt: '2025-Q1',
    benchmarkCpi: 0.023,
    pensionTaxCreditLimit: 9_000_000,
    pensionTaxCreditRate: 0.132,
    isaAnnualAlpha: 0.0035,
    defaultSwr: 0.038,
  };

  return NextResponse.json(payload);
}
