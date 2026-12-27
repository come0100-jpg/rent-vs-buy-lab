# 검증 기록 — Rent vs. Buy & Housing Cost Lab (2026-12-27)

- 라이브: https://come0100-jpg.github.io/rent-vs-buy-lab/
- 저장소: https://github.com/come0100-jpg/rent-vs-buy-lab
- 최종 자산 버전: `?v=20261227e` / Service Worker `rvb-v5`
- 검증 시각: 2026-12-27 11:30–12:10 KST

## 1. 계산식 교차 검산 (`verify_calculations.py`)

- JS와 독립된 Python 구현으로 전월세 전환율·법정 상한·월 실질비용·원리금균등·매매 vs 임차 360개월 시뮬레이션·손익분기·이사 예산을 계산.
- 결과: **94/94 통과** (`evidence/verification-results.json`, `summary.passed = 94`).
- 손으로 푼 기대값과 대조한 핵심 항목(상세는 README):
  - 전세 KR: 월 실질비용 ₩1,400,667 vs ₩1,248,333, 차이 ₩152,333/월·2년 ₩3,656,000, 전환율 3.77%, 법정 상한 5.25%, 상한 최대 월세 ₩1,531,250.
  - 매매 vs 임차 KR(전세 4억, 10년): 순자산 매매 ₩418,059,053 / 임차 ₩397,754,520, 차이 +₩20,304,534, 손익분기 2.25년.
  - 매매 vs 임차 KR(월세 5천/110만): 임차 ₩392,608,417, 차이 +₩25,450,636, 손익분기 3.58년.
  - 매매 vs 임차 US: 매매 $277,334 / 임차 $161,058, 차이 +$116,275, 손익분기 1.67년.
  - 손으로 푼 손익분기(1억 무대출·취득세 1%·상승률 10%): 2개월(0.1667년).
  - 이사 KR: 총 필요 현금 ₩407,050,000, 실지출 ₩7,050,000, 여유자금 ₩2,950,000.

## 2. 라이브 JS ↔ Python 대조 (브라우저 `window.RVB`)

라이브 페이지(`?lang=ko&v=20261227c` 로드 후 최신 버전에서 재확인)에서 같은 입력으로 `computeJeonse`·`computeRentBuy`·`computeMoving`을 실행해 Python `verification-results.json`의 값과 비교:

- 지표 36개 **36/36 일치** (허용 오차 1e-6 상대).
- 페이지 오류 수집기 `window.__rvbErrors`: **0건**.
- 데스크톱(1920px) 가로 넘침 없음(`scrollWidth 1905 ≤ innerWidth 1920`).

### 발견·수정한 버그

- 최초 배포(`aa03544`)에서 임차 보증금 대출 금리 필드명이 `depositLoanRate`로 잘못 참조되어(`readRentBuy`는 `depLoanRate`) 임차 측 계산·손익분기가 NaN이 됨. 라이브 대조에서 발견 → `f5b23b3`에서 수정하고 `f93f05d`(`?v=20261227b`, `rvb-v2`)로 CDN/브라우저 캐시를 갱신한 뒤 36/36 일치 재확인.
- 라벨·기본값 정리(`6add8d0`): 매매 카드 제목을 언어별 한 문장으로 통일("10년 후 순자산" / "Net worth after 10 yrs"), USD 전세 예시 월세 $1,600 → $1,100(전환율 4.89%로 법정 상한 5.25% 이내).
- USD 표시 형식(`262005f`): $0.00·$69.00 대신 $0·$69로 정수 달러 표시.

## 3. 기능 확인 (라이브 페이지)

- 4탭 전환·해시(`#jeonse`, `#rentbuy`, `#moving`, `#report`)·탭 키보드 이동.
- EN/KR 전환(모든 `data-i18n` 211키 + JS 동적 문자열 131키, 누락 0), 다크 모드, 통화 KRW↔USD 전환(입력값 실제 환산)·환율 변경·기준값 초기화.
- 매매 vs 임차: 1~30년 입력, SVG 차트(축·범례·손익분기 점선), 카드 강조·배지.
- 이사: 체크박스(1/7), 중개보수 요율 0.4% → ₩1,600,000, 금액 수정, 직접 추가 항목 렌더.
- 리포트: 예시 시나리오 2개 자동 생성, 요약 텍스트, 공유 링크 생성, `window.print()` → **1페이지 PDF**(`evidence/print-report-sample.pdf`, 241,945 bytes, 1 page).
- 스크린샷을 직접 열어 확인: 레이아웃 겹침·잘림·오류 없음(데스크톱 KO/EN, 다크, 390px 모바일 9컷).

## 4. 스크린샷·증빙 파일

- `desktop-jeonse-ko.png`, `desktop-rentbuy-ko-top.png`, `desktop-rentbuy-ko-results.png`, `desktop-rentbuy-ko-chart.png`, `desktop-rentbuy-en-results.png`, `desktop-rentbuy-en-chart.png`, `desktop-moving-ko.png`, `desktop-moving-checklist-ko.png`, `desktop-report-ko.png`, `dark-rentbuy-en.png`
- `mobile-390-jeonse-top.png`, `mobile-390-rentbuy-top.png`, `mobile-390-moving-top.png`, `mobile-390-jeonse-result.png`, `mobile-390-rentbuy-inputs.png`, `mobile-390-rentbuy-cards.png`, `mobile-390-rentbuy-summary.png`, `mobile-390-rentbuy-chart.png`, `mobile-390-moving-result.png`, `mobile-390-moving-checklist.png`, `mobile-390-report.png`
- `print-report-sample.pdf`, `verification-results.json`, `search-console-verified.png`, `search-console-sitemap.png`, `search-console-index-requested.png`

## 5. 배포·검색 등록

- GitHub Pages `main / (root)` 활성화 → `https://come0100-jpg.github.io/rent-vs-buy-lab/` 200 확인.
- Search Console: 속성 추가 → 소유권 자동 확인 → `sitemap.xml` 제출(첫 수집 "가져올 수 없음") → 홈 URL 색인 생성 요청("우선순위 크롤링 대기열에 추가되었습니다").
- 알리익스프레스 제휴: 추적 ID `utility-housing-gear` 생성, KR+US 배송으로 5종 링크 생성, 각 링크 `curl` 302 → 해당 item ID + `aff_platform=portals-tool` 확인.

## 6. 남은 확인

- Search Console 사이트맵 상태가 "성공"으로 바뀌는지 다음 날 재확인.
- 알리익스프레스 상품의 실시간 재고·배송지는 구매 시점에 달라질 수 있음(포털 경고 없음 기준).
