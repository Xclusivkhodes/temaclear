// Peer Network Data: Ghana Ports & Harbours Authority (GPHA) Free Days & Container Demurrage Reference
// Used by the federated peer network: peers/freight-quote/ghana_freight_peer.network.json

export const PORT_DEMURRAGE_SCHEDULES = {
  TEMA: {
    port_name: "Tema Port (MPS Terminal 3 & GPHA)",
    free_days: { "20ft": 7, "40ft": 7, LCL: 7, AIR: 3 },
    daily_usd: {
      "20ft": { tier1_days_8_to_14: 38, tier2_days_15_plus: 68 },
      "40ft": { tier1_days_8_to_14: 65, tier2_days_15_plus: 118 },
      LCL: { tier1_days_8_to_14: 24, tier2_days_15_plus: 42 },
      AIR: { tier1_days_8_to_14: 30, tier2_days_15_plus: 55 }
    },
    notes: "7 calendar free days from vessel discharge at Tema MPS Terminal 3 for general dry cargo; reefer containers get 3 free days."
  },
  TAKORADI: {
    port_name: "Takoradi Port (GPHA)",
    free_days: { "20ft": 7, "40ft": 7, LCL: 7, AIR: 3 },
    daily_usd: {
      "20ft": { tier1_days_8_to_14: 34, tier2_days_15_plus: 60 },
      "40ft": { tier1_days_8_to_14: 58, tier2_days_15_plus: 105 },
      LCL: { tier1_days_8_to_14: 20, tier2_days_15_plus: 36 },
      AIR: { tier1_days_8_to_14: 28, tier2_days_15_plus: 50 }
    },
    notes: "7 calendar free days at Takoradi Port; bulk & project cargo cleared via ICUMS."
  },
  KIA: {
    port_name: "Kotoka International Airport (Aviance / Swissport Cargo)",
    free_days: { "20ft": 3, "40ft": 3, LCL: 3, AIR: 3 },
    daily_usd: {
      "20ft": { tier1_days_8_to_14: 45, tier2_days_15_plus: 80 },
      "40ft": { tier1_days_8_to_14: 75, tier2_days_15_plus: 130 },
      LCL: { tier1_days_8_to_14: 32, tier2_days_15_plus: 55 },
      AIR: { tier1_days_8_to_14: 28, tier2_days_15_plus: 52 }
    },
    notes: "Air cargo at KIA gets only 3 free days before Aviance/Swissport warehouse rent accrues."
  }
};

export function queryPeerDemurrage(portCode = "TEMA", containerSize = "40ft", delayDays = 5) {
  const port = PORT_DEMURRAGE_SCHEDULES[String(portCode).toUpperCase()] || PORT_DEMURRAGE_SCHEDULES.TEMA;
  const size = port.daily_usd[containerSize] ? containerSize : "40ft";
  const freeDays = port.free_days[size];
  const rates = port.daily_usd[size];
  const days = Math.max(0, Number(delayDays) || 5);
  const tier1Days = Math.min(days, 7);
  const tier2Days = Math.max(0, days - 7);
  const estimatedCostUsd = tier1Days * rates.tier1_days_8_to_14 + tier2Days * rates.tier2_days_15_plus;

  return {
    ok: true,
    peer_network: "ghana_freight_peer",
    port_code: String(portCode).toUpperCase(),
    port_name: port.port_name,
    container_size: size,
    free_days: freeDays,
    daily_tier1_usd: rates.tier1_days_8_to_14,
    daily_tier2_usd: rates.tier2_days_15_plus,
    simulated_delay_days: days,
    estimated_demurrage_usd: estimatedCostUsd,
    five_day_delay_usd: 5 * rates.tier1_days_8_to_14,
    ten_day_delay_usd: 7 * rates.tier1_days_8_to_14 + 3 * rates.tier2_days_15_plus,
    notes: port.notes
  };
}
