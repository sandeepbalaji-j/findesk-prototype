/**
 * Enterprise-depth party masters (10 Nov 2026). The hand-written ledgers in
 * mock-chart-of-accounts.ts carry the stories (Vellum's bills, Rivermart's
 * receivable…); these widen each company's book to the supplier and customer
 * base a business of its size actually keeps.
 *
 * Every name, address, PAN and GSTIN here is FICTIONAL. GSTINs are built from
 * a made-up PAN (fourth letter C company / F firm, fifth letter = the name's
 * first letter) with a valid check digit, so validation behaves as it would
 * on real masters. Balances and transaction counts are deterministic.
 *
 * DEV: part of GET /api/accounts/coa-list-v2 for the company.
 */
export type EnterpriseParty = {
  id: string;
  name: string;
  /** "C" company · "F" partnership firm · "L" LLP (PAN fourth letter C/F, LLP as F). */
  kind: "C" | "F" | "L";
  side: "creditor" | "debtor";
  stateCode: string;
  state: string;
  city: string;
  line1: string;
  pincode: string;
  creditDays: number;
  /** What they supply or buy, for the contact line. */
  what: string;
};

const CH = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const checkDigit = (s14: string) => {
  let t = 0;
  for (let i = 0; i < 14; i++) {
    const p = CH.indexOf(s14[i]) * (i % 2 === 0 ? 1 : 2);
    t += Math.floor(p / 36) + (p % 36);
  }
  return CH[(36 - (t % 36)) % 36];
};
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const L = "ABCDEFGHJKLMNPRSTUVWXYZ";

/** A fictional PAN for a name: three letters, entity letter, name initial, four digits, a letter. */
export const panFor = (name: string, kind: EnterpriseParty["kind"]) => {
  const h = hash(name);
  const a = L[h % L.length] + L[(h >> 5) % L.length] + L[(h >> 10) % L.length];
  const initial = name.replace(/^(M\/s\.?|The)\s+/i, "")[0].toUpperCase();
  const digits = String(1000 + (h % 9000));
  return `${a}${kind === "C" ? "C" : "F"}${initial}${digits}${L[(h >> 15) % L.length]}`;
};
export const gstinFor = (stateCode: string, pan: string) => {
  const s = `${stateCode}${pan}1Z`;
  return s + checkDigit(s);
};

const P = (
  id: string, name: string, kind: EnterpriseParty["kind"], side: EnterpriseParty["side"],
  stateCode: string, state: string, city: string, line1: string, pincode: string, creditDays: number, what: string
): EnterpriseParty => ({ id, name, kind, side, stateCode, state, city, line1, pincode, creditDays, what });

/* Tillwave — POS hardware and SaaS: component makers, EMS, packaging,
   freight, testing, cloud, recruitment and facilities in; retail chains,
   QSR brands, cafés and pharmacies out. */
const TILLWAVE: EnterpriseParty[] = [
  P("ent-embertek-ems", "Embertek EMS Pvt Ltd", "C", "creditor", "33", "Tamil Nadu", "Sriperumbudur", "Plot 12, SIPCOT Industrial Park, Phase II", "602105", 60, "PCB assembly and box build"),
  P("ent-quartzline", "Quartzline Semiconductors India Pvt Ltd", "C", "creditor", "36", "Telangana", "Hyderabad", "Unit 4, Fab City, Srisailam Highway", "501359", 45, "SoCs and memory"),
  P("ent-voltcell", "Voltcell Energy Pvt Ltd", "C", "creditor", "24", "Gujarat", "Ahmedabad", "Plot 55, Sanand GIDC-II", "382110", 45, "Li-ion battery packs"),
  P("ent-glassbay", "Glassbay Touch Panels Ltd", "C", "creditor", "09", "Uttar Pradesh", "Noida", "Plot C-14, Sector 63", "201301", 60, "Capacitive touch panels"),
  P("ent-moldcraft", "Moldcraft Polymers Pvt Ltd", "C", "creditor", "29", "Karnataka", "Bengaluru", "No. 61, Bommasandra Industrial Area", "560099", 60, "Injection-moulded enclosures"),
  P("ent-thermalix", "Thermalix Print Mechanisms Pvt Ltd", "C", "creditor", "33", "Tamil Nadu", "Hosur", "SIPCOT Phase II, Mookandapalli", "635126", 60, "Thermal print mechanisms"),
  P("ent-cablenest", "Cablenest Interconnects Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Pune", "Plot 34, Bhosari MIDC, J Block", "411026", 45, "Cable harnesses and adapters"),
  P("ent-boxwell", "Boxwell Corrugators", "F", "creditor", "29", "Karnataka", "Hoskote", "KIADB Hoskote Industrial Area, Plot 112", "562114", 30, "Corrugated shipper cartons"),
  P("ent-printloop", "Printloop Labels LLP", "L", "creditor", "29", "Karnataka", "Bengaluru", "Sy. No. 48, Peenya 2nd Stage", "560058", 15, "Labels and printed inserts"),
  P("ent-testgrid", "Testgrid Labs Pvt Ltd", "C", "creditor", "29", "Karnataka", "Bengaluru", "Electronics City Phase 1, Hosur Road", "560100", 30, "BIS and RF compliance testing"),
  P("ent-cloudfold", "Cloudfold Technologies Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Mumbai", "Lodha Supremus, Annie Besant Road, Worli", "400018", 45, "CDN and edge hosting"),
  P("ent-parcelpoint", "Parcelpoint Express Pvt Ltd", "C", "creditor", "29", "Karnataka", "Bengaluru", "No. 8, Old Madras Road, KR Puram", "560036", 15, "Device courier and returns pickup"),
  P("ent-freightgrid", "Freightgrid Logistics Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Bhiwandi", "Gala 3, Mankoli Naka, Dapode", "421302", 30, "Bhiwandi fulfilment freight"),
  P("ent-talentbridge", "Talentbridge Search LLP", "L", "creditor", "29", "Karnataka", "Bengaluru", "Prestige Meridian, MG Road", "560001", 30, "Engineering recruitment"),
  P("ent-signalpath", "Signalpath Instruments Pvt Ltd", "C", "creditor", "24", "Gujarat", "Vadodara", "GIDC Makarpura, Shed 17", "390010", 30, "Test jigs and calibration"),
  P("ent-tidyspace", "Tidyspace Facility Services Pvt Ltd", "C", "creditor", "29", "Karnataka", "Bengaluru", "2nd Floor, 80 Feet Road, HSR Layout", "560102", 30, "Security and housekeeping"),
  P("ent-shieldwise", "Shieldwise Insurance Brokers Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Mumbai", "Unit 9B, Kamala Mills, Lower Parel", "400013", 7, "Stock-in-transit and cyber cover"),
  P("ent-brightlane", "Brightlane Brand Communications Pvt Ltd", "C", "creditor", "29", "Karnataka", "Bengaluru", "No. 14, Cunningham Road", "560052", 45, "Retail trade-show and digital campaigns"),
  P("ent-eventloop", "Eventloop Experiences Pvt Ltd", "C", "creditor", "07", "Delhi", "New Delhi", "Okhla Industrial Area Phase III", "110020", 15, "Retail tech expo stalls"),
  P("ent-fixpoint", "Fixpoint Device Repairs", "F", "creditor", "29", "Karnataka", "Bengaluru", "No. 21, SP Road", "560002", 30, "Board-level repair and spares"),
  P("ent-northgate", "Northgate Supermarkets Pvt Ltd", "C", "debtor", "29", "Karnataka", "Hubballi", "Deshpande Nagar, Club Road", "580029", 21, "North Karnataka supermarket chain"),
  P("ent-seabreeze", "Seabreeze Bakehouse", "F", "debtor", "29", "Karnataka", "Mangaluru", "Balmatta Road, Hampankatta", "575001", 15, "Bakery and café chain"),
  P("ent-greenbasket", "Greenbasket Consumer Stores Ltd", "C", "debtor", "27", "Maharashtra", "Kolhapur", "Shahupuri 4th Lane", "416001", 30, "Cooperative retail chain, 64 stores"),
  P("ent-spicetrail", "Spicetrail Biryani House", "F", "debtor", "33", "Tamil Nadu", "Chennai", "2nd Avenue, Anna Nagar", "600040", 21, "QSR chain, 22 counters"),
  P("ent-bytebite", "Bytebite Foods Pvt Ltd", "C", "debtor", "36", "Telangana", "Hyderabad", "Plot 211, Kukatpally Housing Board", "500072", 30, "Delivery-first QSR brand"),
  P("ent-cartwheel", "Cartwheel Supermarkets Pvt Ltd", "C", "debtor", "29", "Karnataka", "Bengaluru", "No. 5, 100 Feet Road, Indiranagar", "560038", 45, "Supermarket chain, 38 stores"),
  P("ent-riverstone", "Riverstone Hotels & Resorts Ltd", "C", "debtor", "37", "Andhra Pradesh", "Visakhapatnam", "Beach Road, Siripuram", "530003", 30, "Hotel cafés and bars"),
  P("ent-crumbly", "Crumbly Sweets & Snacks Pvt Ltd", "C", "debtor", "36", "Telangana", "Hyderabad", "Road No. 12, Banjara Hills", "500034", 30, "Sweet-shop chain, 41 stores"),
  P("ent-tidewater", "Tidewater Pharmacies LLP", "L", "debtor", "32", "Kerala", "Kochi", "MG Road, Ravipuram", "682016", 30, "Pharmacy chain"),
  P("ent-brewhaus", "Brewhaus Coffee Co Pvt Ltd", "C", "debtor", "29", "Karnataka", "Bengaluru", "80 Feet Road, Koramangala 5th Block", "560095", 30, "Specialty coffee chain"),
  P("ent-stylecart", "Stylecart Fashion Stores", "F", "debtor", "27", "Maharashtra", "Pune", "FC Road, Shivajinagar", "411004", 21, "Apparel retail, 18 stores"),
  P("ent-daymart", "Daymart Retail Chain Pvt Ltd", "C", "debtor", "23", "Madhya Pradesh", "Bhopal", "MP Nagar Zone II", "462011", 45, "Central India convenience stores"),
];

/* Northlark Software — observability SaaS: colocation, servers, network,
   contractors, recruitment, events, legal, audit and office space in;
   banks, e-commerce, mobility and media platforms out. */
const NORTHLARK: EnterpriseParty[] = [
  P("ent-tessera-colo", "Tessera Colocation Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Navi Mumbai", "Plot GEN-2, TTC Industrial Area, Rabale", "400701", 30, "Colocation racks and cross-connects"),
  P("ent-gridmetal", "Gridmetal Servers India Pvt Ltd", "C", "creditor", "33", "Tamil Nadu", "Chennai", "Plot 18, Oragadam Industrial Corridor", "602105", 60, "GPU servers and storage"),
  P("ent-packetline", "Packetline Networks Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Pune", "Cybercity Tower 5, Magarpatta City", "411013", 30, "Leased lines and IP transit"),
  P("ent-stackforge", "Stackforge Consulting LLP", "L", "creditor", "29", "Karnataka", "Bengaluru", "12th Main, HAL 2nd Stage, Indiranagar", "560038", 30, "Kubernetes and SRE contractors"),
  P("ent-hirewell", "Hirewell Talent Solutions Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Pune", "ICC Trade Tower, Senapati Bapat Road", "411016", 30, "Engineering recruitment"),
  P("ent-summitstage", "Summitstage Events Pvt Ltd", "C", "creditor", "29", "Karnataka", "Bengaluru", "BIEC, Tumakuru Road, Madavara", "562123", 30, "Conference booths and DevOps meetups"),
  P("ent-lexmora", "Lexmora Legal LLP", "L", "creditor", "27", "Maharashtra", "Mumbai", "Express Towers, Nariman Point", "400021", 30, "Contracts and IP counsel"),
  P("ent-ledgerwise", "Ledgerwise Advisors LLP", "L", "creditor", "27", "Maharashtra", "Pune", "Lane 4, Prabhat Road, Erandwane", "411004", 30, "Statutory audit and tax"),
  P("ent-workloft", "Workloft Spaces Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Pune", "Panchshil Tech Park, Yerawada", "411006", 7, "Office lease and managed space"),
  P("ent-kitbag", "Kitbag Merchandise", "F", "creditor", "27", "Maharashtra", "Pune", "Hadapsar Industrial Estate, Shed 14", "411013", 30, "Branded swag"),
  P("ent-safeharbor", "Safeharbor Insurance Brokers Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Mumbai", "Peninsula Business Park, Lower Parel", "400013", 7, "Cyber and D&O cover"),
  P("ent-voltguard", "Voltguard Power Systems Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Pune", "Akurdi Station Road", "411035", 30, "UPS and precision cooling AMC"),
  P("ent-laptopia", "Laptopia Rentals Pvt Ltd", "C", "creditor", "24", "Gujarat", "Ahmedabad", "SG Highway, Thaltej", "380059", 30, "Laptop leasing"),
  P("ent-swiftmile", "Swiftmile Couriers Pvt Ltd", "C", "creditor", "27", "Maharashtra", "Pune", "Hinjewadi Road, Wakad", "411057", 15, "Hardware courier"),
  P("ent-vikrant-motors", "Vikrant Motors Ltd", "C", "debtor", "27", "Maharashtra", "Pune", "Mumbai-Pune Highway, Pimpri", "411018", 60, "Connected-vehicle platform"),
  P("ent-kosmos-bank", "Kosmos Bank Ltd", "C", "debtor", "27", "Maharashtra", "Mumbai", "G Block, Bandra Kurla Complex", "400051", 45, "Private bank, payments reliability"),
  P("ent-shopnest", "Shopnest Commerce Pvt Ltd", "C", "debtor", "29", "Karnataka", "Bengaluru", "Embassy Tech Village, Outer Ring Road", "560103", 30, "E-commerce marketplace"),
  P("ent-fleetwise", "Fleetwise Mobility Ltd", "C", "debtor", "33", "Tamil Nadu", "Chennai", "Guindy Industrial Estate", "600032", 60, "Ride-hailing and fleet telematics"),
  P("ent-ultrapay", "Ultrapay Payments Pvt Ltd", "C", "debtor", "07", "Delhi", "New Delhi", "Nehru Place", "110019", 45, "Payment gateway"),
  P("ent-medisphere", "Medisphere Hospitals Ltd", "C", "debtor", "36", "Telangana", "Hyderabad", "HITEC City, Madhapur", "500081", 60, "Hospital chain IT"),
  P("ent-streamwave", "Streamwave Media Pvt Ltd", "C", "debtor", "27", "Maharashtra", "Mumbai", "MIDC Marol, Andheri East", "400093", 45, "OTT streaming"),
  P("ent-railgrid", "Railgrid Infotech Ltd", "C", "debtor", "09", "Uttar Pradesh", "Noida", "Sector 62", "201309", 90, "Rail ticketing platform"),
];

export const ENTERPRISE_PARTIES: Record<string, EnterpriseParty[]> = {
  shakun: TILLWAVE,
  acme: NORTHLARK,
};
