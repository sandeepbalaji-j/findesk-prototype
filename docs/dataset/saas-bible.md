# SaaS dataset bible (10 Nov 2026)

Project: ~/Downloads/AIA-2.0-Final-main (Next 14 prototype of an Indian accounting product, all data mocked).
Goal: the dataset becomes software product companies with professional, brand-style fictional names and
realistic domains (.com / .io / .in — no `.example`). Keep real INFRASTRUCTURE: banks and IFSC lists, GST
portal, utilities (BESCOM, MSEDCL, BSNL), Tally / Zoho Books / Zoho Corporation, Amazon Pay, Google Play and
Apple App Store (as payment platforms), real cities/areas/buildings in addresses.

## Hard rules
1. Keep every id, date, voucher number, amount, quantity×rate maths, and record count. Change names, items,
   descriptions, ledgers, HSN/SAC, narrations, comments, emails/domains, file names inside data, industry copy.
2. Prefer replacement items that carry the SAME GST rate as the line they replace (so totals stay).
   5%: GTA freight, economy air travel, outdoor catering/ cafeteria meals (no ITC). 18%: almost everything a
   software company buys (cloud, SaaS, hardware, laptops, contractors, recruitment, ads, rent, AMC, legal, audit,
   courier, telecom, housekeeping, security). If a rate MUST change (e.g. a 5% goods sale becomes an 18% SaaS
   sale), keep the GRAND TOTAL (the cash amount) fixed and re-derive sub-total, tax and lines so that payments,
   bank matches and receivables elsewhere still tie; lines must still sum, tax must be the exact slab share,
   intra-state = CGST+SGST, inter-state = IGST.
3. Every number must still reconcile. Type-check must pass: `npx tsc --noEmit -p .`.
4. Parties: use the GLOBAL NAME MAP below for any name in it (already applied mechanically by a global rename
   — you will see the NEW names in files). For other party names in your files, invent brand-style tech-ish
   names (short coined/compound English words, e.g. "Ledgerline", "Cobaltpay", "Vantry Labs"), never a real
   company, never Indian-SME style ("Sri X Traders") unless it's a tiny local vendor where that is plausible —
   even then prefer professional. Domains: lowercase brand + .com/.in/.io, e.g. `billing@movewell.in`.
5. Write comments and copy in normal prose. Don't touch files outside your assigned list; if you find a needed
   change elsewhere, report it instead.
6. GSTIN rules: 2-digit state code + PAN + entity digit + "Z" + check char. PAN = 3 letters + entity letter
   (C company, F firm, L LLP, G govt) + name initial + 4 digits + letter. Checksum tool:
   `python3 /private/tmp/claude-501/-Users-sandeepbalaji/edea1181-0468-4bf6-b67d-314d3e237e2f/scratchpad/tools/gstin.py`
   (import `gstin(state, pan)` from it). If you rename a party so its initial changes, recompute its PAN/GSTIN.

## The three clients (ids unchanged)
- `shakun` → **Tillwave Technologies Ltd** ("Tillwave", tillwave.com). Cloud POS & retail-operations platform
  (SaaS) that also ships its own POS hardware kits (Android POS terminals, handheld billing devices, thermal
  printers, scanners, cash drawers, kitchen display screens) to retail and restaurant chains. HQ Bengaluru
  (Karnataka, GSTIN 29). Device assembly + fulfilment centre at **Hoskote** (replaces the old Harihar plant;
  the HRH-* ids stay). Revenue ₹1,180 Cr, 1,240 people. Sells: SaaS subscriptions (SAC 997331), implementation
  & onboarding (998313), AMC/support (998713), POS hardware (HSN 847050 POS terminals, 844332 printers,
  847160 scanners, 847330 parts) — all 18%. Buys: device components (mainboards/EMS, displays, batteries,
  enclosures), cartons/packaging, freight & courier, cloud (Aerolith Web Services), SaaS tools, laptops,
  office rent, power, telecom, housekeeping, cafeteria, ads, recruitment, contractors.
  Branches: Karnataka HQ (Bengaluru), Maharashtra Branch (Mumbai sales + Bhiwandi fulfilment), Gujarat Office
  (Ahmedabad), Chennai Engineering Centre (Tamil Nadu), Hyderabad Office (Telangana).
  CIN U62011KA2004PLC034871, PAN AAWCT8421F.
- `acme` → **Northlark Software Ltd** ("Northlark", northlark.io). Observability & incident-response platform
  for engineering teams (pure SaaS). HQ Pune (Maharashtra 27). ₹318 Cr, 860 people. Sells: annual SaaS
  licences, usage overage, professional services, training — 18% domestic; export of services to US/EU
  customers under LUT (zero-rated, IGST 0). Buys: cloud & data-centre colocation, GPUs/servers, SaaS tools,
  laptops, contractors, recruitment, events/conferences, office lease, legal/audit, insurance.
  Branches: Pune HQ, Hinjewadi Engineering Centre, Pune Shared Services, Ahmedabad Support Centre,
  Chennai R&D Centre, Bengaluru Sales Office. Books carry Equity Share Capital.
  CIN U62012MH2012PLC115822, PAN AABCN5582A.
- `nandhini` → **Vernacle Technologies Pvt Ltd** ("Vernacle", vernacle.com). Consumer language-learning
  subscription app. HQ Bengaluru. ₹64 Cr, 420 people. Sells subscriptions (18%, SAC 999293/998431) through:
  cards and UPI AutoPay on its web checkout via payment gateway **Cobaltpay** (fictional; settles T+1/T+2 net
  of MDR + GST on MDR), direct bank transfer from schools/corporates (B2B licences), **Google Play** and
  **Apple App Store** (platforms that collect the customer price and remit the tax, then pay out net of
  commission), and **Edvault** (fictional ed-tech marketplace that resells Vernacle plans). A second app,
  **Vernacle Kids**, has its own merchant account (replaces the old second outlet). The old POS export is
  now a billing-system export from **Chargewell** (fictional subscription billing).
  CIN U62011KA2011PTC058342, PAN AADCV5532H.

## GLOBAL NAME MAP (old → new; role)
Customers (Tillwave): Raghava Retail Ltd → Rivermart Retail Ltd · Saptak Retail Ltd → Shelfwise Retail Ltd ·
Hamsa Hospitality Ltd → Harbourleaf Hospitality Ltd · Varenya Food Services Ltd → Velvetbean Cafés Ltd ·
Ashvin Distribution Ltd → Arclight Distribution Ltd.
Customers (Northlark): Tarang Motors Ltd → Torqline Motors Ltd · Mehrotra & Mehrotra Ltd → Meridian Mobility Ltd ·
Tarang Projects Ltd → Terravista Projects Ltd · Bhairav Forge Ltd → Boltline Systems Ltd ·
Mehta Engineering Works → Meshworks Engineering.
Vendors: Deccan Infotech Pvt Ltd → Devonix Infotech Pvt Ltd (laptops/desktops; "Vyom ProDesk" → "Devonix
WorkPro") · Akasha Web Services India Pvt Ltd → Aerolith Web Services India Pvt Ltd (cloud) ·
Avani Perfoclay Ltd → Arcwire Electronics Ltd (EMS / mainboard assembly, Gujarat) ·
Hyderabad Hexane Traders → Halcyon Display Technologies (touch displays, Hyderabad) ·
Aditi Wellfoods Ltd → Aerowave Components Ltd (chipsets, radio modules, batteries) ·
Tarang Steel Ltd → Tessellate Datacentres Ltd (colocation, racks, power) ·
Vasudha Packaging Pvt Ltd → Vellum Packaging Pvt Ltd · Shubham Packaging Ltd → Stackbox Packaging Ltd ·
Bharani Telenet Ltd → Brightwire Networks Ltd (ISP, leased lines) · Blue Dawn Express Ltd → Bluestride Express Ltd ·
Malhar Logistics Ltd → Movewell Logistics Ltd · Om Sai Logistics → Orbitlane Logistics ·
Vijaya Roadlines Ltd → Vantage Freightlines Ltd · Hamsa Logistics Ltd → Hexalane Logistics Ltd ·
Ekanta Software Services Ltd → Emberstack Software Ltd · Ekatva Broadcast Network (India) Ltd → Echowave Media
Network (India) Ltd · Bhoomi Facility Services India Ltd → Bayleaf Facility Services India Ltd ·
Ashvin Facilities Ltd → Amberleaf Facilities Ltd (cafeteria) · Shital Cooling Ltd → Snowline Cooling Ltd ·
Kamath Brothers Ltd → Keyframe Labs Ltd · Srikar Bearings India Ltd → Sparkline Analytics India Ltd ·
Tejas Thermal Ltd → Tensorgrid Ltd · Chandak Power India Ltd → Corelight Power India Ltd (UPS / power backup) ·
Gomati Agro Resources Ltd → Gridleaf Resources Ltd · Infra Buildcon Pvt Ltd → Infracore Buildtech Pvt Ltd ·
Tejomaya Systems LLP → Tidepool Systems LLP · Varenya Legal LLP → Verdant Legal LLP ·
Mandi Cash & Carry India Pvt Ltd → Marketbay Cash & Carry India Pvt Ltd ·
Sri Basaveshwara Engineering Works → Baseline Engineering Services · Sri Manjunatha Hardware & Tools →
Rackline Hardware & Tools · Krishna Computers & Peripherals → Keystone Computers & Peripherals ·
Bengaluru Industrial Gases → Workspring Office Supplies · Sri Durga Filling Station → Metro Fuel Point ·
Sannidhi Food Services Ltd → Vernacle Studios Ltd (related party of Vernacle).
Recon platforms: Zaika Eats → Google Play · Swaadly → App Store · Oota → Edvault · Petpooja → Chargewell ·
HDFC card/UPI acquiring → Cobaltpay.
