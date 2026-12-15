"""Five-year financial model for Sabtou, Chapter 6 of the thesis.

All annual projections are derived here. Amounts are in constant 2026 DZD.
The model combines the public match-unlock product and Sabtou Hotels.

Run from the repository root:
    python scripts/financial_model.py
    python scripts/financial_model.py --latex

Tax treatment, customer volumes, conversion rates, hotel acquisition costs,
and the timing of company formation are assumptions, not legal or sales advice.
The thesis identifies the tax treatment that must be confirmed before launch.
"""

from __future__ import annotations

import argparse
import math
from decimal import Decimal, ROUND_HALF_UP

YEARS = ("N+1", "N+2", "N+3", "N+4", "N+5")
VAT = 0.19
CEILING = 5_000_000

# Prices taken from the prototype, the courier price table, and the sources
# cited in the thesis. Prices charged to customers include VAT where relevant.
UNLOCK_PURCHASE = 420.0       # assumed mix of packs: 50% / 40% / 10%
UNLOCK_FEE = 15.3             # average Chargily Comfort fee for that mix
HOTEL_FEE = 500.0             # Sabtou fee per courier return
HOTEL_SHARE = 150.0           # share paid to the hotel
COURIER = 600.0               # example Oran-to-Algiers delivery, passed at cost
RETURN_FEE = 0.015 * (HOTEL_FEE + COURIER)
STARTER_TRANSACTIONS = 300
STARTER_VOLUME = 300_000.0

# Monthly server, off-site storage and domain costs, DZD.
# Auto-entrepreneur prices include 19% VAT on ICOSNET iBOX, which cannot be
# recovered. A company can recover that input VAT.
PILOT_SERVERS_AE = 7_200 + 4_900 + 599 * 1.19 + 125
REGIONAL_SERVERS_AE = 60_100 + 2_599 * 1.19 + 125
REGIONAL_SERVERS_COMPANY = 60_100 + 2_599 + 125
NATIONAL_SERVERS_COMPANY = 122_100 + 4_699 + 125
PILOT_REPORT_LIMIT = 1_000

# Annual company costs and one-time start-up requirements.
DEVELOPER_GROSS_MONTHLY = 45_000
DEVELOPERS = 2
EMPLOYER_RATE = 0.25
ACCOUNTANT_MONTHLY = 15_000
FORMATION = 283_610
EQUIPMENT = 306_000
SHARE_CAPITAL = 100_000       # financing use, not an income-statement cost
ADMIN_ANNUAL = 120_000
CASNOS_ANNUAL = 24_000
IFU_MIN_ANNUAL = 10_000
IFU_RATE = 0.005
MARKETING_BASE_ANNUAL = 30_000
MARKETING_PER_NEW_HOTEL = 5_000

# Paying each hotel its share: one Chargily withdrawal per hotel per active
# month, at the Comfort rate of 1.5 % with a 150 DZD minimum. The plan's free
# monthly withdrawal is kept for Sabtou's own account.
PAYOUT_RATE = 0.015
PAYOUT_MIN = 150.0
# Company phase: support and sales staff for the hotels, one employee per 100
# partner hotels (at least one), at the junior gross salary used for the
# developers. An estimate, to be replaced by the pilot's measured workload.
SUPPORT_GROSS_MONTHLY = 45_000
HOTELS_PER_SUPPORT = 100

SCENARIOS = {
    "Pessimistic": {
        "opportunity": 0.15,
        "buying": 0.05,
        "returns_per_hotel_month": 2,
        "hotels": [3, 10, 20, 30, 40],
        "reports_per_month": [200, 400, 600, 800, 1_000],
    },
    "Optimistic": {
        "opportunity": 0.32,
        "buying": 0.20,
        "returns_per_hotel_month": 10,
        "hotels": [10, 50, 120, 200, 300],
        "reports_per_month": [1_000, 3_000, 6_000, 10_000, 15_000],
    },
}

# The public product opens in month 4 of N+1. Hotels begin in month 7.
PUBLIC_MONTHS = (9, 12, 12, 12, 12)
HOTEL_MONTHS = (6, 12, 12, 12, 12)


def rounded(value: float) -> int:
    """Round positive financial estimates conventionally, not half-to-even."""
    return int(Decimal(str(value)).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def support_staff(hotels: int) -> int:
    """Support and sales employees of the company: one per 100 hotels, at least one."""
    return max(1, math.ceil(hotels / HOTELS_PER_SUPPORT))


def payout_fee(returns_per_hotel_month: float) -> float:
    """Chargily's fee for paying one hotel its share for one month."""
    return max(PAYOUT_MIN, PAYOUT_RATE * returns_per_hotel_month * HOTEL_SHARE)


def volumes(scenario: dict, year_index: int) -> dict:
    reports = scenario["reports_per_month"][year_index] * PUBLIC_MONTHS[year_index]
    purchases = reports * scenario["opportunity"] * scenario["buying"]
    returns = (
        scenario["hotels"][year_index]
        * scenario["returns_per_hotel_month"]
        * HOTEL_MONTHS[year_index]
    )
    previous_hotels = scenario["hotels"][year_index - 1] if year_index else 0
    new_hotels = max(0, scenario["hotels"][year_index] - previous_hotels)
    return {
        "reports": reports,
        "purchases": purchases,
        "returns": returns,
        "new_hotels": new_hotels,
        "hotels": scenario["hotels"][year_index],
    }


def annual_costs(
    scenario: dict,
    year_index: int,
    *,
    company: bool,
    formed_now: bool = False,
    platform_turnover: float = 0.0,
) -> dict:
    v = volumes(scenario, year_index)
    regional = scenario["reports_per_month"][year_index] > PILOT_REPORT_LIMIT

    if company:
        company_servers = (
            NATIONAL_SERVERS_COMPANY
            if scenario["reports_per_month"][year_index] > 15_000
            else REGIONAL_SERVERS_COMPANY
        )
        servers = company_servers
        servers *= 12
        salaries = DEVELOPERS * DEVELOPER_GROSS_MONTHLY * 12
        support = support_staff(v["hotels"]) * SUPPORT_GROSS_MONTHLY * 12
        employer = (salaries + support) * EMPLOYER_RATE
        accountant = ACCOUNTANT_MONTHLY * 12
        levies = 0
        formation = FORMATION if formed_now else 0
        equipment = EQUIPMENT if formed_now else 0
        admin = ADMIN_ANNUAL / 2 if formed_now else ADMIN_ANNUAL
    else:
        servers = (REGIONAL_SERVERS_AE if regional else PILOT_SERVERS_AE) * 12
        salaries = 0
        support = 0
        employer = 0
        accountant = 0
        levies = CASNOS_ANNUAL + max(IFU_MIN_ANNUAL, IFU_RATE * platform_turnover)
        formation = 0
        equipment = 0
        admin = 0

    marketing = MARKETING_BASE_ANNUAL + MARKETING_PER_NEW_HOTEL * v["new_hotels"]
    return {
        "servers": servers,
        "salaries": salaries,
        "support": support,
        "employer": employer,
        "accountant": accountant,
        "levies": levies,
        "formation": formation,
        "equipment": equipment,
        "marketing": marketing,
        "admin": admin,
    }


def annual_projection(
    scenario: dict,
    year_index: int,
    *,
    company: bool,
    formed_now: bool = False,
    starter: bool = False,
) -> dict:
    v = volumes(scenario, year_index)
    receipts_hotel = v["returns"] * (HOTEL_FEE + COURIER)
    receipts_unlock = v["purchases"] * UNLOCK_PURCHASE
    gross_payments = receipts_hotel + receipts_unlock

    divisor = 1 + VAT if company else 1.0
    revenue_hotel = v["returns"] * HOTEL_FEE / divisor
    revenue_unlock = v["purchases"] * UNLOCK_PURCHASE / divisor
    revenue = revenue_hotel + revenue_unlock
    hotel_shares = v["returns"] * HOTEL_SHARE
    payment_fees = v["returns"] * RETURN_FEE + v["purchases"] * UNLOCK_FEE

    if starter:
        transactions = v["returns"] + v["purchases"]
        free_share = min(
            1.0,
            STARTER_TRANSACTIONS / transactions if transactions else 1.0,
            STARTER_VOLUME / gross_payments if gross_payments else 1.0,
        )
        payment_fees *= 1 - free_share
    # Paying the hotels their share, one withdrawal per hotel per active month.
    payment_fees += v["hotels"] * HOTEL_MONTHS[year_index] * payout_fee(
        scenario["returns_per_hotel_month"]
    )

    # Courier charges are excluded from Sabtou's revenue. This turnover basis
    # assumes the courier's charge is a documented pass-through/disbursement;
    # the thesis flags this classification for confirmation by an accountant.
    platform_turnover = v["returns"] * HOTEL_FEE + receipts_unlock
    costs = annual_costs(
        scenario,
        year_index,
        company=company,
        formed_now=formed_now,
        platform_turnover=platform_turnover,
    )
    total_costs = sum(costs.values())
    result = revenue - hotel_shares - payment_fees - total_costs

    return {
        **v,
        "gross_payments": gross_payments,
        "platform_turnover": platform_turnover,
        "revenue_hotel": revenue_hotel,
        "revenue_unlock": revenue_unlock,
        "revenue": revenue,
        "hotel_shares": hotel_shares,
        "payment_fees": payment_fees,
        "costs": costs,
        "total_costs": total_costs,
        "result": result,
        "company": company,
        "formed_now": formed_now,
    }


def project_scenario(scenario: dict) -> list[dict]:
    rows = []
    company = False
    over_ceiling_years = 0

    for i in range(len(YEARS)):
        formed_now = False
        if not company and i > 0:
            ae = annual_projection(scenario, i, company=False, starter=False)
            co_run_rate = annual_projection(scenario, i, company=True, starter=False)
            if ae["gross_payments"] > CEILING:
                over_ceiling_years += 1
            else:
                over_ceiling_years = 0

            # Planning rule: form the company when its recurring operations can
            # cover their costs, or after three consecutive years above the
            # auto-entrepreneur threshold. Formation/equipment are paid once.
            if over_ceiling_years >= 3 or co_run_rate["result"] >= 0:
                company = True
                formed_now = True

        rows.append(
            annual_projection(
                scenario,
                i,
                company=company,
                formed_now=formed_now,
                starter=(i == 0),
            )
        )

    cumulative = 0.0
    for row in rows:
        cumulative += row["result"]
        row["cumulative"] = cumulative
    return rows


def monthly_break_even_levels() -> dict:
    pilot_monthly = (
        PILOT_SERVERS_AE
        + (CASNOS_ANNUAL + IFU_MIN_ANNUAL) / 12
        + MARKETING_BASE_ANNUAL / 12
    )
    one_salary_loaded = 24_000 * (1 + EMPLOYER_RATE)
    regional_monthly = (
        REGIONAL_SERVERS_COMPANY
        + DEVELOPERS * DEVELOPER_GROSS_MONTHLY * (1 + EMPLOYER_RATE)
        + SUPPORT_GROSS_MONTHLY * (1 + EMPLOYER_RATE)  # the first support employee
        + ACCOUNTANT_MONTHLY
        + ADMIN_ANNUAL / 12
        + MARKETING_BASE_ANNUAL / 12
    )
    national_monthly = regional_monthly - REGIONAL_SERVERS_COMPANY + NATIONAL_SERVERS_COMPANY
    return {
        "A": pilot_monthly,
        "B": pilot_monthly + one_salary_loaded,
        "C": regional_monthly,
        "D": national_monthly,
    }


def hotel_break_even(level: str, rate: int) -> int | None:
    """Partner hotels needed to cover a cost level with hotel returns alone.

    Each hotel brings `rate` returns a month and costs one payout fee. At the
    company level, every hundred hotels beyond the first also need one more
    support employee. None means the level is never reached at that rate.
    """
    cost = monthly_break_even_levels()[level]
    company = level in ("C", "D")
    margin = (HOTEL_FEE / (1 + VAT) if company else HOTEL_FEE) - HOTEL_SHARE - RETURN_FEE
    per_hotel = rate * margin - payout_fee(rate)
    extra_support = SUPPORT_GROSS_MONTHLY * (1 + EMPLOYER_RATE)
    for hotels in range(1, 20_001):
        needed = cost + (extra_support * (support_staff(hotels) - 1) if company else 0)
        if hotels * per_hotel >= needed:
            return hotels
    return None


def steady_state_result(hotels: int, rate: int) -> float:
    """Annual cash result of the company in a settled year (no one-time costs).

    Public side at the pessimistic year-five level; hotel acquisition excluded.
    """
    returns = hotels * rate * 12
    purchases = 1_000 * 12 * 0.15 * 0.05
    revenue = (returns * HOTEL_FEE + purchases * UNLOCK_PURCHASE) / (1 + VAT)
    fees = returns * RETURN_FEE + purchases * UNLOCK_FEE + hotels * 12 * payout_fee(rate)
    staff = (DEVELOPERS * DEVELOPER_GROSS_MONTHLY
             + support_staff(hotels) * SUPPORT_GROSS_MONTHLY) * (1 + EMPLOYER_RATE)
    costs = 12 * (REGIONAL_SERVERS_COMPANY + staff + ACCOUNTANT_MONTHLY) \
        + ADMIN_ANNUAL + MARKETING_BASE_ANNUAL
    return revenue - returns * HOTEL_SHARE - fees - costs


def fmt(value: float) -> str:
    return f"{rounded(value):,}"


def latex_number(value: float) -> str:
    return fmt(value).replace(",", r"\,")


def print_plain() -> None:
    for name, scenario in SCENARIOS.items():
        rows = project_scenario(scenario)
        status = " ".join("CO" if row["company"] else "AE" for row in rows)
        print(f"\n{name.upper()} — status: {status}")
        for key in (
            "hotels", "returns", "reports", "purchases", "gross_payments",
            "revenue_hotel", "revenue_unlock", "revenue", "hotel_shares",
            "payment_fees", "total_costs", "result", "cumulative",
        ):
            print(f"  {key:18s}", " ".join(f"{fmt(row[key]):>12s}" for row in rows))
        for cost_key in rows[0]["costs"]:
            print(
                f"    {cost_key:16s}",
                " ".join(f"{fmt(row['costs'][cost_key]):>12s}" for row in rows),
            )

    costs = monthly_break_even_levels()
    print("\nMONTHLY BREAK-EVEN COST LEVELS")
    for key, value in costs.items():
        print(f"  {key}: {fmt(value)} DZD")


def print_latex_rows() -> None:
    """Print copy-ready annual table rows for Chapter 6."""
    cost_labels = {
        "servers": "Servers, off-site copies and domain",
        "salaries": "Gross salaries, developers",
        "support": "Gross salaries, support and sales",
        "employer": "Employer contributions",
        "accountant": "Accountant",
        "levies": "IFU and CASNOS",
        "formation": "Company formation",
        "equipment": "Equipment",
        "marketing": "Marketing and hotel acquisition",
        "admin": "Administration and domiciliation",
    }
    for name, scenario in SCENARIOS.items():
        rows = project_scenario(scenario)
        status = "company" if rows[-1]["company"] else "auto-entrepreneur"
        print(f"% {name}: {status}; status by year: " + ", ".join(
            "CO" if row["company"] else "AE" for row in rows
        ))
        print(r"\multicolumn{6}{@{}l}{\textbf{" + name + r"}} \\")
        for key, label in cost_labels.items():
            values = " & ".join(latex_number(row["costs"][key]) for row in rows)
            print(f"{label} & {values}" + r" \\")
        values = " & ".join(latex_number(row["total_costs"]) for row in rows)
        print(r"\textbf{Total forecast costs} & " + values + r" \\")
        print(r"\addlinespace")

        print(r"\multicolumn{6}{@{}l}{\textbf{" + name + r" sales}} \\")
        for key, label in (
            ("hotels", "Partner hotels, year end"),
            ("returns", "Courier returns"),
            ("reports", "Public reports"),
            ("purchases", "Paid unlock purchases"),
            ("revenue_hotel", "Revenue: Sabtou Hotels"),
            ("revenue_unlock", "Revenue: public unlocks"),
            ("revenue", "Total revenue"),
            ("gross_payments", "Gross customer payments processed"),
        ):
            values = " & ".join(latex_number(row[key]) for row in rows)
            print(f"{label} & {values}" + r" \\")
        print(r"\addlinespace")

        print(r"\multicolumn{6}{@{}l}{\textbf{" + name + r" projected result}} \\")
        for key, label in (
            ("revenue", "Revenue"),
            ("hotel_shares", "Hotel shares"),
            ("payment_fees", "Payment fees"),
            ("total_costs", "Forecast operating and start-up costs"),
            ("result", "Cash surplus/(deficit) before financing"),
            ("cumulative", "Cumulative cash result"),
        ):
            values = " & ".join(latex_number(row[key]) for row in rows)
            print(f"{label} & {values}" + r" \\")
        print(r"\addlinespace")

    print("% Monthly break-even cost rows (DZD/month)")
    for key, value in monthly_break_even_levels().items():
        print(f"{key} & {latex_number(value)}" + r" \\")
    print("% Public-only reports/month: rounded up; excludes the one-time Starter allowance")
    levels = monthly_break_even_levels()
    unit_ae = {
        "Pessimistic": 0.15 * 0.05 * (UNLOCK_PURCHASE - UNLOCK_FEE),
        "Optimistic": 0.32 * 0.20 * (UNLOCK_PURCHASE - UNLOCK_FEE),
    }
    unit_company = {
        "Pessimistic": 0.15 * 0.05 * (UNLOCK_PURCHASE / (1 + VAT) - UNLOCK_FEE),
        "Optimistic": 0.32 * 0.20 * (UNLOCK_PURCHASE / (1 + VAT) - UNLOCK_FEE),
    }
    for level, cost in levels.items():
        company = level in ("C", "D")
        units = unit_company if company else unit_ae
        purchases = math.ceil(cost / (UNLOCK_PURCHASE / (1 + VAT) - UNLOCK_FEE if company
                                      else UNLOCK_PURCHASE - UNLOCK_FEE))
        reports = [math.ceil(cost / units[name]) for name in SCENARIOS]
        print(
            f"{level} & {latex_number(cost)} & {purchases} & "
            + " & ".join(f"{n:,}".replace(",", r"\,") for n in reports)
            + r" \\"
        )

    print("% Hotel-only break-even: partner hotels (and returns/month) at 2 / 5 / 10 returns each")
    for level in ("A", "C"):
        cells = []
        for rate in (2, 5, 10):
            hotels = hotel_break_even(level, rate)
            cells.append("not reached" if hotels is None else f"{hotels} ({hotels * rate})")
        print(f"{level} & {latex_number(levels[level])} & " + " & ".join(cells) + r" \\")

    print("% Settled company year: annual cash result by hotels (rows) and returns per hotel (columns)")
    for hotels in (40, 120, 300):
        cells = [latex_number(steady_state_result(hotels, rate)) for rate in (2, 5, 10)]
        print(f"{hotels} & " + " & ".join(cells) + r" \\")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--latex", action="store_true", help="print copy-ready LaTeX table rows")
    args = parser.parse_args()
    print_latex_rows() if args.latex else print_plain()


if __name__ == "__main__":
    main()
