# Horizon FIRE 코리아 (Horizon FIRE Korea)

> **한국 17개 시·도 지역별 생활물가·주거비·세제 혜택 기반 지리적 차익(Geo-Arbitrage) 조기은퇴(FIRE) 시뮬레이터**  
> Engine Version: `v2.4` | Architecture: **Next.js (App Router) + Feature-Sliced Design (FSD v2.1)**  
> Core Stack: **Tailwind CSS + shadcn/ui + TanStack Query v5 + Zustand v5**

---

## 0. AI Agent Implementation Guide (읽기 전용 수칙)

이 문서는 프로젝트를 구현·유지보수하는 AI 에이전트와 개발자를 위한 **단일 진실 공급원(SSoT, Single Source of Truth)** 스펙 문서입니다. 코드 작성 시 반드시 아래 규칙을 준수합니다.

1. **엄격한 FSD v2.1 단방향 의존성 준수**
   - 허용 import 방향: `app (Next.js Router)` → `src/app` → `src/views` → `src/widgets` → `src/features` → `src/entities` → `src/shared`
   - **동일 레이어 내 슬라이스 간 import 금지**: 예컨대 `features/filter-regions`가 `features/adjust-portfolio-sliders`를 직접 import할 수 없으며, 상위 `widgets`/`views`에서 조합하거나 `entities` 레이어를 통해 연결합니다.
   - **Public API 강제**: 모든 슬라이스 외부 노출은 반드시 슬라이스 루트의 `index.ts`를 통해서만 수행하며, 내부 세그먼트 직접 참조(`@/entities/region/model/types` 등)를 금지합니다. (`shared/ui/*`, `shared/lib/*`는 예외적으로 세그먼트 단위 배럴/직접 import 허용)
2. **Next.js App Router + FSD 충돌 방지 규칙**
   - Next.js의 예약 폴더인 `pages/`와의 충돌을 피하기 위해 FSD의 `pages` 레이어는 **`src/views/`** 로 명명합니다.
   - 프로젝트 루트의 **`app/`** 디렉터리는 오직 Next.js 파일 시스템 라우팅(`page.tsx`, `layout.tsx`)과 API 엔드포인트(`app/api/**/route.ts`)만 담당하며, UI 조립과 비즈니스 로직은 모두 `src/` 내부에서 처리합니다.
3. **서버 상태(TanStack Query)와 클라이언트 상태(Zustand)의 엄격한 분리**
   - **서버 상태 (`@tanstack/react-query`)**: 17개 시·도 물가·주거비·세제 통계 데이터(KOSIS CPI, 국토부 실거래 전세환산 지수) 등 비동기 API 데이터 패칭·캐싱·SSR Hydration만 전담합니다. 서버 데이터를 Zustand 스토어에 중복 복사(`setRegions` 등)하지 않습니다.
   - **클라이언트 상태 (`zustand`)**: 슬라이더 드래그(60fps 실시간 반응), 가구 형태 전환, 고급 가정치 설정, 맵 검색/필터/레이어/줌 등 사용자 인터랙션 상태만 전담합니다.
   - **파생 시뮬레이션 결과**: TanStack Query의 캐시 데이터(`RegionProfile[]`)와 Zustand의 입력 상태(`PortfolioState`)를 조합하여 `entities/fire-simulation`의 순수 함수로 실시간 계산합니다.
4. **수치 정합성 및 결정론적 계산**
   - 모든 금융·은퇴 시뮬레이션 수식은 `src/entities/fire-simulation/lib/` 내 순수 함수(Pure Functions)로 작성하여 UI/상태 라이브러리와 완전히 분리하고 단위 테스트가 가능해야 합니다.
   - 통화 표기는 한국 원화(`KRW ₩`) 기준 `tabular-nums` 폰트 속성을 적용하며, 억/만원 단위 한국식 포맷터(`3억 5,000만원`)와 원화 정수 포맷터(`₩350,000,000`)를 일관되게 사용합니다.

---

## 1. 기술 스택 (Tech Stack)

| 구분 | 기술 선정 | 선정 이유 및 아키텍처 역할 |
| :--- | :--- | :--- |
| **Framework** | Next.js 15 (App Router) + React 19 | 서버 컴포넌트 초기 렌더링, Route Handlers(`/api/*`) 기반 통계 API 제공 |
| **Language** | TypeScript 5.x (`strict: true`) | 금융 수식, API 응답 DTO, 도메인 모델의 정적 타입 안정성 보장 |
| **Architecture** | Feature-Sliced Design (FSD v2.1) | 레이어·슬라이스·세그먼트 기반 도메인 격리 및 확장성 확보 |
| **Styling** | Tailwind CSS v4 + `clsx` + `tailwind-merge` | 디자인 토큰(CSS Variables) 기반 에메랄드/다크 슬레이트 금융 대시보드 스타일링 |
| **UI Components** | **shadcn/ui** (Radix UI Primitives + Lucide Icons) | `src/shared/ui`에 이식 가능한 접근성 표준 컴포넌트 (`Slider`, `Accordion`, `Select` 등) |
| **Server State / API** | **TanStack Query v5** (`@tanstack/react-query`) | 지역별 통계/거시지표 API 패칭, `queryOptions` 팩토리, SSR `HydrationBoundary` 캐싱 |
| **Client State** | **Zustand v5** (`zustand`) | 재무 포트폴리오 변수 및 맵 필터/뷰포트 고빈도 동기 상태 관리 + URL 동기화 |
| **Map Engine** | Custom Interactive SVG Cartogram (17개 시·도 폴리곤) | 외부 지도 API 키 의존성 제거, 즉각적인 히트맵 컬러 전환·줌/팬·플로팅 카드 제어 |
| **Export** | Client Blob CSV Generator + `@media print` 리포트 뷰 | `시나리오 엑셀 다운로드 (CSV)` 및 `PDF 보고서 인쇄` 즉시 지원 |

---

## 2. 핵심 기술 통합 아키텍처 (Tailwind · shadcn/ui · TanStack Query · Zustand)

### 2.1 Tailwind CSS & `shadcn/ui` FSD 통합 규칙

`npx shadcn@latest add <component>` 명령 실행 시 FSD 레이어 규칙이 깨지지 않도록 루트 `components.json` 경로 별칭을 `src/shared`에 고정합니다.

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "",
    "css": "src/app/styles/globals.css",
    "baseColor": "slate",
    "cssVariables": true
  },
  "aliases": {
    "components": "@/shared/ui",
    "utils": "@/shared/lib/utils",
    "ui": "@/shared/ui",
    "lib": "@/shared/lib",
    "hooks": "@/shared/hooks"
  },
  "iconLibrary": "lucide"
}
```

- **필수 설치 `shadcn/ui` 프리미티브 목록 (`src/shared/ui/`)**:
  - 조작 컨트롤: `slider` (포트폴리오 3대 변수 슬라이더), `accordion` (고급 가정치 4개 항목), `switch` (연금저축/IRP, ISA 토글), `toggle-group` (`1인 가구 | 딩크 2인 가구` 및 맵 3대 레이어 전환), `select` (`대한민국 (KRW ₩)` 통화 선택), `input` (지역/특구 검색창), `button`
  - 피드백 & 표시: `card`, `badge`, `progress` (`46.2%` 달성률 게이지), `tooltip`, `popover`, `dialog`, `sonner` (`시뮬레이션 공유` 링크 복사 토스트), `skeleton` (API 로딩 스켈레톤), `table` (`/arbitrage` 17개 시·도 비교 테이블)
- **커스텀 테마 토큰 (`src/app/styles/globals.css`)**:
  - `--brand-emerald`: `#10B981` / 민트 서피스 `#ECFDF5` / 활성 슬라이더 썸 `#059669`
  - `--arbitrage-dark-bg`: `#0F1D1A` / 하이라이트 민트 버튼 `#6EE7B7`
  - 숫자 전용 유틸리티 클래스 `.font-numeric { font-variant-numeric: tabular-nums; }` 기본 적용

### 2.2 TanStack Query v5 API 아키텍처 (Server State)

향후 실시간 통계청 KOSIS OpenAPI 및 국토교통부 전월세 실거래가 API 연동을 고려하여, 모든 지역·거시경제 데이터는 Next.js Route Handlers를 통해 비동기 API로 조회하며 **Query Key Factory + `queryOptions`** 패턴으로 관리합니다.

- **API 엔드포인트 (`app/api/`)**:
  - `GET /api/regions` — 전국 17개 시·도 정규화 프로필(평균 주거비, 생활비, CPI, 의료/세제 점수, 카토그램 좌표) 및 데이터 기준 시점(`2025 Q1`) 반환
  - `GET /api/macro-presets` — 기준 금리, 소비자물가지수(CPI `2.3%`), 국민연금/연금저축 세법 한도 상수 반환
- **FSD 레이어별 역할**:
  - `src/shared/api/client.ts`: 공통 `fetch` 래퍼 (`apiClient<T>`), 에러 클래스(`ApiError`), `createQueryClient()` 팩토리 (`staleTime: 1000 * 60 * 30`, `gcTime: 1000 * 60 * 60`)
  - `src/app/providers/query-provider.tsx`: 브라우저 싱글톤 `QueryClientProvider` + 개발 환경 `ReactQueryDevtools` 제공
  - `src/entities/region/api/region-queries.ts`:
    ```typescript
    export const regionKeys = {
      all: ['regions'] as const,
      lists: () => [...regionKeys.all, 'list'] as const,
      detail: (id: RegionId) => [...regionKeys.all, 'detail', id] as const,
      macro: () => ['macro-presets'] as const,
    };

    export const regionQueries = {
      list: () =>
        queryOptions({
          queryKey: regionKeys.lists(),
          queryFn: () => apiClient<RegionsApiResponse>('/api/regions'),
        }),
    };
    ```
  - **SSR Prefetching (`app/page.tsx`)**: 서버 컴포넌트에서 `queryClient.prefetchQuery(regionQueries.list())` 수행 후 `<HydrationBoundary state={dehydrate(queryClient)}>`로 감싸 초기 진입 시 로딩 스피너 없이 즉시 지도와 시뮬레이션 수치를 렌더링합니다.

### 2.3 Zustand v5 스토어 아키텍처 (Client State)

클라이언트 상태는 도메인 책임에 따라 **2개의 독립 스토어**로 분리하며, 컴포넌트 리렌더링 최적화를 위해 `useShallow` 또는 단일 필드 셀렉터 훅만 외부로 노출합니다.

1. **포트폴리오 & 시뮬레이션 입력 스토어 (`src/entities/portfolio/model/use-portfolio-store.ts`)**
   - 관리 상태: `selectedRegionId`, `householdType`, `currentNetWorth`, `monthlyTargetExpense`, `monthlySavings`, `advanced` (나이, 기대수익률, 인플레이션, SWR, 연금저축/IRP, ISA, 국민연금)
   - 주요 액션:
     - `selectRegion(regionId)` — 선택 지역 변경
     - `setHouseholdType(type, regionBaseline1P, dinkMultiplier)` — 가구 형태 전환 및 필요시 생활비 스케일링
     - `setPortfolioField(key, value)` — 슬라이더 실시간 값 반영
     - `setAdvancedField(key, value)` — 고급 가정치 변경
     - `applyRegionAverageExpense(expense)` — 선택 지역의 평균 생활비로 목표 생활비 즉시 동기화
     - `hydrateFromQuery(searchParams)` / `resetPortfolio()` — 공유 URL 복원 및 `기본값 재설정`
   - 미들웨어: `devtools` 적용 (URL 쿼리 직렬화는 `features/share-simulation-url`에서 스토어 스냅샷을 읽어 생성 및 초기 마운트 시 복원)
2. **카토그램 맵 UI 스토어 (`src/features/map- explorer` 또는 `src/entities/region/model/use-map-ui-store.ts`)**
   - 관리 상태: `searchQuery`, `selectedQuickTags: RegionQuickTag[]`, `mapLayer: MapLayerMode`, `zoom: number`, `pan: { x: number; y: number }`
   - 주요 액션: `setSearchQuery`, `toggleQuickTag`, `setMapLayer`, `zoomIn`, `zoomOut`, `resetViewport`

---

## 3. FSD 디렉터리 구조 (Directory Structure)

```text
fireProject/
├── components.json                       # shadcn/ui 설정 (@/shared/ui 경로 매핑)
├── app/                                  # [Next.js Routing & API Shell]
│   ├── layout.tsx                        # Root Layout (Pretendard 폰트, AppProviders 주입)
│   ├── page.tsx                          # `/` -> SSR prefetchQuery + SimulationMapView
│   ├── arbitrage/
│   │   └── page.tsx                      # `/arbitrage` -> GeoArbitrageView (지역 차익 분석 탭)
│   ├── methodology/
│   │   └── page.tsx                      # `/methodology` -> MethodologyView (FIRE 방법론 탭)
│   └── api/
│       ├── regions/
│       │   └── route.ts                  # GET /api/regions (KOSIS CPI 2025 Q1 17개 시도 데이터)
│       └── macro-presets/
│           └── route.ts                  # GET /api/macro-presets (거시지표·세제 한도 상수)
│
└── src/
    ├── app/                              # [FSD: app] 전역 프로바이더 및 테마 스타일
    │   ├── providers/
    │   │   ├── query-provider.tsx        # TanStack QueryClientProvider + Devtools
    │   │   └── app-provider.tsx          # QueryProvider + TooltipProvider + Toaster 통합
    │   └── styles/
    │       └── globals.css               # Tailwind v4 + shadcn/ui CSS 변수 + @media print 스타일
    │
    ├── views/                            # [FSD: pages] 라우트별 화면 조립 레이어
    │   ├── simulation-map/
    │   │   ├── ui/simulation-map-view.tsx
    │   │   └── index.ts
    │   ├── geo-arbitrage/
    │   │   ├── ui/geo-arbitrage-view.tsx
    │   │   └── index.ts
    │   └── methodology/
    │       ├── ui/methodology-view.tsx
    │       └── index.ts
    │
    ├── widgets/                          # [FSD: widgets] 독립적인 대형 대시보드 블록
    │   ├── top-navigation/               # 상단 글로벌 바 (로고, v2.4 배지, 3개 탭, 가구 토글, 공유 버튼)
    │   ├── korea-cartogram-map/          # 좌측 맵 패널 (검색, 필터 칩, 줌/레이어 바, SVG 맵, 플로팅 카드, 범례)
    │   ├── simulation-control-panel/     # 우측 컨트롤 패널 (활성 시뮬레이션 요약 카드 + 슬라이더 + 고급 가정치)
    │   ├── geo-arbitrage-card/           # 우측 하단 다크 카드 (서울 대비 차익 요약 + 리포트 CTA + CSV/PDF)
    │   └── system-footer/                # 하단 KOSIS CPI 및 몬테카를로 엔진 안내 푸터
    │
    ├── features/                         # [FSD: features] 사용자 액션 및 인터랙션 슬라이스
    │   ├── filter-regions/               # 지역/특구 검색 인풋 & 4대 퀵 필터 칩 토글
    │   ├── switch-map-layer/             # 맵 레이어 전환 (생활물가 지수 / 의료 인프라 지수 / 세제 혜택)
    │   ├── select-household-type/        # 1인 가구 / 딩크 2인 가구 전환 토글
    │   ├── adjust-portfolio-sliders/     # 순자산·월 생활비·월 저축액 shadcn Slider 제어 & 기본값 재설정
    │   ├── configure-advanced-params/    # 고급 가정치 shadcn Accordion & Switch/Slider 조작
    │   ├── share-simulation-url/         # Zustand 상태를 쿼리스트링으로 직렬화 & 클립보드 복사(Sonner 토스트)
    │   └── export-simulation-report/     # 연도별 시뮬레이션 CSV 다운로드 & PDF 인쇄 리포트 실행
    │
    ├── entities/                         # [FSD: entities] 비즈니스 도메인 모델·API·순수 수식 엔진
    │   ├── region/
    │   │   ├── api/                      # TanStack Query `regionQueries`, `useRegionsQuery`
    │   │   ├── model/                    # RegionProfile 타입, 서버 초기 시드 데이터, 맵 뷰포트 Zustand 스토어
    │   │   ├── lib/                      # 검색/초성/태그 필터 매칭, 히트맵 컬러 스케일 계산
    │   │   ├── ui/                       # `RegionFloatingCard` (선택 지역 상세 팝오버 카드)
    │   │   └── index.ts
    │   ├── portfolio/
    │   │   ├── model/                    # `usePortfolioStore` (Zustand), 기본 프리셋 상수, URL 직렬화 파서
    │   │   └── index.ts
    │   └── fire-simulation/
    │       ├── model/                    # SimulationResult, ArbitrageSummary, YearlyCashflowRow 타입
    │       ├── lib/                      # 순수 복리 계산 엔진, 세제/연금 보정, 서울 대비 Geo-Arbitrage 비교기, 결합 훅
    │       └── index.ts
    │
    └── shared/                           # [FSD: shared] 도메인 비종속 공통 기반
        ├── api/                          # `apiClient`, `createQueryClient`
        ├── ui/                           # shadcn/ui 컴포넌트 모음 (button, slider, card, badge, accordion 등)
        ├── lib/                          # `cn()`, 원화 포맷터(`formatKRW`, `formatKoreanEokMan`), CSV 생성기
        ├── config/                       # 앱 메타데이터, 엔진 버전(`v2.4`), 기본 상수
        └── types/                        # 공통 유틸리티 타입
```

---

## 4. 도메인 데이터 모델 스펙 (Domain Data Spec)

### 4.1 지역 엔티티 및 API 스키마 (`entities/region`)

전국 17개 광역자치단체(`서울`, `경기`, `인천`, `강원`, `충북`, `충남`, `세종`, `대전`, `전북`, `광주`, `전남`, `경북`, `대구`, `울산`, `부산`, `경남`, `제주`)를 정규화합니다.

```typescript
export type RegionId =
  | 'seoul' | 'gyeonggi' | 'incheon' | 'gangwon'
  | 'chungbuk' | 'chungnam' | 'sejong' | 'daejeon'
  | 'jeonbuk' | 'gwangju' | 'jeonnam' | 'gyeongbuk'
  | 'daegu' | 'ulsan' | 'busan' | 'gyeongnam' | 'jeju';

export type RegionQuickTag =
  | 'inflation_hedge'     // 인플레 방어 지역
  | 'housing_value'       // 주거비 가성비 우수
  | 'marine_tax_zone'     // 해양·비과세 특구
  | 'capital_1hr';        // 수도권 1시간권

export type MapLayerMode =
  | 'living_cost'         // 생활물가 지수 (기본 활성: 조기은퇴 예상 소요 기간 히트맵)
  | 'medical_infra'       // 의료 인프라 지수
  | 'tax_benefit';        // 세제 혜택

export interface RegionProfile {
  id: RegionId;
  name: string;                     // 예: "강원특별자치도"
  subHubLabel: string;              // 예: "강릉·원주권"
  shortName: string;                // 맵 폴리곤 라벨 표기용 (예: "강원", "충북", "제주특별자치도")
  tagline: string;                  // 예: "KTX 수도권 1시간 생활권 + 청정 힐링 인프라"
  highlightBadge: string;           // 예: "지방소득세 혜택"
  monthlyHousingCost1P: number;     // 1인 가구 평균 월 주거비 (전세환산, 원 단위. 강원: 650_000)
  monthlyLivingCost1P: number;      // 1인 가구 평균 월 총생활비 (원 단위. 강원: 2_100_000 / 서울: 3_365_000)
  dinkMultiplier: number;           // 딩크 2인 가구 전환 계수 (기본 1.48 ~ 1.55)
  recommendedSwr: number;           // 지역 물가 안정성 반영 권장 SWR (예: 0.04 -> 4.0%, FIRE 배수 25.0배)
  cpiIndex: number;                 // 서울=100 기준 상대 생활물가 지수
  medicalInfraScore: number;        // 0 ~ 100 (상급종합병원 접근성 등)
  taxBenefitScore: number;          // 0 ~ 100 (인구감소지역·농어촌 주택 양도세/취득세/재산세 특례 등)
  taxBenefitSummary: string;        // 지역 이전 리포트용 세제 혜택 상세 설명
  tags: RegionQuickTag[];
  polygonPoints: string;            // SVG Cartogram 다각형 좌표 문자열
  labelCenter: { x: number; y: number };
}

export interface RegionsApiResponse {
  updatedQuarter: string;           // 예: "2025 Q1"
  source: string;                   // 예: "KOSIS 가계동향조사 및 국토교통부 실거래가 정규화"
  regions: RegionProfile[];
}
```

### 4.2 포트폴리오 & 고급 가정치 Zustand 스토어 (`entities/portfolio`)

초기 로드 시 레퍼런스 대시보드 화면과 **100% 동일한 수치**를 재현하는 기본 프리셋(Default Preset)을 가집니다.

```typescript
export type HouseholdType = 'single' | 'dink'; // 1인 가구 | 딩크 2인 가구

export interface AdvancedAssumptions {
  currentAge: number;               // 현재 나이 (기본값: 35세 -> 5.7년 후 40.7세)
  expectedNominalReturn: number;    // 연 명목 기대수익률 (기본값: 0.088)
  inflationRate: number;            // 연 인플레이션율 (기본값: 0.023 -> 2.3%)
  activeSwr: number;                // 시뮬레이션 적용 안전인출률 SWR (기본값: 0.038 -> 3.8%)
  usePensionTaxCredit: boolean;     // 연금저축/IRP 세액공제 재투자 반영 여부 (기본값: true)
  annualPensionContribution: number;// 연금저축/IRP 연간 납입액 (기본값: 9_000_000원)
  useIsaTaxFree: boolean;           // ISA 비과세·분리과세 절세 반영 여부 (기본값: true)
  monthlyNationalPension: number;   // 65세 이후 예상 국민연금 월 수령액(현재가치, 기본값: 850_000원)
}

export interface PortfolioValues {
  selectedRegionId: RegionId;       // 기본값: 'gangwon' (강원특별자치도)
  householdType: HouseholdType;     // 기본값: 'single'
  currentNetWorth: number;          // 현재 투자 순자산 (기본값: 350_000_000원 | 슬라이더: 0 ~ 15억원)
  monthlyTargetExpense: number;     // 월 목표 생활비 (기본값: 2_400_000원 | 슬라이더: 100만 ~ 700만원)
  monthlySavings: number;           // 월 저축·투자액 (기본값: 2_800_000원 | 슬라이더: 0 ~ 600만원)
  advanced: AdvancedAssumptions;
}
```

---

## 5. 핵심 금융 시뮬레이션 수식 스펙 (`entities/fire-simulation`)

모든 계산은 **현재 가치(Real Terms, 인플레이션 차감 실질 구매력 기준)** 로 통일하며, 초기 기본값 입력 시 아래 검증 수치와 정확히 일치해야 합니다.

### 5.1 핵심 파생 지표 및 정합성 검증

1. **목표 은퇴자산 (`targetFireCorpus`)**
   $$\text{Target Corpus} = \frac{\text{Monthly Target Expense} \times 12}{\text{Active SWR}}$$
   - *검증 수치*: $\frac{2,400,000 \times 12}{0.038} = 757,894,737\text{원} \rightarrow \mathbf{7\text{억 } 5,789\text{만원}}$
2. **현재 순자산 달성률 (`progressPercent`)**
   $$\text{Progress (\%)} = \min\left(100, \frac{\text{Current Net Worth}}{\text{Target Corpus}} \times 100\right)$$
   - *검증 수치*: $\frac{350,000,000}{757,894,737} \times 100 = \mathbf{46.2\%}$
3. **저축률 (`savingsRatePercent`)**
   $$\text{Savings Rate (\%)} = \frac{\text{Monthly Savings}}{\text{Monthly Target Expense} + \text{Monthly Savings}} \times 100$$
   - *검증 수치*: $\frac{2,800,000}{2,400,000 + 2,800,000} \times 100 = \mathbf{53.8\%}$
4. **지역 평균 대비 지출 편차 (`expenseDiffFromRegion`)**
   $$\Delta \text{Expense} = \text{Monthly Target Expense} - \text{Region Baseline Living Cost}$$
   - *검증 수치*: $2,400,000 - 2,100,000 = \mathbf{+300,000\text{원}}$ (`선택 지역 기준 대비 월 30만원 초과 지출 설정` 표시, 음수일 경우 절감 배너 표시)
5. **실질 월 복리 수익률 & 세제 보정 (`effectiveRealMonthlyReturn`)**
   - 연간 실질 수익률: $r_{\text{real}} = \frac{1 + r_{\text{nominal}} + \alpha_{\text{ISA}}}{1 + \pi} - 1$ (`useIsaTaxFree` 활성 시 절세 알파 $\alpha_{\text{ISA}} = 0.0035$ 가산)
   - 월간 실질 복리율: $r_m = (1 + r_{\text{real}})^{1/12} - 1$
   - 세액공제 월 환산 재투자액: `usePensionTaxCredit` 활성 시 $\frac{\min(\text{연간납입액}, 9,000,000) \times 0.132}{12}$ 원 가산
6. **FIRE까지 남은 시간 (`yearsToFire`) 및 목표 시기**
   - 월별 이산 복리 점화식 $W_{m+1} = W_m (1 + r_m) + S_{\text{effective}}$ 로 $W_m \ge \text{Target Corpus}$ 도달 시점을 선형 보간하여 소수점 첫째 자리 산출
   - *검증 수치*: **`5.7년`** (`목표 달성 시기: 2032년 7월`, `은퇴 가능 나이: 40.7세`)
7. **지리적 금융 차익 (`Geo-Arbitrage vs 서울`)**
   - 사용자의 선택 지역 대비 생활수준 비율($\frac{\text{Monthly Target Expense}}{\text{Selected Region Living Cost}}$)을 서울 기준 생활비(`3,365,000원`)에 투영하여 서울 거주 시 동일 삶의 질 유지에 필요한 은퇴자산($\text{Target Corpus}_{\text{Seoul}}$) 및 은퇴 소요 연수($\text{Years}_{\text{Seoul}}$) 산출
   - *검증 수치 (강원 선택 시)*:
     - 서울 환산 목표 은퇴자산: $\approx 12\text{억 } 1,579\text{만원}$
     - **순 절약 은퇴자산**: $12\text{억 } 1,579\text{만원} - 7\text{억 } 5,789\text{만원} = \mathbf{4\text{억 } 5,789\text{만원 절약}}$
     - **단축 기간**: $9.5\text{년} - 5.7\text{년} = \mathbf{+3.8\text{년 단축}}$
   - 서울 자체를 선택한 경우: 비교 대상을 `강원특별자치도 (1등급 추천지)`로 전환하여 *"강원 이전 시 4억 5,789만원 절약 가능"* 역방향 인사이트를 안내합니다.

---

## 6. 화면 및 위젯별 상세 UI/UX 스펙

### 6.1 상단 글로벌 헤더 (`widgets/top-navigation`)
- **좌측**: 에메랄드 브랜드 아이콘 + `Horizon FIRE 코리아` + 상태 배지(`• 프로덕션 엔진 v2.4`)
- **중앙 라우트 탭**:
  1. `시뮬레이션 맵` (`/`) — 메인 인터랙티브 카토그램 & 시뮬레이션 대시보드
  2. `지역 차익 분석` (`/arbitrage`) — 17개 시·도 전체 비교 테이블(`shadcn/ui Table`), 서울 대비 절약 자산·단축 연수 랭킹 및 주거/세제 상세 리포트
  3. `FIRE 방법론` (`/methodology`) — 한국형 SWR(`3.8%~4.0%`), 3층 연금 브릿지 전략, 은퇴 후 지역가입자 건강보험료 최적화 가이드
- **우측 액션 영역**:
  - `Select`: `대한민국 (KRW ₩)`
  - `ToggleGroup`: `1인 가구` | `딩크 2인 가구`
  - `Button`: `시뮬레이션 공유` (클릭 시 현재 Zustand 포트폴리오 상태를 URL 쿼리스트링으로 직렬화해 클립보드 복사 + `Sonner` 토스트 알림)
  - 우측 끝 그린 원형 사용자 프로필 아이콘

### 6.2 좌측 시뮬레이션 맵 패널 (`widgets/korea-cartogram-map`)
- **상단 검색 & 필터 바**:
  - `Input` (검색 아이콘 포함): `"지역, 시·군·구 또는 특구 검색..."`
  - 4개 필터 `Badge`/`Button` 칩: `인플레 방어 지역`, `주거비 가성비 우수`, `해양·비과세 특구`, `수도권 1시간권`
- **맵 줌 & 레이어 전환 바**:
  - 줌 버튼 그룹: `[+]`, `[-]`, `[초기화(↻)]`
  - 레이어 `ToggleGroup`: `생활물가 지수` (그린 활성 배지 스타일), `의료 인프라 지수`, `세제 혜택`
- **17개 시·도 스타일라이즈드 폴리곤 카토그램**:
  - 도트 그리드 캔버스 배경 + 동해(`East Sea`), 황해(`Yellow Sea`), 남해(`Korea Strait`), 울릉도·독도 워터마크 라벨 배치
  - `생활물가 지수` 레이어에서는 현재 사용자의 포트폴리오 기준 **해당 지역 은퇴 소요 기간**에 따라 폴리곤 색상이 실시간 변화:
    - `< 7년`: 에메랄드 민트 (`#5EEAD4` ~ `#6EE7B7`)
    - `7 ~ 12년`: 세이지 민트 (`#A7F3D0`)
    - `12 ~ 17년`: 피치 앰버 (`#FDE68A` ~ `#FDBA74`)
    - `17년 이상`: 코랄 오렌지 (`#FB923C`)
  - 선택된 폴리곤은 다크 차콜 테두리(`strokeWidth: 2.5`)로 강조하며 클릭 시 `usePortfolioStore.selectRegion` 호출
- **선택 지역 플로팅 카드 (`entities/region/ui/RegionFloatingCard`)**:
  - 상단 그린 필 배지: `• 선택된 은퇴 목표지 · 지방소득세 혜택`
  - 타이틀 & 서브타이틀: `강원특별자치도 (강릉·원주권)` / `KTX 수도권 1시간 생활권 + 청정 힐링 인프라`
  - 회색 서피스 요약 박스: `평균 주거비: 월 65만원 (전세환산)` | `평균 생활비: 월 210만원`
  - 하단 메타 행: `FIRE 배수: 25.0배 (SWR 4.0%)` (클릭 시 지역 평균 생활비/권장 SWR 빠른 적용 버튼 제공)
- **하단 오버레이**:
  - 좌측 하단 범례 카드: `조기은퇴 예상 소요 기간` | `은퇴 안전선` + 그린→앰버→코랄 그라데이션 바 (`< 7년`, `10년`, `15년`, `20년 이상`)
  - 우측 하단 실시간 기준 배지: `• 전국 17개 시·도 실시간 통계청 KOSIS CPI 2025 Q1 반영` (TanStack Query 응답 메타데이터 연동)

### 6.3 우측 시뮬레이션 컨트롤 & 차익 패널 (`widgets/simulation-control-panel` & `widgets/geo-arbitrage-card`)
1. **활성 시뮬레이션 요약 카드 (소프트 민트 보더 카드)**:
   - 헤더: `• 활성 시뮬레이션` + 우측 `1등급 최적 지역` 배지
   - 히어로 수치: **`5.7년`** `FIRE까지 남은 시간`
   - 서브 라인: `목표 달성 시기: 2032년 7월 (은퇴 가능 나이: 40.7세) • SWR: 3.8%`
   - 지출 편차 알림 박스: `선택 지역 기준 대비 월 30만원 초과 지출 설정` (`30만원 초과` 레드 포인트 컬러, 절감 시 에메랄드 컬러)
   - 하단 `shadcn/ui Progress`: `현재 순자산: 3억 5,000만원` / `목표 은퇴자산: 7억 5,789만원 (46.2%)`
2. **포트폴리오 변수 섹션 (`기본값 재설정` 텍스트 버튼 포함)**:
   - **현재 투자 순자산 `Slider`**: 우측 상단 `₩350,000,000 (3억 5,000만원)` / 하단 눈금 `₩0원`, `₩7.5억원`, `₩15억원+`
   - **월 목표 생활비 `Slider`**: 우측 상단 `₩2,400,000 / 월 (240만원)` / 하단 눈금 `₩100만원`, **`지역 평균: ₩2,100,000`** (클릭 시 210만원 스냅), `₩700만원`
   - **월 저축·투자액 `Slider`**: 타이틀 옆 `저축률 53.8%` 그린 배지, 우측 상단 `₩2,800,000 / 월 (280만원)` / 하단 눈금 `₩0원`, `₩300만원 / 월`, `₩600만원+`
   - **고급 가정치 설정 `Accordion`**: 헤더 `고급 가정치 설정 (연금저축/IRP, ISA, 국민연금, 인플레이션 2.3%)` + `4개 항목` 배지. 펼침 시 세부 슬라이더 및 `Switch` 노출
3. **지리적 금융 차익 다크 카드 (`#0F1D1A`)**:
   - 상단: 그린 배지 `지리적 금융 차익 (Geo-Arbitrage)` + 우측 `+3.8년 단축`
   - 본문: *"수도권(서울 기준)에서 **강원특별자치도** 이전 시 순 은퇴자산 **4억 5,789만원** 절약 및 은퇴 시계 **3.8년** 단축 효과."*
   - 메인 CTA `Button`: 민트 그린 풀와이드 `지역 이전 & 절세 리포트 보기 →` (`/arbitrage` 페이지 이동)
   - 하단 액션 바: `시나리오 엑셀 다운로드 (CSV)` | `PDF 보고서 인쇄`

---

## 7. 단계별 상향식 구현 로드맵 (Bottom-Up Implementation Plan)

AI 에이전트는 아래 Phase 순서대로 구현하며, 각 Phase 완료 시 타입 체크(`tsc --noEmit`)를 통과해야 합니다.

- **Phase 1: 프로젝트 초기화 & Shared 기반 구축**
  - Next.js (App Router, TypeScript, Tailwind CSS) 생성 및 `shadcn/ui` 초기화 (`components.json` → `@/shared/ui`)
  - `@tanstack/react-query`, `@tanstack/react-query-devtools`, `zustand`, `lucide-react` 설치
  - `src/shared/lib` (원화 포맷터, `cn`, CSV 유틸), `src/shared/api` (`apiClient`, `createQueryClient`), `src/shared/ui` (필수 shadcn 컴포넌트) 세팅
- **Phase 2: API Route Handlers & Entities 레이어 구현**
  - `app/api/regions/route.ts` 및 `app/api/macro-presets/route.ts` 구현 (17개 시·도 KOSIS 2025 Q1 정규화 데이터 + SVG 카토그램 좌표)
  - `src/entities/region`: TanStack Query `regionQueries` 팩토리, 맵 뷰포트 Zustand 스토어, `RegionFloatingCard` 구현
  - `src/entities/portfolio`: `usePortfolioStore` (Zustand) 및 URL 쿼리 직렬화/역직렬화 유틸 구현
  - `src/entities/fire-simulation`: 순수 금융 계산 엔진(`calculateFireSimulation`, `calculateGeoArbitrage`) 구현 및 기본 프리셋 수치(`5.7년`, `7억 5,789만원`, `46.2%`, `53.8%`, `4억 5,789만원`, `+3.8년`) 정합성 검증
- **Phase 3: Features & Widgets 레이어 조립**
  - `features/*`: 지역 검색/필터, 맵 레이어 토글, 가구 형태 토글, 3대 포트폴리오 슬라이더, 고급 가정치 아코디언, 공유 링크 복사, CSV/PDF 내보내기 구현
  - `widgets/*`: `top-navigation`, `korea-cartogram-map`, `simulation-control-panel`, `geo-arbitrage-card`, `system-footer` 구현
- **Phase 4: Views, SSR Hydration & 멀티 라우트 완성**
  - `src/app/providers` (`QueryProvider`, `AppProvider`) 루트 레이아웃 연결 및 `/` 서버 컴포넌트 `prefetchQuery` 적용
  - `SimulationMapView`(`/`), `GeoArbitrageView`(`arbitrage`), `MethodologyView`(`methodology`) 완성 및 프로덕션 빌드 검증

---

## 8. 로컬 실행 명령어 (Getting Started)

```bash
# 의존성 설치
npm install

# 개발 서버 실행 (http://localhost:3000)
npm run dev

# 타입 체크 및 프로덕션 빌드 검증
npm run build
```
