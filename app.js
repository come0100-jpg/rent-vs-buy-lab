/* =====================================================================
 * Rent vs. Buy & Housing Cost Lab — app.js
 *   #jeonse   Jeonse vs monthly rent: effective conversion rate, statutory cap,
 *             real monthly cost and 2-year total difference
 *   #rentbuy  Buy vs rent: 1–30 year simulation (equal-payment mortgage, taxes,
 *             growth, investment of the difference), break-even year, net worth chart
 *   #moving   Moving & move-in cost checklist, broker fee, budget & remaining cash
 *   #report   Saved scenarios (localStorage, max 8), combined summary, share link,
 *             copy & one-page print/PDF report
 * Static, no server. Everything runs in the browser; inputs stay in localStorage.
 * ===================================================================== */
(function () {
  'use strict';

  /* =====================================================================
   * 1. Constants & reference defaults (dated Dec 2026 — editable)
   * ===================================================================== */

  var TAB_IDS = ['jeonse', 'rentbuy', 'moving', 'report'];
  var DEFAULT_LANG = 'en';
  var STORE_LANG = 'rvb-lang';
  var STORE_THEME = 'rvb-theme';
  var STORE_SETTINGS = 'rvb-settings';
  var STORE_JEONSE = 'rvb-jeonse';
  var STORE_RENTBUY = 'rvb-rentbuy';
  var STORE_MOVING = 'rvb-moving';
  var STORE_SCENARIOS = 'rvb-scenarios';
  var AFFILIATE_TRACKING_ID = 'utility-housing-gear';
  var PAGE_URL = 'https://come0100-jpg.github.io/rent-vs-buy-lab/';
  var MAX_SCENARIOS = 8;
  var MAX_YEARS = 30;

  /* Korean statutory conversion cap: min(base rate + 2.0%p, 10% a year)
   * (Housing Lease Protection Act Art. 7-2; Enforcement Decree Art. 9) */
  var STATUTORY_EXTRA = 2.0;
  var STATUTORY_OTHER_CAP = 10.0;

  var MOVE_FIXED = ['moving', 'cleaning', 'reno', 'appliances', 'furniture', 'internet', 'other'];

  /* Reference defaults (Dec 2026):
   *  - BOK base rate 3.25% (26 Nov 2026)
   *  - average mortgage rate 4.98%, jeonse-loan rate 4.63% (COFIX 3.74% + 0.89%p)
   *  - deposit rate 3.56% (new household deposits, Oct 2026)
   *  - statutory conversion cap 3.25 + 2.0 = 5.25%
   *  - acquisition tax 1.0% (≤₩600M), holding tax 0.2%/yr (reference)
   * All are editable in the UI and are NOT live quotes. */
  var REF = {
    krw: {
      baseRate: 3.25, loanRate: 4.63, oppRate: 3.56,
      jeonse: 400000000, jeonseLoan: 240000000, deposit: 50000000, monthlyRent: 1100000,
      price: 600000000, equity: 180000000, mortgageRate: 4.98, loanYears: 30, acqRate: 1.0, taxRate: 0.2,
      maint: 250000, appr: 2.5, rentMode: 'jeonse', rbJeonse: 400000000, rbDeposit: 50000000, rbRent: 1100000,
      depLoanRate: 4.63, invReturn: 3.56, rentGrowth: 3.0, years: 10,
      moveDeposit: 400000000, moveContract: 40000000, moveDeal: 400000000, moveFeeRate: 0.4,
      moving: 400000, cleaning: 250000, reno: 1200000, appliances: 2000000, furniture: 1500000, internet: 100000, other: 0,
      budget: 410000000
    },
    usd: {
      baseRate: 3.25, loanRate: 6.5, oppRate: 4.5,
      jeonse: 300000, jeonseLoan: 180000, deposit: 30000, monthlyRent: 1100,
      price: 450000, equity: 90000, mortgageRate: 6.5, loanYears: 30, acqRate: 3.0, taxRate: 1.1,
      maint: 250, appr: 3.0, rentMode: 'wolse', rbJeonse: 300000, rbDeposit: 5000, rbRent: 2300,
      depLoanRate: 0, invReturn: 5.0, rentGrowth: 3.0, years: 10,
      moveDeposit: 5000, moveContract: 1500, moveDeal: 5000, moveFeeRate: 0,
      moving: 500, cleaning: 250, reno: 800, appliances: 1500, furniture: 1000, internet: 150, other: 0,
      budget: 10000
    }
  };

  /* =====================================================================
   * 2. Strings (English / Korean)
   * ===================================================================== */

  var STR = {
    skipLink: ['Skip to content', '본문으로 건너뛰기'],
    brand: ['Rent vs. Buy & Housing Cost Lab', '전월세·매매 주거비 랩'],
    brandTag: ['Jeonse · Monthly rent · Buy vs rent · Moving cost', '전세·월세 · 매매 vs 임차 · 이사 비용'],
    themeDark: ['Dark', '다크'],
    themeLight: ['Light', '라이트'],
    heroKicker: ['Housing cost reference · Dec 2026', '주거비 기준 정보 · 2026년 12월'],
    heroTitle: ['Jeonse or monthly rent? Buy or rent? What will housing really cost you?', '전세가 나을까 월세가 나을까, 매매가 나을까 임차가 나을까?'],
    heroSub: ['Check whether a jeonse or monthly-rent offer is cheaper using the effective conversion rate and the Korean statutory cap, simulate buying vs renting for 1–30 years to find the break-even year and net worth gap, and plan every won of your moving and move-in costs.', '실효 전월세 전환율과 법정 상한으로 전세·월세 중 어디가 유리한지 비교하고, 최대 30년 매매·임차 시뮬레이션으로 손익분기 시점과 순자산 차이를 구하며, 이사·입주에 필요한 모든 비용을 체크리스트로 정리하세요.'],
    heroChip1: ['Jeonse vs monthly rent · conversion rate', '전세 vs 월세 · 전월세 전환율'],
    heroChip2: ['Buy vs rent · break-even year', '매매 vs 임차 · 손익분기'],
    heroChip3: ['Moving & move-in cost checklist', '이사·입주 초기비용 체크리스트'],
    heroChip4: ['Saved scenarios & PDF report', '시나리오 저장 · PDF 리포트'],
    heroNotice: ['Rates and prices are editable reference defaults dated December 2026 — Bank of Korea base rate 3.25% (26 Nov 2026), average mortgage rate 4.98%, jeonse-loan rate 4.63% and deposit rate 3.56% — they are not live quotes. Your bank, landlord and local tax office set the real numbers.', '금리와 가격은 2026년 12월 기준으로 잡아 둔 참고 기본값이며 직접 수정할 수 있습니다 — 한국은행 기준금리 3.25%(2026년 11월 26일), 주담대 평균 4.98%, 전세자금대출 평균 4.63%, 예금 평균 3.56%. 실시간 시세가 아니며 실제 조건은 은행·임대인·세무서가 정합니다.'],
    tabJeonse: ['Jeonse vs monthly rent', '전세 vs 월세'],
    tabJeonseSub: ['Conversion rate · 2-year cost', '전환율 · 2년 비용'],
    tabRentBuy: ['Buy vs rent', '매매 vs 임차'],
    tabRentBuySub: ['Break-even · net worth chart', '손익분기 · 순자산 차트'],
    tabMoving: ['Moving budget', '이사·입주 비용'],
    tabMovingSub: ['Checklist · broker fee · cash', '체크리스트 · 중개보수 · 필요 현금'],
    tabReport: ['Saved report', '저장 시나리오·리포트'],
    tabReportSub: ['Save · copy · print', '저장 · 복사 · 인쇄'],
    setCurrency: ['Currency', '통화'],
    setFx: ['Exchange rate 1 USD =', '환율 1 USD ='],
    resetDefaults: ['Reset reference defaults', '기준값 초기화'],
    resetToast: ['Reference defaults restored.', '기준값을 불러왔습니다.'],
    exampleLoaded: ['Example loaded.', '예시를 불러왔습니다.'],
    copiedMsg: ['Copied to clipboard.', '클립보드에 복사했습니다.'],
    copyFailMsg: ['Copy failed — select and copy manually.', '복사에 실패했습니다. 직접 선택해 복사해 주세요.'],
    resultBadge: ['RESULT', '결과'],
    copySummary: ['Copy summary', '요약 복사'],

    /* ---- Jeonse tab ---- */
    jnTitle: ['Jeonse vs monthly rent — conversion rate & real cost', '전세 vs 월세 — 전월세 전환율과 실질 주거비'],
    jnLead: ['Enter a jeonse offer and a monthly-rent offer for the same home. The calculator works out what the jeonse money really costs you (loan interest plus the return you give up on your own cash), what the monthly-rent deposit costs, the implied conversion rate between the two and how it compares with the Korean statutory cap.', '같은 집의 전세 조건과 월세 조건을 입력하세요. 전세금이 실제로 드는 비용(대출 이자 + 자기자본의 기회비용)과 월세 보증금의 기회비용, 두 조건 사이의 실효 전월세 전환율, 그리고 한국 법정 전환율 상한과의 차이를 계산합니다.'],
    jnInputTitle: ['Your two offers', '두 가지 조건'],
    jnBlockJeonse: ['Jeonse offer', '전세 조건'],
    jnJeonse: ['Jeonse deposit', '전세금'],
    jnLoan: ['Jeonse loan amount', '전세자금대출 금액'],
    jnLoanRate: ['Jeonse loan rate', '전세자금대출 금리'],
    jnOppRate: ['Deposit opportunity rate', '예금 기회비용 금리'],
    jnJeonseHint: ['The part of the jeonse covered by your own money earns the opportunity rate; the borrowed part pays the loan rate. Both are editable — set the opportunity rate to your savings or deposit account rate.', '전세금 중 자기자본으로 마련한 부분은 예금 기회비용 금리가, 대출로 마련한 부분은 대출 금리가 붙습니다. 둘 다 수정할 수 있으니 예금·적금 금리에 맞춰 보세요.'],
    jnBlockWolse: ['Monthly-rent offer', '월세 조건'],
    jnDeposit: ['Monthly-rent deposit', '월세 보증금'],
    jnRent: ['Monthly rent', '월세'],
    jnWolseHint: ['The monthly-rent deposit also has an opportunity cost (deposit × opportunity rate ÷ 12), which is added to the monthly rent.', '월세 보증금에도 기회비용(보증금 × 기회비용 금리 ÷ 12)이 붙으며, 월세에 더해 계산합니다.'],
    jnBaseRate: ['Bank of Korea base rate (for the statutory cap)', '한국은행 기준금리 (법정 상한 기준)'],
    jnExample: ['Load example', '예시 불러오기'],
    jnLegalNote: ['Korean statutory conversion cap (Housing Lease Protection Act, Enforcement Decree Art. 9): the lower of the Bank of Korea base rate + 2.0%p and 10% a year — with the base rate of 3.25% (26 Nov 2026) that is 5.25%. It applies when a deposit is converted into monthly rent and is recalculated whenever the base rate changes; check the Bank of Korea\'s latest release before you sign. Renewals, rent increases and commercial leases follow other rules, and this page is a reference tool, not legal advice.', '한국 법정 전월세 전환율 상한(주택임대차보호법 시행령 제9조): 한국은행 기준금리 + 연 2.0%p와 연 10% 중 낮은 비율입니다 — 2026년 11월 26일 기준금리 3.25% 기준으로 연 5.25%입니다. 보증금을 월세로 전환할 때 적용되며 기준금리가 바뀌면 상한도 바뀝니다. 계약 전 한국은행 최신 공시를 확인하세요. 갱신·증액·상가 임대차는 다른 규정을 따르며, 이 계산기는 참고용 도구로 법률 자문이 아닙니다.'],
    jnResultTitle: ['Monthly real housing cost', '월 실질 주거비'],
    jnDiffLabel: ['Monthly difference — cheaper option wins', '월 차이 — 더 저렴한 쪽이 유리'],
    jnMetricJeonse: ['Jeonse · real cost / month', '전세 · 월 실질비용'],
    jnMetricWolse: ['Monthly rent · real cost / month', '월세 · 월 실질비용'],
    jnMetricJeonse2: ['Jeonse · 2-year total', '전세 · 2년 총비용'],
    jnMetricWolse2: ['Monthly rent · 2-year total', '월세 · 2년 총비용'],
    jnTwoYearSub: ['one 2-year contract', '2년 계약 1회'],
    jnTwoYearSub2: ['one 2-year contract', '2년 계약 1회'],
    jnMetricConv: ['Effective conversion rate', '실효 전월세 전환율'],
    jnHlLoanInterest: ['Jeonse loan interest / month', '전세자금대출 이자 (월)'],
    jnHlEquityCost: ['Opportunity cost of your jeonse cash / month', '전세 자기자본 기회비용 (월)'],
    jnHlDepCost: ['Opportunity cost of the rent deposit / month', '월세 보증금 기회비용 (월)'],
    jnHlOwnRate: ['Your jeonse funding cost as a rate', '내 전세 조달비용 전환율'],
    jnHlCapRent: ['Max monthly rent at the statutory cap', '법정 상한 기준 최대 월세'],
    jnToRentBuy: ['Compare buy vs rent →', '매매 vs 임차 비교로 →'],
    jnNote: ['Real cost = loan interest + the return you give up on your own cash (jeonse) or on the deposit (monthly rent) + the monthly rent itself. It excludes maintenance fees, utilities and moving costs, and assumes the rates you entered stay the same over the 2-year contract. The conversion rate is 월세 × 12 ÷ (전세금 − 월세 보증금).', '실질비용 = 대출 이자 + 자기자본(전세) 또는 보증금(월세)의 기회비용 + 월세. 관리비·공과금·이사비는 제외하며, 입력한 금리가 2년 계약 동안 그대로 유지된다고 가정합니다. 전환율은 월세 × 12 ÷ (전세금 − 월세 보증금)입니다.'],
    jnCapHint: ['Statutory cap with this base rate: {cap} a year (base rate {base}% + 2.0%p, capped at 10%).', '이 기준금리에서 법정 전환율 상한은 연 {cap}입니다 (기준금리 {base}% + 2.0%p, 최대 10%).'],
    jnVerdictJeonse: ['Jeonse is cheaper by {amt} a month.', '전세가 월 {amt} 저렴합니다.'],
    jnVerdictWolse: ['Monthly rent is cheaper by {amt} a month.', '월세가 월 {amt} 저렴합니다.'],
    jnVerdictTie: ['Both options cost about the same each month.', '두 조건의 월 비용이 비슷합니다.'],
    jnVerdictSub: ['Over one 2-year contract the difference is {two}.', '2년 계약 한 번 기준 차이는 {two}입니다.'],
    jnStatus2yr: ['2-year difference {two} · conversion rate {conv}', '2년 차이 {two} · 전환율 {conv}'],
    jnSubJeonse: ['loan interest {interest} + own-cash cost {equity}', '대출 이자 {interest} + 자기자본 기회비용 {equity}'],
    jnSubWolse: ['deposit cost {dep} + rent {rent}', '보증금 기회비용 {dep} + 월세 {rent}'],
    jnConvSub: ['statutory cap {cap} · {pos}', '법정 상한 {cap} · {pos}'],
    jnConvBelow: ['below the cap by {gap}', '상한보다 {gap} 낮음'],
    jnConvAbove: ['above the cap by {gap}', '상한보다 {gap} 높음'],
    jnConvEqual: ['equal to the cap', '상한과 같음'],
    jnCapSub: ['Amount to convert: jeonse − rent deposit = {gap}, × {cap} a year.', '전환 대상 금액: 전세금 − 월세 보증금 = {gap}, × 연 {cap}.'],
    jnUnderCap: ['The monthly rent you entered is at or below the statutory cap.', '입력한 월세는 법정 상한 이내입니다.'],
    jnOverCap: ['The monthly rent is {diff} above the statutory cap for this deposit.', '이 보증금에서 법정 상한을 {diff} 초과하는 월세입니다.'],
    jnNoGap: ['The rent deposit is equal to or larger than the jeonse, so there is no gap to convert.', '월세 보증금이 전세금 이상이라 전환할 차액이 없습니다.'],
    sumJeonseTitle: ['🏠 Jeonse vs monthly rent', '🏠 전세 vs 월세'],
    sumJeonseLine1: ['Jeonse {jeonse} · loan {loan} at {lr}% · own cash {equity} at {or}%', '전세 {jeonse} · 대출 {loan} ({lr}%) · 자기자본 {equity} ({or}%)'],
    sumJeonseLine2: ['Monthly rent: deposit {dep} + rent {rent}', '월세: 보증금 {dep} + 월세 {rent}'],
    sumJeonseLine3: ['Real monthly cost — jeonse {j} / monthly rent {w}', '월 실질비용 — 전세 {j} / 월세 {w}'],
    sumJeonseLine4: ['2-year total — jeonse {j2} / monthly rent {w2} · difference {gap}', '2년 총비용 — 전세 {j2} / 월세 {w2} · 차이 {gap}'],
    sumJeonseLine5: ['Effective conversion rate {conv} (statutory cap {cap})', '실효 전월세 전환율 {conv} (법정 상한 {cap})'],
    sumJeonseWinnerJ: ['Cheaper: jeonse', '유리한 쪽: 전세'],
    sumJeonseWinnerW: ['Cheaper: monthly rent', '유리한 쪽: 월세'],
    sumJeonseWinnerT: ['Cheaper: about the same', '유리한 쪽: 비슷함'],

    /* ---- Rent vs buy tab ---- */
    rbTitle: ['Buy vs rent — break-even year & net worth', '매매 vs 임차 — 손익분기 연수와 순자산'],
    rbLead: ['Both households start with the same cash. The buyer puts it down, takes an equal-payment mortgage and pays acquisition tax, holding tax and maintenance while the home grows in value. The renter pays a jeonse deposit or a monthly-rent deposit and rent, and invests whatever money is left at the return you enter. The chart and break-even year show when buying pulls ahead.', '두 가구가 같은 자기자본으로 시작한다고 가정합니다. 매매는 자기자본을 넣고 원리금균등 대출을 받아 취득세·보유세·관리비를 내며 집값이 오르고, 임차는 전세금 또는 보증금+월세를 내고 남는 돈을 입력한 수익률로 운용합니다. 차트와 손익분기 연수로 매매가 앞서는 시점을 보여 줍니다.'],
    rbBuyTitle: ['If you buy', '매매한다면'],
    rbPrice: ['Home price', '집값'],
    rbEquity: ['Your cash (down payment)', '자기자본 (계약금·Down payment)'],
    rbRate: ['Mortgage rate', '주담대 금리'],
    rbLoanYears: ['Loan term (years)', '대출 기간 (년)'],
    rbAcqRate: ['Acquisition tax & closing costs', '취득세·부대비용'],
    rbTaxRate: ['Annual holding tax (property + comprehensive)', '연 보유세 (재산세+종부세)'],
    rbMaint: ['Maintenance fee / month (both options)', '월 관리비 (매매·임차 공통)'],
    rbAppr: ['Home price growth', '집값 상승률'],
    rbAcqHint: ['Acquisition tax in Korea is 1% up to ₩600M, slides 1–3% between ₩600M and ₩900M and is 3% above ₩900M (first-home reductions aside). Enter your own rate — it is charged once on the home price at purchase.', '한국 취득세는 6억원 이하 1%, 6억~9억원 1~3% 구간 세율, 9억원 초과 3%입니다(1주택 감면 등 별도). 실제 세율을 입력하세요 — 매수 시 집값에 한 번 부과됩니다.'],
    rbRentTitle: ['If you rent', '임차한다면'],
    rbRentMode: ['Lease type', '임차 유형'],
    rbModeJeonse: ['Jeonse (deposit only)', '전세 (보증금만)'],
    rbModeWolse: ['Monthly rent', '월세'],
    rbJeonse: ['Jeonse deposit', '전세금'],
    rbDeposit: ['Rent deposit', '보증금'],
    rbRent: ['Monthly rent', '월세'],
    rbDepLoanRate: ['Deposit loan rate (when deposit > your cash)', '보증금 대출 금리 (보증금 > 자기자본일 때)'],
    rbRentGrowth: ['Monthly rent growth', '월세 상승률'],
    rbInvReturn: ['Return on invested cash difference', '차액 투자수익률'],
    rbYears: ['Compare over (1–30 years)', '비교 기간 (1~30년)'],
    rbExample: ['Load example', '예시 불러오기'],
    rbRentHint: ['If the deposit is larger than your cash, the shortfall is borrowed at the deposit loan rate. Whatever cash is left over (or saved each month because rent is cheaper than the mortgage) is invested at the return you enter; if renting costs more each month, the gap is drawn from that investment.', '보증금이 자기자본보다 크면 부족분을 보증금 대출 금리로 빌립니다. 남는 자기자본(또는 월세가 대출 상환액보다 싸서 매달 남는 돈)은 입력한 수익률로 운용하고, 임차비용이 더 크면 그 차액을 운용자금에서 꺼내 씁니다.'],
    rbBadgeBuy: ['Buy', '매매'],
    rbBadgeRent: ['Rent', '임차'],
    rbBestBadge: ['Higher net worth', '순자산 더 많음'],
    rbNwLabelFmt: ['Net worth after {n} yrs', '{n}년 후 순자산'],
    rbStatMonthly: ['Housing cost / month now', '현재 월 주거비'],
    rbStatLoan: ['Mortgage balance', '남은 대출금'],
    rbStatPay: ['Monthly principal + interest', '월 원리금'],
    rbStatHome: ['Home value at horizon', '기간 말 집값'],
    rbStatCost: ['Cumulative cost (interest, tax, fees, upkeep)', '누적 비용 (이자·세금·취득세·관리비)'],
    rbStatAcq: ['Acquisition tax (one-time)', '취득세 (1회)'],
    rbStatDep: ['Deposit paid', '보증금'],
    rbStatRentEnd: ['Monthly rent at horizon', '기간 말 월세'],
    rbStatInvestR: ['Investment at horizon', '기간 말 운용자산'],
    rbStatCostR: ['Cumulative cost (rent, deposit interest, upkeep)', '누적 비용 (월세·보증금 이자·관리비)'],
    rbStatDepLoan: ['Deposit loan', '보증금 대출'],
    rbSummaryTitle: ['Break-even & net worth summary', '손익분기·순자산 요약'],
    rbHlBe: ['Break-even (buying pulls ahead)', '손익분기 (매매가 앞서는 시점)'],
    rbHlDiff: ['Net worth difference (buy − rent)', '순자산 차이 (매매 − 임차)'],
    rbNote: ['Simplified model: equal monthly mortgage payment (principal + interest), acquisition tax paid once at purchase, holding tax as a % of the current home value, the same maintenance fee on both sides, home price growth and rent growth at the rates you enter, and no transaction tax when selling, no capital-gains tax, no rent-deposit return timing, no vacancy or repair spikes. It is a comparison guide, not investment advice.', '단순화한 모델입니다: 원리금균등 상환, 취득세는 매수 시 1회, 보유세는 현재 집값의 연 %, 관리비는 양쪽 동일, 집값·월세 상승률과 투자수익률은 입력값 고정. 매도 시 거래세·양도소득세, 보증금 반환 시점, 공실·대수선 비용은 제외했습니다. 비교 참고용이며 투자 자문이 아닙니다.'],
    rbChartTitle: ['Net worth over time — buy vs rent', '순자산 추이 — 매매 vs 임차'],
    rbChartNote: ['Buy = home value − mortgage balance + side investments. Rent = deposit + investment account − deposit loan. Values are at each year-end in today\'s entered currency; the dashed green line marks the break-even year.', '매매 = 집값 − 남은 대출금 + 운용자산. 임차 = 보증금 + 운용자산 − 보증금 대출. 각 연도 말 기준이며 지금 입력한 통화로 표시합니다. 초록 점선이 손익분기 연수입니다.'],
    rbLoanLine: ['Loan {loan} · equal payment {pay} / month · {n} payments', '대출금 {loan} · 월 원리금 {pay} · {n}회 균등상환'],
    rbVerdictBuy: ['Buying wins after {n} years — {amt} more net worth than renting.', '{n}년 후에는 매매가 유리합니다 — 임차보다 순자산이 {amt} 많습니다.'],
    rbVerdictRent: ['Renting wins after {n} years — {amt} more net worth than buying.', '{n}년 후에는 임차가 유리합니다 — 매매보다 순자산이 {amt} 많습니다.'],
    rbVerdictTie: ['At {n} years the two options are about even.', '{n}년 시점에는 두 선택의 순자산이 비슷합니다.'],
    rbVerdictSub: ['Break-even: {be}', '손익분기: {be}'],
    rbVerdictSubNever: ['Buying does not pull ahead within 30 years at these assumptions.', '이 조건에서는 30년 안에 매매가 앞서지 않습니다.'],
    rbBeStart: ['From day one', '처음부터'],
    rbBeNever: ['Not within 30 years', '30년 안에는 없음'],
    rbBeYears: ['{y} years', '{y}년'],
    rbBeAfter: [' (after your {n}-year horizon)', ' ({n}년 비교 기간 이후)'],
    rbHlBuyNw: ['Buy · net worth after {n} yrs', '매매 · {n}년 후 순자산'],
    rbHlRentNw: ['Rent · net worth after {n} yrs', '임차 · {n}년 후 순자산'],
    rbDiffSub: ['Buy {buy} vs rent {rent} · break-even {be}', '매매 {buy} vs 임차 {rent} · 손익분기 {be}'],
    rbChartBe: ['Break-even {y}y', '손익분기 {y}년'],
    rbChartAria: ['Line chart of net worth for buying and renting over the comparison years', '비교 기간 동안 매매와 임차의 순자산 추이 선 그래프'],
    rbChartYr: ['{n}y', '{n}년'],
    rbModeTextJeonse: ['jeonse {v}', '전세 {v}'],
    rbModeTextWolse: ['deposit {d} + rent {r}', '보증금 {d} + 월세 {r}'],
    sumRbTitle: ['⚖️ Buy vs rent', '⚖️ 매매 vs 임차'],
    sumRbLine1: ['Home {price} · cash {equity} · mortgage {rate}% / {ly} yrs · acquisition tax {acq}% · holding tax {tax}%/yr · growth {appr}%/yr', '집값 {price} · 자기자본 {equity} · 주담대 {rate}% / {ly}년 · 취득세 {acq}% · 보유세 {tax}%/년 · 상승률 {appr}%/년'],
    sumRbLine2: ['Rent: {mode} · deposit loan {dlr}% · investment return {inv}%/yr · rent growth {rg}%/yr · horizon {n} yrs', '임차: {mode} · 보증금 대출 {dlr}% · 투자수익률 {inv}%/년 · 월세 상승 {rg}%/년 · 기간 {n}년'],
    sumRbLine3: ['After {n} years — buy {buy} / rent {rent} · difference {diff}', '{n}년 후 순자산 — 매매 {buy} / 임차 {rent} · 차이 {diff}'],
    sumRbLine4: ['Break-even: {be} · monthly now: buy {bm} / rent {rm}', '손익분기: {be} · 현재 월 주거비: 매매 {bm} / 임차 {rm}'],

    /* ---- Moving tab ---- */
    mvTitle: ['Moving & move-in cost checklist and budget', '이사·입주 초기비용 체크리스트와 예산'],
    mvLead: ['Tick off each item, edit any amount, and see the total cash you need on move-in day: deposit, contract payment and balance, the broker fee from an editable rate, moving, cleaning, wallpaper and flooring, appliances, furniture and anything you add yourself — then compare it with your budget.', '항목을 하나씩 체크하고 금액을 수정하면 입주일에 필요한 총현금이 보입니다. 보증금·계약금·잔금, 요율을 직접 바꿀 수 있는 중개보수, 이사비·입주청소·도배·장판·가전·가구 그리고 직접 추가한 항목까지 합산해 예산과 비교합니다.'],
    mvDealTitle: ['Deal & broker fee', '거래 조건과 중개보수'],
    mvDeposit: ['Deposit (jeonse or rent deposit)', '보증금 (전세금·월세 보증금)'],
    mvContract: ['Contract payment (part of the deposit)', '계약금 (보증금 중 일부)'],
    mvDealAmount: ['Deal amount for the broker fee', '중개보수 산정 거래금액'],
    mvFeeRate: ['Broker fee rate (editable)', '중개보수 요율 (수정 가능)'],
    mvBalanceLabel: ['Balance due (deposit − contract payment)', '잔금 (보증금 − 계약금)'],
    mvFeeLabel: ['Broker fee (deal amount × rate)', '중개보수 (거래금액 × 요율)'],
    mvFeeNote: ['Korean statutory maximum broker fee rates depend on the deal amount and type (for example, around 0.4% for a jeonse between ₩300M and ₩600M, and 0.5% for a sale between ₩600M and ₩900M); actual fees are negotiated within the cap, and VAT may apply. The rate is editable — check your local rules or ask the broker.', '한국 중개보수 법정 상한요율은 거래금액·유형에 따라 다릅니다(예: 전세 3억~6억원 0.4%, 매매 6억~9억원 0.5%). 실제 수수료는 상한 안에서 협의하며 부가세가 붙을 수 있습니다. 요율을 직접 수정해 보세요 — 실제 요율은 관할 지자체 기준이나 중개사에게 확인하세요.'],
    mvResultTitle: ['Cash needed to move in', '입주일에 필요한 현금'],
    mvTotalLabel: ['Total cash needed (deposit + all costs)', '총 필요 현금 (보증금 + 모든 비용)'],
    mvMetricExpense: ['Real spending (excluding deposit)', '실지출 (보증금 제외)'],
    mvMetricExpenseSub: ['fees, moving, setup', '수수료·이사·세팅'],
    mvMetricDeposit: ['Deposit', '보증금'],
    mvMetricDepositSub: ['returned at the end of the lease', '계약 종료 시 돌려받는 돈'],
    mvMetricBudget: ['Your budget', '준비 예산'],
    mvMetricBudgetSub: ['editable below', '아래에서 입력'],
    mvMetricRemain: ['Remaining cash', '여유자금'],
    mvMetricDone: ['Checked items', '체크 항목'],
    mvMetricDoneSub: ['ready / booked', '준비·예약 완료'],
    mvHlFee: ['Broker fee', '중개보수'],
    mvHlMoveClean: ['Moving + move-in cleaning', '이사비 + 입주청소'],
    mvHlReno: ['Wallpaper · flooring · repairs', '도배·장판·수리'],
    mvHlFurnish: ['Appliances + furniture', '가전 + 가구'],
    mvHlOther: ['Internet · utilities · other', '인터넷·공과금·기타'],
    mvNote: ['The deposit is your money and comes back when the lease ends, but it is tied up for the whole contract — the total above is the cash you must have ready on move-in day. Contract payment is already counted inside the deposit, so it is not added twice. Broker fee, moving quotes and renovation costs vary by region and season.', '보증금은 계약이 끝나면 돌려받는 내 돈이지만 계약 기간 내내 묶여 있습니다. 위 합계는 입주일에 준비해야 하는 현금입니다. 계약금은 보증금에 이미 포함되어 있어 두 번 더하지 않습니다. 중개보수·이사비·수리비는 지역과 시기에 따라 달라집니다.'],
    mvCheckTitle: ['Checklist & amounts', '체크리스트와 금액'],
    mvItemMoving: ['Moving company', '이사비 (포장이사 등)'],
    mvItemMovingHint: ['Packing, ladder truck, elevator reservation', '포장·사다리차·엘리베이터 예약'],
    mvItemCleaning: ['Move-in cleaning', '입주청소'],
    mvItemCleaningHint: ['Empty-house deep clean before the furniture arrives', '가구 들어오기 전 빈집 대청소'],
    mvItemReno: ['Wallpaper · flooring · repairs', '도배·장판·수리'],
    mvItemRenoHint: ['Wallpaper, laminate flooring, silicone, small fixes (negotiate with the landlord)', '도배, 장판, 실리콘, 소소한 보수 (임대인과 협의)'],
    mvItemAppliances: ['Appliances', '가전'],
    mvItemAppliancesHint: ['Refrigerator, washing machine, air conditioner, induction, TV', '냉장고, 세탁기, 에어컨, 인덕션, TV'],
    mvItemFurniture: ['Furniture', '가구'],
    mvItemFurnitureHint: ['Bed, sofa, wardrobe, desk, dining table', '침대, 소파, 옷장, 책상, 식탁'],
    mvItemInternet: ['Internet · TV · utility setup', '인터넷·TV·공과금 세팅'],
    mvItemInternetHint: ['Installation fees, router, gas/electricity deposit, address change', '설치비, 공유기, 가스·전기 보증금, 주소 변경'],
    mvItemOther: ['Other', '기타'],
    mvItemOtherHint: ['Curtains, lighting, locks, storage, cleaning supplies', '커튼, 조명, 도어락, 수납, 청소용품'],
    mvAddCustom: ['Add a custom item', '항목 직접 추가'],
    mvExample: ['Load example', '예시 불러오기'],
    mvBudget: ['Your moving budget (cash you can spend)', '준비 예산 (쓸 수 있는 현금)'],
    mvBudgetHint: ['Compared with the total cash needed including the deposit. If it is negative, that is how much more you need to prepare.', '보증금을 포함한 총 필요 현금과 비교합니다. 음수면 그만큼 더 준비해야 합니다.'],
    mvVerdictOk: ['Your budget covers the move with {amt} left over.', '예산으로 충당되고 {amt} 여유가 있습니다.'],
    mvVerdictShort: ['You are {amt} short of your budget.', '예산보다 {amt} 부족합니다.'],
    mvVerdictSub: ['Total cash needed {total} · budget {budget}', '총 필요 현금 {total} · 예산 {budget}'],
    mvStatus: ['Real spending excluding the deposit: {expense}', '보증금을 뺀 실지출: {expense}'],
    mvRemOk: ['left over', '남는 금액'],
    mvRemShort: ['still needed', '더 필요한 금액'],
    mvCustomDefault: ['Custom item {n}', '직접 추가 {n}'],
    mvCustomNamePh: ['Item name', '항목 이름'],
    sumMvTitle: ['📦 Moving & move-in budget', '📦 이사·입주 예산'],
    sumMvLine1: ['Deposit {dep} (contract {contract} + balance {balance}) · broker fee {fee} ({rate}% of {deal})', '보증금 {dep} (계약금 {contract} + 잔금 {balance}) · 중개보수 {fee} ({deal}의 {rate}%)'],
    sumMvLine2: ['Moving {moving} · cleaning {cleaning} · wallpaper/flooring {reno} · appliances {apps} · furniture {furn} · internet/other {other}', '이사 {moving} · 청소 {cleaning} · 도배·장판 {reno} · 가전 {apps} · 가구 {furn} · 인터넷·기타 {other}'],
    sumMvLine3: ['Total cash needed {total} (real spending {expense} + deposit {dep})', '총 필요 현금 {total} (실지출 {expense} + 보증금 {dep})'],
    sumMvLine4: ['Budget {budget} · remaining {rem} · checked {done}/{all}', '예산 {budget} · 여유자금 {rem} · 체크 {done}/{all}'],

    /* ---- Report tab ---- */
    rpTitle: ['Saved scenarios & summary report', '저장 시나리오·요약 리포트'],
    rpLead: ['Save the current Jeonse, Buy vs rent and Moving settings as a named scenario (up to 8), reload or delete them later, copy the combined summary as text, copy a shareable link with your inputs, or print a one-page report / save it as PDF.', '현재 전세·매매·이사 설정을 이름 붙인 시나리오로 저장(최대 8개)하고 다시 불러오거나 삭제할 수 있습니다. 합쳐진 요약을 텍스트로 복사하고, 입력값이 담긴 공유 링크를 복사하거나, 한 장짜리 리포트로 인쇄·PDF 저장하세요.'],
    rpSaveTitle: ['Save this scenario', '이 시나리오 저장'],
    rpName: ['Scenario name', '시나리오 이름'],
    rpNamePh: ['e.g. Bundang 600M buy vs jeonse', '예: 분당 6억 매매 vs 전세'],
    rpSaveBtn: ['Save current scenario', '현재 시나리오 저장'],
    rpExample: ['Add example scenarios', '예시 시나리오 추가'],
    rpSaveHint: ['Stores the inputs of the Jeonse, Buy vs rent and Moving tabs plus your currency settings in this browser only (localStorage), up to 8 scenarios (the oldest is removed when a 9th is added). No account, and nothing is sent anywhere.', '전세·매매·이사 탭의 입력값과 통화 설정을 이 브라우저(localStorage)에만 최대 8개까지 저장합니다(9번째를 저장하면 가장 오래된 것 삭제). 계정이 필요 없고 어디에도 전송되지 않습니다.'],
    rpListTitle: ['Saved scenarios', '저장된 시나리오'],
    rpEmpty: ['No saved scenarios yet. Set up a comparison and press “Save current scenario”.', '저장된 시나리오가 없습니다. 조건을 입력한 뒤 “현재 시나리오 저장”을 눌러 보세요.'],
    rpReportTitle: ['Summary report', '요약 리포트'],
    rpCopy: ['Copy summary', '요약 복사'],
    rpLink: ['Copy shareable link', '공유 링크 복사'],
    rpPrint: ['Print / Save as PDF', '인쇄 / PDF 저장'],
    rpDisclaimer: ['This report is an estimate based on the rates and prices you entered. Policy rates, mortgage rates, taxes, broker fee caps and home prices change — check official or live sources before making a decision.', '이 리포트는 입력한 금리와 가격으로 계산한 참고용 추정치입니다. 기준금리·주담대 금리·세금·중개보수 상한·집값은 변동되므로 결정 전에 공식·실시간 정보로 확인하세요.'],
    grKicker: ['DIGITAL DOWNLOAD', '디지털 상품'],
    grTitle: ['2027 Minimalist Planner & Calendar', '2027 미니멀 플래너·캘린더'],
    grDesc: ['Plan a move, track a house fund and keep every deadline in one printable planner.', '이사 일정과 주택자금 목표, 마감일을 인쇄용 플래너 하나에 정리하세요.'],
    grCta: ['View on Gumroad ↗', 'Gumroad에서 보기 ↗'],
    rpMetaFmt: ['{date} · Currency {cur} · 1 USD = {fx} KRW', '{date} · 통화 {cur} · 1 USD = {fx} KRW'],
    rpFineNote: ['Estimates only — verify rates, taxes and fees with official or live sources before deciding.', '참고용 추정치입니다 — 결정 전에 금리·세금·요율을 공식·실시간 정보로 확인하세요.'],
    rpNameDefault: ['Scenario {n}', '시나리오 {n}'],
    rpSavedToast: ['Scenario saved.', '시나리오를 저장했습니다.'],
    rpLoadToast: ['Scenario loaded.', '시나리오를 불러왔습니다.'],
    rpDeleteToast: ['Scenario deleted.', '시나리오를 삭제했습니다.'],
    rpExampleToast: ['Example scenarios added.', '예시 시나리오를 추가했습니다.'],
    rpCappedToast: ['Up to 8 scenarios are kept — the oldest one was removed.', '시나리오는 최대 8개까지 보관하며 가장 오래된 것을 지웠습니다.'],
    rpShareLinkToast: ['Shareable link copied.', '공유 링크를 복사했습니다.'],
    rpSavedMeta: ['{date} · {cur}', '{date} · {cur}'],
    rpLoad: ['Load', '불러오기'],
    rpCopyOne: ['Copy', '복사'],
    rpDelete: ['Delete', '삭제'],
    rpListJeonseK: ['Jeonse vs rent', '전세 vs 월세'],
    rpListRentBuyK: ['Buy vs rent', '매매 vs 임차'],
    rpListMovingK: ['Moving budget', '이사 예산'],
    rpListJeonseV: ['{winner} cheaper by {amt}/mo', '{winner} 월 {amt} 저렴'],
    rpWordJeonse: ['Jeonse', '전세'],
    rpWordWolse: ['Monthly rent', '월세'],
    rpWordTie: ['Even', '비슷'],
    rpListRentBuyV: ['Buy {buy} vs rent {rent} · break-even {be}', '매매 {buy} vs 임차 {rent} · 손익분기 {be}'],
    rpListMovingV: ['Total {total} · {pos} {amt}', '총 {total} · {pos} {amt}'],
    rpPosLeft: ['left over', '여유'],
    rpPosShort: ['short', '부족'],
    rpExample1Name: ['Example — Jeonse vs monthly rent', '예시 — 전세 vs 월세'],
    rpExample2Name: ['Example — Buy vs monthly rent', '예시 — 매매 vs 월세'],

    /* ---- Print sheet ---- */
    prTitle: ['Housing Cost Report', '주거비 비교 리포트'],
    prMeta: ['{date} · Currency {cur} · 1 USD = {fx} KRW', '{date} · 통화 {cur} · 1 USD = {fx} KRW'],
    prH1: ['1. Jeonse vs monthly rent', '1. 전세 vs 월세'],
    prH2: ['2. Buy vs rent', '2. 매매 vs 임차'],
    prH3: ['3. Moving & move-in budget', '3. 이사·입주 예산'],
    prJeonseOffer: ['Jeonse offer', '전세 조건'],
    prWolseOffer: ['Monthly rent offer', '월세 조건'],
    prRealCost: ['Real monthly cost (jeonse / monthly rent)', '월 실질비용 (전세 / 월세)'],
    prTwoYr: ['2-year total (jeonse / monthly rent)', '2년 총비용 (전세 / 월세)'],
    prConv: ['Effective conversion rate', '실효 전월세 전환율'],
    prCap: ['Statutory cap', '법정 상한'],
    prCapRent: ['Max monthly rent at the cap', '법정 상한 기준 최대 월세'],
    prWinner: ['Cheaper option', '유리한 선택'],
    prMonth: ['month', '월'],
    prRbInputs: ['Price / cash / mortgage', '집값 / 자기자본 / 주담대'],
    prRbRent: ['Lease', '임차 조건'],
    prRbMonthly: ['Monthly housing cost now (buy / rent)', '현재 월 주거비 (매매 / 임차)'],
    prRbNw: ['Net worth after {n} yrs (buy / rent)', '{n}년 후 순자산 (매매 / 임차)'],
    prRbDiff: ['Net worth difference (buy − rent)', '순자산 차이 (매매 − 임차)'],
    prRbBe: ['Break-even', '손익분기'],
    prRbCost: ['Cumulative cost (buy / rent)', '누적 비용 (매매 / 임차)'],
    prMvTotal: ['Total cash needed (incl. deposit)', '총 필요 현금 (보증금 포함)'],
    prMvExpense: ['Real spending (excl. deposit)', '실지출 (보증금 제외)'],
    prMvDeposit: ['Deposit', '보증금'],
    prMvFee: ['Broker fee', '중개보수'],
    prMvBudget: ['Budget', '예산'],
    prMvRemain: ['Remaining', '여유자금'],
    prMvDone: ['Checked items', '체크 항목'],
    prFine: ['Reference estimates calculated in the browser from the values entered. Rates, taxes and fees (2026 reference) change — verify with your bank, landlord, broker and tax office.', '입력값으로 브라우저에서 계산한 참고용 추정치입니다. 금리·세금·요율(2026년 참고 기준)은 변동되므로 은행·임대인·중개사·세무서에서 확인하세요.'],

    /* ---- FAQ ---- */
    faqTitle: ['Frequently asked questions', '자주 묻는 질문'],
    faq1Q: ['How is the effective jeonse conversion rate calculated?', '실효 전월세 전환율은 어떻게 계산하나요?'],
    faq1A: ['Conversion rate = monthly rent × 12 ÷ (jeonse deposit − monthly-rent deposit) × 100. It tells you what annual return the landlord is effectively charging when you pay a smaller deposit and a monthly rent. For example, with a ₩400,000,000 jeonse, a ₩50,000,000 deposit and ₩1,100,000 a month: 13,200,000 ÷ 350,000,000 = 3.77%. Compare that with your own funding cost — the weighted average of the jeonse loan rate and the return on your own cash. If your funding cost is lower than the conversion rate, jeonse is the cheaper option.', '전환율 = 월세 × 12 ÷ (전세금 − 월세 보증금) × 100입니다. 보증금을 줄이고 월세를 내는 대신 임대인이 사실상 받는 연 수익률을 뜻합니다. 예를 들어 전세금 4억원, 보증금 5천만원, 월세 110만원이면 1,320만원 ÷ 3억 5천만원 = 3.77%입니다. 내 전세 조달비용(전세자금대출 금리와 자기자본 기회비용의 가중평균)과 비교해 조달비용이 더 낮으면 전세가 유리합니다.'],
    faq2Q: ['What is the Korean statutory cap on the conversion rate?', '한국 법정 전월세 전환율 상한은 얼마인가요?'],
    faq2A: ['Under the Housing Lease Protection Act (Art. 7-2) and its Enforcement Decree (Art. 9), when a deposit is converted into monthly rent the rate cannot exceed the lower of (a) the Bank of Korea base rate + 2.0 percentage points and (b) 10% a year. With the base rate at 3.25% (raised on 26 November 2026) the cap is 5.25%. The cap moves when the base rate changes, and it applies to conversions of deposits into monthly rent — renewals, rent increases and commercial leases follow other rules. In the calculator, “Max monthly rent at the statutory cap” = (jeonse − deposit) × cap ÷ 12.', '주택임대차보호법 제7조의2와 같은 법 시행령 제9조에 따라 보증금을 월세로 전환할 때는 ① 한국은행 기준금리 + 연 2.0%p, ② 연 10% 중 낮은 비율을 넘을 수 없습니다. 기준금리가 3.25%(2026년 11월 26일 인상)일 때 상한은 연 5.25%입니다. 기준금리가 바뀌면 상한도 바뀌며, 보증금→월세 전환에 적용됩니다. 갱신·증액·상가 임대차는 다른 규정을 따릅니다. 계산기의 “법정 상한 기준 최대 월세” = (전세금 − 보증금) × 상한 ÷ 12입니다.'],
    faq3Q: ['How does the buy vs rent break-even calculation work?', '매매 vs 임차 손익분기 연수는 어떻게 계산하나요?'],
    faq3A: ['Both options start with the same cash. The buyer uses it as a down payment, borrows the rest with an equal-payment (annuity) mortgage over the loan term, and each month pays principal + interest + holding tax + maintenance. The renter pays the jeonse deposit (or rent deposit + monthly rent) and invests whatever cash is left — or borrows the shortfall at the deposit loan rate — and each month the difference between what the buyer pays and what the renter pays is added to (or drawn from) the renter\'s investment at the return you enter. At each month the buyer\'s net worth is home value − mortgage balance + side investments, and the renter\'s is deposit + investment − deposit loan. The break-even year is the first month after which the buyer\'s net worth stays at or above the renter\'s, searched up to 30 years.', '두 가구가 같은 자기자본으로 시작합니다. 매매는 자기자본을 계약금으로 넣고 나머지를 원리금균등 대출로 빌려 매달 원리금 + 보유세 + 관리비를 냅니다. 임차는 전세금(또는 보증금 + 월세)을 넣고 남는 자기자본을 운용하거나, 부족분을 보증금 대출 금리로 빌립니다. 매달 매매 지출과 임차 지출의 차액을 입력한 수익률로 임차 측 운용자금에 더하거나 뺍니다. 매월 매매 순자산 = 집값 − 남은 대출금 + 운용자산, 임차 순자산 = 보증금 + 운용자산 − 보증금 대출입니다. 손익분기 연수는 매매 순자산이 임차 순자산 이상으로 유지되기 시작하는 첫 달이며 최대 30년까지 탐색합니다.'],
    faq4Q: ['What costs are included — and left out — in the buy vs rent model?', '매매 vs 임차 모델에 포함·제외되는 비용은 무엇인가요?'],
    faq4A: ['Included: down payment, acquisition tax (once, as a % of the price), equal-payment mortgage principal and interest, annual holding tax (as a % of the current home value), the same monthly maintenance fee on both sides, home price growth, monthly rent growth, deposit loan interest when the deposit is bigger than your cash, and investment return on the cash difference. Left out: selling costs and capital gains tax, property-tax deductions and first-home tax breaks, insurance, big repairs or renovation, vacancy, rent deposit return timing, and changes in rates over time. Change the rates and growth numbers to match your own case.', '포함: 자기자본, 취득세(매수 시 1회, 집값의 %), 원리금균등 대출 원금·이자, 연 보유세(현재 집값의 %), 양쪽 동일한 월 관리비, 집값 상승률, 월세 상승률, 보증금이 자기자본보다 클 때의 보증금 대출 이자, 차액 운용 수익률. 제외: 매도 비용·양도소득세, 재산세 공제·1주택 감면, 보험, 대수선·인테리어, 공실, 보증금 반환 시점, 기간 중 금리 변동. 본인 조건에 맞게 값을 바꿔 보세요.'],
    faq5Q: ['How is the moving budget and broker fee worked out?', '이사 예산과 중개보수는 어떻게 계산하나요?'],
    faq5A: ['Total cash needed = deposit + all other costs (broker fee + moving + cleaning + wallpaper/flooring + appliances + furniture + internet/utility setup + other + custom items). The contract payment is part of the deposit, so it is not added again; the balance due = deposit − contract payment. Broker fee = deal amount × the rate you enter. Real spending = total − deposit (the deposit comes back when the lease ends). Remaining cash = your budget − total cash needed; if it is negative, the gap is the amount you still need to prepare.', '총 필요 현금 = 보증금 + 기타 비용(중개보수 + 이사비 + 입주청소 + 도배·장판 + 가전 + 가구 + 인터넷·공과금 + 기타 + 직접 추가 항목)입니다. 계약금은 보증금에 포함되므로 다시 더하지 않고, 잔금 = 보증금 − 계약금입니다. 중개보수 = 거래금액 × 입력한 요율. 실지출 = 총액 − 보증금(보증금은 계약 종료 시 반환). 여유자금 = 예산 − 총 필요 현금이며, 음수면 그만큼 더 준비해야 합니다.'],
    faq6Q: ['Is my data saved anywhere?', '입력한 정보는 어디에 저장되나요?'],
    faq6A: ['No. All calculations run inside your browser, and your inputs, settings, custom checklist items and saved scenarios stay only in this device\'s localStorage — you can delete them in the Saved report tab or by clearing site data. Only anonymous page views and button-click statistics are collected by Google Analytics (G-DNGVSZ3SN9); the amounts, rents and scenario names you enter are never sent.', '아니요. 모든 계산은 브라우저 안에서만 이루어지며, 입력값·설정·직접 추가한 체크리스트 항목·저장 시나리오는 이 기기의 localStorage에만 남습니다. 저장 시나리오 탭에서 지우거나 브라우저 사이트 데이터를 삭제하면 됩니다. Google Analytics(G-DNGVSZ3SN9)에는 익명 페이지 조회와 버튼 클릭 통계만 수집되며, 입력한 금액·임대료·시나리오 이름은 전송되지 않습니다.'],

    /* ---- Gear ---- */
    gearNo: ['GEAR', '추천 용품'],
    gearTitle: ['Moving & home-setup picks', '이사·입주 준비 용품'],
    gearSub: ['Optional picks from AliExpress that pair with this calculator — a SNDWAY laser distance meter, a Deli self-locking tape measure, a foldable flip-lid storage box, a self-adhesive door draft stopper and a Tuya Zigbee door sensor. Items were checked for shipping to Korea and the United States.', '이 계산기와 함께 쓰기 좋은 알리익스프레스 추천 용품입니다 — SNDWAY 레이저 거리측정기, Deli 자동 잠금 줄자, 접이식 수납 박스, 접착식 문풍지, Tuya Zigbee 도어센서. 한국·미국 배송 가능 여부를 확인한 상품만 실었습니다.'],
    gear1Cat: ['Laser distance meter', '레이저 거리측정기'],
    gear1Name: ['SNDWAY Laser Distance Meter — 50/70/100/120 m Digital Rangefinder', 'SNDWAY 레이저 거리측정기 — 50/70/100/120m 디지털 줄자'],
    gear1Desc: ['A handheld laser meter for checking room size, ceiling height and furniture placement in seconds.', '방 크기와 층고, 가구 배치를 몇 초 만에 재는 휴대용 레이저 거리측정기입니다.'],
    gear2Cat: ['Tape measure', '줄자'],
    gear2Name: ['Deli Self-Locking Steel Tape Measure (3 m / 5 m)', 'Deli 자동 잠금 스틸 줄자 (3 m / 5 m)'],
    gear2Desc: ['A thick, wear-resistant auto-lock tape for doorways, appliance gaps and furniture layout.', '현관·가전 틈새·가구 배치를 잴 때 쓰는 두껍고 잘 닳지 않는 자동 잠금 줄자입니다.'],
    gear3Cat: ['Storage boxes', '수납 박스'],
    gear3Name: ['Foldable Flip-Lid Storage Box — Large Stackable Plastic Bin', '접이식 플립 뚜껑 수납 박스 — 대형 적층 플라스틱 정리함'],
    gear3Desc: ['A space-saving flip-lid box that folds flat when empty and stacks neatly in a new closet or room.', '비었을 때는 납작하게 접히고 새 옷장·방에 쌓아 쓰기 좋은 공간 절약형 플립 뚜껑 수납함입니다.'],
    gear4Cat: ['Draft stopper', '문풍지'],
    gear4Name: ['1 m Self-Adhesive Door Bottom Seal Strip — TPE Draft Stopper', '1m 접착식 문 하단 문풍지 — TPE 방풍·방음 스트립'],
    gear4Desc: ['A cheap first-week fix that keeps winter drafts, dust and noise out of a newly rented home.', '새로 세 들어 온 집의 겨울 바람과 먼지, 소음을 막아 주는 저렴한 첫 주 준비물입니다.'],
    gear5Cat: ['Door sensor', '도어센서'],
    gear5Name: ['Tuya Zigbee Mini Door & Window Sensor', 'Tuya Zigbee 미니 문·창문 도어센서'],
    gear5Desc: ['Get a phone alert when the door or window opens — a simple safety addition for a first home (needs a Zigbee hub such as Tuya or Smart Life).', '문이나 창이 열리면 휴대폰으로 알림을 받는 첫 집에 두기 좋은 간단한 안전 용품입니다 (Tuya·Smart Life 등 Zigbee 허브 필요).'],
    gearCta: ['View on AliExpress ↗', '알리익스프레스에서 보기 ↗'],
    disclosure: ['Disclosure: As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you. 고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다.', '고지: 이 사이트는 알리익스프레스 제휴 프로그램에 참여하고 있으며, 자격 있는 구매가 발생하면 추가 비용 없이 수수료를 받습니다. Disclosure: As an AliExpress Affiliate, we earn from qualifying purchases at no extra cost to you.'],

    /* ---- Footer ---- */
    legalPrivacy: ['Privacy Policy', '개인정보처리방침'],
    legalTerms: ['Terms of Use', '이용약관'],
    legalContact: ['Contact', '문의하기'],
    footerText1: ['Rent vs. Buy & Housing Cost Lab — a free calculator by Everyday Smart Living', '전월세·매매 주거비 랩 — Everyday Smart Living이 만든 무료 계산기'],
    footerShop: ['Digital downloads & templates', '디지털 상품·템플릿'],
    footerShopNote: ['Printable planners, budget trackers, 4K wallpapers and video loops made by the same studio.', '같은 스튜디오가 만든 인쇄용 플래너·가계부 트래커·4K 배경화면·영상 루프입니다.'],
    browseStore: ['Browse the whole store', '전체 스토어 보기'],
    footerAlso: ['Also from Everyday Smart Living', 'Everyday Smart Living의 다른 도구'],
    footerNote: ['All calculations run inside your browser and the values you enter are never sent anywhere. Store links go to Gumroad and product links may be AliExpress affiliate links; your inputs are not shared with them. Only anonymous page-view and interaction statistics are collected by Google Analytics (G-DNGVSZ3SN9). Housing cost and tax results are general estimates, not legal, tax or investment advice.', '모든 계산은 브라우저 안에서만 이루어지며 입력한 값은 어디에도 전송되지 않습니다. 스토어 링크는 Gumroad로, 추천 상품 링크는 알리익스프레스 제휴 링크로 연결되며 입력값은 공유되지 않습니다. Google Analytics(G-DNGVSZ3SN9)에는 익명 페이지 조회·상호작용 통계만 수집됩니다. 주거비·세금 결과는 일반적인 참고용 추정치이며 법률·세무·투자 자문이 아닙니다.'],
    footerTagline: ['Know the real cost — then compare and plan.', '실제 비용을 알고, 비교하고, 계획하세요.']
  };

  var I18N = { en: {}, ko: {} };
  (function () {
    for (var k in STR) {
      if (Object.prototype.hasOwnProperty.call(STR, k)) {
        I18N.en[k] = STR[k][0];
        I18N.ko[k] = STR[k][1];
      }
    }
  })();

  var META_TEXT = {
    en: {
      title: 'Rent vs. Buy & Housing Cost Lab — Jeonse Conversion Rate, Buy vs Rent Break-Even & Moving Cost Calculator',
      desc: 'Compare jeonse vs monthly rent with the effective conversion rate and Korean statutory cap, simulate buying vs renting over 1–30 years to find the break-even year and net worth gap, build a moving and move-in cost checklist with broker fee, and save a printable PDF report. Works in your browser.'
    },
    ko: {
      title: '전월세 전환율·매매 vs 임차 손익분기·이사 초기비용 계산기 — Rent vs. Buy & Housing Cost Lab',
      desc: '전세와 월세를 실효 전월세 전환율과 법정 상한으로 비교하고, 1~30년 매매 vs 임차 시뮬레이션으로 손익분기 연수와 순자산 차이를 계산하며, 중개보수·이사비·입주비용 체크리스트와 인쇄용 리포트를 제공하는 무료 계산기입니다. 모든 계산은 브라우저 안에서만 실행됩니다.'
    }
  };

  /* =====================================================================
   * 3. State & helpers
   * ===================================================================== */

  var state = {
    lang: 'en',
    theme: 'light',
    cur: 'krw',
    fx: 1450,
    tab: 'jeonse',
    initialized: false,
    scenarios: [],
    timers: {}
  };

  function $(id) { return document.getElementById(id); }
  function qs(sel) { return document.querySelector(sel); }
  function qsa(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function radioVal(name, fallback) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : fallback;
  }
  function setRadio(name, value) {
    var el = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
    if (el) { el.checked = true; }
  }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function t(key) {
    var v = I18N[state.lang] && I18N[state.lang][key];
    return v !== undefined ? v : (I18N.en[key] !== undefined ? I18N.en[key] : key);
  }
  function tpl(key, vars) {
    var s = t(key);
    return s.replace(/\{(\w+)\}/g, function (m, name) {
      return (vars && vars[name] !== undefined) ? String(vars[name]) : m;
    });
  }
  function num(id) { var el = $(id); var v = el ? parseFloat(el.value) : NaN; return isFinite(v) ? v : 0; }
  function round2(v) { return Math.round(v * 100) / 100; }
  function assign(target, over) {
    if (!over) { return target; }
    for (var k in over) { if (Object.prototype.hasOwnProperty.call(over, k)) { target[k] = over[k]; } }
    return target;
  }

  function fmtNum(n, dec) {
    if (!isFinite(n)) { return '—'; }
    var d = dec || 0;
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function fmtMoney(v) {
    if (!isFinite(v)) { return '—'; }
    var neg = v < 0; var a = Math.abs(v); var s;
    if (state.cur === 'usd') {
      s = '$' + ((a >= 100 || Math.abs(a - Math.round(a)) < 0.005) ? fmtNum(Math.round(a)) : fmtNum(a, 2));
    } else {
      s = '₩' + fmtNum(Math.round(a));
    }
    return (neg ? '−' : '') + s;
  }
  function fmtSignedMoney(v) {
    if (!isFinite(v)) { return '—'; }
    return (v > 0 ? '+' : '') + fmtMoney(v);
  }
  function fmtPct(v, dec) {
    if (v === null || v === undefined || !isFinite(v)) { return '—'; }
    return fmtNum(v, dec === undefined ? 2 : dec) + '%';
  }
  function fmtYearsNum(y) {
    if (y === null || y === undefined || !isFinite(y)) { return '—'; }
    var r = Math.round(y * 10) / 10;
    return (Math.abs(r - Math.round(r)) < 1e-9) ? String(Math.round(r)) : fmtNum(r, 1);
  }
  function fmtCompact(v) {
    var a = Math.abs(v);
    if (state.cur === 'usd') {
      if (a >= 1000000) { return '$' + fmtNum(v / 1000000, 1) + 'M'; }
      if (a >= 1000) { return '$' + fmtNum(v / 1000, 0) + 'k'; }
      return '$' + fmtNum(v, 0);
    }
    if (a >= 100000000) { return fmtNum(v / 100000000, 1) + '억'; }
    if (a >= 10000) { return fmtNum(Math.round(v / 10000), 0) + '만'; }
    return fmtNum(v, 0);
  }
  function todayStr() {
    var d = new Date();
    function p(n) { return n < 10 ? '0' + n : String(n); }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function fmtSavedAt(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) { return ''; }
    function p(n) { return n < 10 ? '0' + n : String(n); }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function curSymbol() { return state.cur === 'usd' ? '$' : '₩'; }

  function track(name, params) {
    try {
      if (typeof window.gtag === 'function') { window.gtag('event', name, params || {}); }
    } catch (e) { /* ignore */ }
  }
  function debounce(key, fn, ms) {
    if (state.timers[key]) { clearTimeout(state.timers[key]); }
    state.timers[key] = setTimeout(function () {
      state.timers[key] = null;
      fn();
    }, ms);
  }
  var toastTimer = null;
  function showToast(msg) {
    var el = $('toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast'; el.className = 'toast'; el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) { clearTimeout(toastTimer); }
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }
  function copyText(text, toastMsg) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.left = '-9999px';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        showToast(ok ? toastMsg : t('copyFailMsg'));
      } catch (e) { showToast(t('copyFailMsg')); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(toastMsg);
      }).catch(fallback);
    } else { fallback(); }
  }

  /* =====================================================================
   * 4. Reference defaults, read/write, normalise
   * ===================================================================== */

  var MONEY_IDS = [
    'jn-jeonse', 'jn-loan', 'jn-deposit', 'jn-rent',
    'rb-price', 'rb-equity', 'rb-maint', 'rb-jeonse', 'rb-deposit', 'rb-rent',
    'mv-deposit', 'mv-contract', 'mv-deal', 'mv-moving', 'mv-cleaning', 'mv-reno',
    'mv-appliances', 'mv-furniture', 'mv-internet', 'mv-other', 'mv-budget'
  ];

  function defaultJeonse(over) {
    var r = REF[state.cur];
    return assign({
      jeonse: r.jeonse, loan: r.jeonseLoan, loanRate: r.loanRate, oppRate: r.oppRate,
      deposit: r.deposit, rent: r.monthlyRent, baseRate: r.baseRate
    }, over);
  }
  function defaultRentBuy(over) {
    var r = REF[state.cur];
    return assign({
      price: r.price, equity: r.equity, rate: r.mortgageRate, loanYears: r.loanYears,
      acqRate: r.acqRate, taxRate: r.taxRate, maint: r.maint, appr: r.appr,
      rentMode: r.rentMode, jeonse: r.rbJeonse, deposit: r.rbDeposit, rent: r.rbRent,
      depLoanRate: r.depLoanRate, rentGrowth: r.rentGrowth, invReturn: r.invReturn, years: r.years
    }, over);
  }
  function defaultMoving(over) {
    var r = REF[state.cur];
    var items = { moving: r.moving, cleaning: r.cleaning, reno: r.reno, appliances: r.appliances, furniture: r.furniture, internet: r.internet, other: r.other };
    var checks = {};
    MOVE_FIXED.forEach(function (k) { checks[k] = false; });
    return assign({
      deposit: r.moveDeposit, contract: r.moveContract, deal: r.moveDeal, feeRate: r.moveFeeRate,
      budget: r.budget, items: items, checks: checks, custom: []
    }, over);
  }

  function normalizeJeonse(o) {
    var d = defaultJeonse();
    if (!o || typeof o !== 'object') { return d; }
    ['jeonse', 'loan', 'loanRate', 'oppRate', 'deposit', 'rent', 'baseRate'].forEach(function (k) {
      var v = parseFloat(o[k]);
      if (isFinite(v) && v >= 0) { d[k] = v; }
    });
    if (d.loan > d.jeonse) { d.loan = d.jeonse; }
    return d;
  }
  function normalizeRentBuy(o) {
    var d = defaultRentBuy();
    if (!o || typeof o !== 'object') { return d; }
    ['price', 'equity', 'rate', 'acqRate', 'taxRate', 'maint', 'appr', 'jeonse', 'deposit', 'rent', 'depLoanRate', 'rentGrowth', 'invReturn'].forEach(function (k) {
      var v = parseFloat(o[k]);
      if (isFinite(v) && v >= 0) { d[k] = v; }
    });
    ['loanYears', 'years'].forEach(function (k) {
      var v = parseFloat(o[k]);
      if (isFinite(v) && v > 0) { d[k] = Math.round(v); }
    });
    d.loanYears = clamp(d.loanYears, 1, 50);
    d.years = clamp(d.years, 1, MAX_YEARS);
    if (o.rentMode === 'wolse' || o.rentMode === 'jeonse') { d.rentMode = o.rentMode; }
    return d;
  }
  function normalizeMoving(o) {
    var d = defaultMoving();
    if (!o || typeof o !== 'object') { return d; }
    ['deposit', 'contract', 'deal', 'feeRate', 'budget'].forEach(function (k) {
      var v = parseFloat(o[k]);
      if (isFinite(v) && v >= 0) { d[k] = v; }
    });
    if (o.items && typeof o.items === 'object') {
      MOVE_FIXED.forEach(function (k) {
        var v = parseFloat(o.items[k]);
        if (isFinite(v) && v >= 0) { d.items[k] = v; }
      });
    }
    if (o.checks && typeof o.checks === 'object') {
      MOVE_FIXED.forEach(function (k) { d.checks[k] = !!o.checks[k]; });
    }
    if (Array.isArray(o.custom)) {
      d.custom = o.custom.slice(0, 20).map(function (c) {
        return { name: String((c && c.name) || '').slice(0, 40), amount: Math.max(0, parseFloat(c && c.amount) || 0), checked: !!(c && c.checked) };
      });
    }
    return d;
  }

  function readJeonse() {
    return {
      jeonse: Math.max(0, num('jn-jeonse')), loan: Math.max(0, num('jn-loan')),
      loanRate: Math.max(0, num('jn-loan-rate')), oppRate: Math.max(0, num('jn-opp-rate')),
      deposit: Math.max(0, num('jn-deposit')), rent: Math.max(0, num('jn-rent')),
      baseRate: Math.max(0, num('jn-base-rate'))
    };
  }
  function writeJeonse(c) {
    $('jn-jeonse').value = String(c.jeonse);
    $('jn-loan').value = String(c.loan);
    $('jn-loan-rate').value = String(c.loanRate);
    $('jn-opp-rate').value = String(c.oppRate);
    $('jn-deposit').value = String(c.deposit);
    $('jn-rent').value = String(c.rent);
    $('jn-base-rate').value = String(c.baseRate);
  }
  function readRentBuy() {
    return {
      price: Math.max(0, num('rb-price')), equity: Math.max(0, num('rb-equity')),
      rate: Math.max(0, num('rb-rate')), loanYears: clamp(Math.round(num('rb-loan-years') || 30), 1, 50),
      acqRate: Math.max(0, num('rb-acq-rate')), taxRate: Math.max(0, num('rb-tax-rate')),
      maint: Math.max(0, num('rb-maint')), appr: Math.max(0, num('rb-appr')),
      rentMode: radioVal('rb-rentmode', 'jeonse'),
      jeonse: Math.max(0, num('rb-jeonse')), deposit: Math.max(0, num('rb-deposit')), rent: Math.max(0, num('rb-rent')),
      depLoanRate: Math.max(0, num('rb-dep-loan-rate')), rentGrowth: Math.max(0, num('rb-rent-growth')),
      invReturn: Math.max(0, num('rb-inv-return')), years: clamp(Math.round(num('rb-years') || 10), 1, MAX_YEARS)
    };
  }
  function writeRentBuy(c) {
    $('rb-price').value = String(c.price);
    $('rb-equity').value = String(c.equity);
    $('rb-rate').value = String(c.rate);
    $('rb-loan-years').value = String(c.loanYears);
    $('rb-acq-rate').value = String(c.acqRate);
    $('rb-tax-rate').value = String(c.taxRate);
    $('rb-maint').value = String(c.maint);
    $('rb-appr').value = String(c.appr);
    setRadio('rb-rentmode', c.rentMode === 'wolse' ? 'wolse' : 'jeonse');
    $('rb-jeonse').value = String(c.jeonse);
    $('rb-deposit').value = String(c.deposit);
    $('rb-rent').value = String(c.rent);
    $('rb-dep-loan-rate').value = String(c.depLoanRate);
    $('rb-rent-growth').value = String(c.rentGrowth);
    $('rb-inv-return').value = String(c.invReturn);
    $('rb-years').value = String(c.years);
    toggleRentModeFields(c.rentMode === 'wolse' ? 'wolse' : 'jeonse');
  }
  function toggleRentModeFields(mode) {
    var jf = $('rb-jeonse-fields'); var wf = $('rb-wolse-fields');
    if (jf && wf) { jf.hidden = mode === 'wolse'; wf.hidden = mode !== 'wolse'; }
  }
  function readMoving() {
    var m = {
      deposit: Math.max(0, num('mv-deposit')), contract: Math.max(0, num('mv-contract')),
      deal: Math.max(0, num('mv-deal')), feeRate: Math.max(0, num('mv-fee-rate')),
      budget: Math.max(0, num('mv-budget')), items: {}, checks: {}, custom: []
    };
    MOVE_FIXED.forEach(function (k) {
      m.items[k] = Math.max(0, num('mv-' + k));
      var c = $('mv-check-' + k);
      m.checks[k] = !!(c && c.checked);
    });
    qsa('#mv-custom-list .move-row.is-custom').forEach(function (row) {
      var nameEl = row.querySelector('.move-custom-name');
      var amtEl = row.querySelector('.move-amount');
      var chk = row.querySelector('.move-check');
      m.custom.push({
        name: nameEl ? nameEl.value : '',
        amount: Math.max(0, parseFloat(amtEl ? amtEl.value : '0') || 0),
        checked: !!(chk && chk.checked)
      });
    });
    return m;
  }
  function renderCustomRows(custom) {
    var host = $('mv-custom-list');
    if (!host) { return; }
    host.innerHTML = '';
    (custom || []).forEach(function (c, idx) {
      var row = document.createElement('div');
      row.className = 'move-row is-custom';
      row.style.marginTop = '8px';
      var chk = document.createElement('input');
      chk.type = 'checkbox'; chk.className = 'move-check'; chk.checked = !!c.checked;
      chk.setAttribute('aria-label', c.name || t('mvCustomDefault').replace('{n}', idx + 1));
      var wrap = document.createElement('span'); wrap.className = 'move-name-wrap';
      var nameInput = document.createElement('input');
      nameInput.type = 'text'; nameInput.className = 'move-custom-name'; nameInput.maxLength = 40;
      nameInput.placeholder = t('mvCustomNamePh');
      nameInput.value = c.name || '';
      wrap.appendChild(nameInput);
      var amt = document.createElement('input');
      amt.type = 'number'; amt.className = 'move-amount'; amt.min = '0'; amt.step = '10000'; amt.inputMode = 'numeric';
      amt.value = String(c.amount || 0);
      amt.setAttribute('aria-label', c.name || t('mvCustomDefault').replace('{n}', idx + 1));
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'move-del'; del.setAttribute('aria-label', t('rpDelete'));
      del.textContent = '×';
      row.appendChild(chk); row.appendChild(wrap); row.appendChild(amt); row.appendChild(del);
      host.appendChild(row);
    });
  }
  function writeMoving(m) {
    $('mv-deposit').value = String(m.deposit);
    $('mv-contract').value = String(m.contract);
    $('mv-deal').value = String(m.deal);
    $('mv-fee-rate').value = String(m.feeRate);
    $('mv-budget').value = String(m.budget);
    MOVE_FIXED.forEach(function (k) {
      var el = $('mv-' + k); if (el) { el.value = String(m.items[k] || 0); }
      var c = $('mv-check-' + k); if (c) { c.checked = !!m.checks[k]; }
    });
    renderCustomRows(m.custom || []);
  }

  /* =====================================================================
   * 5. Core calculations (pure — cross-checked by verify_calculations.py)
   * ===================================================================== */

  function computeJeonse(c) {
    var jeonse = Math.max(0, c.jeonse);
    var loan = clamp(Math.max(0, c.loan), 0, jeonse);
    var equity = jeonse - loan;
    var lr = Math.max(0, c.loanRate) / 100;
    var or = Math.max(0, c.oppRate) / 100;
    var loanInterestMonthly = loan * lr / 12;
    var equityCostMonthly = equity * or / 12;
    var jeonseAnnual = equity * or + loan * lr;
    var jeonseMonthly = jeonseAnnual / 12;
    var deposit = Math.max(0, c.deposit);
    var depCostMonthly = deposit * or / 12;
    var rent = Math.max(0, c.rent);
    var wolseMonthly = depCostMonthly + rent;
    var diffMonthly = jeonseMonthly - wolseMonthly;          /* + means rent is cheaper */
    var gapMonthly = Math.abs(diffMonthly);
    var tol = 0.5;                                            /* < ₩/$0.50 = tie */
    var winner = gapMonthly < tol ? 'tie' : (diffMonthly < 0 ? 'jeonse' : 'wolse');
    var cap = Math.min(Math.max(0, c.baseRate) + STATUTORY_EXTRA, STATUTORY_OTHER_CAP);
    var gapBase = jeonse - deposit;
    var convRate = gapBase > 0 ? (rent * 12) / gapBase * 100 : null;
    var ownRate = gapBase > 0 ? jeonseAnnual / gapBase * 100 : null;
    var capMonthlyRent = gapBase > 0 ? gapBase * cap / 100 / 12 : 0;
    var overCap = gapBase > 0 && rent > capMonthlyRent + 0.5;
    return {
      jeonse: jeonse, loan: loan, equity: equity, jeonseAnnual: jeonseAnnual, jeonseMonthly: jeonseMonthly,
      loanInterestMonthly: loanInterestMonthly, equityCostMonthly: equityCostMonthly,
      depCostMonthly: depCostMonthly, wolseMonthly: wolseMonthly, diffMonthly: diffMonthly, gapMonthly: gapMonthly,
      winner: winner, jeonse2yr: jeonseMonthly * 24, wolse2yr: wolseMonthly * 24, gap2yr: gapMonthly * 24,
      cap: cap, gapBase: gapBase, convRate: convRate, ownRate: ownRate, capMonthlyRent: capMonthlyRent, overCap: overCap
    };
  }

  function annuity(principal, annualRatePct, years) {
    var n = Math.max(1, Math.round(years * 12));
    var p = Math.max(0, principal);
    if (p <= 0) { return 0; }
    var r = Math.max(0, annualRatePct) / 100 / 12;
    if (r === 0) { return p / n; }
    var f = Math.pow(1 + r, n);
    return p * r * f / (f - 1);
  }

  function computeRentBuy(c) {
    var price = Math.max(0, c.price);
    var equity = Math.max(0, c.equity);
    var years = clamp(Math.round(c.years || 10), 1, MAX_YEARS);
    var loanYears = clamp(Math.round(c.loanYears || 30), 1, 50);
    var rm = Math.max(0, c.rate) / 100 / 12;
    var loan0 = Math.max(0, price - equity);
    var extraBuy = Math.max(0, equity - price);
    var acqTax = price * Math.max(0, c.acqRate) / 100;
    var M = annuity(loan0, c.rate, loanYears);
    var g = Math.max(0, c.appr) / 100;
    var taxRate = Math.max(0, c.taxRate) / 100;
    var maint = Math.max(0, c.maint);
    var mode = c.rentMode === 'wolse' ? 'wolse' : 'jeonse';
    var dep = mode === 'jeonse' ? Math.max(0, c.jeonse) : Math.max(0, c.deposit);
    var baseRent = mode === 'wolse' ? Math.max(0, c.rent) : 0;
    var depLoan = Math.max(0, dep - equity);
    var depInvest = Math.max(0, equity - dep);
    var dlr = Math.max(0, c.depLoanRate) / 100 / 12;
    var ri = Math.max(0, c.invReturn) / 100 / 12;
    var rg = Math.max(0, c.rentGrowth) / 100;

    var loan = loan0;
    var buyerInvest = extraBuy - acqTax;   /* acquisition tax is paid out of the buyer's cash */
    var invest = depInvest;
    var buyerCostCum = acqTax;
    var renterCostCum = 0;
    var nowBuy = M + price * taxRate / 12 + maint;
    var nowRent = baseRent + maint + depLoan * dlr;

    var buySeries = [equity - acqTax];
    var rentSeries = [equity];
    var diffs = [-(acqTax)];               /* month 0: buyer is behind by the acquisition tax */

    var snapshots = [];
    var totalMonths = MAX_YEARS * 12;
    var lastNegative = 0;
    var snap = null;

    for (var m = 1; m <= totalMonths; m++) {
      var homeVal = price * Math.pow(1 + g, m / 12);
      var pay = 0, interest = 0;
      if (loan > 0) {
        interest = loan * rm;
        pay = Math.min(M, loan + interest);
        var principal = pay - interest;
        loan = Math.max(0, loan - principal);
      }
      var holdTax = homeVal * taxRate / 12;
      var buyerOut = pay + holdTax + maint;
      buyerCostCum += interest + holdTax + maint;

      var rentNow = baseRent * Math.pow(1 + rg, m / 12);
      var depInt = depLoan * dlr;
      var renterOut = rentNow + maint + depInt;
      renterCostCum += rentNow + maint + depInt;

      buyerInvest = buyerInvest * (1 + ri);
      invest = invest * (1 + ri) + (buyerOut - renterOut);

      var buyNW = homeVal - loan + buyerInvest;
      var rentNW = dep + invest - depLoan;
      var d = buyNW - rentNW;
      diffs.push(d);
      if (d < 0) { lastNegative = m; }

      if (m % 12 === 0) {
        var yr = m / 12;
        buySeries.push(buyNW);
        rentSeries.push(rentNW);
        snapshots.push({
          year: yr, buyNW: buyNW, rentNW: rentNW, homeVal: homeVal, loan: loan,
          buyerInvest: buyerInvest, invest: invest, buyCost: buyerCostCum, rentCost: renterCostCum, rentNow: rentNow
        });
      }
    }

    /* Break-even: first month after which buying stays at or above renting */
    var beMonth = null;
    if (lastNegative === 0) { beMonth = 0; }
    else if (lastNegative < totalMonths) { beMonth = lastNegative + 1; }
    var beYears = beMonth === null ? null : beMonth / 12;

    snap = snapshots[years - 1];
    var buyNW = snap.buyNW, rentNW = snap.rentNW, diffN = buyNW - rentNW;
    var maxAbs = Math.max(Math.abs(buyNW), Math.abs(rentNW), 1);

    return {
      years: years, loanYears: loanYears, loan0: loan0, M: M, acqTax: acqTax, mode: mode,
      dep: dep, depLoan: depLoan, baseRent: baseRent, rg: rg,
      nowBuy: nowBuy, nowRent: nowRent,
      buyNW: buyNW, rentNW: rentNW, diffN: diffN,
      winner: Math.abs(diffN) < 1 ? 'tie' : (diffN > 0 ? 'buy' : 'rent'),
      beMonth: beMonth, beYears: beYears,
      beInHorizon: beMonth !== null && beMonth <= years * 12,
      snap: snap, buySeries: buySeries, rentSeries: rentSeries, diffs: diffs,
      barBuy: Math.max(0, buyNW) / maxAbs * 100, barRent: Math.max(0, rentNW) / maxAbs * 100
    };
  }

  function computeMoving(m) {
    var deposit = Math.max(0, m.deposit);
    var contract = Math.min(Math.max(0, m.contract), deposit);
    var balance = Math.max(0, deposit - contract);
    var deal = Math.max(0, m.deal);
    var feeRate = Math.max(0, m.feeRate);
    var fee = deal * feeRate / 100;
    var items = m.items || {};
    var checks = m.checks || {};
    var fixedSum = 0, fixedChecked = 0;
    MOVE_FIXED.forEach(function (k) {
      fixedSum += Math.max(0, items[k] || 0);
      if (checks[k]) { fixedChecked++; }
    });
    var custom = (m.custom || []).map(function (c) {
      return { name: String((c && c.name) || '').trim(), amount: Math.max(0, parseFloat(c && c.amount) || 0), checked: !!(c && c.checked) };
    });
    var customSum = 0, customChecked = 0;
    custom.forEach(function (c) { customSum += c.amount; if (c.checked) { customChecked++; } });
    var expense = fee + fixedSum + customSum;
    var total = deposit + expense;
    var budget = Math.max(0, m.budget);
    var remaining = budget - total;
    var doneCount = fixedChecked + customChecked;
    var checkTotal = MOVE_FIXED.length + custom.length;
    return {
      deposit: deposit, contract: contract, balance: balance, deal: deal, feeRate: feeRate, fee: fee,
      items: items, custom: custom, fixedSum: fixedSum, customSum: customSum, expense: expense,
      total: total, budget: budget, remaining: remaining, doneCount: doneCount, checkTotal: checkTotal,
      bundle: {
        moveClean: Math.max(0, items.moving || 0) + Math.max(0, items.cleaning || 0),
        reno: Math.max(0, items.reno || 0),
        furnish: Math.max(0, items.appliances || 0) + Math.max(0, items.furniture || 0),
        other: Math.max(0, items.internet || 0) + Math.max(0, items.other || 0) + customSum
      }
    };
  }

  /* =====================================================================
   * 6. Text builders (summary, share text, print sheet)
   * ===================================================================== */

  function setVerdictText(id, text, subId, subText, amber) {
    var el = $(id);
    if (el) {
      if (el.firstChild && el.firstChild.nodeType === 3) { el.firstChild.nodeValue = text; }
      else { el.insertBefore(document.createTextNode(text), el.firstChild); }
      el.classList.toggle('is-rent', !!amber);
    }
    var sub = $(subId);
    if (sub) { sub.textContent = subText || ''; }
  }

  function beText(r, years) {
    if (r.beMonth === 0) { return t('rbBeStart'); }
    if (r.beYears === null) { return t('rbBeNever'); }
    var s = tpl('rbBeYears', { y: fmtYearsNum(r.beYears) });
    if (r.beYears > years) { s += tpl('rbBeAfter', { n: years }); }
    return s;
  }

  function rentModeLabel(c) {
    if (c.rentMode === 'wolse') {
      return tpl('rbModeTextWolse', { d: fmtMoney(c.deposit), r: fmtMoney(c.rent) });
    }
    return tpl('rbModeTextJeonse', { v: fmtMoney(c.jeonse) });
  }

  function buildJeonseSummary(c, r) {
    var lines = [];
    lines.push(t('sumJeonseTitle'));
    lines.push(tpl('sumJeonseLine1', {
      jeonse: fmtMoney(c.jeonse), loan: fmtMoney(r.loan), lr: fmtNum(c.loanRate, 2),
      equity: fmtMoney(r.equity), or: fmtNum(c.oppRate, 2)
    }));
    lines.push(tpl('sumJeonseLine2', { dep: fmtMoney(c.deposit), rent: fmtMoney(c.rent) }));
    lines.push(tpl('sumJeonseLine3', { j: fmtMoney(r.jeonseMonthly), w: fmtMoney(r.wolseMonthly) }));
    lines.push(tpl('sumJeonseLine4', { j2: fmtMoney(r.jeonse2yr), w2: fmtMoney(r.wolse2yr), gap: fmtMoney(r.gap2yr) }));
    lines.push(tpl('sumJeonseLine5', { conv: r.convRate === null ? '—' : fmtPct(r.convRate, 2), cap: fmtPct(r.cap, 2) }));
    lines.push(r.winner === 'jeonse' ? t('sumJeonseWinnerJ') : (r.winner === 'wolse' ? t('sumJeonseWinnerW') : t('sumJeonseWinnerT')));
    return lines.join('\n');
  }

  function buildRentBuySummary(c, r) {
    var lines = [];
    lines.push(t('sumRbTitle'));
    lines.push(tpl('sumRbLine1', {
      price: fmtMoney(c.price), equity: fmtMoney(c.equity), rate: fmtNum(c.rate, 2), ly: c.loanYears,
      acq: fmtNum(c.acqRate, 2), tax: fmtNum(c.taxRate, 2), appr: fmtNum(c.appr, 2)
    }));
    lines.push(tpl('sumRbLine2', {
      mode: rentModeLabel(c), dlr: fmtNum(c.depLoanRate, 2), inv: fmtNum(c.invReturn, 2),
      rg: fmtNum(c.rentGrowth, 2), n: r.years
    }));
    lines.push(tpl('sumRbLine3', { n: r.years, buy: fmtMoney(r.buyNW), rent: fmtMoney(r.rentNW), diff: fmtSignedMoney(r.diffN) }));
    lines.push(tpl('sumRbLine4', { be: beText(r, r.years), bm: fmtMoney(r.nowBuy), rm: fmtMoney(r.nowRent) }));
    return lines.join('\n');
  }

  function buildMovingSummary(m, r) {
    var lines = [];
    lines.push(t('sumMvTitle'));
    lines.push(tpl('sumMvLine1', {
      dep: fmtMoney(r.deposit), contract: fmtMoney(r.contract), balance: fmtMoney(r.balance),
      fee: fmtMoney(r.fee), rate: fmtNum(r.feeRate, 2), deal: fmtMoney(r.deal)
    }));
    lines.push(tpl('sumMvLine2', {
      moving: fmtMoney(r.items.moving || 0), cleaning: fmtMoney(r.items.cleaning || 0), reno: fmtMoney(r.items.reno || 0),
      apps: fmtMoney(r.items.appliances || 0), furn: fmtMoney(r.items.furniture || 0), other: fmtMoney(r.bundle.other)
    }));
    lines.push(tpl('sumMvLine3', { total: fmtMoney(r.total), expense: fmtMoney(r.expense), dep: fmtMoney(r.deposit) }));
    lines.push(tpl('sumMvLine4', {
      budget: fmtMoney(r.budget),
      rem: (r.remaining < 0 ? '−' : '') + fmtMoney(Math.abs(r.remaining)),
      done: r.doneCount, all: r.checkTotal
    }));
    return lines.join('\n');
  }

  function metaLine() {
    return tpl('rpMetaFmt', { date: todayStr(), cur: state.cur.toUpperCase(), fx: fmtNum(state.fx, 0) });
  }

  function buildCombinedSummary(jn, rb, mv) {
    var lines = [];
    lines.push('📊 ' + t('brand') + ' — ' + t('rpReportTitle'));
    lines.push(metaLine());
    lines.push('');
    lines.push('━━ ' + t('prH1') + ' ━━');
    lines.push(buildJeonseSummary(jn, computeJeonse(jn)));
    lines.push('');
    lines.push('━━ ' + t('prH2') + ' ━━');
    lines.push(buildRentBuySummary(rb, computeRentBuy(rb)));
    lines.push('');
    lines.push('━━ ' + t('prH3') + ' ━━');
    lines.push(buildMovingSummary(mv, computeMoving(mv)));
    lines.push('');
    lines.push('※ ' + t('rpFineNote'));
    return lines.join('\n');
  }

  function updatePrint() {
    var el = $('print-summary');
    if (!el) { return; }
    var cj = readJeonse(), cb = readRentBuy(), cm = readMoving();
    var rj = computeJeonse(cj), rb = computeRentBuy(cb), rm = computeMoving(cm);
    var h = '<div class="print-sheet">';
    h += '<h1>' + esc(t('prTitle')) + '</h1>';
    h += '<p class="print-meta">' + esc(tpl('prMeta', { date: todayStr(), cur: state.cur.toUpperCase(), fx: fmtNum(state.fx, 0) })) + '</p>';

    function row(label, value) {
      h += '<tr><th>' + esc(label) + '</th><td>' + esc(value) + '</td></tr>';
    }
    var jWinner = rj.winner === 'jeonse' ? t('rpWordJeonse') : (rj.winner === 'wolse' ? t('rpWordWolse') : t('rpWordTie'));

    h += '<h2>' + esc(t('prH1')) + '</h2><table>';
    row(t('prJeonseOffer'), fmtMoney(cj.jeonse) + ' · ' + t('jnLoan') + ' ' + fmtMoney(rj.loan) + ' @ ' + fmtPct(cj.loanRate, 2) + ' · ' + t('jnOppRate') + ' ' + fmtPct(cj.oppRate, 2));
    row(t('prWolseOffer'), t('jnDeposit') + ' ' + fmtMoney(cj.deposit) + ' · ' + t('jnRent') + ' ' + fmtMoney(cj.rent));
    row(t('prRealCost'), fmtMoney(rj.jeonseMonthly) + ' / ' + fmtMoney(rj.wolseMonthly));
    row(t('prTwoYr'), fmtMoney(rj.jeonse2yr) + ' / ' + fmtMoney(rj.wolse2yr));
    row(t('prConv'), (rj.convRate === null ? '—' : fmtPct(rj.convRate, 2)) + ' · ' + t('prCap') + ' ' + fmtPct(rj.cap, 2));
    row(t('prCapRent'), rj.gapBase > 0 ? fmtMoney(rj.capMonthlyRent) : '—');
    row(t('prWinner'), jWinner + (rj.winner === 'tie' ? '' : ' · ' + fmtMoney(rj.gapMonthly) + ' / ' + t('prMonth')));
    h += '</table>';

    h += '<h2>' + esc(t('prH2')) + '</h2><table>';
    row(t('prRbInputs'), fmtMoney(cb.price) + ' / ' + fmtMoney(cb.equity) + ' / ' + fmtPct(cb.rate, 2) + ' × ' + cb.loanYears + 'y · ' + t('rbAcqRate') + ' ' + fmtPct(cb.acqRate, 2));
    row(t('prRbRent'), rentModeLabel(cb) + ' · ' + t('rbInvReturn') + ' ' + fmtPct(cb.invReturn, 2) + ' · ' + t('rbRentGrowth') + ' ' + fmtPct(cb.rentGrowth, 2));
    row(t('prRbMonthly'), fmtMoney(rb.nowBuy) + ' / ' + fmtMoney(rb.nowRent));
    row(tpl('prRbNw', { n: rb.years }), fmtMoney(rb.buyNW) + ' / ' + fmtMoney(rb.rentNW));
    row(t('prRbDiff'), fmtSignedMoney(rb.diffN));
    row(t('prRbBe'), beText(rb, rb.years));
    row(t('prRbCost'), fmtMoney(rb.snap.buyCost) + ' / ' + fmtMoney(rb.snap.rentCost));
    h += '</table>';

    h += '<h2>' + esc(t('prH3')) + '</h2><table>';
    row(t('prMvTotal'), fmtMoney(rm.total));
    row(t('prMvExpense'), fmtMoney(rm.expense));
    row(t('prMvDeposit'), fmtMoney(rm.deposit) + ' (' + t('mvBalanceLabel') + ' ' + fmtMoney(rm.balance) + ')');
    row(t('prMvFee'), fmtMoney(rm.fee) + ' (' + fmtPct(rm.feeRate, 2) + ')');
    row(t('prMvBudget'), fmtMoney(rm.budget) + ' · ' + t('prMvRemain') + ' ' + (rm.remaining < 0 ? '−' : '') + fmtMoney(Math.abs(rm.remaining)));
    row(t('prMvDone'), rm.doneCount + ' / ' + rm.checkTotal);
    h += '</table>';
    h += '<p class="print-fine">' + esc(t('prFine')) + '</p>';
    h += '</div>';
    el.innerHTML = h;
  }

  /* =====================================================================
   * 7. Renderers
   * ===================================================================== */

  function saveJeonse(c) { try { localStorage.setItem(STORE_JEONSE, JSON.stringify(c)); } catch (e) { /* ignore */ } }
  function saveRentBuy(c) { try { localStorage.setItem(STORE_RENTBUY, JSON.stringify(c)); } catch (e) { /* ignore */ } }
  function saveMoving(c) { try { localStorage.setItem(STORE_MOVING, JSON.stringify(c)); } catch (e) { /* ignore */ } }
  function saveSettings() { try { localStorage.setItem(STORE_SETTINGS, JSON.stringify({ cur: state.cur, fx: state.fx })); } catch (e) { /* ignore */ } }
  function saveScenarios() { try { localStorage.setItem(STORE_SCENARIOS, JSON.stringify(state.scenarios)); } catch (e) { /* ignore */ } }

  function recalcJeonse(emit) {
    var c = readJeonse();
    var r = computeJeonse(c);
    saveJeonse(c);

    $('jn-cap-hint').textContent = tpl('jnCapHint', { cap: fmtPct(r.cap, 2), base: fmtNum(c.baseRate, 2) });

    var vText, vAmber = false;
    if (r.winner === 'jeonse') { vText = tpl('jnVerdictJeonse', { amt: fmtMoney(r.gapMonthly) }); }
    else if (r.winner === 'wolse') { vText = tpl('jnVerdictWolse', { amt: fmtMoney(r.gapMonthly) }); vAmber = true; }
    else { vText = t('jnVerdictTie'); }
    setVerdictText('jn-verdict', vText, 'jn-verdict-sub', tpl('jnVerdictSub', { two: fmtMoney(r.gap2yr) }), vAmber);

    $('jn-out-diff').textContent = fmtMoney(r.gapMonthly);
    $('jn-out-status').textContent = tpl('jnStatus2yr', {
      two: fmtMoney(r.gap2yr), conv: r.convRate === null ? '—' : fmtPct(r.convRate, 2)
    });
    $('jn-out-jeonse-m').textContent = fmtMoney(r.jeonseMonthly);
    $('jn-out-jeonse-sub').textContent = tpl('jnSubJeonse', {
      interest: fmtMoney(r.loanInterestMonthly), equity: fmtMoney(r.equityCostMonthly)
    });
    $('jn-out-wolse-m').textContent = fmtMoney(r.wolseMonthly);
    $('jn-out-wolse-sub').textContent = tpl('jnSubWolse', { dep: fmtMoney(r.depCostMonthly), rent: fmtMoney(c.rent) });
    $('jn-out-jeonse-2y').textContent = fmtMoney(r.jeonse2yr);
    $('jn-out-wolse-2y').textContent = fmtMoney(r.wolse2yr);
    $('jn-out-conv').textContent = r.convRate === null ? '—' : fmtPct(r.convRate, 2);

    if (r.convRate === null) {
      $('jn-out-conv-sub').textContent = t('jnNoGap');
    } else {
      var diffPp = r.convRate - r.cap;
      var pos;
      if (Math.abs(diffPp) < 0.005) { pos = t('jnConvEqual'); }
      else if (diffPp < 0) { pos = tpl('jnConvBelow', { gap: fmtNum(Math.abs(diffPp), 2) + '%p' }); }
      else { pos = tpl('jnConvAbove', { gap: fmtNum(Math.abs(diffPp), 2) + '%p' }); }
      $('jn-out-conv-sub').textContent = tpl('jnConvSub', { cap: fmtPct(r.cap, 2), pos: pos });
    }

    $('jn-hl-loan-interest').textContent = fmtMoney(r.loanInterestMonthly);
    $('jn-hl-equity-cost').textContent = fmtMoney(r.equityCostMonthly);
    $('jn-hl-dep-cost').textContent = fmtMoney(r.depCostMonthly);
    $('jn-hl-own-rate').textContent = r.ownRate === null ? '—' : fmtPct(r.ownRate, 2);
    $('jn-hl-cap-rent').textContent = r.gapBase > 0 ? fmtMoney(r.capMonthlyRent) : '—';
    if (r.gapBase <= 0) {
      $('jn-hl-cap-sub').textContent = t('jnNoGap');
    } else {
      var capSub = tpl('jnCapSub', { gap: fmtMoney(r.gapBase), cap: fmtPct(r.cap, 2) }) + ' ';
      capSub += r.overCap ? tpl('jnOverCap', { diff: fmtMoney(c.rent - r.capMonthlyRent) }) : t('jnUnderCap');
      $('jn-hl-cap-sub').textContent = capSub;
    }

    if (emit) { track('jeonse_calculate', { winner: r.winner }); }
  }

  function renderRentBuyChart(r) {
    var host = $('rb-chart');
    if (!host) { return; }
    var N = r.years;
    var W = 720, H = 300, padL = 70, padR = 18, padT = 24, padB = 34;
    var buy = r.buySeries.slice(0, N + 1);
    var rent = r.rentSeries.slice(0, N + 1);
    var all = buy.concat(rent);
    var yMin = Math.min.apply(null, all);
    var yMax = Math.max.apply(null, all);
    if (yMin > 0) { yMin = 0; }
    if (yMax < 0) { yMax = 0; }
    if (yMax === yMin) { yMax = yMin + 1; }
    var pad = (yMax - yMin) * 0.08;
    yMax += pad;
    if (yMin < 0) { yMin -= pad; }

    function sx(i) { return padL + (N === 0 ? 0 : (i / N)) * (W - padL - padR); }
    function sy(v) { return padT + (yMax - v) / (yMax - yMin) * (H - padT - padB); }

    var h = '<svg class="nw-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t('rbChartAria')) + '" preserveAspectRatio="xMidYMid meet">';
    for (var k = 0; k <= 4; k++) {
      var val = yMin + (yMax - yMin) * k / 4;
      var yy = sy(val);
      h += '<line class="grid-line" x1="' + padL + '" y1="' + yy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + yy.toFixed(1) + '"></line>';
      h += '<text class="axis-text" x="' + (padL - 8) + '" y="' + (yy + 4).toFixed(1) + '" text-anchor="end">' + esc(fmtCompact(val)) + '</text>';
    }
    if (yMin < 0 && yMax > 0) {
      h += '<line class="line-zero" x1="' + padL + '" y1="' + sy(0).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + sy(0).toFixed(1) + '"></line>';
    }
    var step = Math.max(1, Math.ceil(N / 6));
    var ticks = [];
    for (var x = 0; x <= N; x += step) { ticks.push(x); }
    if (ticks[ticks.length - 1] !== N) { ticks.push(N); }
    ticks.forEach(function (xv) {
      var anchor = xv === 0 ? 'start' : (xv === N ? 'end' : 'middle');
      h += '<text class="axis-text" x="' + sx(xv).toFixed(1) + '" y="' + (H - padB + 18) + '" text-anchor="' + anchor + '">' + esc(xv === 0 ? '0' : tpl('rbChartYr', { n: xv })) + '</text>';
    });
    function path(series) {
      return series.map(function (v, i) { return (i === 0 ? 'M' : 'L') + sx(i).toFixed(1) + ' ' + sy(v).toFixed(1); }).join(' ');
    }
    h += '<path class="line-rent" d="' + path(rent) + '"></path>';
    h += '<path class="line-buy" d="' + path(buy) + '"></path>';
    h += '<circle cx="' + sx(N).toFixed(1) + '" cy="' + sy(buy[N]).toFixed(1) + '" r="4" fill="var(--buy)"></circle>';
    h += '<circle cx="' + sx(N).toFixed(1) + '" cy="' + sy(rent[N]).toFixed(1) + '" r="4" fill="var(--rent)"></circle>';
    if (r.beYears !== null && r.beYears > 0 && r.beYears <= N) {
      var bx = sx(r.beYears);
      h += '<line class="be-line" x1="' + bx.toFixed(1) + '" y1="' + padT + '" x2="' + bx.toFixed(1) + '" y2="' + (H - padB) + '"></line>';
      var label = tpl('rbChartBe', { y: fmtYearsNum(r.beYears) });
      var anchor2 = bx > W - 160 ? 'end' : 'start';
      var lx = bx + (anchor2 === 'end' ? -6 : 6);
      h += '<text class="be-text" x="' + lx.toFixed(1) + '" y="' + (padT - 7) + '" text-anchor="' + anchor2 + '">' + esc(label) + '</text>';
    }
    h += '</svg>';
    host.innerHTML = h;
  }

  function recalcRentBuy(emit) {
    var c = readRentBuy();
    var r = computeRentBuy(c);
    saveRentBuy(c);
    toggleRentModeFields(c.rentMode);

    $('rb-loan-line').textContent = tpl('rbLoanLine', { loan: fmtMoney(r.loan0), pay: fmtMoney(r.M), n: c.loanYears * 12 });

    $('rb-buy-nw').textContent = fmtMoney(r.buyNW);
    $('rb-rent-nw').textContent = fmtMoney(r.rentNW);
    $('rb-buy-nw-label').textContent = tpl('rbNwLabelFmt', { n: r.years });
    $('rb-rent-nw-label').textContent = tpl('rbNwLabelFmt', { n: r.years });
    $('rb-buy-bar').style.width = r.barBuy.toFixed(1) + '%';
    $('rb-rent-bar').style.width = r.barRent.toFixed(1) + '%';
    $('rb-buy-best').hidden = r.winner !== 'buy';
    $('rb-rent-best').hidden = r.winner !== 'rent';
    $('rb-res-buy').classList.toggle('is-best', r.winner === 'buy');
    $('rb-res-rent').classList.toggle('is-best', r.winner === 'rent');

    $('rb-buy-monthly').textContent = fmtMoney(r.nowBuy);
    $('rb-buy-loan').textContent = fmtMoney(r.snap.loan);
    $('rb-buy-pay').textContent = fmtMoney(r.M);
    $('rb-buy-home').textContent = fmtMoney(r.snap.homeVal);
    $('rb-buy-cost').textContent = fmtMoney(r.snap.buyCost);
    $('rb-buy-acq').textContent = fmtMoney(r.acqTax);

    $('rb-rent-monthly').textContent = fmtMoney(r.nowRent);
    $('rb-rent-dep').textContent = fmtMoney(r.dep);
    $('rb-rent-end').textContent = r.mode === 'wolse' ? fmtMoney(r.snap.rentNow) : '—';
    $('rb-rent-invest').textContent = fmtMoney(r.snap.invest);
    $('rb-rent-cost').textContent = fmtMoney(r.snap.rentCost);
    $('rb-rent-deploan').textContent = fmtMoney(r.depLoan);

    var be = beText(r, r.years);
    var vText, vAmber = false;
    if (r.winner === 'buy') { vText = tpl('rbVerdictBuy', { n: r.years, amt: fmtMoney(r.diffN) }); }
    else if (r.winner === 'rent') { vText = tpl('rbVerdictRent', { n: r.years, amt: fmtMoney(-r.diffN) }); vAmber = true; }
    else { vText = tpl('rbVerdictTie', { n: r.years }); }
    setVerdictText('rb-verdict', vText, 'rb-verdict-sub', tpl('rbVerdictSub', { be: be }), vAmber);

    $('rb-hl-be').textContent = be;
    $('rb-hl-buy-lbl').textContent = tpl('rbHlBuyNw', { n: r.years });
    $('rb-hl-rent-lbl').textContent = tpl('rbHlRentNw', { n: r.years });
    $('rb-hl-buy-nw').textContent = fmtMoney(r.buyNW);
    $('rb-hl-rent-nw').textContent = fmtMoney(r.rentNW);
    $('rb-hl-diff').textContent = fmtSignedMoney(r.diffN);
    $('rb-hl-diff-sub').textContent = tpl('rbDiffSub', { buy: fmtMoney(r.buyNW), rent: fmtMoney(r.rentNW), be: be });

    renderRentBuyChart(r);
    if (emit) { track('rentbuy_calculate', { winner: r.winner }); }
  }

  function recalcMoving(emit) {
    var m = readMoving();
    var r = computeMoving(m);
    saveMoving(m);

    $('mv-balance').textContent = fmtMoney(r.balance);
    $('mv-fee').textContent = fmtMoney(r.fee);

    qsa('#mv-list .move-row, #mv-custom-list .move-row').forEach(function (row) {
      var chk = row.querySelector('.move-check');
      row.classList.toggle('is-checked', !!(chk && chk.checked));
    });

    if (r.remaining >= 0) {
      setVerdictText('mv-verdict', tpl('mvVerdictOk', { amt: fmtMoney(r.remaining) }), 'mv-verdict-sub',
        tpl('mvVerdictSub', { total: fmtMoney(r.total), budget: fmtMoney(r.budget) }), false);
    } else {
      setVerdictText('mv-verdict', tpl('mvVerdictShort', { amt: fmtMoney(-r.remaining) }), 'mv-verdict-sub',
        tpl('mvVerdictSub', { total: fmtMoney(r.total), budget: fmtMoney(r.budget) }), true);
    }

    $('mv-out-total').textContent = fmtMoney(r.total);
    $('mv-out-status').textContent = tpl('mvStatus', { expense: fmtMoney(r.expense) });
    $('mv-out-expense').textContent = fmtMoney(r.expense);
    $('mv-out-deposit').textContent = fmtMoney(r.deposit);
    $('mv-out-budget').textContent = fmtMoney(r.budget);
    $('mv-out-remaining').textContent = (r.remaining < 0 ? '−' : '') + fmtMoney(Math.abs(r.remaining));
    $('mv-out-rem-sub').textContent = r.remaining >= 0 ? t('mvRemOk') : t('mvRemShort');
    $('mv-out-done').textContent = r.doneCount + ' / ' + r.checkTotal;

    $('mv-hl-fee').textContent = fmtMoney(r.fee);
    $('mv-hl-moveclean').textContent = fmtMoney(r.bundle.moveClean);
    $('mv-hl-reno').textContent = fmtMoney(r.bundle.reno);
    $('mv-hl-furnish').textContent = fmtMoney(r.bundle.furnish);
    $('mv-hl-other').textContent = fmtMoney(r.bundle.other);

    if (emit) { track('moving_calculate', { over_budget: r.remaining < 0 }); }
  }

  function recalcAll(emit) {
    recalcJeonse(false);
    recalcRentBuy(false);
    recalcMoving(false);
    if (emit) { /* initial pass, no events */ }
  }

  function refreshReport() {
    var jeonse = readJeonse(), rentbuy = readRentBuy(), moving = readMoving();
    $('rp-summary-text').textContent = buildCombinedSummary(jeonse, rentbuy, moving);
    $('rp-date').textContent = metaLine();
    renderScenarioList();
    updatePrint();
  }

  /* =====================================================================
   * 8. Scenarios (localStorage only, max 8)
   * ===================================================================== */

  function withSettings(s, fn) {
    var o = { cur: state.cur, fx: state.fx };
    if (s && (s.cur === 'krw' || s.cur === 'usd')) { state.cur = s.cur; }
    if (s && isFinite(s.fx) && s.fx > 0) { state.fx = s.fx; }
    try { return fn(); } finally { state.cur = o.cur; state.fx = o.fx; }
  }

  function sampleScenarios() {
    var base = { cur: state.cur, fx: state.fx };
    var now = new Date().toISOString();
    var r = REF[state.cur];
    var out = [];
    out.push({
      id: 'sc-sample-1', nameKey: 'rpExample1Name', name: t('rpExample1Name'), savedAt: now, settings: base, sample: true,
      jeonse: defaultJeonse(),
      rentbuy: defaultRentBuy({ rentMode: 'jeonse' }),
      moving: defaultMoving()
    });
    out.push({
      id: 'sc-sample-2', nameKey: 'rpExample2Name', name: t('rpExample2Name'), savedAt: now, settings: base, sample: true,
      jeonse: defaultJeonse(),
      rentbuy: defaultRentBuy({ rentMode: 'wolse', rbDeposit: r.rbDeposit, rbRent: r.rbRent }),
      moving: defaultMoving()
    });
    return out;
  }

  function restoreScenarios() {
    var raw = null;
    try { raw = localStorage.getItem(STORE_SCENARIOS); } catch (e) { raw = null; }
    if (raw === null) {
      state.scenarios = sampleScenarios();
      saveScenarios();
      return;
    }
    var arr = null;
    try { arr = JSON.parse(raw); } catch (e2) { arr = null; }
    if (!Array.isArray(arr)) { arr = []; }
    state.scenarios = [];
    for (var i = 0; i < arr.length && state.scenarios.length < MAX_SCENARIOS; i++) {
      var it = arr[i];
      if (!it || typeof it !== 'object' || !it.jeonse || !it.rentbuy || !it.moving) { continue; }
      var set = it.settings && typeof it.settings === 'object' ? it.settings : {};
      var sc = {
        id: String(it.id || ('sc-' + i)),
        nameKey: (it.nameKey === 'rpExample1Name' || it.nameKey === 'rpExample2Name') ? it.nameKey : null,
        name: String(it.name || tpl('rpNameDefault', { n: state.scenarios.length + 1 })),
        savedAt: it.savedAt || new Date().toISOString(),
        settings: { cur: set.cur === 'usd' ? 'usd' : 'krw', fx: isFinite(set.fx) && set.fx > 0 ? set.fx : 1450 },
        jeonse: it.jeonse, rentbuy: it.rentbuy, moving: it.moving
      };
      (function (s) {
        withSettings(s.settings, function () {
          s.jeonse = normalizeJeonse(s.jeonse);
          s.rentbuy = normalizeRentBuy(s.rentbuy);
          s.moving = normalizeMoving(s.moving);
        });
      })(sc);
      state.scenarios.push(sc);
    }
    saveScenarios();
  }

  function findScenario(id) {
    for (var i = 0; i < state.scenarios.length; i++) { if (state.scenarios[i].id === id) { return state.scenarios[i]; } }
    return null;
  }

  function renderScenarioList() {
    var list = $('rp-list');
    if (!list) { return; }
    $('rp-count').textContent = String(state.scenarios.length);
    if (!state.scenarios.length) {
      list.innerHTML = '';
      $('rp-empty').hidden = false;
      return;
    }
    $('rp-empty').hidden = true;
    var html = '';
    for (var i = 0; i < state.scenarios.length; i++) {
      var sc = state.scenarios[i];
      var facts = withSettings(sc.settings, function () {
        var jr = computeJeonse(sc.jeonse);
        var br = computeRentBuy(sc.rentbuy);
        var mr = computeMoving(sc.moving);
        var jLine;
        if (jr.winner === 'tie') { jLine = t('rpWordTie'); }
        else {
          jLine = tpl('rpListJeonseV', { winner: jr.winner === 'jeonse' ? t('rpWordJeonse') : t('rpWordWolse'), amt: fmtMoney(jr.gapMonthly) });
        }
        return {
          jeonse: jLine,
          rentbuy: tpl('rpListRentBuyV', { buy: fmtMoney(br.buyNW), rent: fmtMoney(br.rentNW), be: beText(br, br.years) }),
          moving: tpl('rpListMovingV', {
            total: fmtMoney(mr.total), pos: mr.remaining >= 0 ? t('rpPosLeft') : t('rpPosShort'), amt: fmtMoney(Math.abs(mr.remaining))
          })
        };
      });
      var curLabel = String(sc.settings.cur || 'krw').toUpperCase();
      html += '<div class="sc-item" data-sc-id="' + esc(sc.id) + '">'
        + '<div class="sc-item-head"><div class="sc-item-title-wrap">'
        + '<p class="sc-item-title">' + esc(sc.nameKey ? t(sc.nameKey) : sc.name) + '</p>'
        + '<p class="sc-item-when">' + esc(tpl('rpSavedMeta', { date: fmtSavedAt(sc.savedAt), cur: curLabel })) + '</p>'
        + '</div></div>'
        + '<ul class="sc-lines">'
        + '<li><span class="sc-k">' + esc(t('rpListJeonseK')) + '</span><span class="sc-v">' + esc(facts.jeonse) + '</span></li>'
        + '<li><span class="sc-k">' + esc(t('rpListRentBuyK')) + '</span><span class="sc-v">' + esc(facts.rentbuy) + '</span></li>'
        + '<li><span class="sc-k">' + esc(t('rpListMovingK')) + '</span><span class="sc-v">' + esc(facts.moving) + '</span></li>'
        + '</ul>'
        + '<div class="sc-item-actions">'
        + '<button class="btn btn-primary" type="button" data-sc-act="load" data-id="' + esc(sc.id) + '">' + esc(t('rpLoad')) + '</button>'
        + '<button class="btn" type="button" data-sc-act="copy" data-id="' + esc(sc.id) + '">' + esc(t('rpCopyOne')) + '</button>'
        + '<button class="btn btn-danger-ghost" type="button" data-sc-act="delete" data-id="' + esc(sc.id) + '">' + esc(t('rpDelete')) + '</button>'
        + '</div></div>';
    }
    list.innerHTML = html;
  }

  function trimScenarios() {
    var capped = false;
    while (state.scenarios.length > MAX_SCENARIOS) {
      state.scenarios.pop();
      capped = true;
    }
    return capped;
  }

  function saveCurrentScenario() {
    var nameInput = $('rp-name');
    var name = String(nameInput.value || '').trim();
    if (!name) { name = tpl('rpNameDefault', { n: state.scenarios.length + 1 }); }
    var sc = {
      id: 'sc-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      nameKey: null,
      name: name.slice(0, 60),
      savedAt: new Date().toISOString(),
      settings: { cur: state.cur, fx: state.fx },
      jeonse: readJeonse(),
      rentbuy: readRentBuy(),
      moving: readMoving()
    };
    state.scenarios.unshift(sc);
    var capped = trimScenarios();
    saveScenarios();
    nameInput.value = '';
    renderScenarioList();
    showToast(capped ? t('rpCappedToast') : t('rpSavedToast'));
    track('scenario_save', { count: state.scenarios.length });
  }

  function loadScenario(sc) {
    if (!sc) { return; }
    var st = sc.settings || {};
    state.cur = st.cur === 'usd' ? 'usd' : 'krw';
    state.fx = isFinite(st.fx) && st.fx > 0 ? st.fx : state.fx;
    syncSettingInputs();
    updateMoneyTags();
    writeJeonse(normalizeJeonse(sc.jeonse));
    writeRentBuy(normalizeRentBuy(sc.rentbuy));
    writeMoving(normalizeMoving(sc.moving));
    saveSettings();
    recalcAll(false);
    refreshReport();
    showToast(t('rpLoadToast'));
    track('scenario_load', {});
  }

  function addSampleScenarios() {
    var samples = sampleScenarios();
    var added = 0;
    for (var i = 0; i < samples.length; i++) {
      var exists = state.scenarios.some(function (x) { return (x.nameKey && x.nameKey === samples[i].nameKey) || x.name === samples[i].name; });
      if (!exists) {
        samples[i].id = 'sc-sample-' + Date.now() + '-' + i;
        state.scenarios.push(samples[i]);
        added++;
      }
    }
    trimScenarios();
    saveScenarios();
    renderScenarioList();
    showToast(t('rpExampleToast'));
    track('example_click', { area: 'report' });
  }

  /* =====================================================================
   * 9. Settings (currency, exchange rate, defaults)
   * ===================================================================== */

  function syncSettingInputs() {
    var ck = $('cur-krw'), cu = $('cur-usd');
    if (ck && cu) { ck.checked = state.cur === 'krw'; cu.checked = state.cur === 'usd'; }
    var fx = $('fx-rate');
    if (fx && document.activeElement !== fx) { fx.value = String(state.fx); }
  }

  function updateMoneyTags() {
    var sym = curSymbol();
    qsa('.cur-tag').forEach(function (el) { el.textContent = sym; });
  }

  function convMoneyVal(v, factor, targetCur) {
    if (!isFinite(v)) { return 0; }
    var x = v * factor;
    if (targetCur === 'krw') { return Math.round(x / 1000) * 1000; }
    return Math.round(x);
  }
  function convertJeonseMoney(c, factor, targetCur) {
    ['jeonse', 'loan', 'deposit', 'rent'].forEach(function (k) { c[k] = convMoneyVal(c[k], factor, targetCur); });
    if (c.loan > c.jeonse) { c.loan = c.jeonse; }
    return c;
  }
  function convertRentBuyMoney(c, factor, targetCur) {
    ['price', 'equity', 'maint', 'jeonse', 'deposit', 'rent'].forEach(function (k) { c[k] = convMoneyVal(c[k], factor, targetCur); });
    return c;
  }
  function convertMovingMoney(m, factor, targetCur) {
    ['deposit', 'contract', 'deal', 'budget'].forEach(function (k) { m[k] = convMoneyVal(m[k], factor, targetCur); });
    MOVE_FIXED.forEach(function (k) { m.items[k] = convMoneyVal(m.items[k], factor, targetCur); });
    (m.custom || []).forEach(function (c) { c.amount = convMoneyVal(c.amount, factor, targetCur); });
    return m;
  }
  function convertDomMoney(factor, targetCur) {
    MONEY_IDS.forEach(function (id) {
      var el = $(id);
      if (!el) { return; }
      var v = parseFloat(el.value);
      if (isFinite(v)) { el.value = String(convMoneyVal(v, factor, targetCur)); }
    });
    qsa('#mv-custom-list .move-amount').forEach(function (el) {
      var v = parseFloat(el.value);
      if (isFinite(v)) { el.value = String(convMoneyVal(v, factor, targetCur)); }
    });
  }

  function handleCurrencyChange(newCur) {
    if (newCur !== 'krw' && newCur !== 'usd') { return; }
    if (newCur === state.cur) { return; }
    var factor = newCur === 'usd' ? (1 / state.fx) : state.fx;
    convertDomMoney(factor, newCur);
    state.cur = newCur;
    updateMoneyTags();
    saveSettings();
    recalcAll(false);
    refreshReport();
    track('currency_switch', { currency: newCur });
  }

  function handleFxChange() {
    var v = parseFloat($('fx-rate').value);
    if (isFinite(v) && v > 0) {
      state.fx = v;
      saveSettings();
      refreshReport();
      track('fx_change', { fx: v });
    } else {
      $('fx-rate').value = String(state.fx);
    }
  }

  function resetDefaults() {
    writeJeonse(defaultJeonse());
    writeRentBuy(defaultRentBuy());
    writeMoving(defaultMoving());
    recalcAll(false);
    refreshReport();
    showToast(t('resetToast'));
    track('reset_defaults', { currency: state.cur });
  }

  /* =====================================================================
   * 10. Theme, language, tabs, URL
   * ===================================================================== */

  function updateThemeLabel() {
    var label = $('theme-label');
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (label) { label.textContent = isDark ? t('themeLight') : t('themeDark'); }
    var btn = $('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-label', isDark
        ? (state.lang === 'ko' ? '라이트 테마로 전환' : 'Switch to light theme')
        : (state.lang === 'ko' ? '다크 테마로 전환' : 'Switch to dark theme'));
    }
  }

  function applyLang(lang) {
    state.lang = (lang === 'ko') ? 'ko' : 'en';
    document.documentElement.lang = state.lang;
    var els = qsa('[data-i18n]');
    for (var i = 0; i < els.length; i++) {
      var key = els[i].getAttribute('data-i18n');
      if (!key) { continue; }
      var val = (I18N[state.lang] && I18N[state.lang][key] !== undefined) ? I18N[state.lang][key] : I18N.en[key];
      if (val !== undefined) { els[i].textContent = val; }
    }
    var phEls = qsa('[data-i18n-ph]');
    for (var p = 0; p < phEls.length; p++) {
      var pk = phEls[p].getAttribute('data-i18n-ph');
      if (!pk) { continue; }
      var pv = (I18N[state.lang] && I18N[state.lang][pk] !== undefined) ? I18N[state.lang][pk] : I18N.en[pk];
      if (pv !== undefined) { phEls[p].setAttribute('placeholder', pv); }
    }
    document.title = META_TEXT[state.lang].title;
    var md = qs('meta[name="description"]');
    if (md) { md.setAttribute('content', META_TEXT[state.lang].desc); }
    var ogt = qs('meta[property="og:title"]');
    if (ogt) { ogt.setAttribute('content', META_TEXT[state.lang].title); }
    var ogd = qs('meta[property="og:description"]');
    if (ogd) { ogd.setAttribute('content', META_TEXT[state.lang].desc); }
    var langLabel = $('lang-label');
    if (langLabel) { langLabel.textContent = state.lang === 'ko' ? 'EN' : '한국어'; }
    var langBtn = $('lang-toggle');
    if (langBtn) {
      langBtn.setAttribute('aria-label', state.lang === 'ko' ? 'Switch to English' : '한국어로 전환');
      langBtn.setAttribute('title', state.lang === 'ko' ? 'English' : '한국어');
    }
    updateThemeLabel();
    updateMoneyTags();
    /* re-render custom moving rows so their placeholder/labels follow the language */
    var mvNow = readMoving();
    renderCustomRows(mvNow.custom);
    recalcAll(false);
    refreshReport();
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    if (state.theme === 'dark') { document.documentElement.setAttribute('data-theme', 'dark'); }
    else { document.documentElement.removeAttribute('data-theme'); }
    updateThemeLabel();
  }

  function tabFromLocation() {
    var h = (location.hash || '').replace(/^#/, '').toLowerCase();
    if (TAB_IDS.indexOf(h) !== -1) { return h; }
    try {
      var p = new URLSearchParams(location.search).get('tab');
      if (p && TAB_IDS.indexOf(p.toLowerCase()) !== -1) { return p.toLowerCase(); }
    } catch (e) { /* ignore */ }
    return null;
  }

  function activateTab(tab, opts) {
    if (TAB_IDS.indexOf(tab) === -1) { tab = 'jeonse'; }
    state.tab = tab;
    var btns = qsa('.tab-btn');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-tab') === tab;
      btns[i].classList.toggle('active', on);
      btns[i].setAttribute('aria-selected', on ? 'true' : 'false');
      btns[i].tabIndex = on ? 0 : -1;
      if (on) { btns[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    }
    var panels = qsa('.tab-panel');
    for (var j = 0; j < panels.length; j++) {
      var isOn = panels[j].getAttribute('data-panel') === tab;
      panels[j].hidden = !isOn;
      panels[j].classList.toggle('active', isOn);
    }
    var o = opts || {};
    if (!o.silent) {
      try { history.replaceState(null, '', '#' + tab); } catch (e) { location.hash = tab; }
    }
    if (!o.noTrack && state.initialized) { track('tab_switch', { tab: tab }); }
  }

  function applyUrlInputs(sp) {
    if (!sp) { return; }
    function q(k) { return sp.get(k); }
    function np(k) { var v = parseFloat(sp.get(k)); return isFinite(v) ? v : null; }

    var jn = readJeonse();
    if (np('j') !== null) { jn.jeonse = Math.max(0, np('j')); }
    if (np('jl') !== null) { jn.loan = Math.max(0, np('jl')); }
    if (np('jlr') !== null) { jn.loanRate = Math.max(0, np('jlr')); }
    if (np('jo') !== null) { jn.oppRate = Math.max(0, np('jo')); }
    if (np('jd') !== null) { jn.deposit = Math.max(0, np('jd')); }
    if (np('jw') !== null) { jn.rent = Math.max(0, np('jw')); }
    if (np('br') !== null) { jn.baseRate = Math.max(0, np('br')); }
    writeJeonse(jn);

    var rb = readRentBuy();
    if (np('hp') !== null) { rb.price = Math.max(0, np('hp')); }
    if (np('he') !== null) { rb.equity = Math.max(0, np('he')); }
    if (np('hr') !== null) { rb.rate = Math.max(0, np('hr')); }
    if (np('hl') !== null) { rb.loanYears = clamp(Math.round(np('hl')), 1, 50); }
    if (np('ha') !== null) { rb.acqRate = Math.max(0, np('ha')); }
    if (np('ht') !== null) { rb.taxRate = Math.max(0, np('ht')); }
    if (np('hm') !== null) { rb.maint = Math.max(0, np('hm')); }
    if (np('hg') !== null) { rb.appr = Math.max(0, np('hg')); }
    if (q('hrm') === 'jeonse' || q('hrm') === 'wolse') { rb.rentMode = q('hrm'); }
    if (np('hj') !== null) { rb.jeonse = Math.max(0, np('hj')); }
    if (np('hd') !== null) { rb.deposit = Math.max(0, np('hd')); }
    if (np('hw') !== null) { rb.rent = Math.max(0, np('hw')); }
    if (np('hdl') !== null) { rb.depLoanRate = Math.max(0, np('hdl')); }
    if (np('hi') !== null) { rb.invReturn = Math.max(0, np('hi')); }
    if (np('hgr') !== null) { rb.rentGrowth = Math.max(0, np('hgr')); }
    if (np('hy') !== null) { rb.years = clamp(Math.round(np('hy')), 1, MAX_YEARS); }
    writeRentBuy(rb);

    var mv = readMoving();
    if (np('md') !== null) { mv.deposit = Math.max(0, np('md')); }
    if (np('mc') !== null) { mv.contract = Math.max(0, np('mc')); }
    if (np('mda') !== null) { mv.deal = Math.max(0, np('mda')); }
    if (np('mfr') !== null) { mv.feeRate = Math.max(0, np('mfr')); }
    if (np('mb') !== null) { mv.budget = Math.max(0, np('mb')); }
    writeMoving(mv);
  }

  function buildShareUrl() {
    var jn = readJeonse(), rb = readRentBuy(), mv = readMoving();
    var p = new URLSearchParams();
    p.set('lang', state.lang);
    p.set('cur', state.cur);
    p.set('fx', String(state.fx));
    p.set('j', String(jn.jeonse)); p.set('jl', String(jn.loan)); p.set('jlr', String(jn.loanRate));
    p.set('jo', String(jn.oppRate)); p.set('jd', String(jn.deposit)); p.set('jw', String(jn.rent)); p.set('br', String(jn.baseRate));
    p.set('hp', String(rb.price)); p.set('he', String(rb.equity)); p.set('hr', String(rb.rate));
    p.set('hl', String(rb.loanYears)); p.set('ha', String(rb.acqRate)); p.set('ht', String(rb.taxRate));
    p.set('hm', String(rb.maint)); p.set('hg', String(rb.appr)); p.set('hrm', rb.rentMode);
    p.set('hj', String(rb.jeonse)); p.set('hd', String(rb.deposit)); p.set('hw', String(rb.rent));
    p.set('hdl', String(rb.depLoanRate)); p.set('hi', String(rb.invReturn)); p.set('hgr', String(rb.rentGrowth));
    p.set('hy', String(rb.years));
    p.set('md', String(mv.deposit)); p.set('mc', String(mv.contract)); p.set('mda', String(mv.deal));
    p.set('mfr', String(mv.feeRate)); p.set('mb', String(mv.budget));
    return PAGE_URL + '?' + p.toString() + '#' + state.tab;
  }

  /* =====================================================================
   * 11. Events & init
   * ===================================================================== */

  function bindNumberInputs(ids, recalc, debKey, trackName, area) {
    ids.forEach(function (id) {
      var el = $(id);
      if (!el) { return; }
      el.addEventListener('input', function () {
        recalc(false);
        debounce(debKey, function () {
          recalc(true);
          if (trackName) { track(trackName, { area: area }); }
        }, 900);
      });
      el.addEventListener('change', function () { recalc(false); });
    });
  }

  function bindEvents() {
    qsa('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { activateTab(btn.getAttribute('data-tab')); });
      btn.addEventListener('keydown', function (e) {
        var idx = TAB_IDS.indexOf(btn.getAttribute('data-tab'));
        if (e.key === 'ArrowRight') { activateTab(TAB_IDS[(idx + 1) % TAB_IDS.length]); }
        else if (e.key === 'ArrowLeft') { activateTab(TAB_IDS[(idx - 1 + TAB_IDS.length) % TAB_IDS.length]); }
      });
    });
    window.addEventListener('hashchange', function () {
      var tb = tabFromLocation();
      if (tb && tb !== state.tab) { activateTab(tb, { silent: true }); }
    });
    $('lang-toggle').addEventListener('click', function () {
      var next = state.lang === 'ko' ? 'en' : 'ko';
      try { localStorage.setItem(STORE_LANG, next); } catch (e) { /* ignore */ }
      applyLang(next);
      track('lang_switch', { lang: next });
    });
    $('theme-toggle').addEventListener('click', function () {
      var next = state.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(STORE_THEME, next); } catch (e) { /* ignore */ }
      applyTheme(next);
      track('theme_switch', { theme: next });
    });
    qsa('input[name="cur"]').forEach(function (r) {
      r.addEventListener('change', function () { handleCurrencyChange(r.value); });
    });
    $('fx-rate').addEventListener('change', handleFxChange);
    $('reset-defaults').addEventListener('click', resetDefaults);

    /* ---- Jeonse ---- */
    bindNumberInputs(['jn-jeonse', 'jn-loan', 'jn-loan-rate', 'jn-opp-rate', 'jn-deposit', 'jn-rent', 'jn-base-rate'], recalcJeonse, 'jnTrack', 'jeonse_calculate', 'jeonse');
    $('jn-example').addEventListener('click', function () {
      writeJeonse(defaultJeonse());
      recalcJeonse(false); refreshReport();
      showToast(t('exampleLoaded'));
      track('example_click', { area: 'jeonse' });
    });
    $('jn-copy').addEventListener('click', function () {
      var c = readJeonse();
      copyText(buildJeonseSummary(c, computeJeonse(c)), t('copiedMsg'));
      track('copy_summary', { area: 'jeonse' });
    });
    $('jn-to-rentbuy').addEventListener('click', function () { activateTab('rentbuy'); });

    /* ---- Rent vs buy ---- */
    bindNumberInputs(['rb-price', 'rb-equity', 'rb-rate', 'rb-loan-years', 'rb-acq-rate', 'rb-tax-rate', 'rb-maint', 'rb-appr',
      'rb-jeonse', 'rb-deposit', 'rb-rent', 'rb-dep-loan-rate', 'rb-rent-growth', 'rb-inv-return', 'rb-years'],
      recalcRentBuy, 'rbTrack', 'rentbuy_calculate', 'rentbuy');
    qsa('input[name="rb-rentmode"]').forEach(function (r) {
      r.addEventListener('change', function () {
        toggleRentModeFields(r.value);
        recalcRentBuy(true);
        refreshReport();
      });
    });
    $('rb-example').addEventListener('click', function () {
      writeRentBuy(defaultRentBuy());
      recalcRentBuy(false); refreshReport();
      showToast(t('exampleLoaded'));
      track('example_click', { area: 'rentbuy' });
    });
    $('rb-copy').addEventListener('click', function () {
      var c = readRentBuy();
      copyText(buildRentBuySummary(c, computeRentBuy(c)), t('copiedMsg'));
      track('copy_summary', { area: 'rentbuy' });
    });

    /* ---- Moving ---- */
    bindNumberInputs(['mv-deposit', 'mv-contract', 'mv-deal', 'mv-fee-rate', 'mv-budget',
      'mv-moving', 'mv-cleaning', 'mv-reno', 'mv-appliances', 'mv-furniture', 'mv-internet', 'mv-other'],
      recalcMoving, 'mvTrack', 'moving_calculate', 'moving');
    qsa('#mv-list .move-check').forEach(function (chk) {
      chk.addEventListener('change', function () { recalcMoving(true); refreshReport(); });
    });
    $('mv-add-custom').addEventListener('click', function () {
      var m = readMoving();
      m.custom.push({ name: '', amount: 0, checked: false });
      renderCustomRows(m.custom);
      var rows = qsa('#mv-custom-list .move-custom-name');
      if (rows.length) { rows[rows.length - 1].focus(); }
      recalcMoving(false);
      track('custom_item_add', { area: 'moving' });
    });
    var customHost = $('mv-custom-list');
    customHost.addEventListener('input', function (e) {
      var tgt = e.target;
      if (tgt && (tgt.classList.contains('move-amount') || tgt.classList.contains('move-custom-name'))) {
        recalcMoving(false);
        debounce('mvCustomTrack', function () { track('moving_calculate', { area: 'moving' }); }, 900);
      }
    });
    customHost.addEventListener('change', function (e) {
      var tgt = e.target;
      if (tgt && tgt.classList.contains('move-check')) { recalcMoving(true); refreshReport(); }
    });
    customHost.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.move-del') : null;
      if (!btn) { return; }
      var row = btn.closest('.move-row');
      if (row) { row.parentNode.removeChild(row); recalcMoving(true); refreshReport(); }
    });
    $('mv-example').addEventListener('click', function () {
      writeMoving(defaultMoving());
      recalcMoving(false); refreshReport();
      showToast(t('exampleLoaded'));
      track('example_click', { area: 'moving' });
    });
    $('mv-copy').addEventListener('click', function () {
      var c = readMoving();
      copyText(buildMovingSummary(c, computeMoving(c)), t('copiedMsg'));
      track('copy_summary', { area: 'moving' });
    });

    /* ---- Report ---- */
    $('rp-name').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); saveCurrentScenario(); }
    });
    $('rp-save').addEventListener('click', saveCurrentScenario);
    $('rp-example').addEventListener('click', addSampleScenarios);
    $('rp-copy').addEventListener('click', function () {
      copyText(buildCombinedSummary(readJeonse(), readRentBuy(), readMoving()), t('copiedMsg'));
      track('copy_summary', { area: 'report' });
    });
    $('rp-link').addEventListener('click', function () {
      copyText(buildShareUrl(), t('rpShareLinkToast'));
      track('copy_share_link', { tab: state.tab });
    });
    $('rp-print').addEventListener('click', function () {
      updatePrint();
      window.print();
      track('print_summary', { area: 'report' });
    });
    $('rp-list').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-sc-act]') : null;
      if (!btn) { return; }
      var id = btn.getAttribute('data-id');
      var act = btn.getAttribute('data-sc-act');
      var sc = findScenario(id);
      if (!sc) { return; }
      if (act === 'load') {
        loadScenario(sc);
      } else if (act === 'delete') {
        state.scenarios = state.scenarios.filter(function (x) { return x.id !== id; });
        saveScenarios();
        renderScenarioList();
        showToast(t('rpDeleteToast'));
        track('scenario_delete', {});
      } else if (act === 'copy') {
        var txt = withSettings(sc.settings, function () {
          return buildCombinedSummary(sc.jeonse, sc.rentbuy, sc.moving);
        });
        copyText(txt, t('copiedMsg'));
        track('copy_summary', { area: 'scenario' });
      }
    });

    /* outbound links: GA4 events */
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[data-gumroad], a[data-affiliate]') : null;
      if (!a) { return; }
      var g = a.getAttribute('data-gumroad');
      if (g) { track('gumroad_click', { product: g }); }
      var aff = a.getAttribute('data-affiliate');
      if (aff) {
        track('affiliate_click', { item: aff, network: 'aliexpress', affiliate_tracking_id: AFFILIATE_TRACKING_ID });
      }
    });

    window.addEventListener('beforeprint', updatePrint);
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* ignore */ });
      });
    }
  }

  function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; }
  }

  function init() {
    /* language: ?lang= > localStorage > default en */
    var sp = null;
    try { sp = new URLSearchParams(location.search); } catch (e0) { sp = null; }
    var lang = sp ? sp.get('lang') : null;
    if (lang !== 'ko' && lang !== 'en') {
      try { lang = localStorage.getItem(STORE_LANG); } catch (e2) { lang = null; }
    }
    if (lang !== 'ko' && lang !== 'en') { lang = DEFAULT_LANG; }
    state.lang = lang;

    /* theme */
    var theme = null;
    try { theme = localStorage.getItem(STORE_THEME); } catch (e3) { theme = null; }
    applyTheme(theme === 'dark' ? 'dark' : 'light');

    /* settings: stored > language-based defaults */
    var st = readStore(STORE_SETTINGS);
    var baseCur, baseFx;
    if (st && (st.cur === 'krw' || st.cur === 'usd')) {
      baseCur = st.cur;
      baseFx = isFinite(st.fx) && st.fx > 0 ? st.fx : 1450;
    } else {
      baseCur = lang === 'ko' ? 'krw' : 'usd';
      baseFx = 1450;
    }
    var urlCur = sp ? sp.get('cur') : null;
    var urlFx = sp ? parseFloat(sp.get('fx')) : NaN;
    var finalCur = (urlCur === 'krw' || urlCur === 'usd') ? urlCur : baseCur;
    var finalFx = (isFinite(urlFx) && urlFx > 0) ? urlFx : baseFx;

    state.cur = baseCur; state.fx = baseFx;
    var sJn = readStore(STORE_JEONSE), sRb = readStore(STORE_RENTBUY), sMv = readStore(STORE_MOVING);
    var jnObj = sJn ? normalizeJeonse(sJn) : defaultJeonse();
    var rbObj = sRb ? normalizeRentBuy(sRb) : defaultRentBuy();
    var mvObj = sMv ? normalizeMoving(sMv) : defaultMoving();

    if (finalCur !== baseCur) {
      var factor = finalCur === 'usd' ? (1 / finalFx) : finalFx;
      convertJeonseMoney(jnObj, factor, finalCur);
      convertRentBuyMoney(rbObj, factor, finalCur);
      convertMovingMoney(mvObj, factor, finalCur);
    }

    state.cur = finalCur; state.fx = finalFx;
    syncSettingInputs();
    updateMoneyTags();
    writeJeonse(jnObj);
    writeRentBuy(rbObj);
    writeMoving(mvObj);

    /* URL overrides for inputs */
    applyUrlInputs(sp);

    /* scenarios */
    restoreScenarios();

    bindEvents();
    state.initialized = true;
    saveSettings();
    applyLang(state.lang);

    var y = $('year'); if (y) { y.textContent = String(new Date().getFullYear()); }

    var initialTab = tabFromLocation() || 'jeonse';
    activateTab(initialTab, { silent: true, noTrack: true });

    registerServiceWorker();
  }

  /* Debug / verification hook (pure calculation helpers) */
  window.RVB = {
    computeJeonse: computeJeonse,
    computeRentBuy: computeRentBuy,
    computeMoving: computeMoving,
    annuity: annuity,
    readJeonse: readJeonse,
    readRentBuy: readRentBuy,
    readMoving: readMoving,
    state: state,
    constants: { STATUTORY_EXTRA: STATUTORY_EXTRA, STATUTORY_OTHER_CAP: STATUTORY_OTHER_CAP, MAX_YEARS: MAX_YEARS, MAX_SCENARIOS: MAX_SCENARIOS }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
