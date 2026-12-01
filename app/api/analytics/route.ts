import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      event?: string;
      params?: Record<string, unknown>;
      path?: string;
    };

    if (process.env.NODE_ENV === 'production' && body?.event) {
      // Vercel Runtime Logs 등에서 익명 퍼널 집계 확인 가능 (추후 Supabase/BigQuery 연결 지점)
      console.info('[HorizonAnalytics]', body.event, body.path ?? '/', body.params ?? {});
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 202 });
  }
}
