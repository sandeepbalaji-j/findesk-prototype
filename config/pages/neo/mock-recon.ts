/**
 * Vernacle Technologies, the Vernacle app — September 2026, for three-way
 * reconciliation (20 Oct 2026). Everything is generated from one seeded
 * Chargewell billing day per day so every total ties: subscription billings
 * → settlement and payout reports → the HDFC statement.
 *
 * The brief's traps are placed on purpose, each named where it is set:
 * a ₹0.01 round-off, billings at month-end not yet paid, the Vernacle Kids
 * app's card report uploaded by mistake, a tax-inclusive "Sales" column, a
 * broken App Store summary, ₹10 that nobody explains, MDR on a zero-MDR
 * rail, a service fee that moved, an unknown payer, a related-party transfer
 * that is not a contra, an own-account transfer that is, a day already
 * booked invoice by invoice, a second copy of the statement, and a file that
 * isn't a report at all.
 *
 * DEV: in production these are the uploaded reports and the synced books;
 * none of this file ships.
 */

export const NANDHINI_ID = "nandhini";

export type ReconChannel =
  "card" | "upi" | "cash" | "zomato" | "swiggy" | "ownly";

export const CHANNELS: {
  id: ReconChannel;
  label: string;
  /** The platform collects the customer price and pays the GST on it, not Vernacle. */
  platform: boolean;
}[] = [
  { id: "card", label: "Card", platform: false },
  { id: "upi", label: "UPI", platform: false },
  { id: "cash", label: "Bank transfer", platform: false },
  { id: "zomato", label: "Google Play", platform: true },
  { id: "swiggy", label: "App Store", platform: true },
  { id: "ownly", label: "Edvault", platform: true },
];

export const RECEIVABLE: Record<ReconChannel, string> = {
  card: "Cobaltpay Card Receivable",
  upi: "Cobaltpay UPI Receivable",
  cash: "HDFC Collections A/c - 7720",
  zomato: "Google Play Receivable",
  swiggy: "App Store Receivable",
  ownly: "Edvault Receivable",
};

export const HDFC_LEDGER = "HDFC Current A/c - 0418";
export const ICICI_LEDGER = "ICICI Current A/c - 4105";
/** Cobaltpay merchant accounts: the Vernacle app's cards, the Kids app's, UPI AutoPay. */
export const CARD_MID = "96201256";
export const KIDS_CARD_MID = "96201257";
export const UPI_MID = "7710452";

/* -------------------------------------------------------------- helpers */

/** Paise in, rupees out, rounded the way the reports round. */
const r2 = (n: number) => Math.round(n * 100) / 100;
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
};
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
/** "8 Sep": the books' short date, the same in every browser's locale. */
export const dayLabel = (date: string) =>
  `${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1]}`;

/** mulberry32: the same September every load. */
const rng = (seed: number) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const rand = rng(51425);
const between = (lo: number, hi: number) => Math.round(lo + rand() * (hi - lo));

/* ------------------------------------------- Chargewell billings */

export type PosDay = {
  date: string;
  /** What each channel billed. Card, UPI and bank transfers include 18% GST. */
  sales: Record<ReconChannel, number>;
  /** GST inside the card, UPI and bank-transfer figures. */
  gst: number;
};

const DAYS = Array.from({ length: 49 }, (_, i) => addDays("2026-08-31", i)); // 31 Aug … 18 Oct

const POS_ALL: PosDay[] = DAYS.map((date) => {
  const weekend = [0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay());
  const lift = weekend ? 1.25 : 1;
  const sales: Record<ReconChannel, number> = {
    card: Math.round(between(24000, 36000) * lift),
    upi: Math.round(between(14000, 22000) * lift),
    cash: Math.round(between(8000, 14000) * lift),
    zomato: Math.round(between(70000, 95000) * lift),
    swiggy: Math.round(between(38000, 55000) * lift),
    ownly: Math.round(between(4000, 8000) * lift),
  };
  if (date === "2026-09-08") sales.card = 30384;
  const inclusive = sales.card + sales.upi + sales.cash;
  return { date, sales, gst: r2(inclusive - inclusive / 1.18) };
});

export { POS_ALL };
/** The billing export uploaded for September (31 Aug is August's books). */
export const POS_SEP = POS_ALL.filter((d) => d.date.startsWith("2026-09"));
export const POS_AUG_31 = POS_ALL[0];
/** October so far: the second run, 1–15 Oct. */
export const POS_OCT = POS_ALL.filter(
  (d) => d.date >= "2026-10-01" && d.date <= "2026-10-15"
);
/** A day's billings on a channel, whichever month it fell in. */
export const saleOn = (date: string, ch: ReconChannel) =>
  POS_ALL.find((d) => d.date === date)?.sales[ch] ?? 0;

/* ----------------------------------------- card and UPI AutoPay (Cobaltpay) */

export type DailySettlement = {
  channel: "card" | "upi";
  /** The day of the billings it settles. */
  saleDate: string;
  /** The day the money reaches the bank: T+1. */
  payDate: string;
  gross: number;
  mdr: number;
  gstOnMdr: number;
  net: number;
  /** The Cobaltpay merchant account it settles. */
  terminal: string;
};

const card: DailySettlement[] = POS_ALL.map((d) => {
  const gross = d.sales.card;
  const mdr = r2(gross * 0.018);
  const gstOnMdr = r2(mdr * 0.18);
  return {
    channel: "card",
    saleDate: d.date,
    payDate: addDays(d.date, 1),
    gross,
    mdr,
    gstOnMdr,
    net: r2(gross - mdr - gstOnMdr),
    terminal: CARD_MID,
  };
});

const upi: DailySettlement[] = POS_ALL.map((d) => {
  const gross = d.sales.upi;
  // AMT-06 trap: Cobaltpay charged 0.3% MDR on 17 Sep UPI AutoPay, a zero-MDR rail.
  const mdr = d.date === "2026-09-17" ? r2(gross * 0.003) : 0;
  const gstOnMdr = r2(mdr * 0.18);
  return {
    channel: "upi",
    saleDate: d.date,
    payDate: addDays(d.date, 1),
    gross,
    mdr,
    gstOnMdr,
    net: r2(gross - mdr - gstOnMdr),
    terminal: UPI_MID,
  };
});

export const CARD_SETTLEMENTS = card;
export const UPI_SETTLEMENTS = upi;

/**
 * IDN-03 trap: the Vernacle Kids app's card report (its own Cobaltpay
 * merchant account), uploaded by mistake. Its 12 Sep net equals the
 * Vernacle app's 12 Sep card credit to the paisa.
 */
export const KIDS_CARD: DailySettlement[] = [
  "2026-09-11",
  "2026-09-12",
  "2026-09-13",
].map((date, i) => {
  const main = card.find((c) => c.saleDate === date)!;
  const gross = i === 1 ? main.gross : between(18000, 26000);
  const mdr = r2(gross * 0.018);
  const gstOnMdr = r2(mdr * 0.18);
  return {
    channel: "card",
    saleDate: date,
    payDate: addDays(date, 1),
    gross,
    mdr,
    gstOnMdr,
    net: r2(gross - mdr - gstOnMdr),
    terminal: KIDS_CARD_MID,
  };
});

/* --------------------------------------------- weekly platform payouts */

export type Deduction = {
  kind: "commission" | "ads" | "gst-on-fees" | "tds" | "other" | "refund";
  label: string;
  /** Negative takes away, positive adds back. */
  amount: number;
};

export type Payout = {
  id: string;
  provider: "zomato" | "swiggy" | "ownly";
  /** Monday … Sunday of the billings it pays for. */
  from: string;
  to: string;
  payDate: string;
  gross: number;
  deductions: Deduction[];
  net: number;
  /** What the bank actually received (the traps live in the gap). */
  bank: number;
  utr?: string;
  /** The commission rate this payout charged. */
  rate?: number;
  /** DOC-05: the report's own summary, when it disagrees with its rows. */
  summaryGross?: number;
};

const weeks = [0, 1, 2, 3, 4, 5, 6].map((w) => ({
  from: addDays("2026-08-31", w * 7),
  to: addDays("2026-08-31", w * 7 + 6),
}));
const salesIn = (ch: ReconChannel, from: string, to: string) =>
  POS_ALL.filter((d) => d.date >= from && d.date <= to).reduce(
    (s, d) => s + d.sales[ch],
    0
  );

const ADS = [12000, 9500, 15000, 11000, 10500, 9800, 12500];
const REFUNDS = [1240.5, 0, 860, 0, 0, 540, 0];

/** Google Play pays each Mon–Sun week on the Wednesday after, net of its service fee. */
export const PLAY_PAYOUTS: Payout[] = weeks.map((w, i) => {
  const gross = salesIn("zomato", w.from, w.to);
  // AMT-06 trap: the fourth week's service fee is 22%, not the usual 18%.
  const rate = i === 3 ? 0.22 : 0.18;
  const fee = r2(gross * rate);
  const ads = ADS[i];
  const gst = r2((fee + ads) * 0.18);
  const tds = r2(gross * 0.001);
  const other = i === 0 ? 130 : 0;
  const refund = REFUNDS[i];
  const net = r2(gross - fee - ads - gst - tds - other + refund);
  const deductions: Deduction[] = [
    { kind: "commission", label: "Service fee", amount: -fee },
    { kind: "ads", label: "Store promotion", amount: -ads },
    { kind: "gst-on-fees", label: "GST on fees (18%)", amount: -gst },
    { kind: "tds", label: "TDS u/s 194-O (0.1%)", amount: -tds },
    ...(other
      ? [
          {
            kind: "other" as const,
            label: "Chargeback fee",
            amount: -other,
          },
        ]
      : []),
    ...(refund
      ? [
          {
            kind: "refund" as const,
            label: "Refund reversal",
            amount: refund,
          },
        ]
      : []),
  ];
  return {
    id: `GPL-W${36 + i}`,
    provider: "zomato",
    from: w.from,
    to: w.to,
    payDate: addDays(w.to, 3),
    gross,
    deductions,
    net,
    // AMT-03 trap: the first week arrives ₹0.01 short.
    bank: i === 0 ? r2(net - 0.01) : net,
    utr: `UTIBN${26090 + i * 7}${String(51425 + i).padStart(6, "0")}`,
    rate,
  };
});

/** The App Store (Apple) pays on the Thursday after; no UTR printed. */
export const APPSTORE_PAYOUTS: Payout[] = weeks.map((w, i) => {
  const gross = salesIn("swiggy", w.from, w.to);
  const fee = r2(gross * 0.2);
  const gst = r2(fee * 0.18);
  const tds = r2(gross * 0.001);
  const net = r2(gross - fee - gst - tds);
  return {
    id: `APL-${w.from.slice(5).replace("-", "")}`,
    provider: "swiggy",
    from: w.from,
    to: w.to,
    payDate: addDays(w.to, 4),
    gross,
    deductions: [
      { kind: "commission", label: "Commission (20%)", amount: -fee },
      { kind: "gst-on-fees", label: "GST on commission (18%)", amount: -gst },
      { kind: "tds", label: "TDS u/s 194-O (0.1%)", amount: -tds },
    ],
    net,
    // SUS trap: the third week lands ₹10.00 short with no line to explain it.
    bank: i === 2 ? r2(net - 10) : net,
    rate: 0.2,
    // DOC-05 trap: the second week's summary sheet is ₹130 above its rows.
    summaryGross: i === 1 ? gross + 130 : undefined,
  };
});

/**
 * Edvault resells Vernacle plans at zero commission in its launch year and
 * pays the Monday after each week as "Quillnet Eduservices", its operating
 * company — a name nobody at Vernacle would recognise. No report is
 * uploaded for it.
 */
export const EDVAULT_PAYOUTS: Payout[] = weeks.map((w) => {
  const gross = salesIn("ownly", w.from, w.to);
  return {
    id: `EDV-${w.from.slice(5).replace("-", "")}`,
    provider: "ownly",
    from: w.from,
    to: w.to,
    payDate: addDays(w.to, 1),
    gross,
    deductions: [],
    net: gross,
    bank: gross,
  };
});

/* -------------------------------------------------------- the statement */

export type StatementRow = {
  key: string;
  date: string;
  narration: string;
  amount: number;
  side: "D" | "C";
};

const stmt: StatementRow[] = [];
const push = (
  date: string,
  narration: string,
  amount: number,
  side: "D" | "C"
) =>
  date <= "2026-10-15" &&
  stmt.push({
    key: `r${stmt.length + 1}`,
    date,
    narration,
    amount: r2(amount),
    side,
  });

card.forEach((c) =>
  push(
    c.payDate,
    `NEFT CR COBALTPAY CARD STL MID ${c.terminal} ${dayLabel(c.saleDate).toUpperCase()}`,
    c.net,
    "C"
  )
);
upi.forEach((u) =>
  push(
    u.payDate,
    `NEFT CR COBALTPAY UPI STL MID ${UPI_MID} ${u.saleDate.replace(/-/g, "")}`,
    u.net,
    "C"
  )
);
PLAY_PAYOUTS.forEach((p) =>
  push(p.payDate, `NEFT CR ${p.utr} GOOGLE PLAY PAYOUT`, p.bank, "C")
);
APPSTORE_PAYOUTS.forEach((p) =>
  push(p.payDate, "NEFT CR APPLE APP STORE PROCEEDS", p.bank, "C")
);
EDVAULT_PAYOUTS.forEach((p) =>
  push(p.payDate, "NEFT CR QUILLNET EDUSERVICES PVT LTD", p.bank, "C")
);

/**
 * Schools and corporates pay their licence invoices by NEFT into the HDFC
 * collections account ·7720. It sweeps to the current account Mondays and
 * Thursdays in hundreds; the rest stays behind as the account's float.
 */
export const CASH_DEPOSITS: {
  date: string;
  amount: number;
  from: string;
  to: string;
}[] = [];
{
  const days = POS_ALL.filter((d) => d.date >= "2026-09-01");
  let since = days[0].date;
  let held = 0;
  days.forEach((d, i) => {
    held += d.sales.cash;
    const dow = new Date(`${d.date}T00:00:00Z`).getUTCDay();
    if ((dow === 1 || dow === 4) && i > 0) {
      const amount = Math.floor(held / 100) * 100;
      CASH_DEPOSITS.push({ date: d.date, amount, from: since, to: d.date });
      held -= amount;
      since = addDays(d.date, 1);
    }
  });
}
CASH_DEPOSITS.forEach((c) =>
  push(c.date, "SWEEP FR HDFC COLL AC XX7720", c.amount, "C")
);

/** Bank debits, each with what history says it is (when it says anything). */
export const DEBITS: { date: string; narration: string; amount: number }[] = [
  {
    date: "2026-09-01",
    narration: "NEFT DR TERRACEWORKS PROPERTIES RENT SEP",
    amount: 185000,
  },
  { date: "2026-09-05", narration: "BESCOM BILLPAY 7710045821", amount: 48620 },
  { date: "2026-09-07", narration: "UPI DR VOXLANE VOICEOVER", amount: 32480 },
  {
    date: "2026-09-10",
    narration: "NEFT DR AEROLITH WEB SERVICES",
    amount: 41300,
  },
  { date: "2026-09-14", narration: "UPI DR VOXLANE VOICEOVER", amount: 29950 },
  {
    date: "2026-09-15",
    narration: "GST PMT CPIN 26092900012345",
    amount: 62450,
  },
  // IDN-04 trap: a sister concern (the course-content studio), not the company's own account.
  {
    date: "2026-09-18",
    narration: "NEFT DR VERNACLE STUDIOS LTD",
    amount: 75000,
  },
  { date: "2026-09-20", narration: "NEFT DR PINGWISE MESSAGING OTP", amount: 18900 },
  { date: "2026-09-21", narration: "UPI DR VOXLANE VOICEOVER", amount: 34110 },
  // Contra: the company's own ICICI account, confirmed in setup.
  {
    date: "2026-09-25",
    narration: "IMPS TO ICICI XX4105 OWN AC",
    amount: 200000,
  },
  // S6 trap: nothing in history explains this one.
  { date: "2026-09-26", narration: "POS 4521XXXX AMAZON PAY", amount: 2349 },
  { date: "2026-09-28", narration: "UPI DR VOXLANE VOICEOVER", amount: 31260 },
  { date: "2026-09-30", narration: "SALARY BULK NEFT 28 TUTORS", amount: 342000 },
  { date: "2026-09-30", narration: "SMS ALERT CHARGES", amount: 59 },
  /* October so far (the second run). The Amazon Pay and Vernacle Studios lines return,
     so what was learned in September shows. */
  {
    date: "2026-10-01",
    narration: "NEFT DR TERRACEWORKS PROPERTIES RENT OCT",
    amount: 185000,
  },
  { date: "2026-10-05", narration: "UPI DR VOXLANE VOICEOVER", amount: 30840 },
  { date: "2026-10-06", narration: "BESCOM BILLPAY 7710045821", amount: 46910 },
  { date: "2026-10-08", narration: "POS 4521XXXX AMAZON PAY", amount: 1875 },
  { date: "2026-10-09", narration: "NEFT DR PINGWISE MESSAGING OTP", amount: 18900 },
  {
    date: "2026-10-10",
    narration: "NEFT DR AEROLITH WEB SERVICES",
    amount: 39650,
  },
  {
    date: "2026-10-11",
    narration: "NEFT DR VERNACLE STUDIOS LTD",
    amount: 50000,
  },
  { date: "2026-10-12", narration: "UPI DR VOXLANE VOICEOVER", amount: 33120 },
];
DEBITS.forEach((d) => push(d.date, d.narration, d.amount, "D"));

stmt.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
/** Every row HDFC ·0418 printed, 1 Sep – 15 Oct. */
export const STATEMENT_ALL = stmt;
/** The September statement, in Banking from the start. */
export const STATEMENT_ROWS = stmt.filter((r) => r.date <= "2026-09-30");
/** Rows of a statement covering these dates. */
export const statementBetween = (from: string, to: string) =>
  stmt.filter((r) => r.date >= from && r.date <= to);

/* --------------------------------------------------- what the books hold */

/**
 * DUP-04 trap: the accountant entered 8 Sep's card billings invoice by
 * invoice, so no daily card voucher may be made for that day.
 */
export const BOOKED_BILLWISE = [
  { date: "2026-09-08", channel: "card" as const, bills: 23 },
];

/** Receivables open on 31 Aug, from the books: August's last billings. */
export const OPENING_RECEIVABLES = CHANNELS.filter((c) => c.id !== "cash").map(
  (c) => ({
    channel: c.id,
    ref: `31-Aug ${c.label.toLowerCase()}`,
    amount: POS_AUG_31.sales[c.id],
  })
);

/* ------------------------------------------------------------ the files */

export type ReconFile = {
  name: string;
  /** What the file actually is, as the reader would identify it. */
  kind:
    | "pos"
    | "card-mpr"
    | "upi-payout"
    | "zomato"
    | "swiggy"
    | "statement"
    | "not-a-report";
  /** Which app's merchant account a report belongs to. */
  outlet?: "main" | "kids";
  size: string;
  /** The days a report covers, when they aren't September's. */
  from?: string;
  to?: string;
};

export const RECON_SAMPLE_FILES: ReconFile[] = [
  {
    name: "chargewell-billing-export-sep26.xlsx",
    kind: "pos",
    outlet: "main",
    size: "84 KB",
  },
  {
    name: "cobaltpay-card-mid96201256-sep26.xlsx",
    kind: "card-mpr",
    outlet: "main",
    size: "212 KB",
  },
  {
    name: "cobaltpay-card-mid96201257-kids-sep26.xlsx",
    kind: "card-mpr",
    outlet: "kids",
    size: "64 KB",
  },
  {
    name: "cobaltpay-upi-mid7710452-sep26.csv",
    kind: "upi-payout",
    outlet: "main",
    size: "38 KB",
  },
  {
    name: "googleplay-earnings-dev51425-w36-w39.xlsx",
    kind: "zomato",
    outlet: "main",
    size: "156 KB",
  },
  {
    name: "appstore-proceeds-sep26.xlsx",
    kind: "swiggy",
    outlet: "main",
    size: "98 KB",
  },
  { name: "hdfc-0418-stmt-sep26.pdf", kind: "statement", size: "310 KB" },
  { name: "cafeteria-bill-12sep.jpg", kind: "not-a-report", size: "1.2 MB" },
];

/** The statement that closes September: what arrived 1–7 Oct. */
export const CLOSE_STATEMENT: ReconFile = {
  name: "hdfc-0418-stmt-1-7oct26.pdf",
  kind: "statement",
  size: "61 KB",
  from: "2026-10-01",
  to: "2026-10-07",
};

/** October's reports, 1–15 Oct: the same formats as September's. */
export const RECON_OCT_FILES: ReconFile[] = [
  {
    name: "chargewell-billing-export-1-15oct26.xlsx",
    kind: "pos",
    outlet: "main",
    size: "46 KB",
    from: "2026-10-01",
    to: "2026-10-15",
  },
  {
    name: "cobaltpay-card-mid96201256-1-15oct26.xlsx",
    kind: "card-mpr",
    outlet: "main",
    size: "108 KB",
    from: "2026-10-01",
    to: "2026-10-15",
  },
  {
    name: "cobaltpay-upi-mid7710452-1-15oct26.csv",
    kind: "upi-payout",
    outlet: "main",
    size: "21 KB",
    from: "2026-10-01",
    to: "2026-10-15",
  },
  {
    name: "googleplay-earnings-dev51425-w40-w41.xlsx",
    kind: "zomato",
    outlet: "main",
    size: "79 KB",
    from: "2026-09-28",
    to: "2026-10-11",
  },
  {
    name: "appstore-proceeds-1-15oct26.xlsx",
    kind: "swiggy",
    outlet: "main",
    size: "52 KB",
    from: "2026-09-21",
    to: "2026-10-11",
  },
  {
    name: "hdfc-0418-stmt-1-15oct26.pdf",
    kind: "statement",
    size: "118 KB",
    from: "2026-10-01",
    to: "2026-10-15",
  },
];

export const reconFileNamed = (name: string) =>
  [...RECON_SAMPLE_FILES, CLOSE_STATEMENT, ...RECON_OCT_FILES].find(
    (f) => f.name === name
  );

/* ---------------------------------------------- history, for the policy */

export type HistoryPattern = {
  id: string;
  family: string;
  /** The policy it fills, said plainly. */
  value: string;
  support: number;
  consistency: number;
  examples: string[];
  /** Breaks a tax or integrity rule: never copied (ENT-03). */
  breaks?: string;
  /** Asked whatever the evidence: a company fact the books can't prove. */
  confirm?: string;
};

/** Read from Jun–Aug 2026 vouchers in Vernacle's ERP. */
export const HISTORY_PATTERNS: HistoryPattern[] = [
  {
    id: "sales.granularity",
    family: "Sales posting",
    value: "One Sales voucher per day per payment channel",
    support: 92,
    consistency: 1,
    examples: ["SV/VRN/0814/C", "SV/VRN/0814/U", "SV/VRN/0815/G"],
  },
  {
    id: "sales.basis.card",
    family: "Gross or net",
    value: "Card and UPI sales at gross; MDR booked in the receipt",
    support: 184,
    consistency: 0.98,
    examples: ["RV/VRN/0815/C", "RV/VRN/0816/U"],
  },
  {
    id: "sales.basis.platform",
    family: "Gross or net",
    value: "Google Play and App Store sales booked at the payout (net)",
    support: 26,
    consistency: 1,
    examples: ["SV/VRN/0819/G", "SV/VRN/0826/A"],
    breaks:
      "Sales must be booked at gross (ENT-03). Booking the payout hides ₹3–4 lakh a month of store fees and promotion, and the TDS credit under 194-O.",
  },
  {
    id: "channel_map",
    family: "Debtor per channel",
    value:
      "Cobaltpay Card Receivable, Cobaltpay UPI Receivable, Google Play Receivable, App Store Receivable",
    support: 210,
    consistency: 0.97,
    examples: ["RV/VRN/0815/C", "RV/VRN/0819/G"],
  },
  {
    id: "channel_map.ownly",
    family: "Debtor per channel",
    value: "Edvault: no receipts in history. Template default, Edvault Receivable",
    support: 0,
    consistency: 0,
    examples: [],
  },
  {
    id: "charge_map.mdr",
    family: "Charge treatment",
    value: "MDR to MDR Charges, GST on MDR to Input CGST / SGST",
    support: 61,
    consistency: 0.97,
    examples: ["RV/VRN/0812/C", "RV/VRN/0813/C"],
  },
  {
    id: "receipt.allocation",
    family: "Bill allocation",
    value: "Agst Ref by billing date (oldest first on the rest)",
    support: 40,
    consistency: 0.7,
    examples: ["RV/VRN/0819/G", "RV/VRN/0826/A"],
  },
  {
    id: "bank_rules",
    family: "Bank narration → ledger",
    value:
      "Rent → Rent, BESCOM → Electricity, VOXLANE → Voxlane Voiceover (creditor), AEROLITH → Aerolith Web Services (creditor), GST PMT → GST Payable, PINGWISE → Messaging & OTP Charges, SALARY → Salaries, SMS → Bank Charges",
    support: 54,
    consistency: 0.96,
    examples: ["PV/VRN/0801/01", "PV/VRN/0805/02"],
  },
  {
    id: "terminals",
    family: "Merchant accounts and apps",
    value: `Cobaltpay MID ${CARD_MID} → Vernacle app, MID ${KIDS_CARD_MID} → Vernacle Kids`,
    support: 120,
    consistency: 1,
    examples: ["RV/VRN/0815/C", "RV/KDS/0815/C"],
  },
  {
    id: "contra_rules",
    family: "Contra and sweeps",
    value: `Sweeps from HDFC Collections ·7720 → Contra; transfers to ICICI ·4105 → Contra`,
    support: 30,
    consistency: 0.93,
    examples: ["CV/VRN/0804/01", "CV/VRN/0825/01"],
    confirm:
      "ICICI ·4105 must be confirmed as the company's own account before any transfer to it is booked as a contra (IDN-02).",
  },
  {
    id: "entity.cost_centres",
    family: "Cost centres",
    value: "Not enabled in ERP",
    support: 0,
    consistency: 1,
    examples: [],
  },
];
