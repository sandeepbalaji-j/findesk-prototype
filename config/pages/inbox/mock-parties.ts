/**
 * Who the inbox's documents are from and to — as the documents print them.
 *
 * Keyed by the name the inbox carries on the item (`vendor` on a bill,
 * `customer` on a sales invoice), so the facsimile and the AP sheet can print a
 * party's own GSTIN, PAN and address instead of one shared placeholder.
 *
 * Fictional company names, apart from real infrastructure (BESCOM, Zoho), and
 * fictional identifiers. Every GSTIN is well-formed and passes the GSTN check
 * digit, carries the state code of the address beside it, and embeds a PAN
 * whose fourth letter is the entity type (C company, F firm, G government) and
 * whose fifth is the name's initial. CINs follow the MCA format the same way,
 * with an NIC code that fits the business. None belongs to a real business.
 *
 * DEV: the supplier block comes from extraction (GSTIN, address) and the
 * vendor master; the company block from GET /api/organisations/current.
 */

export type PrintedParty = {
  /** As registered, when it differs from the name the inbox uses. */
  legalName?: string;
  gstin: string;
  address: string;
  cin?: string;
};

export const MOCK_PARTIES: Record<string, PrintedParty> = {
  "Devonix Infotech Pvt Ltd": {
    gstin: "29AAZCD6511X1Z7",
    address: "Divyashree Greens, Koramangala Inner Ring Road, Bengaluru 560071",
    cin: "U46510KA2000PTC929742",
  },
  "Arcwire Electronics Ltd": {
    gstin: "24AAGCA6469H1ZJ",
    address: "Plot 14, Sanand GIDC-II, Ahmedabad, Gujarat 382110",
    cin: "U26100GJ1996PLC486753",
  },
  "Bangalore Electricity Supply Company Ltd": {
    gstin: "29AATGB3268E1Z2",
    address: "K.R. Circle, Bengaluru 560001",
    cin: "U40109KA2002SGC538438",
  },
  "Baseline Engineering Services": {
    gstin: "29AAZFB4268Y1ZR",
    address: "Shed 14, KIADB Hoskote Industrial Area, Hoskote 562114",
  },
  "Brightwire Networks Ltd": {
    gstin: "29AAJCB1145Q1Z7",
    address: "Divyashree Towers, Bannerghatta Road, Bengaluru 560029",
    cin: "L61100KA1995PLC615382",
  },
  "Vellum Packaging Pvt Ltd": {
    gstin: "29AACCV2705H1ZD",
    address:
      "Plot 41, KIADB Hoskote Industrial Area, Phase 2, Old Madras Road, Hoskote 562114",
    cin: "U17021KA2009PTC377191",
  },
  "Zoho Corporation Pvt Ltd": {
    gstin: "33AAZCZ4115G1ZZ",
    address: "Estancia IT Park, Vallancherry, Chengalpattu, Tamil Nadu 603202",
    cin: "U72200TN2010PTC431618",
  },
  "Emberstack Software Ltd": {
    gstin: "29AARCE4812L1Z2",
    address: "AMR Tech Park II, Hosur Main Road, Bengaluru 560068",
    cin: "U62011KA1991PLC447993",
  },
  "Bluestride Express Ltd": {
    gstin: "29AADCB8023E1ZV",
    address: "Bluestride Centre, Airport Road, Bengaluru 560017",
    cin: "L53200KA1991PLC673651",
  },
  "Echowave Media Network (India) Ltd": {
    gstin: "29AARCE5665H1ZY",
    address: "Prestige Obelisk, Kasturba Road, Bengaluru 560001",
    cin: "L60200KA1999PLC923219",
  },
  "Bayleaf Facility Services India Ltd": {
    gstin: "29AADCB4835R1Z0",
    address: "No. 18, 2nd Floor, Lalbagh Road, Bengaluru 560027",
    cin: "U81100KA2002PLC904147",
  },
  "Metro Fuel Point": {
    gstin: "29AATFM4860U1ZW",
    address: "Old Madras Road, near Kolathur Gate, Hoskote 562114",
  },
  "Workspring Office Supplies": {
    gstin: "29AAGFW6515R1Z9",
    address: "No. 63, 3rd Phase, Peenya Industrial Area, Bengaluru 560058",
  },
  "Orbitlane Logistics": {
    gstin: "29AADFO2776E1Z4",
    address: "No. 8, Logistics Park, Old Madras Road, Hoskote 562114",
  },
  "Marketbay Cash & Carry India Pvt Ltd": {
    gstin: "29AAJCM3476H1Z1",
    address: "No. 26/3, Industrial Suburb, Yeshwanthpur, Bengaluru 560022",
    cin: "U51909KA2003PTC872076",
  },
  "Aerowave Components Ltd": {
    gstin: "24AAJCA5301F1Z7",
    address: "Aerowave Park, GIDC Electronics Estate, Sector 25, Gandhinagar, Gujarat 382025",
    cin: "L26109GJ1999PLC196295",
  },
  "Snowline Cooling Ltd": {
    gstin: "29AAGCS6522N1ZS",
    address: "Snowline House, 22 Cunningham Road, Bengaluru 560052",
    cin: "L28192KA1989PLC914055",
  },
  "Halcyon Display Technologies": {
    gstin: "36AAVFH1486M1ZK",
    address: "Plot 9, Electronics Manufacturing Cluster, Raviryal, Hyderabad, Telangana 501359",
  },
  "Rackline Hardware & Tools": {
    gstin: "29AAFFR1923J1Z1",
    address: "No. 18, SP Road, Bengaluru 560002",
  },
  "Keystone Computers & Peripherals": {
    gstin: "29AAJFK2056E1ZD",
    address: "No. 412, 1st Floor, National Market, SP Road, Bengaluru 560002",
  },
  "Amberleaf Facilities Ltd": {
    gstin: "29AAWCA1813A1ZT",
    address: "No. 11, Whitefield Main Road, Bengaluru 560066",
  },
  "Tessellate Datacentres Ltd": {
    gstin: "27AABCT6460U1ZH",
    address: "Tessellate PNQ1, Hinjewadi Phase 3, Pune 411057",
    cin: "U63110MH2014PLC254870",
  },
  // customers
  "Harbourleaf Hospitality Ltd": {
    legalName: "Harbourleaf Hospitality Ltd",
    gstin: "29AAZCH6289B1ZT",
    address: "Harbourleaf Grand, 41 Residency Road, Bengaluru 560025",
    cin: "U55101KA2011PLC267458",
  },
  "Velvetbean Cafés Ltd": {
    gstin: "29AAFCV8267R1Z4",
    address: "No. 1, 4th Block, Jayanagar, Bengaluru 560011",
    cin: "U55204KA2004PLC583440",
  },
  "Rivermart Retail Ltd": {
    gstin: "27AATCR8983C1ZM",
    address:
      "Plot No. C-1, TTC Industrial Area, Navi Mumbai, Maharashtra 400701",
    cin: "U52190MH1999PLC241964",
  },
  "Arclight Distribution Ltd": {
    legalName: "Arclight Distribution Ltd",
    gstin: "29AAFCA8764Y1Z9",
    address: "Plot 22, Yeshwanthpur Industrial Suburb, Bengaluru 560022",
  },
  "Shelfwise Retail Ltd": {
    gstin: "29AAYCS1040D1Z8",
    address: "Shelfwise House, 12 Hosur Road, Bommanahalli, Bengaluru 560068",
  },
};

export const partyNamed = (name?: string | null): PrintedParty | undefined =>
  name ? MOCK_PARTIES[name] : undefined;

const GSTIN_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * State code + PAN → a full GSTIN with the GSTN check digit, for a party the
 * directory does not hold. Entity number 1, the usual for a first registration.
 */
export const gstinFor = (stateCode: string, pan: string) => {
  const body = `${stateCode}${pan}1Z`;
  const sum = [...body].reduce((total, char, index) => {
    const value = GSTIN_CHARS.indexOf(char) * (index % 2 ? 2 : 1);
    return total + Math.floor(value / 36) + (value % 36);
  }, 0);
  return body + GSTIN_CHARS[(36 - (sum % 36)) % 36];
};

// Fictitious, checksum-valid identities for the Phase 2/3 demo cast.
Object.assign(MOCK_PARTIES, {
  "Stackbox Packaging Ltd": {
    gstin: gstinFor("29", "AAACS7342J"),
    address: "Plot 18, KIADB Hoskote Industrial Area, Karnataka 562114",
  },
  "Hexalane Logistics Ltd": {
    gstin: gstinFor("29", "AAACH7362J"),
    address: "Logistics Park, NH-75, Hoskote, Karnataka 562114",
  },
  "Keyframe Labs Ltd": {
    gstin: gstinFor("29", "AAACK7342J"),
    address: "Embassy Golf Links, Domlur, Bengaluru, Karnataka 560071",
  },
  "Movewell Logistics Ltd": {
    gstin: gstinFor("27", "AAACM7342J"),
    address: "Talawade IT Park Road, Pune, Maharashtra 411062",
  },
  "Boltline Systems Ltd": {
    gstin: gstinFor("27", "AAACB7342J"),
    address: "Commerzone IT Park, Yerawada, Pune, Maharashtra 411006",
  },
  "Torqline Motors Ltd": {
    gstin: gstinFor("27", "AAACT7342J"),
    address: "Pimpri Industrial Area, Pune, Maharashtra 411018",
  },
  "Kestrel Engines Ltd": {
    gstin: gstinFor("27", "AAACK7352J"),
    address: "Kestrel Campus, Hadapsar, Pune, Maharashtra 411013",
  },
  "Rivermart Retail Ltd": {
    gstin: gstinFor("29", "AAACR7342J"),
    address: "Whitefield, Bengaluru, Karnataka 560066",
  },
  // Dex voucher entry: the Hoskote batch's two vendors not yet in masters.
  "Vantage Freightlines Ltd": {
    gstin: gstinFor("29", "AABCV3609C"),
    address: "Giriraj Annexe, Circuit House Road, Hubballi, Karnataka 580029",
  },
  "KPR Cargo Movers": {
    gstin: gstinFor("29", "AAKFK2231M"),
    address: "No. 42, Old Madras Road, Hoskote, Karnataka 562114",
  },
});
/** The tenant's own registration, keyed by the prototype's company id. */
export const MOCK_OWN_REGISTRATION: Record<
  string,
  { legalName: string; gstin: string; state: string; address: string }
> = {
  shakun: {
    legalName: "Tillwave Technologies Ltd",
    gstin: "29AAWCT8421F1ZQ",
    state: "Karnataka",
    address: "Bagmane Tech Park, CV Raman Nagar, Bengaluru 560093",
  },
  acme: {
    legalName: "Northlark Software Ltd",
    gstin: "27AABCN5582A1ZN",
    state: "Maharashtra",
    address: "Tower B, Panchshil Business Park, Baner, Pune 411045",
  },
};
