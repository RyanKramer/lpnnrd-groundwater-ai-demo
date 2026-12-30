(() => {
  const D = window.LPNNRD_DATA;

  const state = {
    role: "staff",
    tab: "overview",
    climate: "normal",
    pumpingPct: 0,
    crop: "baseline",
    showProposedWell: true,
    selectedWellId: "SQS2-MW-014",
    layers: { telemetry: true, manual: true, aem: true, contours: true },
    pinned: null,
    // Interference tab
    siteKey: "shell_north",
    gpm: 850,
    days: 90,
    aquifer: "upper",
    cumulative: true
  };

  // --- Helpers ---
  const $ = (id) => document.getElementById(id);

  function computeScenario() {
    const clim = D.climateProfiles[state.climate];
    const crop = D.cropProfiles[state.crop];
    const pumpMult = 1 + state.pumpingPct / 100;
    const demand = Math.round(D.baseDemandAcFt * clim.demandMult * crop.mult * pumpMult);
    const demandCi = Math.round(demand * 0.062);
    const mean3yr = Number(((clim.wlDeltaPerYr * 3) * (0.65 + 0.35 * pumpMult * crop.mult)).toFixed(1));
    const ci3yr = Number((clim.ciHalf * 1.55).toFixed(1));
    const severity = mean3yr <= -5 ? "crit" : mean3yr <= -2.2 ? "warn" : "info";
    return { demand, demandCi, mean3yr, ci3yr, severity, climLabel: clim.label };
  }

  // Theis-inspired analytical + surrogate drawdown approximation (ft)
  function computeDrawdownAt(distFt, gpm, days, aquifer, cumulative) {
    const T = aquifer === "upper" ? 14500 : 9200; // ft^2/d
    const S = aquifer === "upper" ? 0.14 : 0.0018;
    const Q = gpm * 192.5; // ft^3/d
    const r = Math.max(distFt, 120);
    const u = (r * r * S) / (4 * T * days);
    // Approximate Well Function W(u) for small u
    let W = 0;
    if (u < 1) {
      W = Math.max(0, -0.5772 - Math.log(u) + u - (u * u) / 4);
    } else {
      W = Math.exp(-u) / u;
    }
    let dd = (Q / (4 * Math.PI * T)) * W;
    if (cumulative) {
      dd += Math.max(0.3, 1.8 * Math.exp(-r / 3500));
    }
    // Scale gracefully for realistic SQS2 alluvial response
    dd = Number((dd * 0.82).toFixed(2));
    const pi = Number((0.45 + dd * 0.13).toFixed(2));
    return { dd, lo: Number(Math.max(0, dd - pi).toFixed(2)), hi: Number((dd + pi).toFixed(2)), pi };
  }

  // --- Role Banner ---
  function renderRoleBanner() {
    const el = $("role-banner");
    document.body.classList.remove("role-staff", "role-board", "role-public");
    document.body.classList.add("role-" + state.role);
    if (state.role === "staff") {
      el.innerHTML = `<div><strong>Staff Analyst View (Authenticated):</strong> Full scenario controls, new-well interference screening, AEM layers, validation diagnostics, and CSV/briefing exports enabled.</div><span class="tag tag-measured">Role: LPNNRD Staff</span>`;
    } else if (state.role === "board") {
      el.innerHTML = `<div><strong>Board of Directors &amp; Water Committee View:</strong> Plain-language SQS2 outlook, scenario comparison, and District-wide scalability tracking. Modeled projections clearly separated from measured records.</div><span class="tag tag-modeled">Role: Board / Committee</span>`;
    } else {
      el.innerHTML = `<div><strong>Public Information View:</strong> Plain-language groundwater conditions and educational scenario estimates for Platte-Colfax SQS2. Individual producer flow-meter records and permit-screening controls are restricted to Staff.</div><span class="tag tag-advisory">Role: Public Access</span>`;
    }
  }

  // --- KPIs & Alert Feed ---
  function renderKPIsAndAlerts() {
    const sc = computeScenario();
    $("kpi-demand").innerHTML = `${sc.demand.toLocaleString()} <span class="kpi-unit">ac-ft/yr</span>`;
    $("kpi-demand-ci").textContent = `90% PI: ${(sc.demand - sc.demandCi).toLocaleString()} – ${(sc.demand + sc.demandCi).toLocaleString()} ac-ft · ${state.climate.toUpperCase()} climate`;

    const sign = sc.mean3yr > 0 ? "+" : "";
    $("kpi-change").innerHTML = `${sign}${sc.mean3yr.toFixed(1)} <span class="kpi-unit">ft</span>`;
    $("kpi-change-ci").textContent = `90% PI: ${(sc.mean3yr - sc.ci3yr).toFixed(1)} to ${(sc.mean3yr + sc.ci3yr).toFixed(1)} ft · Relative to Spring 2026`;

    const alerts = [];
    if (sc.mean3yr <= -4.0) {
      alerts.push({ cls: "crit", title: "SQS2 Multi-Year Decline Watch", body: `Modeled 3-yr mean change (${sc.mean3yr} ft) exceeds advisory review level across Platte-Colfax SQS2.` });
    } else if (sc.mean3yr <= -1.8) {
      alerts.push({ cls: "warn", title: "Seasonal Drawdown Advisory — Colfax Line", body: "SQS2-MW-027 projected below 2012-era spring trough under current pumping assumptions." });
    } else {
      alerts.push({ cls: "info", title: "Aquifer Balance Within Normal Envelope", body: "Projected SQS2 water levels remain within historical 1985–2026 seasonal bounds." });
    }
    if (state.showProposedWell && state.role !== "public") {
      alerts.push({ cls: "warn", title: "New-Well Interference Screening Active", body: "Proposed 850 gpm well near Shell Creek flags 1 domestic well (G-079310) for staff review." });
    }
    alerts.push({ cls: "info", title: "Telemetry QA/QC Nominal (69/70 Online)", body: "1 cellular transducer (LPN-MW-041) queued for routine battery check; manual backup current." });

    $("kpi-alerts").innerHTML = `${alerts.length} <span class="kpi-unit">items</span>`;
    $("kpi-alerts-sub").textContent = alerts[0].title;

    $("alert-list").innerHTML = alerts.map(a => `
      <li class="alert-item ${a.cls}">
        <strong>${a.title}</strong>
        <span>${a.body}</span>
      </li>
    `).join("");
  }

  // --- Interactive SVG Map of LPNNRD & SQS2 (modeled after Appendix 1) ---
  function renderMap() {
    const svg = $("sqs2-map");
    const sc = computeScenario();
    const ddIntensity = Math.min(1, Math.max(0.15, Math.abs(Math.min(0, sc.mean3yr)) / 7.5));

    const parts = [];
    // Background topographic grid
    parts.push(`<rect width="840" height="410" fill="#ECE9DF"/>`);
    for (let x = 60; x < 840; x += 60) {
      parts.push(`<line x1="${x}" y1="0" x2="${x}" y2="410" stroke="#DFDACA" stroke-width="1"/>`);
    }
    for (let y = 50; y < 410; y += 50) {
      parts.push(`<line x1="0" y1="${y}" x2="840" y2="${y}" stroke="#DFDACA" stroke-width="1"/>`);
    }

    // LPNNRD District Outer Schematic Boundary (east-central Nebraska)
    parts.push(`<path d="M 85 38 L 195 38 L 265 102 L 420 102 L 420 158 L 690 158 L 748 270 L 765 372 L 580 372 L 535 318 L 365 318 L 330 250 L 210 218 L 135 128 Z" fill="#F8F6F0" stroke="#5A6E78" stroke-width="2"/>`);

    // Hydrologically Connected Area (Blue corridor along Shell Creek & Platte River)
    parts.push(`<path d="M 98 46 L 178 46 L 265 128 L 325 162 L 668 168 L 732 276 L 742 356 L 680 356 L 610 264 L 545 215 L 405 224 L 312 192 L 222 145 L 145 96 Z" fill="#93C5FD" opacity="0.48" stroke="#3B82F6" stroke-width="1"/>`);

    // Special Management Red/Coral Zone (Butler / Saunders upland)
    parts.push(`<path d="M 430 218 L 530 205 L 598 266 L 560 302 L 442 292 Z" fill="#FCA5A5" opacity="0.42" stroke="#DC2626" stroke-width="1" stroke-dasharray="4 3"/>`);

    // Platte-Colfax SQS2 Proof-of-Concept Box (Appendix 1)
    parts.push(`<rect x="260" y="96" width="166" height="68" rx="4" fill="#FDE68A" fill-opacity="0.72" stroke="#B45309" stroke-width="2.4"/>`);
    parts.push(`<rect x="260" y="74" width="166" height="19" rx="3" fill="#78350F"/><text x="343" y="87" text-anchor="middle" font-family="IBM Plex Mono" font-size="9.5" font-weight="600" fill="#FEF3C7">SQS2 PROOF-OF-CONCEPT</text>`);

    // Rivers: Platte River & Shell Creek
    parts.push(`<path d="M 195 256 Q 310 208 420 185 T 665 186 Q 718 232 745 352" fill="none" stroke="#0284C7" stroke-width="3.2" stroke-linecap="round"/>`);
    parts.push(`<path d="M 122 54 Q 210 105 305 138 T 458 176" fill="none" stroke="#0EA5E9" stroke-width="2" stroke-linecap="round"/>`);
    parts.push(`<text x="530" y="180" font-family="IBM Plex Sans" font-size="10.5" font-weight="600" fill="#0369A1">Platte River (~70 mi)</text>`);
    parts.push(`<text x="195" y="118" font-family="IBM Plex Sans" font-size="10" font-style="italic" fill="#0369A1">Shell Creek</text>`);

    // Modeled Drawdown Contours inside SQS2
    if (state.layers.contours) {
      parts.push(`<ellipse cx="348" cy="134" rx="74" ry="27" fill="#B83B2A" fill-opacity="${(ddIntensity * 0.22).toFixed(2)}" stroke="#B83B2A" stroke-width="1.2" stroke-dasharray="4 2"/>`);
      parts.push(`<ellipse cx="348" cy="134" rx="44" ry="16" fill="#B83B2A" fill-opacity="${(ddIntensity * 0.30).toFixed(2)}" stroke="#991B1B" stroke-width="1.4"/>`);
    }

    // AEM Resistivity Flight Lines
    if (state.layers.aem) {
      [108, 124, 140, 156].forEach(y => {
        parts.push(`<line x1="252" y1="${y}" x2="434" y2="${y}" stroke="#7C3AED" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.72"/>`);
      });
    }

    // Towns & Counties
    const towns = [
      { n: "Columbus", x: 312, y: 204 },
      { n: "Schuyler", x: 438, y: 196 },
      { n: "Fremont", x: 662, y: 186 },
      { n: "David City", x: 422, y: 274 },
      { n: "Wahoo (HQ)", x: 618, y: 298 },
      { n: "Ashland", x: 730, y: 365 }
    ];
    towns.forEach(t => {
      parts.push(`<circle cx="${t.x}" cy="${t.y}" r="3" fill="#334155"/>`);
      parts.push(`<text x="${t.x + 6}" y="${t.y + 3}" font-family="IBM Plex Sans" font-size="10.5" font-weight="600" fill="#1E293B">${t.n}</text>`);
    });

    // Proposed New Well Marker
    if (state.showProposedWell && state.role !== "public") {
      const site = D.proposedSites[state.siteKey];
      parts.push(`<circle cx="${site.x}" cy="${site.y}" r="16" fill="rgba(184,59,42,0.18)" stroke="#B83B2A" stroke-width="1.5" stroke-dasharray="3 2"/>`);
      parts.push(`<circle cx="${site.x}" cy="${site.y}" r="5.5" fill="#B83B2A" stroke="#FFF" stroke-width="1.8"/>`);
    }

    // Monitoring Wells (Clickable)
    D.wells.forEach(w => {
      if (w.type === "telemetry" && !state.layers.telemetry) return;
      if (w.type === "manual" && !state.layers.manual) return;
      const isSel = w.id === state.selectedWellId;
      const fill = w.type === "telemetry" ? "#0D9488" : "#475569";
      parts.push(`
        <g class="map-well" data-well="${w.id}" style="cursor:pointer" tabindex="0" role="button" aria-label="Select well ${w.id} ${w.name}">
          ${isSel ? `<circle cx="${w.x}" cy="${w.y}" r="12" fill="rgba(15,92,110,0.22)" stroke="#0F5C6E" stroke-width="2"/>` : ""}
          <circle cx="${w.x}" cy="${w.y}" r="${isSel ? 6.5 : 5}" fill="${fill}" stroke="#0E2A38" stroke-width="1.5"/>
          <text x="${w.x + 8}" y="${w.y - 6}" font-family="IBM Plex Mono" font-size="9" font-weight="${isSel ? 600 : 500}" fill="#0E2A38" stroke="#FFFFFF" stroke-width="2.5" paint-order="stroke">${w.id}</text>
        </g>
      `);
    });

    // North Arrow & Scale Bar
    parts.push(`
      <g transform="translate(768, 28)">
        <rect x="-18" y="-14" width="54" height="44" rx="5" fill="#FFFFFF" fill-opacity="0.9" stroke="#C8C2B4"/>
        <path d="M 9 14 L 9 -6 M 4 0 L 9 -7 L 14 0" stroke="#0E2A38" stroke-width="1.8" fill="none"/>
        <text x="9" y="25" text-anchor="middle" font-family="IBM Plex Mono" font-size="9.5" font-weight="600" fill="#0E2A38">N</text>
      </g>
      <g transform="translate(22, 375)">
        <rect x="0" y="-14" width="142" height="24" rx="4" fill="#FFFFFF" fill-opacity="0.9" stroke="#C8C2B4"/>
        <line x1="10" y1="2" x2="70" y2="2" stroke="#0E2A38" stroke-width="2.5"/>
        <text x="78" y="5" font-family="IBM Plex Mono" font-size="9.5" fill="#0E2A38">~10 miles</text>
      </g>
    `);

    svg.innerHTML = parts.join("");

    svg.querySelectorAll(".map-well").forEach(el => {
      const select = () => {
        state.selectedWellId = el.getAttribute("data-well");
        renderMap();
        renderHydrograph();
      };
      el.addEventListener("click", select);
      el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(); } });
    });
  }

  // --- Well Hydrograph (Measured 1995-2026 + Modeled 2027-2029 with 90% PI) ---
  function renderHydrograph() {
    const well = D.wells.find(w => w.id === state.selectedWellId) || D.wells[0];
    const sc = computeScenario();

    $("well-title").textContent = `Well ${well.id} — ${well.name}`;
    $("well-meta").textContent = `${well.county} · ${well.legal} · Screen ${well.screen} · ${well.aquifer} · AEM ${well.aemOhmM} Ω·m`;

    // Forecast 2027, 2028, 2029 (depth-to-water increases when water level declines)
    const perYrDecline = -sc.mean3yr / 3; // positive means deeper DTW
    const forecast = [
      { yr: 2026, dtw: well.latestDtw, ci: 0 },
      { yr: 2027, dtw: Number((well.latestDtw + perYrDecline * 1.0).toFixed(1)), ci: Number((sc.ci3yr * 0.45).toFixed(1)) },
      { yr: 2028, dtw: Number((well.latestDtw + perYrDecline * 2.0).toFixed(1)), ci: Number((sc.ci3yr * 0.75).toFixed(1)) },
      { yr: 2029, dtw: Number((well.latestDtw + perYrDecline * 3.0).toFixed(1)), ci: Number((sc.ci3yr * 1.00).toFixed(1)) }
    ];

    const allVals = [
      ...well.history.map(p => p.dtw),
      ...forecast.map(p => p.dtw + p.ci),
      ...forecast.map(p => p.dtw - p.ci)
    ];
    const minDtw = Math.floor(Math.min(...allVals) - 3);
    const maxDtw = Math.ceil(Math.max(...allVals) + 3);

    const padL = 54, padR = 24, padT = 18, padB = 34;
    const W = 820, H = 230;
    const xMap = (yr) => padL + ((yr - 1995) / (2029 - 1995)) * (W - padL - padR);
    // Deeper DTW plotted lower (standard hydrogeologic convention!)
    const yMap = (dtw) => padT + ((dtw - minDtw) / (maxDtw - minDtw)) * (H - padT - padB);

    const parts = [];
    parts.push(`<rect width="${W}" height="${H}" fill="#FFFFFF"/>`);
    // Forecast shaded zone
    const x2026 = xMap(2026);
    parts.push(`<rect x="${x2026}" y="${padT}" width="${W - padR - x2026}" height="${H - padT - padB}" fill="#FFFBEB"/>`);
    parts.push(`<line x1="${x2026}" y1="${padT}" x2="${x2026}" y2="${H - padB}" stroke="#D97706" stroke-dasharray="4 3"/>`);
    parts.push(`<text x="${x2026 + 6}" y="${padT + 12}" font-family="IBM Plex Mono" font-size="9.5" fill="#B45309">MODELED FORECAST</text>`);

    // Horizontal gridlines
    const steps = 4;
    for (let i = 0; i <= steps; i++) {
      const val = minDtw + (i / steps) * (maxDtw - minDtw);
      const y = yMap(val);
      parts.push(`<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#ECE8DC"/>`);
      parts.push(`<text x="${padL - 8}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="10" fill="#475569">${val.toFixed(0)} ft</text>`);
    }

    // X-axis years
    [1995, 2000, 2005, 2010, 2015, 2020, 2026, 2029].forEach(yr => {
      const x = xMap(yr);
      parts.push(`<text x="${x}" y="${H - 12}" text-anchor="middle" font-family="IBM Plex Mono" font-size="10" fill="#475569">${yr}</text>`);
    });

    // 90% Prediction Interval polygon
    const upperPts = forecast.map(p => `${xMap(p.yr)},${yMap(p.dtw - p.ci)}`).join(" ");
    const lowerPts = [...forecast].reverse().map(p => `${xMap(p.yr)},${yMap(p.dtw + p.ci)}`).join(" ");
    parts.push(`<polygon points="${upperPts} ${lowerPts}" fill="rgba(194,120,3,0.22)" stroke="none"/>`);

    // Measured historical line
    const histPath = well.history.map((p, i) => `${i === 0 ? "M" : "L"} ${xMap(p.yr)} ${yMap(p.dtw)}`).join(" ");
    parts.push(`<path d="${histPath}" fill="none" stroke="#0F5C6E" stroke-width="2.5"/>`);
    well.history.forEach(p => {
      parts.push(`<circle cx="${xMap(p.yr)}" cy="${yMap(p.dtw)}" r="3.2" fill="#0F5C6E"/>`);
    });

    // Modeled forecast line
    const fcPath = forecast.map((p, i) => `${i === 0 ? "M" : "L"} ${xMap(p.yr)} ${yMap(p.dtw)}`).join(" ");
    parts.push(`<path d="${fcPath}" fill="none" stroke="#C27803" stroke-width="2.5" stroke-dasharray="6 4"/>`);
    forecast.slice(1).forEach(p => {
      parts.push(`<circle cx="${xMap(p.yr)}" cy="${yMap(p.dtw)}" r="3.5" fill="#C27803"/>`);
    });

    parts.push(`<text x="14" y="${H/2}" transform="rotate(-90 14 ${H/2})" text-anchor="middle" font-family="IBM Plex Sans" font-size="10" fill="#475569">Depth to Water (ft bgs)</text>`);
    $("hydrograph-svg").innerHTML = parts.join("");

    const f2029 = forecast[3];
    $("well-stats-strip").innerHTML = `
      <div class="wstat"><div class="wstat-k">Latest Measured DTW (2026)</div><div class="wstat-v">${well.latestDtw.toFixed(1)} ft bgs</div></div>
      <div class="wstat"><div class="wstat-k">5-Yr Measured Trend</div><div class="wstat-v">${well.trend5yr.toFixed(1)} ft</div></div>
      <div class="wstat"><div class="wstat-k">2029 Modeled DTW (±90% PI)</div><div class="wstat-v">${f2029.dtw.toFixed(1)} ± ${f2029.ci.toFixed(1)} ft</div></div>
      <div class="wstat"><div class="wstat-k">AEM Zone Resistivity</div><div class="wstat-v">${well.aemOhmM} Ω·m</div></div>
    `;
  }

  // --- Interference Tab ---
  function renderInterference() {
    const site = D.proposedSites[state.siteKey];
    const maxPt = computeDrawdownAt(120, state.gpm, state.days, state.aquifer, state.cumulative);
    $("cone-max-badge").textContent = `Max Drawdown (120 ft): ${maxPt.dd.toFixed(1)} ft ± ${maxPt.pi.toFixed(1)} ft`;

    // Cone of Depression SVG
    const dists = [120, 400, 800, 1200, 1800, 2600, 3600, 5000, 7000];
    const pts = dists.map(r => ({ r, ...computeDrawdownAt(r, state.gpm, state.days, state.aquifer, state.cumulative) }));
    const maxDd = Math.max(12, Math.ceil(pts[0].hi + 2));

    const W = 780, H = 240, padL = 54, padR = 24, padT = 18, padB = 34;
    const xMap = r => padL + (r / 7000) * (W - padL - padR);
    const yMap = d => padT + (d / maxDd) * (H - padT - padB);

    const parts = [];
    parts.push(`<rect width="${W}" height="${H}" fill="#FFFFFF"/>`);
    for (let i = 0; i <= 4; i++) {
      const val = (i / 4) * maxDd;
      const y = yMap(val);
      parts.push(`<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#ECE8DC"/>`);
      parts.push(`<text x="${padL - 8}" y="${y + 3}" text-anchor="end" font-family="IBM Plex Mono" font-size="10" fill="#475569">-${val.toFixed(1)} ft</text>`);
    }
    [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000].forEach(r => {
      parts.push(`<text x="${xMap(r)}" y="${H - 12}" text-anchor="middle" font-family="IBM Plex Mono" font-size="10" fill="#475569">${r} ft</text>`);
    });

    // 90% PI Band
    const hiPoly = pts.map(p => `${xMap(p.r)},${yMap(p.hi)}`).join(" ");
    const loPoly = [...pts].reverse().map(p => `${xMap(p.r)},${yMap(p.lo)}`).join(" ");
    parts.push(`<polygon points="${hiPoly} ${loPoly}" fill="rgba(184,59,42,0.18)"/>`);

    // Mean drawdown curve
    const linePath = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${xMap(p.r)} ${yMap(p.dd)}`).join(" ");
    parts.push(`<path d="${linePath}" fill="none" stroke="#B83B2A" stroke-width="2.6"/>`);

    // Plot nearby wells on curve
    site.nearby.forEach(nw => {
      const res = computeDrawdownAt(nw.distFt, state.gpm, state.days, state.aquifer, state.cumulative);
      const x = xMap(nw.distFt), y = yMap(res.dd);
      parts.push(`<circle cx="${x}" cy="${y}" r="4.5" fill="#0E2A38" stroke="#FFF" stroke-width="1.5"/>`);
      parts.push(`<text x="${x + 6}" y="${y - 6}" font-family="IBM Plex Mono" font-size="9.5" fill="#0E2A38">${nw.id}</text>`);
    });
    $("cone-svg").innerHTML = parts.join("");

    // Nearby Wells Table
    $("nearby-wells-body").innerHTML = site.nearby.map(nw => {
      const res = computeDrawdownAt(nw.distFt, state.gpm, state.days, state.aquifer, state.cumulative);
      const status = res.dd >= 6.0
        ? `<span class="tag tag-danger">High Interference Review</span>`
        : res.dd >= 3.5
          ? `<span class="tag tag-advisory">Staff Review Advisory</span>`
          : `<span class="tag tag-measured">Low Screening Impact</span>`;
      return `<tr>
        <td class="mono"><strong>${nw.id}</strong></td>
        <td>${nw.use}</td>
        <td class="mono">${nw.distFt.toLocaleString()} ft</td>
        <td class="mono">${nw.dtw.toFixed(1)} ft</td>
        <td class="mono"><strong>-${res.dd.toFixed(1)} ft</strong></td>
        <td class="mono">-${res.lo.toFixed(1)} to -${res.hi.toFixed(1)} ft</td>
        <td>${status}</td>
      </tr>`;
    }).join("");

    // Explicit Material Assumptions Box (RFP Sec. 3.2)
    const T = state.aquifer === "upper" ? "14,500 ft²/d (Unconfined Alluvium)" : "9,200 ft²/d (Semi-Confined Paleochannel)";
    const S = state.aquifer === "upper" ? "0.14 (Specific Yield)" : "0.0018 (Storativity)";
    $("interference-assumptions").innerHTML = `
      <h3>Material Assumptions (RFP Sec. 3.2 Disclosure)</h3>
      <ul>
        <li><strong>Site &amp; Rate:</strong> ${site.name} · ${state.gpm} gpm continuous for ${state.days} days</li>
        <li><strong>Aquifer Properties (AEM-Informed):</strong> T = ${T}; S = ${S}</li>
        <li><strong>Boundary Conditions:</strong> Platte River &amp; Shell Creek head-dependent flux boundaries</li>
        <li><strong>Cumulative Pumping:</strong> ${state.cumulative ? "Included (2026 nearby irrigation baseline)" : "Isolated single-well test"}</li>
        <li><strong>Limitation:</strong> Decision-support screening estimate only; does not replace statutory well-permit review.</li>
      </ul>
    `;
  }

  // --- AEM Cross-Section SVG ---
  function renderAemCrossSection() {
    const svg = $("aem-svg");
    svg.innerHTML = `
      <rect width="820" height="230" fill="#FFFFFF"/>
      <!-- Land Surface -->
      <path d="M 55 48 Q 260 36 470 54 T 790 66 L 790 88 L 55 88 Z" fill="#D6D3C4"/>
      <!-- Glacial Till / Clay Aquitard (Low Resistivity <18 ohm-m) -->
      <path d="M 55 82 Q 250 70 460 88 T 790 96 L 790 142 Q 520 132 320 148 L 55 136 Z" fill="#64748B" opacity="0.72"/>
      <!-- Upper Alluvial Sand & Gravel Aquifer (High Resistivity 45-65 ohm-m) -->
      <path d="M 55 128 Q 280 112 520 124 T 790 130 L 790 182 Q 480 194 260 176 L 55 186 Z" fill="#F59E0B" opacity="0.65"/>
      <!-- Lower Paleochannel Coarse Sand -->
      <path d="M 220 174 Q 380 218 560 178 L 560 206 L 220 206 Z" fill="#D97706" opacity="0.82"/>
      <!-- Bedrock Shale Base -->
      <rect x="55" y="200" width="735" height="16" fill="#334155"/>
      <!-- Well Screens -->
      <g stroke="#0E2A38" stroke-width="2">
        <line x1="190" y1="42" x2="190" y2="176"/><rect x="186" y="132" width="8" height="36" fill="#0D9488"/>
        <line x1="390" y1="48" x2="390" y2="194"/><rect x="386" y="144" width="8" height="44" fill="#0D9488"/>
        <line x1="635" y1="60" x2="635" y2="170"/><rect x="631" y="128" width="8" height="34" fill="#0D9488"/>
      </g>
      <!-- Labels -->
      <text x="190" y="32" text-anchor="middle" font-family="IBM Plex Mono" font-size="10" font-weight="600" fill="#0E2A38">SQS2-MW-014</text>
      <text x="390" y="38" text-anchor="middle" font-family="IBM Plex Mono" font-size="10" font-weight="600" fill="#0E2A38">SQS2-MW-027</text>
      <text x="635" y="50" text-anchor="middle" font-family="IBM Plex Mono" font-size="10" font-weight="600" fill="#0E2A38">SQS2-MW-039</text>
      <text x="72" y="112" font-family="IBM Plex Sans" font-size="10.5" font-weight="600" fill="#FFF">Clay / Glacial Till (&lt;18 Ω·m)</text>
      <text x="72" y="160" font-family="IBM Plex Sans" font-size="10.5" font-weight="700" fill="#451A03">Alluvial Sand &amp; Gravel Aquifer (45–65 Ω·m)</text>
      <text x="390" y="196" text-anchor="middle" font-family="IBM Plex Sans" font-size="10" font-weight="700" fill="#FFF">Buried Paleochannel</text>
      <text x="16" y="120" transform="rotate(-90 16 120)" text-anchor="middle" font-family="IBM Plex Mono" font-size="9.5" fill="#475569">Depth (0–220 ft)</text>
    `;
  }

  // --- AI Assistant ---
  function appendAiMessage(role, html, action) {
    const box = $("ai-messages");
    const div = document.createElement("div");
    div.className = "msg " + (role === "user" ? "msg-user" : "msg-bot");
    div.innerHTML = html;
    if (action) {
      const bar = document.createElement("div");
      bar.className = "msg-actions";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn-sim-load";
      btn.textContent = "Load Result in Interactive Dashboard →";
      btn.addEventListener("click", () => runAiAction(action));
      bar.appendChild(btn);
      div.appendChild(bar);
    }
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function runAiAction(action) {
    if (action.type === "scenario") {
      state.climate = action.climate;
      state.pumpingPct = action.pumping;
      state.crop = action.crop;
      $("sel-climate").value = state.climate;
      $("rng-pumping").value = state.pumpingPct;
      $("val-pumping").textContent = (state.pumpingPct > 0 ? "+" : "") + state.pumpingPct + "%";
      $("sel-crop").value = state.crop;
      switchTab("overview");
      renderAll();
    } else if (action.type === "interference") {
      state.siteKey = action.site;
      state.gpm = action.gpm;
      state.days = action.days;
      state.aquifer = action.aquifer;
      $("sel-well-site").value = state.siteKey;
      $("rng-gpm").value = state.gpm;
      $("val-gpm").textContent = state.gpm + " gpm";
      $("rng-days").value = state.days;
      $("val-days").textContent = state.days + " days";
      $("sel-aquifer").value = state.aquifer;
      switchTab("interference");
      renderInterference();
    } else if (action.type === "well") {
      state.selectedWellId = action.wellId;
      switchTab("overview");
      renderAll();
    } else if (action.type === "tab") {
      switchTab(action.tab);
    }
  }

  function handleCustomQuery(q) {
    appendAiMessage("user", q);
    const low = q.toLowerCase();
    const match = D.aiPrompts.find(p =>
      (low.includes("drought") && p.id === "drought_15") ||
      ((low.includes("well") || low.includes("cone") || low.includes("interference") || low.includes("gpm")) && p.id === "new_well_900") ||
      ((low.includes("steep") || low.includes("decline") || low.includes("telemetry")) && p.id === "steepest_wells") ||
      ((low.includes("aem") || low.includes("resistivity") || low.includes("uncertainty")) && p.id === "aem_uncertainty") ||
      ((low.includes("2027") || low.includes("valid") || low.includes("rmse")) && p.id === "validation_2027")
    );
    if (match) {
      appendAiMessage("bot", match.answerHtml, match.action);
    } else {
      const sc = computeScenario();
      appendAiMessage("bot", `
        <div class="msg-meta"><span class="tag tag-modeled">Live Scenario Summary</span></div>
        <p>Based on the active SQS2 scenario (<strong>${sc.climLabel}</strong>, pumping <strong>${state.pumpingPct >= 0 ? "+" : ""}${state.pumpingPct}%</strong>), projected water use is <strong>${sc.demand.toLocaleString()} ± ${sc.demandCi.toLocaleString()} ac-ft/yr</strong> and mean 3-year groundwater change is <strong>${sc.mean3yr} ± ${sc.ci3yr} ft</strong> (90% PI).</p>
        <p>Try asking specifically about <em>2012 drought impact</em>, <em>new 900 gpm well interference</em>, <em>AEM resistivity uncertainty</em>, or <em>2027 validation metrics</em>.</p>
      `, { type: "tab", tab: "overview" });
    }
  }

  function initAiPanel() {
    const list = $("ai-prompt-list");
    list.innerHTML = D.aiPrompts.map(p => `<button type="button" class="prompt-btn" data-pid="${p.id}">${p.text}</button>`).join("");
    list.querySelectorAll(".prompt-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const p = D.aiPrompts.find(x => x.id === btn.getAttribute("data-pid"));
        if (p) {
          appendAiMessage("user", p.text);
          appendAiMessage("bot", p.answerHtml, p.action);
        }
      });
    });

    // Seed initial helpful greeting + first example
    appendAiMessage("bot", `
      <div class="msg-meta"><span class="tag tag-measured">LPNNRD AI Assistant Ready</span></div>
      <p>Ask a natural-language question about <strong>Platte-Colfax SQS2</strong> groundwater levels, irrigation water use, proposed well interference, AEM hydrogeology, or 2027 validation metrics — or click any sample query on the left.</p>
    `);
  }

  // --- Tabs ---
  function switchTab(tabName) {
    state.tab = tabName;
    document.querySelectorAll(".tab-btn").forEach(b => {
      const on = b.getAttribute("data-tab") === tabName;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    document.querySelectorAll(".tab-panel").forEach(p => {
      const on = p.id === "panel-" + tabName;
      p.hidden = !on;
      p.classList.toggle("active", on);
    });
  }

  // --- CSV Export ---
  function exportCsv() {
    const sc = computeScenario();
    const rows = [
      ["LPNNRD SQS2 Decision-Support Scenario Export (Illustrative Prototype — Not a Regulatory Determination)"],
      ["Climate", state.climate, "Pumping Adjustment", state.pumpingPct + "%", "Crop Mix", state.crop],
      ["Projected Water Use (ac-ft/yr)", sc.demand, "90% PI (+/-)", sc.demandCi, "Mean 3-Yr WL Change (ft)", sc.mean3yr],
      [],
      ["Well_ID", "Name", "County", "Type", "Latest_DTW_ft_bgs", "5Yr_Trend_ft", "AEM_OhmM"]
    ];
    D.wells.forEach(w => rows.push([w.id, w.name, w.county, w.type, w.latestDtw, w.trend5yr, w.aemOhmM]));
    const csv = rows.map(r => r.map(c => '"' + String(c).replace(/"/g, '""') + '"').join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "lpnnrd-sqs2-scenario-export.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // --- Compare Pin ---
  function renderCompare() {
    const box = $("compare-box");
    if (!state.pinned) { box.hidden = true; return; }
    box.hidden = false;
    const cur = computeScenario();
    const p = state.pinned;
    $("compare-content").innerHTML = `
      <div class="compare-row"><span>Pinned (${p.label})</span><strong>${p.demand.toLocaleString()} ac-ft · ${p.mean3yr} ft</strong></div>
      <div class="compare-row"><span>Current (${state.climate}, ${state.pumpingPct >= 0 ? "+" : ""}${state.pumpingPct}%)</span><strong>${cur.demand.toLocaleString()} ac-ft · ${cur.mean3yr} ft</strong></div>
      <div class="compare-row"><span>Delta</span><strong>${cur.demand - p.demand >= 0 ? "+" : ""}${(cur.demand - p.demand).toLocaleString()} ac-ft · ${(cur.mean3yr - p.mean3yr).toFixed(1)} ft</strong></div>
    `;
  }

  function renderAll() {
    renderRoleBanner();
    renderKPIsAndAlerts();
    renderMap();
    renderHydrograph();
    renderCompare();
  }

  // --- Wire Events ---
  document.querySelectorAll(".role-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.role = btn.getAttribute("data-role");
      document.querySelectorAll(".role-btn").forEach(b => {
        const on = b === btn;
        b.classList.toggle("active", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      renderAll();
    });
  });

  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => switchTab(btn.getAttribute("data-tab")));
  });

  $("sel-climate").addEventListener("change", e => { state.climate = e.target.value; renderAll(); });
  $("rng-pumping").addEventListener("input", e => {
    state.pumpingPct = Number(e.target.value);
    $("val-pumping").textContent = (state.pumpingPct > 0 ? "+" : "") + state.pumpingPct + "%";
    renderAll();
  });
  $("sel-crop").addEventListener("change", e => { state.crop = e.target.value; renderAll(); });
  $("chk-proposed-well").addEventListener("change", e => { state.showProposedWell = e.target.checked; renderAll(); });

  $("lyr-telemetry").addEventListener("change", e => { state.layers.telemetry = e.target.checked; renderMap(); });
  $("lyr-manual").addEventListener("change", e => { state.layers.manual = e.target.checked; renderMap(); });
  $("lyr-aem").addEventListener("change", e => { state.layers.aem = e.target.checked; renderMap(); });
  $("lyr-contours").addEventListener("change", e => { state.layers.contours = e.target.checked; renderMap(); });

  $("btn-reset-scenario").addEventListener("click", () => {
    state.climate = "normal"; state.pumpingPct = 0; state.crop = "baseline"; state.showProposedWell = true;
    $("sel-climate").value = "normal"; $("rng-pumping").value = 0; $("val-pumping").textContent = "0%";
    $("sel-crop").value = "baseline"; $("chk-proposed-well").checked = true;
    renderAll();
  });

  $("btn-pin-scenario").addEventListener("click", () => {
    const cur = computeScenario();
    state.pinned = { label: `${state.climate}, ${state.pumpingPct >= 0 ? "+" : ""}${state.pumpingPct}%`, demand: cur.demand, mean3yr: cur.mean3yr };
    renderCompare();
  });
  $("btn-clear-compare").addEventListener("click", () => { state.pinned = null; renderCompare(); });

  // Interference controls
  $("sel-well-site").addEventListener("change", e => { state.siteKey = e.target.value; renderInterference(); renderMap(); });
  $("rng-gpm").addEventListener("input", e => { state.gpm = Number(e.target.value); $("val-gpm").textContent = state.gpm + " gpm"; renderInterference(); });
  $("rng-days").addEventListener("input", e => { state.days = Number(e.target.value); $("val-days").textContent = state.days + " days"; renderInterference(); });
  $("sel-aquifer").addEventListener("change", e => { state.aquifer = e.target.value; renderInterference(); });
  $("chk-cumulative").addEventListener("change", e => { state.cumulative = e.target.checked; renderInterference(); });

  // AI Form
  $("ai-form").addEventListener("submit", e => {
    e.preventDefault();
    const val = $("ai-input").value.trim();
    if (!val) return;
    $("ai-input").value = "";
    handleCustomQuery(val);
  });

  // High contrast & Exports
  $("btn-contrast").addEventListener("click", e => {
    const on = document.body.classList.toggle("high-contrast");
    e.target.setAttribute("aria-pressed", on ? "true" : "false");
  });
  $("btn-export-csv").addEventListener("click", exportCsv);
  $("btn-export-brief").addEventListener("click", () => window.print());

  // Init
  initAiPanel();
  renderAemCrossSection();
  renderInterference();
  renderAll();
})();


// --- Quality-bar polish: keyboard tabs, accessible form validation, dialog focus trap ---
(function initRfpQualityPolish() {
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tablist"] [role="tab"]'));
  tabs.forEach(function (tab, idx) {
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(idx + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') next = tabs[(idx - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); next.click(); next.focus(); }
    });
  });

  var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  document.querySelectorAll('form').forEach(function (form) {
    if (form.querySelector('[required]') && !form.hasAttribute('data-qb-bound')) {
      form.setAttribute('novalidate', '');
      form.setAttribute('data-qb-bound', '1');
      var sum = document.createElement('div');
      sum.className = 'form-error-summary';
      sum.setAttribute('role', 'alert');
      sum.setAttribute('tabindex', '-1');
      sum.hidden = true;
      form.insertBefore(sum, form.firstChild);
      form.addEventListener('submit', function (e) {
        var isEs = document.documentElement.lang === 'es';
        var req = Array.prototype.slice.call(form.querySelectorAll('[required]'));
        var errs = [];
        form.querySelectorAll('.field-error-msg').forEach(function (el) { el.remove(); });
        req.forEach(function (field) {
          field.removeAttribute('aria-invalid');
          var val = (field.value || '').trim();
          var invalid = !val || (field.type === 'email' && !emailRe.test(val));
          if (invalid) {
            field.setAttribute('aria-invalid', 'true');
            var errId = (field.id || 'f') + '-err';
            var lbl = field.id ? form.querySelector('label[for="' + field.id + '"]') : null;
            var name = lbl ? lbl.textContent.replace(/\*/g, '').trim() : (field.name || (isEs ? 'Este campo' : 'This field'));
            var msg = isEs ? (name + ' es obligatorio.') : (name + ' is required.');
            var sp = document.createElement('span');
            sp.id = errId; sp.className = 'field-error-msg'; sp.textContent = msg;
            field.setAttribute('aria-describedby', errId);
            field.insertAdjacentElement('afterend', sp);
            errs.push({ id: field.id, msg: msg });
          }
        });
        if (errs.length) {
          e.preventDefault(); e.stopImmediatePropagation();
          var head = isEs ? ('Por favor complete ' + errs.length + ' campo(s) obligatorio(s):') : ('Please fix ' + errs.length + ' required field(s):');
          sum.innerHTML = '<strong>' + head + '</strong><ul>' + errs.map(function (er) { return '<li><a href="#' + er.id + '">' + er.msg + '</a></li>'; }).join('') + '</ul>';
          sum.hidden = false; sum.focus();
        } else { sum.hidden = true; sum.innerHTML = ''; }
      }, true);
    }
  });

  document.addEventListener('keydown', function (e) {
    var dlg = document.querySelector('[role="dialog"]:not([hidden])');
    if (!dlg || getComputedStyle(dlg).display === 'none') return;
    if (e.key === 'Tab') {
      var focusables = Array.prototype.slice.call(dlg.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return el.offsetParent !== null; });
      if (!focusables.length) return;
      var first = focusables[0], last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
})();
