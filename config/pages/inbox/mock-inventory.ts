import type {
  InventoryOptions,
  StockItemDetail,
  ThirdPartySyncStatus,
} from "@/types/pages/inbox/inventory";

/**
 * Inventory mock data for Tillwave Technologies: the POS hardware it assembles
 * at Hoskote and ships to retail and restaurant chains, the components that go
 * into it, packaging, refurbished returns and assembly stores. Shaped as the
 * API returns it (camelCase).
 *
 * DEV: GET /api/inventory-masters/items?companyId=… → MOCK_STOCK_ITEMS (list)
 * DEV: GET /api/inventory-masters/items/:itemUuid → one MOCK_STOCK_ITEMS entry
 * DEV: GET /api/inventory-masters/items/options?companyId=… → MOCK_INVENTORY_OPTIONS
 * DEV: GET /api/accounting-masters/hsn-sac?cursor=…&search=… → MOCK_INVENTORY_OPTIONS.hsnSac
 */

export const GODOWN = {
  main: "gdn-0001-main-location",
  factory: "gdn-0002-factory-tumakuru",
  peenya: "gdn-0003-warehouse-peenya",
  mysuru: "gdn-0004-depot-mysuru",
} as const;

const GROUP = {
  primary: "primary",
  finished: "grp-0001-finished-goods",
  raw: "grp-0002-raw-material",
  packing: "grp-0003-packing-material",
  byProducts: "grp-0004-by-products",
  stores: "grp-0005-stores-spares",
} as const;

const CATEGORY = {
  na: "not_applicable",
  edible: "cat-0001-edible-oils",
  crude: "cat-0002-crude-oils",
  packing: "cat-0003-packing",
  byProducts: "cat-0004-by-products",
  consumables: "cat-0005-consumables",
} as const;

const UNIT = {
  na: "not_applicable",
  nos: "uom-0001-nos",
  tin: "uom-0002-tin",
  ltr: "uom-0003-ltr",
  kgs: "uom-0004-kgs",
  mt: "uom-0005-mt",
  pcs: "uom-0006-pcs",
  box: "uom-0007-box",
} as const;

export const MOCK_INVENTORY_OPTIONS: InventoryOptions = {
  groups: [
    { label: "Primary", value: GROUP.primary },
    { label: "Finished Goods", value: GROUP.finished },
    { label: "Components", value: GROUP.raw },
    { label: "Packing Material", value: GROUP.packing },
    { label: "Refurbished & Returns", value: GROUP.byProducts },
    { label: "Stores & Spares", value: GROUP.stores },
  ],
  categories: [
    { label: "Not Applicable", value: CATEGORY.na },
    { label: "POS Hardware", value: CATEGORY.edible },
    { label: "Electronic Components", value: CATEGORY.crude },
    { label: "Packing", value: CATEGORY.packing },
    { label: "Refurbished & Scrap", value: CATEGORY.byProducts },
    { label: "Consumables", value: CATEGORY.consumables },
  ],
  units: [
    { label: "Not Applicable", value: UNIT.na },
    { label: "Nos", value: UNIT.nos },
    { label: "Set", value: UNIT.tin },
    { label: "Ltr", value: UNIT.ltr },
    { label: "Kgs", value: UNIT.kgs },
    { label: "Lot", value: UNIT.mt },
    { label: "Pcs", value: UNIT.pcs },
    { label: "Box", value: UNIT.box },
  ],
  hsnSac: [
    { value: "847050", label: "847050 - Point-of-sale terminals and cash registers" },
    { value: "847160", label: "847160 - Input units: barcode scanners, keyboards" },
    { value: "844332", label: "844332 - Printers connectable to a computer (thermal receipt printers)" },
    { value: "847290", label: "847290 - Other office machines (cash drawers)" },
    { value: "847330", label: "847330 - Parts and accessories of POS and computing machines" },
    { value: "852352", label: "852352 - Smart cards (NFC staff cards)" },
    { value: "852990", label: "852990 - Display modules and parts for displays" },
    { value: "850760", label: "850760 - Lithium-ion accumulators and cells" },
    { value: "854442", label: "854442 - Insulated cables and connectors, up to 1,000 V" },
    { value: "854911", label: "854911 - Electronic waste and scrap" },
    { value: "481190", label: "481190 - Thermal paper rolls" },
    { value: "482110", label: "482110 - Printed labels of paper or paperboard" },
    { value: "481910", label: "481910 - Cartons and boxes of corrugated paper or paperboard" },
    { value: "481920", label: "481920 - Folding cartons of non-corrugated paperboard" },
    { value: "482369", label: "482369 - Moulded pulp trays and inserts" },
    { value: "392010", label: "392010 - Film and sheets of polymers of ethylene" },
    { value: "391590", label: "391590 - Plastic waste and regrind" },
    { value: "392690", label: "392690 - Other articles of plastics (cable ties)" },
    { value: "290512", label: "290512 - Propan-2-ol (isopropyl alcohol)" },
  ],
  godowns: [
    { label: "Main Location", value: GODOWN.main },
    { label: "Hoskote Fulfilment Centre", value: GODOWN.factory },
    { label: "Warehouse - Peenya", value: GODOWN.peenya },
    { label: "Returns Depot - Whitefield", value: GODOWN.mysuru },
  ],
};

type Seed = {
  id: string;
  name: string;
  under: string;
  category: string;
  unit: string;
  /** Unit items: quantity and rate. Not Applicable: `value` only. */
  qty?: number;
  rate?: number;
  value?: number;
  /** [godown, quantity] — or [godown, amount] for a Not Applicable unit. */
  godowns?: [string, number][];
  hsn?: string;
  /** Total GST %, split half and half into CGST and SGST. null inherits. */
  gst?: number | null;
  gstApplicable?: boolean;
  sync: ThirdPartySyncStatus;
  postedAt?: string;
  error?: string;
  usedInVoucher?: boolean;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

const build = (seed: Seed): StockItemDetail => {
  const unitless = seed.unit === UNIT.na;
  const qty = unitless ? 0 : (seed.qty ?? 0);
  const rate = unitless ? 0 : (seed.rate ?? 0);
  const value = unitless ? (seed.value ?? 0) : round2(qty * rate);
  const split =
    seed.godowns ?? (value ? [[GODOWN.main, unitless ? value : qty]] : []);
  const gstApplicable = seed.gstApplicable ?? true;
  const custom = gstApplicable && seed.gst != null;
  const half = custom ? String((seed.gst as number) / 2) : "";
  return {
    itemUuid: seed.id,
    name: seed.name,
    underUuid: seed.under,
    categoryUuid: seed.category,
    unitUuid: seed.unit,
    gstApplicability: gstApplicable ? "applicable" : "not_applicable",
    setAlterGst: custom,
    setAlterHsnSac: !!seed.hsn,
    gstDetailSource: custom ? "custom" : "company_or_stock_group",
    taxabilityType: "taxable",
    taxType: custom ? "cgst_sgst_utgst" : "",
    igstRate: "",
    cgstRate: half,
    sgstUgstRate: half,
    cessValuationType: "not_applicable",
    cessRatePercent: "",
    cessRatePerUnit: "",
    applicableDate: custom ? "2025-09-22" : null,
    applicableForReverseCharge: false,
    eligibleForInputTaxCredit: true,
    typeOfSupply: "goods",
    hsnSac: seed.hsn ?? "",
    quantity: unitless || !qty ? "" : String(qty),
    rate: unitless || !rate ? "" : String(rate),
    openingBalanceValue: value ? String(value) : "",
    godownAllocations: split.map(([godownUuid, n], index) => ({
      id: `${seed.id}-alloc-${index}`,
      godownUuid,
      quantity: unitless ? 0 : n,
      rate: unitless ? 0 : rate,
      discount: 0,
      amount: unitless ? n : round2(n * rate),
    })),
    isUomEditable: !seed.usedInVoucher,
    thirdPartySyncStatus: seed.sync,
    thirdPartyPostingDate: seed.postedAt,
    thirdPartyProduct: "ERP",
    thirdPartySyncError: seed.error,
  };
};

const SEEDS: Seed[] = [
  // Finished goods
  {
    id: "itm-0001-rso-15l-tin",
    name: "Tillwave Scan S1 Barcode Scanner",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.nos,
    qty: 420,
    rate: 2140,
    godowns: [
      [GODOWN.factory, 300],
      [GODOWN.peenya, 120],
    ],
    hsn: "847160",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-12T10:42:18+05:30",
    usedInVoucher: true,
  },
  {
    id: "itm-0002-rso-1l-pouch",
    name: "Thermal Paper Roll 79mm x 50m",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.pcs,
    qty: 6000,
    rate: 142,
    godowns: [
      [GODOWN.peenya, 4000],
      [GODOWN.mysuru, 2000],
    ],
    hsn: "481190",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-12T10:42:31+05:30",
  },
  {
    id: "itm-0003-rso-5l-jar",
    name: "POS Terminal Swivel Stand",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.nos,
    qty: 900,
    rate: 695,
    godowns: [[GODOWN.peenya, 900]],
    hsn: "847330",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-12T10:43:02+05:30",
  },
  {
    id: "itm-0004-rso-1l-box",
    name: "Thermal Paper Roll Carton (12 x 79mm)",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.box,
    qty: 250,
    rate: 1690,
    godowns: [[GODOWN.peenya, 250]],
    hsn: "481190",
    gst: null,
    sync: "not_synced",
  },
  {
    id: "itm-0005-rgo-15l-tin",
    name: "Tillwave Print P1 Thermal Printer",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.nos,
    qty: 260,
    rate: 2950,
    godowns: [[GODOWN.factory, 260]],
    hsn: "844332",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-14T16:05:47+05:30",
  },
  {
    id: "itm-0006-rgo-1l-pouch",
    name: "Tillwave Staff Login Card (NFC)",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.pcs,
    qty: 3500,
    rate: 192,
    godowns: [[GODOWN.peenya, 3500]],
    hsn: "852352",
    gst: 18,
    sync: "not_synced",
  },
  {
    id: "itm-0007-rgo-5l-jar",
    name: "Receipt Printer Splash Cover",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.nos,
    qty: 400,
    rate: 945,
    godowns: [[GODOWN.mysuru, 400]],
    hsn: "847330",
    gst: 18,
    sync: "in_progress",
  },
  {
    id: "itm-0008-rbo-15l-tin",
    name: "Tillwave Cash Drawer CD-410",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.nos,
    qty: 180,
    rate: 2030,
    godowns: [[GODOWN.factory, 180]],
    hsn: "847290",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-14T16:06:12+05:30",
  },
  {
    id: "itm-0009-rbo-1l-pouch",
    name: "Barcode Label Roll 50 x 25mm",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.pcs,
    qty: 2400,
    rate: 138,
    godowns: [[GODOWN.peenya, 2400]],
    hsn: "482110",
    gst: 18,
    sync: "event_processing_failed",
    error: "Unit 'Pcs' is not defined in ERP for this company.",
  },
  {
    id: "itm-0010-palmolein-15l-tin",
    name: "KDS Screen Wall Mount",
    under: GROUP.finished,
    category: CATEGORY.edible,
    unit: UNIT.nos,
    qty: 350,
    rate: 1640,
    godowns: [
      [GODOWN.factory, 200],
      [GODOWN.peenya, 150],
    ],
    hsn: "847330",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-15T11:20:05+05:30",
  },
  // Components
  {
    id: "itm-0011-crude-sunflower",
    name: "Android POS Mainboard (Lot of 100)",
    under: GROUP.raw,
    category: CATEGORY.crude,
    unit: UNIT.mt,
    qty: 85,
    rate: 98500,
    godowns: [[GODOWN.factory, 85]],
    hsn: "847330",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-10T09:15:40+05:30",
  },
  {
    id: "itm-0012-crude-rice-bran",
    name: "FPC Display Cable 30-pin",
    under: GROUP.raw,
    category: CATEGORY.crude,
    unit: UNIT.pcs,
    qty: 24000,
    rate: 86,
    godowns: [[GODOWN.factory, 24000]],
    hsn: "854442",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-10T09:16:02+05:30",
  },
  {
    id: "itm-0013-crude-palm",
    name: "5.5in Touch Display Module (Lot of 50)",
    under: GROUP.raw,
    category: CATEGORY.crude,
    unit: UNIT.mt,
    qty: 40,
    rate: 92000,
    godowns: [[GODOWN.factory, 40]],
    hsn: "852990",
    gst: 18,
    sync: "in_progress",
  },
  {
    id: "itm-0014-crude-groundnut",
    name: "Li-ion Battery Cell 18650 2600mAh",
    under: GROUP.raw,
    category: CATEGORY.crude,
    unit: UNIT.pcs,
    qty: 12000,
    rate: 168,
    godowns: [[GODOWN.factory, 12000]],
    hsn: "850760",
    gst: 18,
    sync: "not_synced",
  },
  // Packing material
  {
    id: "itm-0015-tin-empty",
    name: "Terminal Gift Box (printed)",
    under: GROUP.packing,
    category: CATEGORY.packing,
    unit: UNIT.nos,
    qty: 5000,
    rate: 96,
    godowns: [[GODOWN.factory, 5000]],
    hsn: "481920",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-11T14:30:22+05:30",
  },
  {
    id: "itm-0016-pouch-film",
    name: "Anti-static Bubble Film",
    under: GROUP.packing,
    category: CATEGORY.packing,
    unit: UNIT.kgs,
    qty: 1800,
    rate: 214,
    godowns: [[GODOWN.factory, 1800]],
    hsn: "392010",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-11T14:30:51+05:30",
  },
  {
    id: "itm-0017-jar-empty",
    name: "Moulded Pulp Insert",
    under: GROUP.packing,
    category: CATEGORY.packing,
    unit: UNIT.nos,
    qty: 2000,
    rate: 38,
    godowns: [[GODOWN.factory, 2000]],
    hsn: "482369",
    gst: 18,
    sync: "not_synced",
  },
  {
    id: "itm-0018-carton-box",
    name: "Shipper Carton 5-ply (10 units)",
    under: GROUP.packing,
    category: CATEGORY.packing,
    unit: UNIT.pcs,
    qty: 8000,
    rate: 27.5,
    godowns: [
      [GODOWN.factory, 5000],
      [GODOWN.peenya, 3000],
    ],
    hsn: "481910",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-11T14:31:15+05:30",
  },
  {
    id: "itm-0019-tin-cap",
    name: "Tamper-evident Seal Label",
    under: GROUP.packing,
    category: CATEGORY.packing,
    unit: UNIT.nos,
    qty: 10000,
    rate: 3.2,
    godowns: [[GODOWN.factory, 10000]],
    hsn: "482110",
    gst: 18,
    sync: "event_creations_failed",
    error: "Stock group 'Packing Material' does not exist in ERP.",
  },
  // Refurbished units, returns and scrap
  {
    id: "itm-0020-deoiled-cake",
    name: "Refurbished POS Terminal (Grade A)",
    under: GROUP.byProducts,
    category: CATEGORY.byProducts,
    unit: UNIT.nos,
    qty: 120,
    rate: 21500,
    godowns: [[GODOWN.factory, 120]],
    hsn: "847050",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-16T12:02:44+05:30",
  },
  {
    id: "itm-0021-fatty-acid",
    name: "E-waste PCB Scrap",
    under: GROUP.byProducts,
    category: CATEGORY.byProducts,
    unit: UNIT.kgs,
    qty: 9500,
    rate: 72,
    godowns: [[GODOWN.factory, 9500]],
    hsn: "854911",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-16T12:03:10+05:30",
  },
  {
    id: "itm-0022-acid-oil",
    name: "Plastic Enclosure Regrind",
    under: GROUP.byProducts,
    category: CATEGORY.byProducts,
    unit: UNIT.kgs,
    qty: 4200,
    rate: 64,
    godowns: [[GODOWN.factory, 4200]],
    hsn: "391590",
    gst: 18,
    sync: "not_synced",
  },
  // Stores & spares
  {
    id: "itm-0023-bleaching-earth",
    name: "Cable Tie 200mm (pack of 100)",
    under: GROUP.stores,
    category: CATEGORY.consumables,
    unit: UNIT.pcs,
    qty: 6000,
    rate: 34,
    godowns: [[GODOWN.factory, 6000]],
    hsn: "392690",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-18T15:48:09+05:30",
  },
  {
    id: "itm-0024-hexane",
    name: "Isopropyl Alcohol 99% (cleaning)",
    under: GROUP.stores,
    category: CATEGORY.consumables,
    unit: UNIT.ltr,
    qty: 3000,
    rate: 118,
    godowns: [[GODOWN.factory, 3000]],
    hsn: "290512",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-18T15:48:30+05:30",
  },
  {
    id: "itm-0025-filter-cloth",
    name: "USB-C Cable 1.5m Braided",
    under: GROUP.stores,
    category: CATEGORY.consumables,
    unit: UNIT.pcs,
    qty: 150,
    rate: 640,
    godowns: [[GODOWN.factory, 150]],
    hsn: "854442",
    gst: 18,
    sync: "not_synced",
  },
  {
    id: "itm-0026-expeller-spares",
    name: "Assembly Line Spares",
    under: GROUP.stores,
    category: CATEGORY.na,
    unit: UNIT.na,
    value: 185000,
    godowns: [[GODOWN.factory, 185000]],
    gstApplicable: false,
    sync: "not_synced",
  },
  {
    id: "itm-0027-boiler-fuel",
    name: "Power Adapters & Chargers (assorted)",
    under: GROUP.primary,
    category: CATEGORY.na,
    unit: UNIT.na,
    gst: null,
    sync: "synced",
    postedAt: "2026-09-20T10:05:00+05:30",
  },
];

export const MOCK_STOCK_ITEMS: StockItemDetail[] = SEEDS.map(build);

/** The item a voucher already uses: its unit is locked on Edit. */
export const LOCKED_UNIT_ITEM_ID = "itm-0001-rso-15l-tin";

/* ------------------------------------------------- Northlark Software, Pune */

const ACME_GODOWN = {
  main: "gdn-acme-main-location",
  chakan: "gdn-acme-chakan-stores",
} as const;

const ACME_GROUP = {
  primary: "primary",
  finished: "grp-acme-finished-goods",
  raw: "grp-acme-raw-material",
  boughtOut: "grp-acme-bought-out",
  stores: "grp-acme-stores-spares",
} as const;

const ACME_CATEGORY = {
  na: "not_applicable",
  machined: "cat-acme-machined",
  steel: "cat-acme-raw-steel",
  bearings: "cat-acme-bearings",
  consumables: "cat-acme-consumables",
} as const;

const ACME_UNIT = {
  na: UNIT.na,
  nos: "uom-acme-nos",
  kgs: "uom-acme-kgs",
  pcs: "uom-acme-pcs",
} as const;

const ACME_INVENTORY_OPTIONS: InventoryOptions = {
  groups: [
    { label: "Primary", value: ACME_GROUP.primary },
    { label: "Employee Kit", value: ACME_GROUP.finished },
    { label: "Cabling & Network", value: ACME_GROUP.raw },
    { label: "Swag", value: ACME_GROUP.boughtOut },
    { label: "Stores & Spares", value: ACME_GROUP.stores },
  ],
  categories: [
    { label: "Not Applicable", value: ACME_CATEGORY.na },
    { label: "Peripherals", value: ACME_CATEGORY.machined },
    { label: "Cabling", value: ACME_CATEGORY.steel },
    { label: "Merchandise", value: ACME_CATEGORY.bearings },
    { label: "Consumables", value: ACME_CATEGORY.consumables },
  ],
  units: [
    { label: "Not Applicable", value: ACME_UNIT.na },
    { label: "Nos", value: ACME_UNIT.nos },
    { label: "Kgs", value: ACME_UNIT.kgs },
    { label: "Pcs", value: ACME_UNIT.pcs },
  ],
  hsnSac: [
    { value: "847160", label: "847160 - Input units: keyboards and mice" },
    { value: "847330", label: "847330 - Parts and accessories of computers (hubs, stands)" },
    { value: "851830", label: "851830 - Headphones and headsets" },
    { value: "851762", label: "851762 - Network adapters and switching apparatus" },
    { value: "854442", label: "854442 - Insulated cables and connectors, up to 1,000 V" },
    { value: "392690", label: "392690 - Other articles of plastics" },
    { value: "340290", label: "340290 - Cleaning preparations" },
  ],
  godowns: [
    { label: "Main Location", value: ACME_GODOWN.main },
    { label: "Hinjewadi IT Stores", value: ACME_GODOWN.chakan },
  ],
};

const acmeStock = (seed: Seed): Seed => ({
  ...seed,
  godowns: seed.godowns ?? [
    [
      ACME_GODOWN.chakan,
      seed.unit === ACME_UNIT.na ? (seed.value ?? 0) : (seed.qty ?? 0),
    ],
  ],
});

const ACME_SEEDS: Seed[] = [
  {
    id: "acme-itm-01-ms-flange-4",
    name: "Wireless Keyboard & Mouse Combo",
    under: ACME_GROUP.finished,
    category: ACME_CATEGORY.machined,
    unit: ACME_UNIT.nos,
    qty: 320,
    rate: 1450,
    hsn: "847160",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-10T11:20:04+05:30",
    usedInVoucher: true,
  },
  {
    id: "acme-itm-02-ss-wn-flange-2",
    name: "USB Headset with Boom Mic",
    under: ACME_GROUP.finished,
    category: ACME_CATEGORY.machined,
    unit: ACME_UNIT.nos,
    qty: 140,
    rate: 2280,
    hsn: "851830",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-10T11:20:16+05:30",
  },
  {
    id: "acme-itm-03-cnc-shaft-en8",
    name: "USB-C Hub 8-in-1",
    under: ACME_GROUP.finished,
    category: ACME_CATEGORY.machined,
    unit: ACME_UNIT.nos,
    qty: 85,
    rate: 3650,
    hsn: "847330",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-10T11:20:29+05:30",
  },
  {
    id: "acme-itm-04-bearing-housing",
    name: "Aluminium Laptop Stand",
    under: ACME_GROUP.finished,
    category: ACME_CATEGORY.machined,
    unit: ACME_UNIT.nos,
    qty: 60,
    rate: 1890,
    hsn: "847330",
    gst: 18,
    sync: "not_synced",
  },
  {
    id: "acme-itm-05-en8-bar-50",
    name: "Cat6 Patch Cable 1m",
    under: ACME_GROUP.raw,
    category: ACME_CATEGORY.steel,
    unit: ACME_UNIT.pcs,
    qty: 4200,
    rate: 68.5,
    godowns: [
      [ACME_GODOWN.main, 2700],
      [ACME_GODOWN.chakan, 1500],
    ],
    hsn: "854442",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-08T16:02:51+05:30",
    usedInVoucher: true,
  },
  {
    id: "acme-itm-06-ms-plate-12",
    name: "Velcro Cable Strap (pack of 10)",
    under: ACME_GROUP.raw,
    category: ACME_CATEGORY.steel,
    unit: ACME_UNIT.pcs,
    qty: 2800,
    rate: 62,
    hsn: "392690",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-08T16:03:07+05:30",
  },
  {
    id: "acme-itm-07-ss304-bar-25",
    name: "HDMI 2.1 Cable 2m",
    under: ACME_GROUP.raw,
    category: ACME_CATEGORY.steel,
    unit: ACME_UNIT.pcs,
    qty: 650,
    rate: 245,
    hsn: "854442",
    gst: 18,
    sync: "event_creations_failed",
    error: "Unit 'Pcs' is not defined in ERP for this company.",
  },
  {
    id: "acme-itm-08-bearing-6205",
    name: "Northlark Laptop Sticker Pack",
    under: ACME_GROUP.boughtOut,
    category: ACME_CATEGORY.bearings,
    unit: ACME_UNIT.pcs,
    qty: 500,
    rate: 116,
    hsn: "392690",
    gst: 18,
    sync: "synced",
    postedAt: "2026-09-12T09:41:33+05:30",
  },
  {
    id: "acme-itm-09-insert-cnmg",
    name: "USB-C to Ethernet Adapter",
    under: ACME_GROUP.stores,
    category: ACME_CATEGORY.consumables,
    unit: ACME_UNIT.pcs,
    qty: 240,
    rate: 385,
    hsn: "851762",
    gst: 18,
    sync: "in_progress",
  },
  {
    id: "acme-itm-10-cutting-coolant",
    name: "Screen & Keyboard Cleaning Kits",
    under: ACME_GROUP.stores,
    category: ACME_CATEGORY.consumables,
    unit: ACME_UNIT.na,
    value: 18600,
    hsn: "340290",
    gst: 18,
    sync: "not_synced",
  },
];

/* ------------------------------------------------------- per company */

/** One company's stock items and the option lists its form picks from. */
export type InventorySeed = {
  items: StockItemDetail[];
  options: InventoryOptions;
};

/** A company with no masters yet: ERP's defaults and nothing else. */
const EMPTY_OPTIONS: InventoryOptions = {
  groups: [{ label: "Primary", value: GROUP.primary }],
  categories: [{ label: "Not Applicable", value: CATEGORY.na }],
  units: [{ label: "Not Applicable", value: UNIT.na }],
  hsnSac: [],
  godowns: [{ label: "Main Location", value: GODOWN.main }],
};

/**
 * One company's inventory, keyed by the Inbox's company id. Tillwave's
 * is the POS hardware above; Northlark has its own ten items (employee kit,
 * cabling and swag); a company
 * created in the prototype has none.
 *
 * DEV: GET /api/inventory-masters/items?companyId=… and
 * GET /api/inventory-masters/items/options?companyId=….
 */
export const seedFor = (companyId: string): InventorySeed =>
  companyId === "shakun"
    ? { items: MOCK_STOCK_ITEMS, options: MOCK_INVENTORY_OPTIONS }
    : companyId === "acme"
      ? {
          items: ACME_SEEDS.map(acmeStock).map(build),
          options: ACME_INVENTORY_OPTIONS,
        }
      : { items: [], options: EMPTY_OPTIONS };
