"""Anthropic, PBC - canonical financial dataset from the 424B4 (USD millions unless noted).
Source: Anthropic-PBC-424B4.md (line refs in comments). Run: python build_dataset.py
Outputs anthropic_dataset.json + prints tie-out checks and derived metrics.
Slots marked S1_6M are to be filled from the earlier prospectus (six months ended June 30).
"""
import json, os

Q = ["1Q25", "2Q25", "3Q25", "4Q25", "1Q26", "2Q26", "3Q26"]
A = ["FY23", "FY24", "FY25", "9M25", "9M26"]

# ---------- Income statement (F-6 L8451; quarterly L3603) ----------
IS_A = {
    "revenue":            [41, 386, 4585, 2545, 33242],
    "compute_infra":      [433, 2522, 7326, 4381, 18808],
    "personnel":          [95, 454, 1839, 1027, 4863],
    "bartz":              [0, 0, 1500, 1500, 0],
    "sales_mkt_partner":  [2, 43, 568, 322, 5529],
    "other_opex_admin":   [62, 347, 1412, 539, 5302],
    "total_opex":         [592, 3366, 12645, 7769, 34502],
    "operating_income":   [-551, -2980, -8060, -5224, -1260],
    "interest_income":    [69, 106, 431, 239, 2359],
    "fv_notes_deriv_safe": [-1045, -5434, -34308, -20107, -94324],
    "other_income_net":   [-2, 0, -8, -3, -10397],
    "total_other":        [-978, -5328, -33885, -19871, -102362],
    "pretax":             [-1529, -8308, -41945, -25095, -103622],
    "tax":                [2, 1, 20, 12, 417],
    "net_income":         [-1531, -8309, -41965, -25107, -104039],
    "eps_basic_diluted":  [-1.42, -5.43, -23.04, -13.90, -50.10],
    "wavg_shares_k":      [1076881, 1528995, 1821085, 1806803, 2076810],
}
IS_Q = {
    "revenue":            [376, 787, 1382, 2040, 4731, 11555, 16956],
    "compute_infra":      [944, 1390, 2047, 2945, 3387, 5558, 9863],
    "personnel":          [218, 320, 489, 812, 1295, 1857, 1711],
    "bartz":              [0, 0, 1500, 0, 0, 0, 0],
    "sales_mkt_partner":  [24, 96, 202, 246, 1033, 2135, 2361],
    "other_opex_admin":   [125, 181, 233, 873, 683, 1031, 3588],
    "total_opex":         [1311, 1987, 4471, 4876, 6398, 10581, 17523],
    "operating_income":   [-935, -1200, -3089, -2836, -1667, 974, -567],
    "interest_income":    [51, 64, 124, 192, 349, 762, 1248],
    "fv_notes_deriv_safe": [-5701, -5241, -9165, -14201, -12791, -59597, -21936],
    "other_income_net":   [0, 0, -3, -5, -309, -8448, -1640],
    "total_other":        [-5650, -5177, -9044, -14014, -12751, -67283, -22328],
    "pretax":             [-6585, -6377, -12133, -16850, -14418, -66309, -22895],
    "tax":                [7, 0, 5, 8, 21, 0, 396],
    "net_income":         [-6592, -6377, -12138, -16858, -14439, -66309, -23291],
}
# ---------- Non-GAAP (L3547, L3572, L3753, L3782) ----------
NG_A = {
    "sbc":                    [29, 192, 1165, 591, 3255],
    "noncash_charity":        [0, 0, 541, 0, 2086],
    "bartz":                  [0, 0, 1500, 1500, 0],
    "adj_operating_income":   [-522, -2788, -4854, -3133, 4081],
    "mtm_fin_instruments":    [0, 0, 3, 0, 10277],
    "tax_effects":            [0, 0, -7, -2, -312],
    "adj_net_income":         [-457, -2683, -4455, -2911, 5591],
}
NG_Q = {
    "sbc":                    [105, 181, 305, 574, 924, 1261, 1070],
    "noncash_charity":        [0, 0, 0, 541, 126, 0, 1960],
    "bartz":                  [0, 0, 1500, 0, 0, 0, 0],
    "adj_operating_income":   [-830, -1019, -1284, -1721, -617, 2235, 2463],
    "mtm_fin_instruments":    [0, 0, 0, 3, 288, 8432, 1557],
    "tax_effects":            [0, -2, 0, -5, -2, -245, -65],
    "adj_net_income":         [-786, -957, -1168, -1544, -312, 2736, 3167],
}
# ---------- Functional opex (F-39 L10075) ----------
FUNC_A = {
    "cost_of_revenue": [26, 752, 2773, 1796, 4812],
    "r_and_d":         [422, 2275, 6338, 3594, 19240],
    "sales_marketing": [76, 163, 911, 530, 6619],
    "bartz":           [0, 0, 1500, 1500, 0],
    "g_and_a":         [68, 176, 1123, 349, 3831],
}

# ---------- Functional opex, six months ended Jun 30 (earlier prospectus, screenshot S1_6M26_opex_by_function.png) ----------
FUNC_6M = {"periods": ["6M25", "6M26"],
    "cost_of_revenue": [1019, 2380], "r_and_d": [1850, 9741], "sales_marketing": [239, 3808],
    "bartz": [0, 0], "g_and_a": [190, 1050]}
# Derived functional quarters: 3Q = 9M - 6M ; 4Q25 = FY25 - 9M25 ; 1H = 6M (Q1/Q2 not separable)
FP = ["1H25", "3Q25", "4Q25", "1H26", "3Q26"]
def _fq(k):
    a = FUNC_A[k]; h = FUNC_6M[k]
    return [h[0], a[3] - h[0], a[2] - a[3], h[1], a[4] - h[1]]
FUNC_Q = {k: _fq(k) for k in ["cost_of_revenue", "r_and_d", "sales_marketing", "bartz", "g_and_a"]}
REV_FP = [376 + 787, 1382, 2040, 4731 + 11555, 16956]

# ---------- Revenue splits (Note 2 L9219) ----------
REV_A = {
    "us": [34, 263, 3362, 1810, 23470], "international": [7, 123, 1223, 735, 9772],
    "consumption": [39, 288, 3796, 2125, 26306], "subscription": [2, 98, 789, 420, 6936],
    "csp_marketplace_pct": [11, 32, 47, None, 44],
}

# ---------- Balance sheet (F-5 L8352) ----------
B = ["Dec-24", "Dec-25", "Jun-26 (S1_6M)", "Sep-26"]
N = None
BS = {
    "cash":                 [3141, 17388, N, 95562],
    "st_investments":       [0, 2889, N, 36283],
    "accounts_receivable":  [95, 909, N, 7892],
    "prepaid_other_ca":     [2076, 2560, N, 1283],
    "total_current_assets": [5312, 23746, N, 141020],
    "restricted_cash":      [13, 13, N, 2540],
    "ppe_net":              [19, 146, N, 3061],
    "op_lease_rou":         [35, 126, N, 2839],
    "goodwill":             [0, 154, N, 595],
    "other_assets_nc":      [2373, 476, N, 4265],
    "total_assets":         [7752, 24661, N, 154320],
    "ap_accrued_other_cl":  [333, 2511, N, 9426],
    "op_lease_liab_cur":    [13, 37, N, 274],
    "deferred_revenue":     [28, 269, N, 1971],
    "total_current_liab":   [374, 2817, N, 11671],
    "op_lease_liab_nc":     [39, 80, N, 2536],
    "convertible_notes_fv": [14116, 41677, N, 130502],
    "other_nc_liab":        [150, 823, N, 1974],
    "total_liabilities":    [14679, 45397, N, 146683],
    "redeemable_preferred": [2874, 29769, N, 157510],
    "apic":                 [239, 1644, N, 6481],
    "aoci":                 [0, 5, N, -161],
    "accumulated_deficit":  [-10040, -52154, N, -156193],
    "total_equity":         [-9801, -50505, N, -149873],
}
# Jun-26 column from screenshot "Anthropic Balance Sheet Q2 2026.png" (earlier prospectus).
# Equity block not in screenshot: total equity = TA - TL - preferred; deficit = Dec-25 deficit + 1H26 net loss.
JUN26 = dict(cash=112389, st_investments=19262, accounts_receivable=5833, prepaid_other_ca=496,
             total_current_assets=137980, restricted_cash=2529, ppe_net=1187, op_lease_rou=1157,
             goodwill=576, other_assets_nc=3929, total_assets=147358, ap_accrued_other_cl=5422,
             op_lease_liab_cur=148, deferred_revenue=1650, total_current_liab=7220, op_lease_liab_nc=931,
             convertible_notes_fv=108566, other_nc_liab=750, total_liabilities=117467,
             redeemable_preferred=157510)
JUN26["total_equity"] = JUN26["total_assets"] - JUN26["total_liabilities"] - JUN26["redeemable_preferred"]
JUN26["accumulated_deficit"] = -52154 + (-14439) + (-66309)  # derived
JUN26["apic"] = None; JUN26["aoci"] = None  # only APIC+AOCI combined is derivable
JUN26_APIC_PLUS_AOCI = JUN26["total_equity"] - JUN26["accumulated_deficit"]
for k, v in JUN26.items():
    BS[k][2] = v
B[2] = "Jun-26"

BS_DETAIL = {  # Notes 6 & 8
    "ppe_servers_network": [0, 34, N, 2216], "ppe_cip": [4, 63, N, 877],
    "csp_payables": [302, 947, N, 4231], "accrued_legal": [2, 775, N, 552],
    "accrued_taxes": [14, 82, N, 907], "donation_matching_liab": [0, 541, N, 1960],
    "prepaid_current": [2073, 2537, N, 790], "prepaid_noncurrent": [2364, 104, N, 684],
    "finance_lease_liab_total": [N, N, N, 1674],
    "convertible_principal_outstanding": [N, N, N, 6203],
}
PRO_FORMA_SEP26 = {  # L886
    "cash_sti": [131845, 131845, 232351], "total_liabilities": [146683, 130204, 125913],
    "total_equity": [-149873, 24116, 128887],
    "convertible_notes": [130502, 109742, 109742], "redeemable_preferred": [157510, 0, 0],  # capitalization L2606 (p.143)
    "cols": ["Actual", "Pro forma", "PF as adjusted"],
}

# ---------- Cash flow (F-11 L8699) ----------
C = ["FY23", "FY24", "FY25", "9M25", "9M26"]
CF = {
    "net_income":               [-1531, -8309, -41965, -25107, -104039],
    "sbc":                      [29, 192, 1158, 584, 3255],
    "d_and_a":                  [3, 21, 40, 24, 250],
    "fv_notes_deriv_safe":      [1045, 5434, 34308, 20107, 94324],
    "donation_matching":        [0, 0, 541, 0, 2086],
    "fv_other_fin_instr":       [0, 0, 0, 0, 10277],
    "other_noncash":            [0, 7, 11, 4, -11],
    "chg_ar":                   [-10, -90, -834, -500, -7076],
    "chg_prepaid_other":        [-1253, -3190, 1771, 779, 1435],
    "chg_ap_accrued":           [84, 222, 2079, 1867, 4377],
    "chg_lease_liab":           [-1, 0, 13, 24, -11],
    "chg_deferred_rev":         [7, 21, 241, 194, 1702],
    "cfo":                      [-1627, -5692, -2637, -2024, 6569],
    "capex":                    [-2, -15, -131, -111, -925],
    "lease_prepayments":        [0, 0, -54, -51, -1955],
    "sti_purchases":            [0, 0, -3082, -1831, -40318],
    "sti_sales_maturities":     [0, 0, 213, 9, 6900],
    "other_investing":          [0, -7, -23, -23, -248],
    "cfi":                      [-2, -22, -3077, -2007, -36546],
    "preferred_issuance":       [445, 1188, 16548, 16548, 110432],
    "finance_lease_principal":  [0, 0, 0, 0, -88],
    "conv_notes_issued_cash":   [1750, 6050, 3450, 2050, 0],
    "common_issuance":          [3, 10, 111, 59, 407],
    "buybacks":                 [0, 0, -149, -149, 0],
    "safes_issued":             [122, 0, 0, 0, 0],
    "deferred_offering_costs":  [0, 0, 0, 0, -16],
    "cff":                      [2320, 7248, 19960, 18508, 110735],
    "fx":                       [0, 0, 1, 1, -7],
    "net_change_cash":          [691, 1534, 14247, 14478, 80751],
    "cash_end_incl_restricted": [1620, 3154, 17401, 17632, 98152],
}
CF_6M = {"6M25 (S1_6M)": None, "6M26 (S1_6M)": None}  # fill from screenshots -> derive 3Q25/3Q26

# ---------- KPIs / other disclosures ----------
KPI = {
    "customers_100k_ttm": {"Mar-25": 400, "Sep-25": 950, "Sep-26": 11900},
    "customers_1m_ttm_sep26": 1900, "customers_10m_ttm_sep26": 250,
    "nrr_sep26_pct": 900, "rpo_sep26": 13800, "rpo_12m_pct": 75,
    "headcount": {"Dec-24": 940, "Sep-26": 5300},
    "ttm_rev_per_employee_musd": {"Sep-25": 1.4, "Sep-26": 6.6},
    "top5_customer_rev_pct_9M26": 25,
    "rev_outside_top5_pct": {"1Q26": 64, "3Q26": 79},
    "policy_violating_rev_pct_9M26": [5, 7],
    "price_cut_impact": {"4Q25": -70, "3Q26": -600},
    "short_term_compute": {"9M26": 6500, "3Q26": 5000},
    "unrecognized_sbc_rsu": 24100, "unrecognized_sbc_other": 2100,
    "rsu_settlement_sbc_at_ipo": 14700, "rsu_tax_withholding_cash": 4300,
}
COMMIT = {  # L4086-4109
    "table_by_year": {"years": ["2026", "2027", "2028", "2029", "2030", "Thereafter", "Total"],
                      "operating_leases": [57, 303, 462, 445, 466, 2491, 4224],
                      "finance_leases": [121, 438, 422, 406, 390, 173, 1950],
                      "purchase_commitments": [5053, 28424, 43473, 46901, 44214, 145754, 313819],
                      "total": [5231, 29165, 44357, 47752, 45070, 148418, 319993]},
    "short_term_commitments": 17400, "leases_not_commenced": 451200,
    "post_sep30_commitments": 105700, "post_sep30_short_term": 6600,
    "aggregate_total": 900900, "unfixed_dollar_range": [150000, 175000],
    "terminable_or_contingent": 186200, "due_next_12m": 70700,
    "counterparties": {"Google CSP": 121300, "Google TPU add'l (unfixed)": [125000, 150000],
                       "Amazon": 110000, "SpaceXAI (up to)": 120500, "Microsoft (min)": 47200,
                       "Nscale (up to)": 44600, "Lambda": 41300, "Broadcom leases (rent ex-int)": 161200,
                       "AMD (unfixed, >)": 20000},
}
CAPITAL = {
    "ipo_price": 83.0, "ipo_primary_shares": 956351354, "private_placement_shares": 313253007,
    "shares_post_ipo_classA_N_approx": 13222000000,
    "net_proceeds": 104800, "net_proceeds_with_greenshoe": 117000,
    "liquidity_sep26": {"cash": 95562, "sti": 36283, "revolver_avail": 14800},
    "npa_capacity": {"Google 2026": 20000, "Amazon 2026": 15000, "Broadcom IP 2026": 42000},
}



# ---------- Partners: every role each counterparty plays ($M). Lines in the 424B4 ----------
PARTNERS = [
  # name, compute committed (fixed min or "up to"), basis, compute unfixed range, funding to Anthropic, sells Claude
  {"name": "Google",    "compute": 121300, "basis": "min, Apr-26–Jul-33 (L4121 p.191)", "unfixed": [125000, 150000],
   "funding": "NPA $20.0B → $10.0B after $10.0B private placement (L4028 p.188)", "sells": "Gemini Enterprise Agent Platform (L4881 p.226)"},
  {"name": "Amazon",    "compute": 110000, "basis": "min, May-26–Apr-36 (L4123 p.191)", "unfixed": None,
   "funding": "Notes $6.2B principal → ~1.84B shares (L3872 p.184); NPA $15.0B left (L10183 p.404)", "sells": "Amazon Bedrock (L4881 p.226)"},
  {"name": "Broadcom",  "compute": 161200, "basis": "TPU equipment rent ex-interest, finance leases (L4139 p.192)", "unfixed": None,
   "funding": "NPA up to $42.0B of 9% PIK notes, only to pay that rent (L10191 p.404); private placement (L35 p.1)", "sells": None},
  {"name": "SpaceXAI",  "compute": 120500, "basis": "up to, into 2029; ~$3.1B/month; cancellable on 90 days after Jan/Mar-27 (L4125 p.191)", "unfixed": None,
   "funding": None, "sells": None},
  {"name": "Microsoft", "compute": 47200,  "basis": "min ($49.2B max), Nov-26–Jun-33 (L4117 p.190)", "unfixed": None,
   "funding": "Private placement (L35 p.1)", "sells": "Microsoft Foundry (L4881 p.226)"},
  {"name": "Nscale",    "compute": 44600,  "basis": "up to, into 2033; pays as delivered (L4129 p.191)", "unfixed": None, "funding": None, "sells": None},
  {"name": "Lambda",    "compute": 41300,  "basis": "into 2034; $34.9B of it currently terminable (L4133 p.192)", "unfixed": None, "funding": None, "sells": None},
  {"name": "AMD",       "compute": None,   "basis": "no fixed $; >$20.0B if fully procured (L4127 p.191)", "unfixed": [20000, None],
   "funding": "Must buy up to $5.0B of stock at our election (purchased put, L9526 p.392); private placement (L35 p.1)", "sells": None},
  {"name": "NVIDIA",    "compute": None,   "basis": "GPUs behind SpaceXAI, Nscale, Lambda (L4125–4133)", "unfixed": None,
   "funding": "Private placement (L35 p.1)", "sells": None},
]
PRIVATE_PLACEMENT = {"total": 26000, "google": 10000,
  "buyers": ["AMD", "Broadcom", "Google", "Micron", "Microsoft", "NVIDIA", "TSMC"]}  # L35 p.1

# ---------- Shares: fully diluted bridge (cap table L740-775, p.37; outstanding L2439 p.133) ----------
SHARES = {
    "outstanding_A": 7583103996, "outstanding_N_ex_pbf": 4789697318,       # pro forma total row L765
    "of_which_ipo_primary": 956351354, "of_which_private_placement": 313253007,
    "public_benefit_fund": 846840960,                                         # Initial Public Benefit Issuance L370
    "amazon_rollover_notes": 1547676309,                                      # not in the 13.2B outstanding
    "donation_matching": 27991850 + 553441297,                               # Matching Issuance + Vested Matching Obligation
    "options_net_tsm": 1774342693 - 62208882,                                 # treasury stock method at $83, wtd strike $2.91
    "rsus": 1026660010 + 47041287,                                            # unvested at Sep-30 + granted after
    "acquisitions": 561963 + 848882 + 1590190,
    "fully_diluted_total": 7585256149 + 7766496616 + 1712133811 + 1073701297,  # additional-adjustments total row
    "donation_reserve_total": 933700000,                                      # L10618 p.415
    "options_wtd_strike": 2.91, "rsu_settlement_net_shares": 49754965, "rsu_settlement_withheld": 51578975,
    "pbf_step_pct": 2, "pbf_step_price_gain_pct": 50,                         # L370 / L2976 p.161
}

# ---------- derive & check ----------
def s(xs): return sum(x for x in xs)
checks = []
def ck(name, a, b, tol=2):
    checks.append((name, a, b, abs(a - b) <= tol))


_sh = SHARES
ck("shares outstanding = 13.22B", _sh["outstanding_A"] + _sh["outstanding_N_ex_pbf"] + _sh["public_benefit_fund"], 7583103996 + 5636538278, 0)
ck("fully diluted bridge foots", sum(_sh[k] for k in ["outstanding_A", "outstanding_N_ex_pbf", "public_benefit_fund", "amazon_rollover_notes",
   "donation_matching", "options_net_tsm", "rsus", "acquisitions"]), _sh["fully_diluted_total"], 0)
for k in ["revenue", "compute_infra", "personnel", "sales_mkt_partner", "other_opex_admin",
          "total_opex", "operating_income", "interest_income", "fv_notes_deriv_safe",
          "other_income_net", "tax", "net_income"]:
    ck(f"Q sum FY25 {k}", s(IS_Q[k][0:4]), IS_A[k][2])
    ck(f"Q sum 9M26 {k}", s(IS_Q[k][4:7]), IS_A[k][4])
    ck(f"Q sum 9M25 {k}", s(IS_Q[k][0:3]), IS_A[k][3])
for i, p in enumerate(A):
    opx = sum(IS_A[k][i] for k in ["compute_infra", "personnel", "bartz", "sales_mkt_partner", "other_opex_admin"])
    ck(f"{p} opex foot", opx, IS_A["total_opex"][i])
    ck(f"{p} func opex foot", sum(FUNC_A[k][i] for k in FUNC_A), IS_A["total_opex"][i])
    ck(f"{p} geo foot", REV_A["us"][i] + REV_A["international"][i], IS_A["revenue"][i])
    ck(f"{p} cfo foot", sum(CF[k][i] for k in list(CF)[:12]), CF["cfo"][i])
    ck(f"{p} cfi foot", sum(CF[k][i] for k in ["capex", "lease_prepayments", "sti_purchases", "sti_sales_maturities", "other_investing"]), CF["cfi"][i])
    ck(f"{p} net cash", CF["cfo"][i] + CF["cfi"][i] + CF["cff"][i] + CF["fx"][i], CF["net_change_cash"][i])
for j in [0, 1, 3]:
    ck(f"{B[j]} BS balance", BS["total_assets"][j], BS["total_liabilities"][j] + BS["redeemable_preferred"][j] + BS["total_equity"][j])
for i in range(5):
    ck(f"{FP[i]} func foot vs IS", sum(FUNC_Q[k][i] for k in FUNC_Q), [IS_Q["total_opex"][0]+IS_Q["total_opex"][1], IS_Q["total_opex"][2], IS_Q["total_opex"][3], IS_Q["total_opex"][4]+IS_Q["total_opex"][5], IS_Q["total_opex"][6]][i])
for j in range(4):  # subtotal foots incl. Jun-26
    ck(f"{B[j]} TCA foot", sum(BS[k][j] for k in ["cash", "st_investments", "accounts_receivable", "prepaid_other_ca"]), BS["total_current_assets"][j])
    ck(f"{B[j]} TA foot", sum(BS[k][j] for k in ["total_current_assets", "restricted_cash", "ppe_net", "op_lease_rou", "goodwill", "other_assets_nc"]), BS["total_assets"][j])
    ck(f"{B[j]} TCL foot", sum(BS[k][j] for k in ["ap_accrued_other_cl", "op_lease_liab_cur", "deferred_revenue"]), BS["total_current_liab"][j])
    ck(f"{B[j]} TL foot", sum(BS[k][j] for k in ["total_current_liab", "op_lease_liab_nc", "convertible_notes_fv", "other_nc_liab"]), BS["total_liabilities"][j])
# cross-statement: Jun->Sep convertible notes move must equal 3Q26 FV mark (no conversions in 3Q)
ck("Conv notes Jun->Sep = 3Q26 FV mark", BS["convertible_notes_fv"][3] - BS["convertible_notes_fv"][2], -IS_Q["fv_notes_deriv_safe"][6])
# Q3-26 balance sheet walk (estimate until 6M CF arrives)
BS_WALK_3Q26 = {k: BS[k][3] - BS[k][2] for k in BS if BS[k][2] is not None}
cash_sti_jun = BS["cash"][2] + BS["st_investments"][2] + BS["restricted_cash"][2]
cash_sti_sep = BS["cash"][3] + BS["st_investments"][3] + BS["restricted_cash"][3]
for i in range(7):
    ck(f"{Q[i]} adj OI rec", IS_Q["operating_income"][i] + NG_Q["sbc"][i] + NG_Q["noncash_charity"][i] + NG_Q["bartz"][i], NG_Q["adj_operating_income"][i])

# derived 4Q25 cash flow = FY25 - 9M25
CF_4Q25 = {k: CF[k][2] - CF[k][3] for k in CF if k != "cash_end_incl_restricted"}

rev = IS_Q["revenue"]
derived_q = {
    "qoq_growth_pct": [None] + [round((rev[i] / rev[i-1] - 1) * 100, 1) for i in range(1, 7)],
    "yoy_growth_pct": [None]*4 + [round((rev[i] / rev[i-4] - 1) * 100, 1) for i in range(4, 7)],
    "annualized_run_rate": [r * 4 for r in rev],
    "compute_pct_rev": [round(IS_Q["compute_infra"][i] / rev[i] * 100, 1) for i in range(7)],
    "rev_per_compute_usd": [round(rev[i] / IS_Q["compute_infra"][i], 2) for i in range(7)],
    "op_margin_pct": [round(IS_Q["operating_income"][i] / rev[i] * 100, 1) for i in range(7)],
    "adj_op_margin_pct": [round(NG_Q["adj_operating_income"][i] / rev[i] * 100, 1) for i in range(7)],
    "sbc_pct_rev": [round(NG_Q["sbc"][i] / rev[i] * 100, 1) for i in range(7)],
    "ttm_revenue": [None]*3 + [s(rev[i-3:i+1]) for i in range(3, 7)],
}
derived_a = {
    "gross_margin_func_pct": [round((1 - FUNC_A["cost_of_revenue"][i] / IS_A["revenue"][i]) * 100, 1) for i in range(5)],
    "rnd_pct_rev": [round(FUNC_A["r_and_d"][i] / IS_A["revenue"][i] * 100, 1) for i in range(5)],
    "fcf_simple": [CF["cfo"][i] + CF["capex"][i] + CF["lease_prepayments"][i] + CF["finance_lease_principal"][i] for i in range(5)],
}
out = dict(units="USD millions", source="Anthropic-PBC-424B4.md", quarters=Q, annual=A,
           income_statement_annual=IS_A, income_statement_quarterly=IS_Q,
           non_gaap_annual=NG_A, non_gaap_quarterly=NG_Q, functional_opex_annual=FUNC_A,
           revenue_splits_annual=REV_A, balance_sheet_dates=B, balance_sheet=BS, balance_sheet_detail=BS_DETAIL,
           pro_forma_sep26=PRO_FORMA_SEP26, cash_flow_periods=C, cash_flow=CF, cash_flow_4Q25_derived=CF_4Q25,
           cash_flow_6M_pending=CF_6M, kpis=KPI, commitments=COMMIT, capital=CAPITAL, shares=SHARES, partners=PARTNERS, private_placement=PRIVATE_PLACEMENT,
           functional_6M=FUNC_6M, functional_periods=FP, functional_quarterly=FUNC_Q,
           derived_quarterly=derived_q, derived_annual=derived_a, bs_walk_3Q26=BS_WALK_3Q26,
           jun26_apic_plus_aoci=JUN26_APIC_PLUS_AOCI)
here = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(here, "anthropic_dataset.json"), "w") as f:
    json.dump(out, f, indent=1)

bad = [c for c in checks if not c[3]]
print(f"checks: {len(checks)} run, {len(bad)} failed")
for c in bad: print("  FAIL", c)
for k, v in derived_q.items(): print(k, v)
for k, v in derived_a.items(): print(k, dict(zip(A, v)))
print("Jun-26 equity", BS["total_equity"][2], "APIC+AOCI", JUN26_APIC_PLUS_AOCI)
print("cash+STI+restricted Jun->Sep", cash_sti_jun, cash_sti_sep, cash_sti_sep-cash_sti_jun)
print("3Q26 BS walk", {k:v for k,v in BS_WALK_3Q26.items() if abs(v)>100})
for k in FUNC_Q: print("func", k, dict(zip(FP, FUNC_Q[k])))
print("gross margin by period", dict(zip(FP, [round((1-FUNC_Q["cost_of_revenue"][i]/REV_FP[i])*100,1) for i in range(5)])))
print("R&D % rev", dict(zip(FP, [round(FUNC_Q["r_and_d"][i]/REV_FP[i]*100,1) for i in range(5)])))
print("CF 4Q25 derived:", {k: CF_4Q25[k] for k in ["cfo", "capex", "cfi", "cff"]})
