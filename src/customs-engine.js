// Pure ES module: Ghana ICUMS Customs Tariff, Cascading Levy Engine & Regulatory Permit Auditor.
// Zero dependencies — runs identically in the browser and in Node.js unit tests.

export const CURRENT_YEAR = 2026;
export const DEFAULT_EXCHANGE_RATE_GHS = 15.5;

export const HS_CATALOG = [
  {
    hs_code: "8541.43.00",
    id: "solar_panels",
    title: "Solar PV Panels & Photovoltaic Modules",
    keywords: ["solar", "panel", "pv", "photovoltaic", "inverter", "renewable", "battery solar"],
    duty_rate: 0.0,
    vat_exempt: true,
    nhil_exempt: true,
    notes: "0% ECOWAS CET import duty and VAT/NHIL exempt under Ghana renewable energy incentives; ECOWAS, AU, EXIM, and inspection levies still apply.",
    permits: [
      {
        agency: "Energy Commission of Ghana",
        permit: "Renewable Energy Import Registration & Technical Spec Clearance",
        severity: "medium",
        lead_days: 7,
        fee_usd: 120,
        risk_note: "Unregistered solar panels face technical inspection holds at Tema Port."
      },
      {
        agency: "Ghana Standards Authority (GSA)",
        permit: "EasyPASS Certificate of Conformity (CoC) — IEC 61215 / 61730",
        severity: "high",
        lead_days: 10,
        fee_usd: 260,
        risk_note: "Missing EasyPASS CoC triggers mandatory destination inspection and 5–8 days of GPHA demurrage."
      }
    ]
  },
  {
    hs_code: "8703.23.20",
    id: "used_vehicle",
    title: "Used Passenger Motor Vehicle (1500cc–3000cc)",
    keywords: ["car", "vehicle", "toyota", "corolla", "honda", "suv", "sedan", "camry", "auto", "truck", "benz"],
    duty_rate: 0.20,
    vat_exempt: false,
    nhil_exempt: false,
    is_vehicle: true,
    notes: "20% ECOWAS CET import duty + full cascading NHIL/GETFund/COVID/VAT stack. Vehicles older than 10 years incur Ghana Customs Act (Act 891) over-aged penalties (5% / 20% / 50% of CIF).",
    permits: [
      {
        agency: "Ghana Revenue Authority (GRA) — Customs",
        permit: "ICUMS Vehicle Valuation & Home Delivery Value (HDV) Assessment",
        severity: "high",
        lead_days: 5,
        fee_usd: 95,
        risk_note: "Customs assesses duty on depreciated HDV if declared FOB is below benchmark."
      },
      {
        agency: "Environmental Protection Agency (EPA)",
        permit: "Used Vehicle Ozone / Refrigerant & Emissions Clearance",
        severity: "medium",
        lead_days: 5,
        fee_usd: 75,
        risk_note: "Required before vehicle release from Tema Car Terminal."
      }
    ]
  },
  {
    hs_code: "3304.99.00",
    id: "cosmetics",
    title: "Cosmetics, Skincare & Beauty Preparations",
    keywords: ["cosmetic", "skincare", "lotion", "cream", "makeup", "lip", "gloss", "perfume", "beauty", "shampoo"],
    duty_rate: 0.20,
    vat_exempt: false,
    nhil_exempt: false,
    notes: "20% import duty + full cascading VAT/NHIL/GETFund/COVID-19 levies. Strictly regulated by Ghana FDA prior to shipment.",
    permits: [
      {
        agency: "Food and Drugs Authority (Ghana FDA)",
        permit: "Product Registration & Pre-Arrival Import Permit (Mandatory)",
        severity: "critical",
        lead_days: 21,
        fee_usd: 350,
        risk_note: "DETENTION TRAP: Unregistered cosmetics are detained indefinitely or destroyed at importer's cost at Tema Port."
      },
      {
        agency: "Ghana Standards Authority (GSA)",
        permit: "EasyPASS Conformity Verification (Chemical Safety)",
        severity: "high",
        lead_days: 7,
        fee_usd: 180,
        risk_note: "Products containing banned hydroquinone/mercury are seized."
      }
    ]
  },
  {
    hs_code: "8471.30.00",
    id: "laptops",
    title: "Laptops, Portable Computers & Tablets",
    keywords: ["laptop", "computer", "macbook", "notebook", "pc", "tablet", "ipad", "server"],
    duty_rate: 0.0,
    vat_exempt: false,
    nhil_exempt: false,
    notes: "0% ECOWAS CET import duty on ADP computers, but NHIL (2.5%), GETFund (2.5%), COVID-19 (1%), cascading VAT (15%), and statutory levies apply.",
    permits: [
      {
        agency: "National Communications Authority (NCA)",
        permit: "Type Approval Certificate (Wi-Fi / Bluetooth Equipment)",
        severity: "medium",
        lead_days: 10,
        fee_usd: 150,
        risk_note: "Commercial quantities of wireless devices require NCA Type Approval or dealer license."
      },
      {
        agency: "Ghana Standards Authority (GSA)",
        permit: "EasyPASS Electronics Safety CoC",
        severity: "medium",
        lead_days: 7,
        fee_usd: 210,
        risk_note: "Required for commercial shipments above $2,000 FOB."
      }
    ]
  },
  {
    hs_code: "8517.13.00",
    id: "smartphones",
    title: "Smartphones & Mobile Handsets",
    keywords: ["phone", "smartphone", "iphone", "samsung", "handset", "mobile", "android"],
    duty_rate: 0.05,
    vat_exempt: false,
    nhil_exempt: false,
    notes: "5% ECOWAS CET import duty + full cascading VAT/NHIL/GETFund/COVID-19 levies. Commercial batches require NCA dealer authorization.",
    permits: [
      {
        agency: "National Communications Authority (NCA)",
        permit: "NCA Type Approval & Electronic Communications Dealer Permit",
        severity: "high",
        lead_days: 12,
        fee_usd: 200,
        risk_note: "KIA and Tema Customs hold unapproved commercial handset batches."
      }
    ]
  },
  {
    hs_code: "1006.30.10",
    id: "rice",
    title: "Semi-Milled or Wholly Milled Parboiled Rice",
    keywords: ["rice", "parboiled", "grain", "jasmine", "basmati", "foodstuff"],
    duty_rate: 0.20,
    vat_exempt: false,
    nhil_exempt: false,
    notes: "20% ECOWAS CET import duty + full statutory levy stack. Requires Ghana FDA food registration and PPRSD phytosanitary clearance.",
    permits: [
      {
        agency: "Food and Drugs Authority (Ghana FDA)",
        permit: "Food Importer Registration & Pre-Arrival Clearance",
        severity: "critical",
        lead_days: 14,
        fee_usd: 300,
        risk_note: "DETENTION TRAP: Bulk food without FDA permit is quarantined at Tema Port."
      },
      {
        agency: "PPRSD (Ministry of Food & Agriculture)",
        permit: "Phytosanitary Import Permit & Fumigation Certificate",
        severity: "high",
        lead_days: 7,
        fee_usd: 110,
        risk_note: "Missing origin phytosanitary certificate delays release by 7+ days."
      }
    ]
  },
  {
    hs_code: "3004.90.00",
    id: "pharmaceuticals",
    title: "Pharmaceuticals & Essential Medical Supplies",
    keywords: ["medicine", "pharma", "drug", "medical", "syringe", "clinic", "hospital", "diagnostic"],
    duty_rate: 0.0,
    vat_exempt: true,
    nhil_exempt: true,
    notes: "0% import duty and VAT/NHIL exempt for listed essential medicines; strict Ghana FDA import license mandatory before shipping.",
    permits: [
      {
        agency: "Food and Drugs Authority (Ghana FDA)",
        permit: "Pharmaceutical Import License & Batch Certificate of Analysis",
        severity: "critical",
        lead_days: 21,
        fee_usd: 400,
        risk_note: "DETENTION TRAP: Zero tolerance for unpermitted pharmaceutical imports."
      }
    ]
  },
  {
    hs_code: "8432.80.00",
    id: "agro_machinery",
    title: "Agricultural & Industrial Processing Machinery",
    keywords: ["machinery", "machine", "tractor", "mill", "processing", "generator", "industrial", "agro", "equipment"],
    duty_rate: 0.05,
    vat_exempt: true,
    nhil_exempt: false,
    notes: "5% ECOWAS CET capital goods band; qualifying agricultural machinery is VAT-exempt with MoFA/GRA exemption endorsement.",
    permits: [
      {
        agency: "Ghana Standards Authority (GSA)",
        permit: "Machinery Safety & Electrical Conformity Verification",
        severity: "medium",
        lead_days: 7,
        fee_usd: 220,
        risk_note: "Required for high-voltage industrial machinery."
      }
    ]
  },
  {
    hs_code: "5208.52.00",
    id: "textiles",
    title: "Printed Cotton Fabrics, Textiles & Apparel",
    keywords: ["textile", "fabric", "cloth", "clothing", "garment", "apparel", "shirt", "dress", "ankara", "shoes"],
    duty_rate: 0.20,
    vat_exempt: false,
    nhil_exempt: false,
    notes: "20% ECOWAS CET duty (35% on selected protected African print lines) + full cascading VAT/NHIL/GETFund/COVID levies.",
    permits: [
      {
        agency: "Ministry of Trade & Industry (MoTI) / GSA",
        permit: "Textile Vetting & Anti-Piracy Design Clearance (for printed wax cloth)",
        severity: "high",
        lead_days: 10,
        fee_usd: 160,
        risk_note: "Unvetted printed textiles are routed to Takoradi/Tema special vetting bay."
      }
    ]
  },
  {
    hs_code: "7214.20.00",
    id: "iron_rods",
    title: "Iron Rods, Steel Rebar & Building Materials",
    keywords: ["iron", "steel", "rebar", "rod", "cement", "tile", "building", "construction", "cable", "wire"],
    duty_rate: 0.20,
    vat_exempt: false,
    nhil_exempt: false,
    notes: "20% ECOWAS CET duty + full cascading VAT stack. Strict GSA structural strength testing required.",
    permits: [
      {
        agency: "Ghana Standards Authority (GSA)",
        permit: "EasyPASS Structural Steel / Building Material CoC",
        severity: "high",
        lead_days: 10,
        fee_usd: 280,
        risk_note: "Substandard rebar/cables are rejected at Tema Port."
      }
    ]
  }
];

export const PRESET_SCENARIOS = [
  {
    id: "solar-40ft",
    label: "40ft Solar Panels (Shenzhen → Tema)",
    goodsDescription: "40ft container of 550W monocrystalline solar PV panels and hybrid inverters",
    hsCode: "8541.43.00",
    portCode: "TEMA",
    containerSize: "40ft",
    fobUsd: 18000,
    freightUsd: 3400,
    insuranceUsd: 180,
    exchangeRateGhs: 15.5,
    vehicleYear: null,
    originCountry: "China (Shenzhen)"
  },
  {
    id: "corolla-2013",
    label: "2013 Used Toyota Corolla (Over-Aged Trap)",
    goodsDescription: "2013 used Toyota Corolla LE 1.8L passenger sedan",
    hsCode: "8703.23.20",
    portCode: "TEMA",
    containerSize: "20ft",
    fobUsd: 6500,
    freightUsd: 1450,
    insuranceUsd: 95,
    exchangeRateGhs: 15.5,
    vehicleYear: 2013,
    originCountry: "United States (Savannah)"
  },
  {
    id: "cosmetics-lcl",
    label: "Cosmetics LCL (Dubai → Tema · FDA Hold)",
    goodsDescription: "Assorted cosmetics, skincare lotions and lip gloss retail cartons",
    hsCode: "3304.99.00",
    portCode: "TEMA",
    containerSize: "LCL",
    fobUsd: 9200,
    freightUsd: 1100,
    insuranceUsd: 120,
    exchangeRateGhs: 15.5,
    vehicleYear: null,
    originCountry: "UAE (Dubai)"
  },
  {
    id: "laptops-air",
    label: "Laptops Air Cargo (UK → KIA)",
    goodsDescription: "25 refurbished business laptops and tablets",
    hsCode: "8471.30.00",
    portCode: "KIA",
    containerSize: "AIR",
    fobUsd: 11500,
    freightUsd: 850,
    insuranceUsd: 115,
    exchangeRateGhs: 15.5,
    vehicleYear: null,
    originCountry: "United Kingdom (London)"
  }
];

export function round2(value) {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function lookupHsTariff(query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) {
    return {
      ok: false,
      reason: "Provide a goods description or HS code to classify.",
      matches: HS_CATALOG.slice(0, 4).map(summarizeTariff)
    };
  }

  const exact = HS_CATALOG.find(
    (item) => item.hs_code.toLowerCase() === q || item.id === q
  );
  if (exact) {
    return { ok: true, match: summarizeTariff(exact), confidence: "exact" };
  }

  let best = null;
  let bestScore = 0;
  for (const item of HS_CATALOG) {
    let score = 0;
    if (item.title.toLowerCase().includes(q)) score += 4;
    for (const kw of item.keywords) {
      if (q.includes(kw)) score += 3;
      else if (kw.includes(q) && q.length >= 3) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (best && bestScore > 0) {
    return {
      ok: true,
      match: summarizeTariff(best),
      confidence: bestScore >= 3 ? "high" : "medium"
    };
  }

  return {
    ok: true,
    match: {
      hs_code: "9999.00.00",
      id: "general_merchandise",
      title: "General Merchandise (Unclassified — Standard 20% ECOWAS CET Band)",
      duty_rate: 0.20,
      duty_rate_pct: "20%",
      vat_exempt: false,
      nhil_exempt: false,
      is_vehicle: false,
      notes: "Default 20% ECOWAS CET finished-goods band applied. Verify exact 10-digit HS subheading with a licensed ICUMS customs broker.",
      permit_count: 1
    },
    confidence: "fallback"
  };
}

function summarizeTariff(item) {
  return {
    hs_code: item.hs_code,
    id: item.id,
    title: item.title,
    duty_rate: item.duty_rate,
    duty_rate_pct: Math.round(item.duty_rate * 100) + "%",
    vat_exempt: Boolean(item.vat_exempt),
    nhil_exempt: Boolean(item.nhil_exempt),
    is_vehicle: Boolean(item.is_vehicle),
    notes: item.notes,
    permit_count: item.permits.length
  };
}

export function calculateOverAgedPenalty(cifGhs, isVehicle, vehicleYear) {
  if (!isVehicle || !vehicleYear) {
    return { applicable: false, age_years: null, rate: 0, amount_ghs: 0, rule: "Not applicable" };
  }
  const age = CURRENT_YEAR - Number(vehicleYear);
  if (age <= 10) {
    return {
      applicable: false,
      age_years: age,
      rate: 0,
      amount_ghs: 0,
      rule: "Vehicle is " + age + " years old (<= 10 years): no Ghana Customs Act 891 over-aged penalty."
    };
  }
  let rate = 0.05;
  let band = "10–12 years old (5% of CIF)";
  if (age > 15) {
    rate = 0.50;
    band = "> 15 years old (50% of CIF — severe penalty)";
  } else if (age > 12) {
    rate = 0.20;
    band = "12–15 years old (20% of CIF)";
  }
  return {
    applicable: true,
    age_years: age,
    rate,
    amount_ghs: round2(cifGhs * rate),
    rule: "Over-aged vehicle (" + age + " years old): " + band + " under Ghana Customs Act, Act 891."
  };
}

export function calculateIcumsDuties(input) {
  const fobUsd = Number(input.fob_usd);
  const freightUsd = Number(input.freight_usd ?? 0);
  const insuranceUsd = Number(input.insurance_usd ?? round2(fobUsd * 0.01));
  const exchangeRate = Number(input.exchange_rate_ghs ?? DEFAULT_EXCHANGE_RATE_GHS);

  if (!Number.isFinite(fobUsd) || fobUsd <= 0) {
    return { ok: false, reason: "fob_usd must be a positive number.", field: "fob_usd" };
  }
  if (!Number.isFinite(freightUsd) || freightUsd < 0) {
    return { ok: false, reason: "freight_usd must be zero or positive.", field: "freight_usd" };
  }
  if (!Number.isFinite(exchangeRate) || exchangeRate <= 0) {
    return { ok: false, reason: "exchange_rate_ghs must be a positive number.", field: "exchange_rate_ghs" };
  }

  const lookup = lookupHsTariff(input.hs_code || input.goods_description || "general");
  const tariff = lookup.match;

  const cifUsd = round2(fobUsd + freightUsd + insuranceUsd);
  const cifGhs = round2(cifUsd * exchangeRate);

  const importDutyGhs = round2(cifGhs * tariff.duty_rate);
  const dutyPaidBaseGhs = round2(cifGhs + importDutyGhs);

  const nhilRate = tariff.nhil_exempt ? 0 : 0.025;
  const getfundRate = tariff.nhil_exempt ? 0 : 0.025;
  const covidRate = tariff.nhil_exempt ? 0 : 0.01;
  const vatRate = tariff.vat_exempt ? 0 : 0.15;

  const nhilGhs = round2(dutyPaidBaseGhs * nhilRate);
  const getfundGhs = round2(dutyPaidBaseGhs * getfundRate);
  const covidGhs = round2(dutyPaidBaseGhs * covidRate);

  // Cascading VAT base in Ghana ICUMS: CIF + Import Duty + NHIL + GETFund + COVID-19 Levy
  const vatBaseGhs = round2(dutyPaidBaseGhs + nhilGhs + getfundGhs + covidGhs);
  const vatGhs = round2(vatBaseGhs * vatRate);

  const ecowasGhs = round2(cifGhs * 0.005);
  const auGhs = round2(cifGhs * 0.002);
  const eximGhs = round2(cifGhs * 0.0075);
  const inspectionGhs = round2(cifGhs * 0.01);

  const overAged = calculateOverAgedPenalty(cifGhs, tariff.is_vehicle, input.vehicle_year);

  const lines = [
    { code: "DUTY", label: "Import Duty (ECOWAS CET)", rate: Math.round(tariff.duty_rate * 100) + "%", base_label: "CIF", amount_ghs: importDutyGhs, amount_usd: round2(importDutyGhs / exchangeRate) },
    { code: "NHIL", label: "National Health Insurance Levy (NHIL)", rate: nhilRate ? "2.5%" : "Exempt", base_label: "CIF + Duty", amount_ghs: nhilGhs, amount_usd: round2(nhilGhs / exchangeRate) },
    { code: "GETF", label: "GETFund Levy", rate: getfundRate ? "2.5%" : "Exempt", base_label: "CIF + Duty", amount_ghs: getfundGhs, amount_usd: round2(getfundGhs / exchangeRate) },
    { code: "COVID", label: "COVID-19 Health Recovery Levy", rate: covidRate ? "1.0%" : "Exempt", base_label: "CIF + Duty", amount_ghs: covidGhs, amount_usd: round2(covidGhs / exchangeRate) },
    { code: "VAT", label: "Value Added Tax (Cascading VAT)", rate: vatRate ? "15.0%" : "Exempt", base_label: "CIF + Duty + NHIL + GETF + COVID", amount_ghs: vatGhs, amount_usd: round2(vatGhs / exchangeRate) },
    { code: "ECOWAS", label: "ECOWAS Trade Liberalisation Levy", rate: "0.5%", base_label: "CIF", amount_ghs: ecowasGhs, amount_usd: round2(ecowasGhs / exchangeRate) },
    { code: "AU", label: "African Union (AU) Import Levy", rate: "0.2%", base_label: "CIF", amount_ghs: auGhs, amount_usd: round2(auGhs / exchangeRate) },
    { code: "EXIM", label: "Ghana EXIM Levy", rate: "0.75%", base_label: "CIF", amount_ghs: eximGhs, amount_usd: round2(eximGhs / exchangeRate) },
    { code: "INSP", label: "ICUMS Processing & Inspection Fee", rate: "1.0%", base_label: "CIF", amount_ghs: inspectionGhs, amount_usd: round2(inspectionGhs / exchangeRate) }
  ];

  if (overAged.applicable) {
    lines.push({
      code: "OVERAGE",
      label: "Over-Aged Vehicle Penalty (" + overAged.age_years + " yrs)",
      rate: Math.round(overAged.rate * 100) + "%",
      base_label: "CIF (Act 891)",
      amount_ghs: overAged.amount_ghs,
      amount_usd: round2(overAged.amount_ghs / exchangeRate)
    });
  }

  const totalPayableGhs = round2(lines.reduce((sum, l) => sum + l.amount_ghs, 0));
  const totalPayableUsd = round2(totalPayableGhs / exchangeRate);
  const effectiveTaxRatePct = round2((totalPayableGhs / cifGhs) * 100);
  const landedCostGhs = round2(cifGhs + totalPayableGhs);
  const landedCostUsd = round2(landedCostGhs / exchangeRate);

  return {
    ok: true,
    tariff,
    exchange_rate_ghs: exchangeRate,
    cif_usd: cifUsd,
    cif_ghs: cifGhs,
    vat_base_ghs: vatBaseGhs,
    over_aged_penalty: overAged,
    lines,
    total_payable_ghs: totalPayableGhs,
    total_payable_usd: totalPayableUsd,
    effective_tax_rate_pct: effectiveTaxRatePct,
    landed_cost_ghs: landedCostGhs,
    landed_cost_usd: landedCostUsd
  };
}

export function checkRegulatoryPermits(input) {
  const portCode = String(input.port_code || "TEMA").toUpperCase();
  const catalogEntry = HS_CATALOG.find(
    (item) => item.hs_code === input.hs_code || item.id === input.hs_code
  );

  const baseline = [
    {
      agency: "Ghana Revenue Authority (GRA) — ICUMS",
      permit: "Unique Consignment Reference (UCR) & Importer TIN / Ghana Card Verification",
      severity: "high",
      lead_days: 2,
      fee_usd: 0,
      risk_note: "Mandatory before Bill of Entry (BOE) filing at " + portCode + "."
    }
  ];

  const specific = catalogEntry
    ? catalogEntry.permits.map((p) => ({ ...p }))
    : [
        {
          agency: "Ghana Standards Authority (GSA)",
          permit: "EasyPASS Conformity Check (Standard Finished Goods)",
          severity: "medium",
          lead_days: 7,
          fee_usd: 200,
          risk_note: "Verify whether EasyPASS CoC applies before loading at origin."
        }
      ];

  const allPermits = [...specific, ...baseline];

  if (catalogEntry?.is_vehicle && input.vehicle_year) {
    const age = CURRENT_YEAR - Number(input.vehicle_year);
    if (age > 10) {
      allPermits.unshift({
        agency: "Ghana Customs (Act 891 Over-Aged Enforcement)",
        permit: "Over-Aged Vehicle Penalty Assessment (" + age + " years old)",
        severity: "critical",
        lead_days: 3,
        fee_usd: 0,
        risk_note: "DETENTION & COST TRAP: Vehicle is " + age + " years old (>10 yr statutory limit). Budget for Act 891 penalty before shipping."
      });
    }
  }

  const maxLeadDays = Math.max(...allPermits.map((p) => p.lead_days));
  const totalAgencyFeesUsd = round2(allPermits.reduce((s, p) => s + p.fee_usd, 0));
  const hasCritical = allPermits.some((p) => p.severity === "critical");
  const riskLevel = hasCritical
    ? "HIGH — DETENTION RISK"
    : allPermits.some((p) => p.severity === "high")
      ? "ELEVATED — PRE-ARRIVAL PERMITS REQUIRED"
      : "STANDARD";

  return {
    ok: true,
    port_code: portCode,
    hs_code: catalogEntry ? catalogEntry.hs_code : String(input.hs_code || "9999.00.00"),
    goods_title: catalogEntry ? catalogEntry.title : "General Merchandise",
    risk_level: riskLevel,
    recommended_lead_days: maxLeadDays,
    estimated_agency_fees_usd: totalAgencyFeesUsd,
    permits: allPermits
  };
}

export function buildLockedDossier(state, note = "") {
  const now = new Date();
  const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = String(
    (Math.abs(
      hashString(
        JSON.stringify({
          hs: state.shipment.hsCode,
          fob: state.shipment.fobUsd,
          port: state.shipment.portCode,
          ts: now.getTime()
        })
      )
    ) %
      9000) +
      1000
  );

  return {
    dossier_ref: "TC-GH-" + ymd + "-" + suffix,
    locked_at: now.toISOString(),
    port_code: state.shipment.portCode,
    container_size: state.shipment.containerSize,
    hs_code: state.shipment.hsCode,
    goods_description: state.shipment.goodsDescription,
    cif_usd: state.dutyResult?.cif_usd ?? null,
    total_payable_ghs: state.dutyResult?.total_payable_ghs ?? null,
    total_payable_usd: state.dutyResult?.total_payable_usd ?? null,
    effective_tax_rate_pct: state.dutyResult?.effective_tax_rate_pct ?? null,
    permit_risk_level: state.permitAudit?.risk_level ?? "UNAUDITED",
    permit_count: state.permitAudit?.permits?.length ?? 0,
    peer_demurrage_checked: Boolean(state.peerDemurrage),
    private_tin_present: Boolean(state.privateContext?.importerTin),
    note: String(note || "Locked for Tema/Takoradi ICUMS clearing agent handoff."),
    checksum: "sha256-sim-" + Math.abs(hashString(ymd + suffix + state.shipment.hsCode)).toString(16)
  };
}

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h | 0;
}
