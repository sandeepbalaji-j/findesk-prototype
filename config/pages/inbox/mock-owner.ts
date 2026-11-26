/**
 * Owner dashboard series (9 Nov 2026): FY 26–27 month-ends, April to
 * September, per company. August and September match the MIS postings in
 * mock-dashboard.ts exactly (revenue, cost of goods, operating expenses), so
 * the dashboard and the MIS export agree. Earlier months are demo history.
 * Freight (device fulfilment) carries the September jump the rest of the prototype tells
 * (Tillwave: ₹42L in August, ₹68L in September).
 *
 * DEV: GET /api/dashboard/owner?companyUuid=… returns these month-end
 * totals from the ledger (P&L groups, bank and party balances).
 */
export type OwnerMonth = {
  month: string; // "2026-09"
  label: string; // "Sep"
  revenue: number;
  cogs: number;
  opex: { payroll: number; freight: number; power: number; rent: number; other: number };
  cashIn: number;
  cashOut: number;
  bank: number; // closing bank balance
  debtors: number; // closing receivables
  creditors: number; // closing payables
};

const L = 100000; // one lakh
const CR = 10000000; // one crore
const M = ["Apr", "May", "Jun", "Jul", "Aug", "Sep"];

const build = (
  rows: [number, number, number, number, number, number, number, number, number, number, number, number][]
): OwnerMonth[] =>
  rows.map(([rev, cogs, payroll, freight, power, rent, other, cin, cout, bank, deb, cred], i) => ({
    month: `2026-${String(i + 4).padStart(2, "0")}`,
    label: M[i],
    revenue: rev,
    cogs,
    opex: { payroll, freight, power, rent, other },
    cashIn: cin,
    cashOut: cout,
    bank,
    debtors: deb,
    creditors: cred,
  }));

/**
 * Tillwave (cloud POS + POS hardware). A software company's cost sits in
 * people, not goods (UI audit, 10 Nov 2026: an 11.8% gross margin read as a
 * trading business). ₹50 Cr a month moved from cost of goods to payroll, the
 * same in every month, so revenue, net profit, cash and every month-on-month
 * move are unchanged; gross margin is now 61.8% in September (64.2% in August).
 */
const SHAKUN = build([
  //  revenue     cogs        payroll  freight  power    rent    other    cash in     cash out    bank       debtors    creditors
  [86 * CR, 22.4 * CR, 5180 * L, 36 * L, 52 * L, 18 * L, 74 * L, 84 * CR, 81 * CR, 31.5 * CR, 41 * CR, 36 * CR],
  [91 * CR, 26.9 * CR, 5182 * L, 38 * L, 55 * L, 18 * L, 77 * L, 88 * CR, 86 * CR, 33.5 * CR, 43 * CR, 37 * CR],
  [94 * CR, 29.6 * CR, 5185 * L, 39 * L, 58 * L, 18 * L, 80 * L, 92 * CR, 90.5 * CR, 35 * CR, 44.5 * CR, 38 * CR],
  [97 * CR, 32.3 * CR, 5188 * L, 41 * L, 60 * L, 18 * L, 83 * L, 95 * CR, 93 * CR, 37 * CR, 46 * CR, 39 * CR],
  [100 * CR, 35.8 * CR, 5190 * L, 42 * L, 62 * L, 18 * L, 268 * L, 95 * CR, 91 * CR, 41 * CR, 48 * CR, 41 * CR],
  [100 * CR, 38.2 * CR, 5192 * L, 68 * L, 64 * L, 18 * L, 288 * L, 92 * CR, 94 * CR, 39 * CR, 52 * CR, 44 * CR],
]);

/** Northlark Software (observability SaaS): fatter margins, slower collections. */
const ACME = build([
  [22 * CR, 14.9 * CR, 160 * L, 18 * L, 42 * L, 12 * L, 128 * L, 21 * CR, 20 * CR, 9.5 * CR, 18 * CR, 11 * CR],
  [23.5 * CR, 15.8 * CR, 162 * L, 19 * L, 44 * L, 12 * L, 133 * L, 22 * CR, 21.5 * CR, 10 * CR, 19.5 * CR, 11.5 * CR],
  [24.5 * CR, 16.5 * CR, 165 * L, 20 * L, 45 * L, 12 * L, 138 * L, 23 * CR, 22.5 * CR, 10.5 * CR, 21 * CR, 12 * CR],
  [25.5 * CR, 17.1 * CR, 168 * L, 21 * L, 46 * L, 12 * L, 143 * L, 24 * CR, 23.5 * CR, 11 * CR, 22.5 * CR, 12.5 * CR],
  [27 * CR, 18 * CR, 170 * L, 22 * L, 47 * L, 12 * L, 199 * L, 25 * CR, 23 * CR, 13 * CR, 24.5 * CR, 13 * CR],
  [28.5 * CR, 19.5 * CR, 176 * L, 30 * L, 49 * L, 12 * L, 253 * L, 27 * CR, 28 * CR, 12 * CR, 26.5 * CR, 14 * CR],
]);

export const OWNER_SERIES: Record<string, OwnerMonth[]> = {
  shakun: SHAKUN,
  acme: ACME,
};

export const OPEX_LABEL: Record<keyof OwnerMonth["opex"], string> = {
  payroll: "Payroll",
  freight: "Logistics",
  power: "Power and fuel",
  rent: "Rent",
  other: "Other overheads",
};

/** Receivable ageing at 30 Sep for a company with no live overdue data. */
export const OWNER_AGEING: Record<string, { bucket: string; amount: number }[]> = {
  shakun: [
    { bucket: "Not due", amount: 38 * CR },
    { bucket: "1–30", amount: 9.5 * CR },
    { bucket: "31–60", amount: 3.2 * CR },
    { bucket: "61–90", amount: 0.9 * CR },
    { bucket: "90+", amount: 0.4 * CR },
  ],
  acme: [
    { bucket: "Not due", amount: 15 * CR },
    { bucket: "1–30", amount: 5.5 * CR },
    { bucket: "31–60", amount: 3 * CR },
    { bucket: "61–90", amount: 2.2 * CR },
    { bucket: "90+", amount: 0.8 * CR },
  ],
};
