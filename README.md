# 호라이즌 파이어 (Horizon FIRE Korea)

> **대한민국 직장인을 위한 은퇴 가능성 분석 플랫폼**  
> 단순 FIRE 계산기를 넘어, **은퇴 후 30~50년 동안 자산이 고갈되지 않을 확률**과 **가족·주담대·연금·지역별 생활비**를 함께 시뮬레이션합니다.

- **Live Demo**: https://fireproject.vercel.app
- **Stack**: Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS v4 · Zustand v5 · TanStack Query v5 · Vercel Analytics
- **Architecture**: Feature-Sliced Design (FSD v2.1)

---

## 화면 미리보기

### 1. 메인 대시보드 · 전국 17개 시·도 은퇴 지도 & 순자산 상위 % 진단
![메인 대시보드 및 전국 17개 시도 은퇴 지도](./docs/screenshots/hero-map.png)

### 2. 몬테카를로 400회 은퇴 유지 확률 · 3단계 실질수익률 · 생애 현금흐름 차트
![몬테카를로 은퇴 유지 확률 및 생애 자산 현금흐름 차트](./docs/screenshots/survival-cashflow.png)

### 3. 최근 20년(2005~2024) 예·적금 vs 미국주식 원화 환산 백테스트
![20년 예적금 vs 미국주식 백테스트](./docs/screenshots/backtest.png)

---

## 주요 기능

### 1. 은퇴 가능성 확률 시뮬레이션 (몬테카를로 400회)
- **자산 유지 확률(%)**: 매년 고정 수익률이 아닌 시장 변동성과 수익률 순서 리스크(Sequence-of-Returns Risk)를 반영해 기대수명(85~100세)까지 자산이 고갈되지 않을 확률을 계산합니다.
- **-30% 폭락 스트레스 테스트**: 은퇴 첫해 주식시장이 -30% 하락했을 때의 생존 확률을 별도로 검증합니다.
- **적정 안전인출률(SWR) 근거 제시**: 기대수명 기반 은퇴 유지 기간(25년 이하 ~ 50년 초과)에 따라 적정 인출률(3.0% ~ 4.2%)과 목표 은퇴자산 산출 근거를 투명하게 표시합니다.

### 2. 수익률 3단계 시나리오 & 실질수익률 투명화
- **보수적(실질 연 3%) · 중립적(실질 연 5%, 기본) · 낙관적(실질 연 8%)** 시나리오를 원클릭으로 비교·전환할 수 있습니다.
- 물가상승률(CPI)과 세금을 반영한 **실질수익률**과 **명목수익률**을 동시에 표기합니다.

### 3. 은퇴 이후 30~50년 생애 자산·현금흐름 분석
- 현재 나이부터 기대수명까지의 **상위 10% · 중앙값(50%) · 하위 10%(약세장)** 자산 추이 밴드 차트를 제공합니다.
- 차트 위 호버로 각 나이별 예상 잔액, 연 총 지출, 연금 수입(국민·퇴직/개인연금), 순인출액, 고갈 예상 나이를 즉시 확인할 수 있습니다.

### 4. 부부·가족·주거·연금 현실 조건 반영
- **주거 형태**: 자가(무대출) / 주담대 보유(월 원리금 · 10/20/30/40년 잔여기간) / 전·월세
- **가족·노후 지출**: 가구원수(1인~4인+), 자녀 양육·교육비(월 금액·잔여기간), 65세 이후 노후 의료·간병 예비비
- **연금 현금흐름**: 국민연금(65세~ 종신, 자동 추정 또는 직접 설정), 퇴직·개인연금(IRP·연금저축 55~75세)

### 5. 전국 17개 시·도 은퇴 비교 & 내 자산 상위 몇 % 진단
- **인터랙티브 17개 시·도 카토그램**: 서울·경기·강원·부산 등 지역별 생활물가, 주거비, 의료 인프라, 세제 혜택을 실시간 히트맵으로 비교합니다.
- **통계청 가계금융복지조사 기반 자산 등급**: 내 나이 기준 순자산 상위 %, 수저 등급, 10년 뒤 예상 등급을 진단하고 금액을 숨긴 공유 리포트 카드를 생성할 수 있습니다.
- **미래 자산 · 절세계좌 복리(`/projection`) & 20년 과거 백테스트(`/backtest`)**: 연금저축·IRP 세액공제, 중개형 ISA 비과세 복리 효과와 예·적금 vs 미국 S&P500·나스닥 20년(2005~2024) 원화 환산 백테스트를 제공합니다.

---

## 페이지 및 라우트 구조

| 경로 | 설명 |
| :--- | :--- |
| `/` | 메인 대시보드 (은퇴 시점·유지 확률 히어로, 17개 시도 지도, 몬테카를로·생애 현금흐름·가족/연금 분석) |
| `/projection` | 미래 자산 성장 및 연금저축·IRP·중개형 ISA 절세 복리 계산기 |
| `/backtest` | 2005~2024년 20개년 예·적금 vs 미국주식(원화 환산) 적립식 백테스트 |
| `/arbitrage` | 전국 17개 시·도 서울 대비 은퇴 필요 자산·단축 기간 전체 비교 테이블 |
| `/methodology` | 시뮬레이션 수식, 안전인출률(SWR), 통계청·한국은행 데이터 기준 안내 |
| `/rank/[ageGroup]` | 연령대별(`20s`~`60s`) 순자산 상위 % 진단 SEO 랜딩 페이지 |
| `/region/[regionId]` | 17개 시·도별 은퇴 시뮬레이션 SEO 랜딩 페이지 |
| `/api/regions`, `/api/macro-presets` | 지역 통계 및 거시지표 API Route Handlers |
| `/api/og` | 동적 Open Graph 미리보기 이미지 생성기 |

---

## 디렉터리 구조 (FSD v2.1)

```text
fire_project/
├── app/                              # Next.js App Router 라우트, 메타데이터, API, SEO(robots/sitemap)
├── public/                           # 정적 파일 및 검색엔진(네이버·구글) 소유 확인 파일
└── src/
    ├── app/                          # 전역 Provider(Query, Analytics) 및 Tailwind v4 스타일
    ├── views/                        # 라우트별 화면 조립 (simulation-map, wealth-projection, backtest, geo-arbitrage, methodology)
    ├── widgets/                      # 대형 UI 블록 (retirement-survival-panel, korea-cartogram-map, simulation-control-panel 등)
    ├── features/                     # 사용자 인터랙션 (슬라이더, 가구/연령 선택, 공유 리포트 카드, CSV/PDF 내보내기)
    ├── entities/                     # 도메인 모델 & 순수 금융 엔진 (fire-simulation, portfolio, region)
    └── shared/                       # 공통 UI(shadcn/ui), 포맷터, API 클라이언트, 설정 상수
```

---

## 시작하기 (Getting Started)

> Node.js `v18.12+` (권장 `v22`) 및 `pnpm` 환경에서 실행합니다.

```bash
# 의존성 설치
pnpm install

# 로컬 개발 서버 실행 (http://localhost:3000)
pnpm dev

# TypeScript 타입 체크
pnpm typecheck

# 프로덕션 빌드
pnpm build
```

### 환경 변수 (선택 사항)

`.env.local` 또는 Vercel 프로젝트 설정에서 아래 환경 변수를 지정할 수 있습니다.

```env
NEXT_PUBLIC_SITE_URL=https://fireproject.vercel.app
NEXT_PUBLIC_GA_ID=
NEXT_PUBLIC_ADSENSE_ID=
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
NEXT_PUBLIC_NAVER_SITE_VERIFICATION=
```

---

## 안내 및 면책

본 서비스의 모든 시뮬레이션 결과는 통계청 가계금융복지조사·가계동향조사 및 과거 시장 데이터를 기반으로 한 **참고용 추정치**이며, 특정 금융상품의 투자 권유나 수익 보장을 의미하지 않습니다.
