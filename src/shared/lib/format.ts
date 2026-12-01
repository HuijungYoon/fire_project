/**
 * 원화 정수 포맷터 (예: 350000000 -> "₩350,000,000")
 */
export function formatKRW(amount: number): string {
  const rounded = Math.round(amount);
  return `₩${rounded.toLocaleString('ko-KR')}`;
}

/**
 * 한국식 억/만원 포맷터 (예: 350_000_000 -> "3억 5,000만원", 757_894_737 -> "7억 5,789만원", 2_400_000 -> "240만원")
 */
export function formatKoreanCurrency(amount: number): string {
  const isNegative = amount < 0;
  const absMan = Math.round(Math.abs(amount) / 10_000);

  if (absMan === 0) {
    return '0원';
  }

  const eok = Math.floor(absMan / 10_000);
  const man = absMan % 10_000;

  let result = '';
  if (eok > 0 && man > 0) {
    result = `${eok.toLocaleString('ko-KR')}억 ${man.toLocaleString('ko-KR')}만원`;
  } else if (eok > 0) {
    result = `${eok.toLocaleString('ko-KR')}억원`;
  } else {
    result = `${man.toLocaleString('ko-KR')}만원`;
  }

  return isNegative ? `-${result}` : result;
}

/**
 * 만원 단위 간단 표기 (예: 650_000 -> "월 65만원", 2_100_000 -> "월 210만원")
 */
export function formatMonthlyManwon(amount: number): string {
  const man = Math.round(amount / 10_000);
  return `월 ${man.toLocaleString('ko-KR')}만원`;
}

/**
 * 목표 연월 문자열 포맷 (기준 연월 + 개월 수 -> "2032년 7월")
 */
export function formatTargetYearMonth(
  monthsFromBase: number,
  baseYear = 2026,
  baseMonth = 11
): string {
  const totalMonths = baseYear * 12 + (baseMonth - 1) + Math.round(monthsFromBase);
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;
  return `${targetYear}년 ${targetMonth}월`;
}
