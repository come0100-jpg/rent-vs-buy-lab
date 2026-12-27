#!/usr/bin/env python3
"""Independent Python cross-check of the Rent vs. Buy & Housing Cost Lab math.

The formulas below are written separately from app.js (plain Python, no JS) and
checked against hand-computed expectations. Run:  python3 verify_calculations.py
Writes evidence/verification-results.json.
"""
import json
import math
import os

STATUTORY_EXTRA = 2.0
STATUTORY_OTHER_CAP = 10.0
MAX_YEARS = 30
MOVE_FIXED = ["moving", "cleaning", "reno", "appliances", "furniture", "internet", "other"]

RESULTS = []
FAILS = []


def check(name, cond, detail=""):
    RESULTS.append({"name": name, "pass": bool(cond), "detail": detail})
    if not cond:
        FAILS.append((name, detail))


def close(a, b, tol=1e-6):
    if a is None or b is None:
        return a is b
    return abs(a - b) <= tol * max(1.0, abs(a), abs(b))


def check_close(name, got, expected, tol=1e-6):
    ok = close(got, expected, tol)
    check(name, ok, "got=%r expected=%r" % (got, expected))
    return ok


# ---------------------------------------------------------------------------
# 1. Jeonse vs monthly rent
# ---------------------------------------------------------------------------
def compute_jeonse(c):
    jeonse = max(0.0, c["jeonse"])
    loan = min(max(0.0, c["loan"]), jeonse)
    equity = jeonse - loan
    lr = max(0.0, c["loanRate"]) / 100.0
    orr = max(0.0, c["oppRate"]) / 100.0
    loan_interest_m = loan * lr / 12.0
    equity_cost_m = equity * orr / 12.0
    jeonse_annual = equity * orr + loan * lr
    jeonse_m = jeonse_annual / 12.0
    deposit = max(0.0, c["deposit"])
    dep_cost_m = deposit * orr / 12.0
    rent = max(0.0, c["rent"])
    wolse_m = dep_cost_m + rent
    diff = jeonse_m - wolse_m            # + -> rent cheaper
    gap = abs(diff)
    winner = "tie" if gap < 0.5 else ("jeonse" if diff < 0 else "wolse")
    cap = min(max(0.0, c["baseRate"]) + STATUTORY_EXTRA, STATUTORY_OTHER_CAP)
    gap_base = jeonse - deposit
    conv = (rent * 12.0) / gap_base * 100.0 if gap_base > 0 else None
    own_rate = jeonse_annual / gap_base * 100.0 if gap_base > 0 else None
    cap_rent = gap_base * cap / 100.0 / 12.0 if gap_base > 0 else 0.0
    over = gap_base > 0 and rent > cap_rent + 0.5
    return {
        "loan": loan, "equity": equity, "loanInterestMonthly": loan_interest_m, "equityCostMonthly": equity_cost_m,
        "jeonseMonthly": jeonse_m, "depCostMonthly": dep_cost_m, "wolseMonthly": wolse_m,
        "gapMonthly": gap, "winner": winner, "gap2yr": gap * 24.0, "jeonse2yr": jeonse_m * 24.0,
        "wolse2yr": wolse_m * 24.0, "cap": cap, "convRate": conv, "ownRate": own_rate,
        "capMonthlyRent": cap_rent, "overCap": over, "gapBase": gap_base,
    }


# ---------------------------------------------------------------------------
# 2. Equal-payment (annuity) mortgage
# ---------------------------------------------------------------------------
def annuity(principal, annual_pct, years):
    n = max(1, int(round(years * 12)))
    p = max(0.0, principal)
    if p <= 0:
        return 0.0
    r = max(0.0, annual_pct) / 100.0 / 12.0
    if r == 0:
        return p / n
    f = (1.0 + r) ** n
    return p * r * f / (f - 1.0)


def amortize_balance(principal, annual_pct, years, months):
    """Simulate the loan for `months` and return (balance, total_interest, total_paid)."""
    n = max(1, int(round(years * 12)))
    r = max(0.0, annual_pct) / 100.0 / 12.0
    M = annuity(principal, annual_pct, years)
    bal = max(0.0, principal)
    interest_sum = 0.0
    paid_sum = 0.0
    for _ in range(min(months, n)):
        if bal <= 0:
            break
        interest = bal * r
        pay = min(M, bal + interest)
        principal_part = pay - interest
        bal = max(0.0, bal - principal_part)
        interest_sum += interest
        paid_sum += pay
    return bal, interest_sum, paid_sum


# ---------------------------------------------------------------------------
# 3. Buy vs rent simulation
# ---------------------------------------------------------------------------
def compute_rentbuy(c):
    price = max(0.0, c["price"])
    equity = max(0.0, c["equity"])
    years = int(min(MAX_YEARS, max(1, round(c["years"]))))
    loan_years = int(min(50, max(1, round(c["loanYears"]))))
    rm = max(0.0, c["rate"]) / 100.0 / 12.0
    loan0 = max(0.0, price - equity)
    extra_buy = max(0.0, equity - price)
    acq_tax = price * max(0.0, c["acqRate"]) / 100.0
    M = annuity(loan0, c["rate"], loan_years)
    g = max(0.0, c["appr"]) / 100.0
    tax_rate = max(0.0, c["taxRate"]) / 100.0
    maint = max(0.0, c["maint"])
    mode = "wolse" if c["rentMode"] == "wolse" else "jeonse"
    dep = max(0.0, c["jeonse"]) if mode == "jeonse" else max(0.0, c["deposit"])
    base_rent = max(0.0, c["rent"]) if mode == "wolse" else 0.0
    dep_loan = max(0.0, dep - equity)
    dep_invest = max(0.0, equity - dep)
    dlr = max(0.0, c["depLoanRate"]) / 100.0 / 12.0
    ri = max(0.0, c["invReturn"]) / 100.0 / 12.0
    rg = max(0.0, c["rentGrowth"]) / 100.0

    loan = loan0
    buyer_invest = extra_buy - acq_tax
    invest = dep_invest
    buy_cost = acq_tax
    rent_cost = 0.0
    now_buy = M + price * tax_rate / 12.0 + maint
    now_rent = base_rent + maint + dep_loan * dlr

    buy_series = [equity - acq_tax]
    rent_series = [equity]
    diffs = [-acq_tax]
    snaps = []
    total_months = MAX_YEARS * 12
    last_neg = 0
    for m in range(1, total_months + 1):
        home_val = price * (1.0 + g) ** (m / 12.0)
        pay = 0.0
        interest = 0.0
        if loan > 0:
            interest = loan * rm
            pay = min(M, loan + interest)
            loan = max(0.0, loan - (pay - interest))
        hold_tax = home_val * tax_rate / 12.0
        buyer_out = pay + hold_tax + maint
        buy_cost += interest + hold_tax + maint

        rent_now = base_rent * (1.0 + rg) ** (m / 12.0)
        dep_int = dep_loan * dlr
        renter_out = rent_now + maint + dep_int
        rent_cost += rent_now + maint + dep_int

        buyer_invest = buyer_invest * (1.0 + ri)
        invest = invest * (1.0 + ri) + (buyer_out - renter_out)

        buy_nw = home_val - loan + buyer_invest
        rent_nw = dep + invest - dep_loan
        d = buy_nw - rent_nw
        diffs.append(d)
        if d < 0:
            last_neg = m
        if m % 12 == 0:
            buy_series.append(buy_nw)
            rent_series.append(rent_nw)
            snaps.append({
                "year": m // 12, "buyNW": buy_nw, "rentNW": rent_nw, "homeVal": home_val, "loan": loan,
                "buyerInvest": buyer_invest, "invest": invest, "buyCost": buy_cost, "rentCost": rent_cost, "rentNow": rent_now,
            })

    if last_neg == 0:
        be_month = 0
    elif last_neg < total_months:
        be_month = last_neg + 1
    else:
        be_month = None
    be_years = None if be_month is None else be_month / 12.0
    snap = snaps[years - 1]
    buy_nw, rent_nw = snap["buyNW"], snap["rentNW"]
    diff_n = buy_nw - rent_nw
    winner = "tie" if abs(diff_n) < 1 else ("buy" if diff_n > 0 else "rent")
    return {
        "years": years, "loan0": loan0, "M": M, "acqTax": acq_tax, "dep": dep, "depLoan": dep_loan,
        "nowBuy": now_buy, "nowRent": now_rent, "buyNW": buy_nw, "rentNW": rent_nw, "diffN": diff_n,
        "winner": winner, "beMonth": be_month, "beYears": be_years, "snap": snap,
        "buySeries": buy_series, "rentSeries": rent_series, "diffs": diffs,
    }


# ---------------------------------------------------------------------------
# 4. Moving budget
# ---------------------------------------------------------------------------
def compute_moving(m):
    deposit = max(0.0, m["deposit"])
    contract = min(max(0.0, m["contract"]), deposit)
    balance = max(0.0, deposit - contract)
    deal = max(0.0, m["deal"])
    fee_rate = max(0.0, m["feeRate"])
    fee = deal * fee_rate / 100.0
    items = m.get("items", {})
    checks = m.get("checks", {})
    fixed_sum = 0.0
    fixed_checked = 0
    for k in MOVE_FIXED:
        fixed_sum += max(0.0, float(items.get(k, 0) or 0))
        if checks.get(k):
            fixed_checked += 1
    custom = m.get("custom", [])
    custom_sum = sum(max(0.0, float(x.get("amount", 0) or 0)) for x in custom)
    custom_checked = sum(1 for x in custom if x.get("checked"))
    expense = fee + fixed_sum + custom_sum
    total = deposit + expense
    budget = max(0.0, m["budget"])
    return {
        "balance": balance, "fee": fee, "expense": expense, "total": total, "remaining": budget - total,
        "doneCount": fixed_checked + custom_checked, "checkTotal": len(MOVE_FIXED) + len(custom),
        "moveClean": max(0.0, float(items.get("moving", 0))) + max(0.0, float(items.get("cleaning", 0))),
        "furnish": max(0.0, float(items.get("appliances", 0))) + max(0.0, float(items.get("furniture", 0))),
    }


# ===========================================================================
# TEST CASES
# ===========================================================================
KR_JEONSE = {"jeonse": 400000000, "loan": 240000000, "loanRate": 4.63, "oppRate": 3.56,
             "deposit": 50000000, "rent": 1100000, "baseRate": 3.25}
US_JEONSE = {"jeonse": 300000, "loan": 180000, "loanRate": 6.5, "oppRate": 4.5,
             "deposit": 30000, "rent": 1600, "baseRate": 3.25}

KR_RB = {"price": 600000000, "equity": 180000000, "rate": 4.98, "loanYears": 30, "acqRate": 1.0,
         "taxRate": 0.2, "maint": 250000, "appr": 2.5, "rentMode": "jeonse", "jeonse": 400000000,
         "deposit": 50000000, "rent": 1100000, "depLoanRate": 4.63, "rentGrowth": 3.0, "invReturn": 3.56, "years": 10}
KR_RB_WOLSE = dict(KR_RB, rentMode="wolse")
US_RB = {"price": 450000, "equity": 90000, "rate": 6.5, "loanYears": 30, "acqRate": 3.0,
         "taxRate": 1.1, "maint": 250, "appr": 3.0, "rentMode": "wolse", "jeonse": 300000,
         "deposit": 5000, "rent": 2300, "depLoanRate": 0.0, "rentGrowth": 3.0, "invReturn": 5.0, "years": 10}

KR_MOVING = {"deposit": 400000000, "contract": 40000000, "deal": 400000000, "feeRate": 0.4, "budget": 410000000,
             "items": {"moving": 400000, "cleaning": 250000, "reno": 1200000, "appliances": 2000000,
                       "furniture": 1500000, "internet": 100000, "other": 0},
             "checks": {"moving": True, "cleaning": False, "reno": False, "appliances": False, "furniture": False, "internet": False, "other": False},
             "custom": []}

OUT = {}

# ---- Jeonse ----
rj = compute_jeonse(KR_JEONSE)
OUT["jeonse_kr"] = rj
# Hand-computed expectations
check_close("jeonse KR equity = 160,000,000", rj["equity"], 160000000, 1e-12)
check_close("jeonse KR loan interest/month = 926,000", rj["loanInterestMonthly"], 926000.0)
check_close("jeonse KR own-cash cost/month = 474,666.6667", rj["equityCostMonthly"], 160000000 * 0.0356 / 12)
check_close("jeonse KR real cost/month = 1,400,666.6667", rj["jeonseMonthly"], 1400666.6666666667)
check_close("jeonse KR deposit cost/month = 148,333.3333", rj["depCostMonthly"], 148333.33333333334)
check_close("jeonse KR monthly rent cost/month = 1,248,333.3333", rj["wolseMonthly"], 1248333.3333333333)
check_close("jeonse KR gap/month = 152,333.3333", rj["gapMonthly"], 152333.33333333334)
check("jeonse KR winner = wolse", rj["winner"] == "wolse", rj["winner"])
check_close("jeonse KR 2-year gap = 3,656,000", rj["gap2yr"], 3656000.0)
check_close("jeonse KR conversion rate = 3.7714286%", rj["convRate"], 13200000 / 350000000 * 100, 1e-9)
check_close("jeonse KR own funding rate = 4.8022857%", rj["ownRate"], 16808000 / 350000000 * 100, 1e-9)
check_close("jeonse KR statutory cap = 5.25%", rj["cap"], 5.25)
check_close("jeonse KR max rent at cap = 1,531,250", rj["capMonthlyRent"], 1531250.0)
check("jeonse KR not over cap", rj["overCap"] is False)

# Loan larger than jeonse is clamped
r = compute_jeonse(dict(KR_JEONSE, loan=500000000))
check("jeonse loan clamped to jeonse (equity 0)", r["equity"] == 0 and r["loan"] == 400000000)

# Rent deposit >= jeonse -> no gap to convert
r = compute_jeonse(dict(KR_JEONSE, deposit=400000000))
check("jeonse deposit==jeonse -> convRate None", r["convRate"] is None and r["ownRate"] is None and r["capMonthlyRent"] == 0)
check("jeonse deposit==jeonse -> winner still computed by cost", r["winner"] in ("jeonse", "wolse"))

# Over the statutory cap
r = compute_jeonse(dict(KR_JEONSE, rent=1600000))
check("jeonse over cap detected (1.6M > 1,531,250)", r["overCap"] is True)
check_close("jeonse over-cap gap = 68,750", 1600000 - r["capMonthlyRent"], 68750.0)

# Cap capped at 10%
r = compute_jeonse(dict(KR_JEONSE, baseRate=9.0))
check_close("jeonse cap min(base+2, 10) = 10%", r["cap"], 10.0)

# Zero rates & zero rent -> tie
r = compute_jeonse({"jeonse": 300000000, "loan": 0, "loanRate": 0, "oppRate": 0, "deposit": 0, "rent": 0, "baseRate": 3.25})
check("jeonse zero costs -> tie", r["winner"] == "tie" and r["gapMonthly"] == 0)

# Jeonse cheaper when loan rate is low: jeonse 300M no loan, opp 3% -> 750k/mo vs deposit 50M rent 1M -> 125k+1M=1.125M
r = compute_jeonse({"jeonse": 300000000, "loan": 0, "loanRate": 3.0, "oppRate": 3.0, "deposit": 50000000, "rent": 1000000, "baseRate": 3.25})
check_close("jeonse cheaper case: 750,000 vs 1,125,000 -> gap 375,000", r["gapMonthly"], 375000.0)
check("jeonse cheaper case winner = jeonse", r["winner"] == "jeonse")
check_close("jeonse cheaper case conv rate = 4%", r["convRate"], 12000000 / 250000000 * 100)

# USD case
ru = compute_jeonse(US_JEONSE)
OUT["jeonse_us"] = ru
check_close("jeonse US real cost/month", ru["jeonseMonthly"], (120000 * 0.045 + 180000 * 0.065) / 12)
check_close("jeonse US rent cost/month", ru["wolseMonthly"], 30000 * 0.045 / 12 + 1600)
check_close("jeonse US conversion rate", ru["convRate"], 1600 * 12 / 270000 * 100)

# ---- Annuity ----
a = annuity(420000000, 4.98, 30)
bal, intr, paid = amortize_balance(420000000, 4.98, 30, 360)
check("annuity 420M @4.98% 30y: balance reaches 0", abs(bal) < 0.01, "residual=%r" % bal)
check_close("annuity 420M @4.98% 30y: 360 payments = M*360", paid, a * 360, 1e-9)
check_close("annuity 420M @4.98% 30y: total interest", intr, a * 360 - 420000000, 1e-9)
check_close("annuity 0% 120M 10y = 1,000,000", annuity(120000000, 0, 10), 1000000.0)
check_close("annuity 0% 120M 20y = 500,000", annuity(120000000, 0, 20), 500000.0)
check_close("annuity 12M @6% 1y = 1,032,796.3968", annuity(12000000, 6.0, 1), 12000000 * 0.005 * (1.005 ** 12) / ((1.005 ** 12) - 1), 1e-9)
check_close("annuity principal 0 = 0", annuity(0, 5, 30), 0.0)
OUT["annuity"] = {"M_420M_4.98_30y": a, "total_interest": a * 360 - 420000000}

# ---- Buy vs rent ----
rb = compute_rentbuy(KR_RB)
OUT["rentbuy_kr_jeonse"] = {k: rb[k] for k in ("years", "loan0", "M", "acqTax", "dep", "depLoan", "nowBuy", "nowRent", "buyNW", "rentNW", "diffN", "winner", "beMonth", "beYears")}
OUT["rentbuy_kr_jeonse"]["snap"] = rb["snap"]
check_close("rentbuy KR loan = 420,000,000", rb["loan0"], 420000000, 1e-12)
check_close("rentbuy KR acquisition tax = 6,000,000", rb["acqTax"], 6000000)
check_close("rentbuy KR monthly mortgage = annuity", rb["M"], annuity(420000000, 4.98, 30))
check_close("rentbuy KR nowBuy = M + holding/12 + maint", rb["nowBuy"], rb["M"] + 600000000 * 0.002 / 12 + 250000)
check_close("rentbuy KR dep loan = 220,000,000 (400M - 180M)", rb["depLoan"], 220000000)
check_close("rentbuy KR nowRent = 0 rent + maint + deposit-loan interest", rb["nowRent"], 250000 + 220000000 * 0.0463 / 12)
check_close("rentbuy KR home value at yr10 = 600M * 1.025^10", rb["snap"]["homeVal"], 600000000 * (1.025 ** 10), 1e-9)
check_close("rentbuy KR buyer side investment = -6M * (1+0.0356/12)^120", rb["snap"]["buyerInvest"], -6000000 * ((1 + 0.0356 / 12) ** 120), 1e-9)
check_close("rentbuy KR buy NW = home - loan + side invest", rb["buyNW"], rb["snap"]["homeVal"] - rb["snap"]["loan"] + rb["snap"]["buyerInvest"], 1e-9)
check_close("rentbuy KR rent NW = deposit + invest - depLoan", rb["rentNW"], 400000000 + rb["snap"]["invest"] - 220000000, 1e-9)
check_close("rentbuy KR diff = buyNW - rentNW", rb["diffN"], rb["buyNW"] - rb["rentNW"], 1e-12)
check("rentbuy KR winner matches sign", rb["winner"] == ("buy" if rb["diffN"] > 0 else "rent") or rb["winner"] == "tie")
check("rentbuy KR series lengths = 31", len(rb["buySeries"]) == 31 and len(rb["rentSeries"]) == 31)
check_close("rentbuy KR series[10] = buyNW", rb["buySeries"][10], rb["buyNW"], 1e-12)
if rb["beMonth"] is not None and rb["beMonth"] > 0:
    d = rb["diffs"]
    check("rentbuy KR diffs negative before break-even", d[rb["beMonth"] - 1] < 0, "diff[be-1]=%r" % d[rb["beMonth"] - 1])
    check("rentbuy KR diffs >= 0 from break-even through 30y", all(x >= 0 for x in d[rb["beMonth"]:]))
    check_close("rentbuy KR beYears = beMonth / 12", rb["beYears"], rb["beMonth"] / 12.0)
check("rentbuy KR loan reaches 0 by year 30 (loanYears=30)", abs(compute_rentbuy(dict(KR_RB, years=30))["snap"]["loan"]) < 1.0)

# Monthly rent option (KR): deposit 50M <= cash 180M -> 130M invested
rw = compute_rentbuy(KR_RB_WOLSE)
OUT["rentbuy_kr_wolse"] = {k: rw[k] for k in ("years", "loan0", "M", "acqTax", "dep", "depLoan", "nowBuy", "nowRent", "buyNW", "rentNW", "diffN", "winner", "beMonth", "beYears")}
OUT["rentbuy_kr_wolse"]["snap"] = rw["snap"]
check_close("rentbuy KR wolse depLoan = 0", rw["depLoan"], 0.0)
check_close("rentbuy KR wolse nowRent = 1.1M + 250k", rw["nowRent"], 1350000.0)
check_close("rentbuy KR wolse deposit = 50M", rw["dep"], 50000000.0)
check("rentbuy KR wolse series length", len(rw["buySeries"]) == 31)

# US default (wolse)
ru2 = compute_rentbuy(US_RB)
OUT["rentbuy_us_wolse"] = {k: ru2[k] for k in ("years", "loan0", "M", "acqTax", "dep", "depLoan", "nowBuy", "nowRent", "buyNW", "rentNW", "diffN", "winner", "beMonth", "beYears")}
OUT["rentbuy_us_wolse"]["snap"] = ru2["snap"]
check_close("rentbuy US loan = 360,000", ru2["loan0"], 360000.0)
check_close("rentbuy US acq tax = 13,500", ru2["acqTax"], 13500.0)
check_close("rentbuy US nowRent = 2,300 + 250", ru2["nowRent"], 2550.0)
check_close("rentbuy US home at yr10 = 450k * 1.03^10", ru2["snap"]["homeVal"], 450000 * (1.03 ** 10), 1e-9)
check_close("rentbuy US buyer investment = -13,500 * (1+0.05/12)^120", ru2["snap"]["buyerInvest"], -13500 * ((1 + 0.05 / 12) ** 120), 1e-9)

# Hand-computed break-even: price 100M, cash 100M (no loan), acq 1%, appr 10%, jeonse 80M, all else 0
r = compute_rentbuy({"price": 100000000, "equity": 100000000, "rate": 0, "loanYears": 30, "acqRate": 1.0,
                     "taxRate": 0, "maint": 0, "appr": 10.0, "rentMode": "jeonse", "jeonse": 80000000,
                     "deposit": 0, "rent": 0, "depLoanRate": 0, "rentGrowth": 0, "invReturn": 0, "years": 10})
OUT["rentbuy_hand_breakeven"] = {k: r[k] for k in ("loan0", "M", "buyNW", "rentNW", "diffN", "winner", "beMonth", "beYears")}
check_close("hand be: buyer NW month0 = 99M, renter = 100M -> buyer behind", r["diffs"][0], -1000000.0)
check_close("hand be: month 1 buyer = 100*(1.1)^(1/12) - 1 < 100", r["diffs"][1], (100000000 * (1.1 ** (1 / 12)) - 1000000) - 100000000, 1e-6)
check("hand be: month 1 diff still negative", r["diffs"][1] < 0)
check("hand be: month 2 diff >= 0", r["diffs"][2] >= 0)
check("hand be: beMonth = 2 (2/12 = 0.1667 years)", r["beMonth"] == 2, str(r["beMonth"]))
check_close("hand be: beYears = 0.16667", r["beYears"], 2 / 12.0)
check_close("hand be: buyer NW at yr10 = 100M*1.1^10 - 1M", r["buyNW"], 100000000 * (1.1 ** 10) - 1000000, 1e-6)
check_close("hand be: renter NW stays 100M", r["rentNW"], 100000000.0)
check_close("hand be: diff at yr10 = 100M*(1.1^10 - 1) - 1M", r["diffN"], 100000000 * (1.1 ** 10) - 1000000 - 100000000, 1e-6)

# Zero-rate equal-everything: tie, break-even from day one
r = compute_rentbuy({"price": 100000000, "equity": 100000000, "rate": 0, "loanYears": 30, "acqRate": 0,
                     "taxRate": 0, "maint": 0, "appr": 0, "rentMode": "jeonse", "jeonse": 80000000,
                     "deposit": 0, "rent": 0, "depLoanRate": 0, "rentGrowth": 0, "invReturn": 0, "years": 5})
check("zero-rate equal case: winner tie", r["winner"] == "tie" and abs(r["diffN"]) < 1e-6)
check("zero-rate equal case: beMonth 0", r["beMonth"] == 0)

# Higher rent keeps rent behind -> break-even year moves earlier when appreciation is higher
r_lo = compute_rentbuy(dict(KR_RB, appr=1.0))
r_hi = compute_rentbuy(dict(KR_RB, appr=4.0))
check("higher appreciation cannot delay break-even", (r_hi["beYears"] is not None) and (r_lo["beYears"] is None or r_hi["beYears"] <= r_lo["beYears"]),
      "lo=%r hi=%r" % (r_lo["beYears"], r_hi["beYears"]))
r_inv_lo = compute_rentbuy(dict(KR_RB_WOLSE, invReturn=2.0))
r_inv_hi = compute_rentbuy(dict(KR_RB_WOLSE, invReturn=6.0))
check("higher investment return cannot make buying break even sooner",
      r_inv_hi["buyNW"] <= r_inv_lo["buyNW"] and r_inv_hi["rentNW"] >= r_inv_lo["rentNW"])
check("years clamp: 99 -> 30", compute_rentbuy(dict(KR_RB, years=99))["years"] == 30)
check("series length for 30y = 31", len(compute_rentbuy(dict(KR_RB, years=30))["buySeries"]) == 31)

# ---- Moving ----
rm = compute_moving(KR_MOVING)
OUT["moving_kr"] = rm
check_close("moving KR balance = 360,000,000", rm["balance"], 360000000.0)
check_close("moving KR broker fee = 1,600,000 (0.4% of 400M)", rm["fee"], 1600000.0)
check_close("moving KR fixed items sum = 5,450,000", rm["expense"] - rm["fee"], 5450000.0)
check_close("moving KR expense = 7,050,000", rm["expense"], 7050000.0)
check_close("moving KR total = 407,050,000", rm["total"], 407050000.0)
check_close("moving KR remaining = 2,950,000", rm["remaining"], 2950000.0)
check("moving KR checked = 1/7", rm["doneCount"] == 1 and rm["checkTotal"] == 7, "%r/%r" % (rm["doneCount"], rm["checkTotal"]))
check_close("moving KR moveClean = 650,000", rm["moveClean"], 650000.0)
check_close("moving KR furnish = 3,500,000", rm["furnish"], 3500000.0)

rm2 = compute_moving(dict(KR_MOVING, custom=[{"name": "Curtains", "amount": 300000, "checked": True}, {"name": "Locks", "amount": 150000, "checked": False}]))
OUT["moving_custom"] = rm2
check_close("moving custom sum adds 450,000", rm2["expense"], 7050000.0 + 450000.0)
check_close("moving custom total", rm2["total"], 407500000.0)
check("moving custom checks 2/9", rm2["doneCount"] == 2 and rm2["checkTotal"] == 9, "%r/%r" % (rm2["doneCount"], rm2["checkTotal"]))

rm3 = compute_moving(dict(KR_MOVING, contract=500000000))
check("moving contract clamped to deposit -> balance 0", rm3["balance"] == 0)

rm4 = compute_moving(dict(KR_MOVING, feeRate=0.0))
check("moving fee rate 0 -> fee 0", rm4["fee"] == 0)

rm5 = compute_moving({"deposit": 5000, "contract": 1500, "deal": 5000, "feeRate": 0,
                      "budget": 10000, "items": {"moving": 500, "cleaning": 250, "reno": 800, "appliances": 1500,
                                                 "furniture": 1000, "internet": 150, "other": 0}, "checks": {}, "custom": []})
OUT["moving_us"] = rm5
check_close("moving US total = 9,200", rm5["total"], 9200.0)
check_close("moving US remaining = 800", rm5["remaining"], 800.0)

# ---- Currency conversion helper equivalence ----
kr_to_usd = lambda v, fx: round(v / fx)
usd_to_kr = lambda v, fx: round(v * fx / 1000) * 1000
fx = 1450
check("fx: 400,000,000 KRW -> 275,862 USD (rounded)", kr_to_usd(400000000, fx) == 275862)
check("fx: 275,862 USD -> 400,000,000 KRW", usd_to_kr(275862, fx) == 400000000)

# ---- Summary ----
passed = sum(1 for x in RESULTS if x["pass"])
total = len(RESULTS)
summary = {"passed": passed, "total": total, "failed": total - passed, "failures": FAILS}
os.makedirs("evidence", exist_ok=True)
with open("evidence/verification-results.json", "w", encoding="utf-8") as f:
    json.dump({"summary": summary, "cases": OUT, "checks": RESULTS}, f, ensure_ascii=False, indent=2)
print("verification: %d/%d passed" % (passed, total))
for name, detail in FAILS:
    print("FAIL:", name, detail)
raise SystemExit(0 if not FAILS else 1)
