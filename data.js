// Illustrative SQS2 & LPNNRD Hydrogeologic Prototype Data
// Grounded in LPNNRD RFP (1,031,000 acres; Platte-Colfax SQS2 est. 2016; 70 telemetry wells; 178 manual wells; 65 weather stations; AEM surveys)

window.LPNNRD_DATA = {
  climateProfiles: {
    wet: { label: "Wet Year (+22% Precip, -14% Ref ET)", demandMult: 0.81, wlDeltaPerYr: 0.65, ciHalf: 0.45 },
    normal: { label: "Normal Baseline (30-Yr LPNNRD Mean)", demandMult: 1.00, wlDeltaPerYr: -0.47, ciHalf: 0.52 },
    dry: { label: "Dry Year (-24% Precip, +16% Ref ET)", demandMult: 1.24, wlDeltaPerYr: -1.45, ciHalf: 0.72 },
    drought: { label: "Multi-Year Drought (2012 Analog)", demandMult: 1.38, wlDeltaPerYr: -2.25, ciHalf: 0.95 }
  },
  cropProfiles: {
    baseline: { label: "Baseline Corn / Soybean Rotation (CDL)", mult: 1.00 },
    conservation: { label: "Conservation Tillage + Cover Crops", mult: 0.92 },
    corn_heavy: { label: "Expanded Irrigated Corn (+12%)", mult: 1.12 },
    dryland: { label: "10% Marginal Dryland Conversion", mult: 0.89 }
  },
  baseDemandAcFt: 118400,

  wells: [
    {
      id: "SQS2-MW-014",
      name: "Shell Creek North Transducer",
      county: "Platte County",
      legal: "Sec 14 T18N R1E",
      type: "telemetry",
      x: 305, y: 128,
      screen: "82–132 ft bgs",
      aquifer: "Upper Alluvial Sand & Gravel",
      aemOhmM: 58,
      trend5yr: -2.9,
      latestDtw: 46.4,
      history: [
        { yr: 1995, dtw: 38.2 }, { yr: 2000, dtw: 39.4 }, { yr: 2005, dtw: 41.0 },
        { yr: 2010, dtw: 40.3 }, { yr: 2012, dtw: 44.8 }, { yr: 2016, dtw: 43.1 },
        { yr: 2020, dtw: 43.9 }, { yr: 2022, dtw: 45.1 }, { yr: 2024, dtw: 45.8 }, { yr: 2026, dtw: 46.4 }
      ]
    },
    {
      id: "SQS2-MW-027",
      name: "Platte-Colfax Line Transducer",
      county: "Colfax County",
      legal: "Sec 06 T18N R2E",
      type: "telemetry",
      x: 368, y: 120,
      screen: "95–150 ft bgs",
      aquifer: "Lower Paleochannel Sand",
      aemOhmM: 64,
      trend5yr: -3.4,
      latestDtw: 62.8,
      history: [
        { yr: 1995, dtw: 53.5 }, { yr: 2000, dtw: 54.8 }, { yr: 2005, dtw: 56.2 },
        { yr: 2010, dtw: 55.7 }, { yr: 2012, dtw: 60.4 }, { yr: 2016, dtw: 59.0 },
        { yr: 2020, dtw: 59.8 }, { yr: 2022, dtw: 61.1 }, { yr: 2024, dtw: 62.0 }, { yr: 2026, dtw: 62.8 }
      ]
    },
    {
      id: "SQS2-MW-039",
      name: "Schuyler North Terrace",
      county: "Colfax County",
      legal: "Sec 28 T17N R3E",
      type: "telemetry",
      x: 412, y: 146,
      screen: "54–98 ft bgs",
      aquifer: "Platte Valley Alluvium",
      aemOhmM: 52,
      trend5yr: -1.3,
      latestDtw: 24.6,
      history: [
        { yr: 1995, dtw: 21.8 }, { yr: 2000, dtw: 22.1 }, { yr: 2005, dtw: 22.9 },
        { yr: 2010, dtw: 21.9 }, { yr: 2012, dtw: 25.1 }, { yr: 2016, dtw: 23.0 },
        { yr: 2020, dtw: 23.4 }, { yr: 2022, dtw: 24.0 }, { yr: 2024, dtw: 24.3 }, { yr: 2026, dtw: 24.6 }
      ]
    },
    {
      id: "SQS2-MW-008",
      name: "Columbus East Bench",
      county: "Platte County",
      legal: "Sec 09 T17N R1E",
      type: "telemetry",
      x: 332, y: 152,
      screen: "76–124 ft bgs",
      aquifer: "Upper Alluvial Sand & Gravel",
      aemOhmM: 49,
      trend5yr: -2.1,
      latestDtw: 39.2,
      history: [
        { yr: 1995, dtw: 33.9 }, { yr: 2000, dtw: 34.6 }, { yr: 2005, dtw: 35.8 },
        { yr: 2010, dtw: 35.1 }, { yr: 2012, dtw: 38.7 }, { yr: 2016, dtw: 36.9 },
        { yr: 2020, dtw: 37.3 }, { yr: 2022, dtw: 38.0 }, { yr: 2024, dtw: 38.7 }, { yr: 2026, dtw: 39.2 }
      ]
    },
    {
      id: "SQS2-MAN-112",
      name: "Hwy 91 Upland Manual (Since 1985)",
      county: "Platte County",
      legal: "Sec 03 T19N R1E",
      type: "manual",
      x: 274, y: 112,
      screen: "110–165 ft bgs",
      aquifer: "Glacial-Outwash Channel",
      aemOhmM: 38,
      trend5yr: -2.5,
      latestDtw: 78.5,
      history: [
        { yr: 1995, dtw: 70.1 }, { yr: 2000, dtw: 71.4 }, { yr: 2005, dtw: 73.0 },
        { yr: 2010, dtw: 72.8 }, { yr: 2012, dtw: 76.2 }, { yr: 2016, dtw: 75.5 },
        { yr: 2020, dtw: 76.1 }, { yr: 2022, dtw: 77.2 }, { yr: 2024, dtw: 77.9 }, { yr: 2026, dtw: 78.5 }
      ]
    },
    {
      id: "LPN-MW-052",
      name: "David City Butler Upland",
      county: "Butler County",
      legal: "Sec 19 T15N R3E",
      type: "telemetry",
      x: 455, y: 248,
      screen: "120–180 ft bgs",
      aquifer: "Lower Sand & Gravel",
      aemOhmM: 44,
      trend5yr: -1.8,
      latestDtw: 88.2,
      history: [
        { yr: 1995, dtw: 82.0 }, { yr: 2000, dtw: 83.1 }, { yr: 2005, dtw: 84.5 },
        { yr: 2010, dtw: 84.0 }, { yr: 2012, dtw: 87.3 }, { yr: 2016, dtw: 86.0 },
        { yr: 2020, dtw: 86.6 }, { yr: 2022, dtw: 87.2 }, { yr: 2024, dtw: 87.8 }, { yr: 2026, dtw: 88.2 }
      ]
    },
    {
      id: "LPN-MW-064",
      name: "Wahoo Creek Valley Transducer",
      county: "Saunders County",
      legal: "Sec 10 T14N R7E",
      type: "telemetry",
      x: 618, y: 274,
      screen: "48–92 ft bgs",
      aquifer: "Wahoo Valley Alluvium",
      aemOhmM: 55,
      trend5yr: -0.9,
      latestDtw: 21.4,
      history: [
        { yr: 1995, dtw: 19.8 }, { yr: 2000, dtw: 20.1 }, { yr: 2005, dtw: 20.6 },
        { yr: 2010, dtw: 19.9 }, { yr: 2012, dtw: 22.4 }, { yr: 2016, dtw: 20.4 },
        { yr: 2020, dtw: 20.6 }, { yr: 2022, dtw: 21.0 }, { yr: 2024, dtw: 21.2 }, { yr: 2026, dtw: 21.4 }
      ]
    }
  ],

  proposedSites: {
    shell_north: {
      name: "Shell Creek North — Sec 14 T18N R1E",
      x: 342, y: 132,
      nearby: [
        { id: "G-041822", use: "Irrigation", distFt: 1150, dtw: 45.8 },
        { id: "G-079310", use: "Domestic", distFt: 1840, dtw: 44.2 },
        { id: "G-055204", use: "Irrigation", distFt: 2650, dtw: 47.1 },
        { id: "G-102918", use: "Livestock / Domestic", distFt: 3920, dtw: 49.0 },
        { id: "G-031145", use: "Municipal Backup", distFt: 6400, dtw: 43.5 }
      ]
    },
    schuyler_terrace: {
      name: "Schuyler Terrace — Sec 28 T17N R3E",
      x: 398, y: 145,
      nearby: [
        { id: "G-063411", use: "Irrigation", distFt: 1320, dtw: 24.9 },
        { id: "G-088120", use: "Municipal Supply", distFt: 2400, dtw: 23.4 },
        { id: "G-047992", use: "Domestic", distFt: 3100, dtw: 25.8 },
        { id: "G-094501", use: "Irrigation", distFt: 4850, dtw: 26.2 }
      ]
    },
    columbus_east: {
      name: "Columbus East Upland — Sec 09 T17N R1E",
      x: 318, y: 150,
      nearby: [
        { id: "G-052901", use: "Domestic", distFt: 980, dtw: 38.9 },
        { id: "G-039480", use: "Irrigation", distFt: 2150, dtw: 40.1 },
        { id: "G-081275", use: "Irrigation", distFt: 3480, dtw: 41.5 },
        { id: "G-112004", use: "Commercial / Ag", distFt: 5200, dtw: 39.7 }
      ]
    }
  },

  aiPrompts: [
    {
      id: "drought_15",
      text: "What is the projected SQS2 groundwater decline under a 2012-style drought with +15% irrigation demand?",
      action: { type: "scenario", climate: "drought", pumping: 15, crop: "baseline" },
      answerHtml: `
        <div class="msg-meta"><span class="tag tag-modeled">Modeled Estimate</span><span class="tag tag-advisory">90% PI Included</span></div>
        <p>Under a <strong>Multi-Year Drought (2012 analog)</strong> combined with <strong>+15% irrigation pumping demand</strong> across Platte-Colfax SQS2:</p>
        <table>
          <thead><tr><th>Metric</th><th>Baseline (Normal)</th><th>Drought +15% Scenario</th><th>90% Prediction Interval</th></tr></thead>
          <tbody>
            <tr><td>Projected Annual Water Use</td><td>118,400 ac-ft</td><td><strong>187,900 ac-ft</strong> (+58.7%)</td><td>175,800 – 200,400 ac-ft</td></tr>
            <tr><td>Mean 3-Yr Water-Level Change</td><td>-1.4 ft</td><td><strong>-7.8 ft</strong></td><td>-9.6 to -6.0 ft</td></tr>
            <tr><td>Peak Subarea Drawdown (SQS2-MW-027)</td><td>-1.8 ft</td><td><strong>-9.4 ft</strong></td><td>-11.5 to -7.3 ft</td></tr>
          </tbody>
        </table>
        <p><em>Provenance:</em> Driven by LPNNRD 65-station weather ET anomalies, historical flow-meter demand elasticity, and AEM-informed MODFLOW-6 surrogate. <strong>Decision-support estimate only; not a regulatory allocation determination.</strong></p>
      `
    },
    {
      id: "new_well_900",
      text: "Evaluate interference if a new 900 gpm irrigation well is added near Shell Creek (Sec 14, T18N R1E) for 90 days.",
      action: { type: "interference", site: "shell_north", gpm: 900, days: 90, aquifer: "upper" },
      answerHtml: `
        <div class="msg-meta"><span class="tag tag-modeled">Cone of Depression</span><span class="tag tag-advisory">Interference Screening</span></div>
        <p>Simulating a proposed <strong>900 gpm well for 90 continuous days</strong> in the Upper Alluvial Sand &amp; Gravel (T = 14,500 ft²/d, S = 0.14) at <strong>Shell Creek North (Sec 14 T18N R1E)</strong> with cumulative nearby pumping:</p>
        <table>
          <thead><tr><th>Nearby Registered Well</th><th>Type</th><th>Distance</th><th>Predicted Drawdown (90% PI)</th></tr></thead>
          <tbody>
            <tr><td>G-041822</td><td>Irrigation</td><td>1,150 ft</td><td><strong>7.4 ft</strong> (6.2 – 8.6 ft) · Watch</td></tr>
            <tr><td>G-079310</td><td>Domestic</td><td>1,840 ft</td><td><strong>5.3 ft</strong> (4.3 – 6.3 ft) · Review</td></tr>
            <tr><td>G-055204</td><td>Irrigation</td><td>2,650 ft</td><td><strong>3.8 ft</strong> (3.0 – 4.6 ft) · Moderate</td></tr>
          </tbody>
        </table>
        <p><em>Material Assumptions:</em> Continuous 90-day extraction, unconfined alluvial transmissivity derived from LPNNRD AEM transect T-04, constant-head Platte/Shell Creek boundary, and 2026 baseline nearby irrigation pumping.</p>
      `
    },
    {
      id: "steepest_wells",
      text: "Which SQS2 telemetry wells show the steepest 5-year spring water-level decline?",
      action: { type: "well", wellId: "SQS2-MW-027" },
      answerHtml: `
        <div class="msg-meta"><span class="tag tag-measured">Measured Telemetry</span></div>
        <p>Based on <strong>measured LPNNRD transducer and spring manual records (2021–2026)</strong> in Platte-Colfax SQS2:</p>
        <table>
          <thead><tr><th>Well ID</th><th>Location</th><th>Latest DTW</th><th>5-Yr Measured Change</th><th>Status</th></tr></thead>
          <tbody>
            <tr><td><strong>SQS2-MW-027</strong></td><td>Platte-Colfax Line (Colfax Co.)</td><td>62.8 ft</td><td><strong>-3.4 ft</strong></td><td>Elevated Decline Watch</td></tr>
            <tr><td><strong>SQS2-MW-014</strong></td><td>Shell Creek North (Platte Co.)</td><td>46.4 ft</td><td><strong>-2.9 ft</strong></td><td>Seasonal Watch</td></tr>
            <tr><td><strong>SQS2-MAN-112</strong></td><td>Hwy 91 Upland (Since 1985)</td><td>78.5 ft</td><td><strong>-2.5 ft</strong></td><td>Monitoring</td></tr>
          </tbody>
        </table>
        <p><em>Provenance:</em> Direct measured observations from LPNNRD cellular pressure transducers and spring manual tape records (no model interpolation applied).</p>
      `
    },
    {
      id: "aem_uncertainty",
      text: "How do AEM resistivity layers affect uncertainty in the Platte-Colfax subarea?",
      action: { type: "tab", tab: "validation" },
      answerHtml: `
        <div class="msg-meta"><span class="tag tag-measured">LPNNRD AEM Data</span><span class="tag tag-modeled">Uncertainty Propagation</span></div>
        <p>LPNNRD's Airborne Electromagnetic (AEM) resistivity flights resolve buried paleochannels (&gt;45 Ω·m sand/gravel) vs. glacial till/clay aquitards (&lt;18 Ω·m). Where flight-line spacing is dense near Shell Creek, 90% prediction intervals tighten by <strong>~34%</strong> compared to borehole-only interpolation.</p>
        <p>In upland inter-flight zones where AEM inversion ambiguity exists between silty sand and fine till (18–30 Ω·m), our framework samples an ensemble of hydraulic conductivity realizations and reports wider 90% prediction bands transparently on the dashboard.</p>
      `
    },
    {
      id: "validation_2027",
      text: "Compare 2027 irrigation-season validation accuracy (RMSE, R², 90% PI coverage) on held-out wells.",
      action: { type: "tab", tab: "validation" },
      answerHtml: `
        <div class="msg-meta"><span class="tag tag-modeled">Deliverable 7 Benchmark</span></div>
        <p>Per RFP Section 5 (Deliverable 7 Hold Point), the modeling framework is independently validated against <strong>held-out monitoring wells</strong> and the <strong>2027 irrigation season</strong>:</p>
        <table>
          <thead><tr><th>Validation Metric</th><th>Target Threshold</th><th>Prototype Benchmark</th></tr></thead>
          <tbody>
            <tr><td>Held-Out Well Water-Level RMSE</td><td>&le; 1.50 ft</td><td><strong>1.18 ft</strong> (Pass)</td></tr>
            <tr><td>Water-Use Demand R² (Held-Out Season)</td><td>&ge; 0.85</td><td><strong>0.91</strong> (Pass)</td></tr>
            <tr><td>90% Prediction Interval Coverage</td><td>87% – 93%</td><td><strong>91.4%</strong> (Well-Calibrated)</td></tr>
          </tbody>
        </table>
      `
    }
  ]
};
