const $ = (id) => document.getElementById(id);

function number(id) {
  return Number($(id).value);
}

function calculate() {
  const height = number("height");
  const preferredRiser = number("riser");
  let tread = number("tread");
  const width = number("width");
  const landing = number("landing");
  const headroom = number("headroom");
  const stairType = $("stairType").value;
  const well = number("well");
  const innerRadius = number("radius");
  const sweepDegrees = number("sweep");
  const waist = number("waist");
  const span = number("span");
  const fck = number("fck");
  const fy = number("fy");
  const cover = number("cover");
  const barDia = number("bar");
  const live = number("live");
  const finishes = number("finishes");

  if ([height, preferredRiser, tread, width, landing, headroom, waist, span, fck, fy, cover, barDia, live, finishes, well, innerRadius, sweepDegrees].some((v) => !Number.isFinite(v) || v < 0)) {
    throw new Error("Enter valid positive input values.");
  }
  if (height <= 0 || preferredRiser <= 0 || tread <= 0 || width <= 0 || landing <= 0 || headroom <= 0 || waist <= 0 || span <= 0) {
    throw new Error("Geometry values must be greater than zero.");
  }

  const risers = Math.max(1, Math.round(height / preferredRiser));
  if (risers > 100) throw new Error("Calculated risers exceed 100; check floor height and preferred riser.");
  const riser = height / risers;
  const treads = risers - 1;
  let going = treads * tread;
  let flight1Treads = treads;
  let flight2Treads = 0;
  let footprintWidth = width;
  let footprintLength = going;
  let walklineRadius = 0;
  if (stairType === "doglegged" || stairType === "openwell") {
    if (stairType === "openwell" && well <= 0) {
      throw new Error("Open-well stairs require a positive clear well width.");
    }
    flight1Treads = Math.ceil(treads / 2);
    flight2Treads = treads - flight1Treads;
    const flightRun = flight1Treads * tread;
    footprintLength = flightRun + landing;
    footprintWidth = width * 2 + (stairType === "openwell" ? well : 0);
    going = flightRun;
  } else if (stairType === "circular") {
    if (innerRadius <= 0 || sweepDegrees <= 0 || sweepDegrees > 360) {
      throw new Error("Circular stairs require a positive inner radius and a sweep up to 360°.");
    }
    walklineRadius = innerRadius + width / 2;
    tread = walklineRadius * sweepDegrees * Math.PI / 180 / Math.max(1, treads);
    going = walklineRadius * sweepDegrees * Math.PI / 180;
    footprintWidth = 2 * (innerRadius + width);
    footprintLength = footprintWidth;
  }
  const pitch = Math.atan(riser / tread) * 180 / Math.PI;
  const blondel = 2 * riser + tread;

  const slopingLength = Math.sqrt(tread * tread + riser * riser);
  const waistSelf = waist / 1000 * (slopingLength / tread) * 25;
  const stepSelf = 0.5 * riser / 1000 * 25;
  const serviceLoad = waistSelf + stepSelf + finishes + live;
  const factoredLoad = 1.5 * serviceLoad;
  const spanM = span / 1000;
  const moment = factoredLoad * spanM * spanM / 8;

  const effectiveDepth = waist - cover - barDia / 2;
  if (effectiveDepth <= 0) throw new Error("Cover and bar diameter leave no effective depth.");
  const mu = moment * 1e6;
  const root = 1 - 4.598 * mu / (fck * 1000 * effectiveDepth * effectiveDepth);
  const requiredSteel = root >= 0
    ? 0.5 * fck / fy * (1 - Math.sqrt(root)) * 1000 * effectiveDepth
    : Infinity;
  const barArea = Math.PI * barDia * barDia / 4;
  const spacing = requiredSteel === Infinity
    ? 0
    : Math.max(1, Math.min(300, Math.floor(barArea * 1000 / requiredSteel)));
  const distributionSteel = 0.0012 * 1000 * waist;

  return {
    height, risers, treads, riser, tread, going, pitch, blondel,
    width, landing, headroom, waist, span, live, finishes,
    stairType, well, innerRadius, sweepDegrees, walklineRadius,
    flight1Treads, flight2Treads, footprintWidth, footprintLength,
    serviceLoad, factoredLoad, moment, effectiveDepth,
    requiredSteel, barDia, spacing, distributionSteel,
    checks: {
      "Blondel (2R + T)": { pass: blondel >= 600 && blondel <= 650, detail: "600-650 mm" },
      "Riser height": { pass: riser >= 150 && riser <= 180, detail: "150-180 mm" },
      "Tread depth": { pass: tread >= 250 && tread <= 300, detail: "250-300 mm" },
      "Pitch angle": { pass: pitch <= 42, detail: "≤ 42 degrees" },
      "Clear headroom": { pass: headroom >= 2100, detail: "≥ 2100 mm" },
      "Flexural section": { pass: requiredSteel !== Infinity, detail: "IS 456 singly reinforced check" }
    }
  };
}

function metric(label, value) {
  return `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`;
}

function renderSummary(d) {
  $("summary").innerHTML =
    metric("Layout", {
      straight: "Straight flight",
      doglegged: "Dog-legged",
      openwell: "Open-well",
      circular: "Circular"
    }[d.stairType]) +
    metric("Risers", d.risers) +
    metric("Treads", d.treads) +
    metric("Riser / tread", `${d.riser.toFixed(1)} / ${d.tread.toFixed(1)} mm`) +
    metric("Total going", `${d.going.toFixed(0)} mm`) +
    metric("Approx. footprint", `${d.footprintWidth.toFixed(0)} × ${d.footprintLength.toFixed(0)} mm`) +
    metric("Pitch", `${d.pitch.toFixed(1)}°`) +
    metric("2R + T", `${d.blondel.toFixed(1)} mm`) +
    metric("Factored load", `${d.factoredLoad.toFixed(2)} kN/m²`) +
    metric("Design moment", `${d.moment.toFixed(2)} kN·m/m`) +
    metric("Effective depth", `${d.effectiveDepth.toFixed(1)} mm`) +
    metric("Main steel", d.requiredSteel === Infinity ? "Section inadequate" : `${d.barDia} mm @ ${d.spacing} mm c/c`) +
    metric("Ast required", d.requiredSteel === Infinity ? "—" : `${d.requiredSteel.toFixed(0)} mm²/m`) +
    metric("Distribution steel", `≥ ${d.distributionSteel.toFixed(0)} mm²/m`);

  const checks = { ...d.checks };
  if (d.stairType === "circular") {
    checks["Walkline tread"] = {
      pass: d.tread >= 250 && d.tread <= 300,
      detail: `${d.tread.toFixed(0)} mm at radius ${d.walklineRadius.toFixed(0)} mm`
    };
  }
  $("checks").innerHTML = `<div class="notice">RCC values use a generic simply supported 1 m strip; this does not model this layout's support system or load path.</div>` +
    Object.entries(checks).map(([name, result]) =>
    `<div class="check"><span class="badge ${result.pass ? "pass" : "fail"}">${result.pass ? "PASS" : "CHECK"}</span><div><strong>${name}</strong><br><span class="dim">${result.detail}</span></div></div>`
  ).join("");
}

function escapeXml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function renderPlan(d) {
  if (d.stairType === "circular") {
    renderCircularPlan(d);
    return;
  }
  if (d.stairType === "doglegged" || d.stairType === "openwell") {
    renderReturnPlan(d);
    return;
  }

  const scale = 300 / Math.max(d.going, d.width);
  const w = d.width * scale;
  const h = d.going * scale;
  const x = 130;
  const y = 40;
  $("plan").innerHTML = `
    <svg id="planSvg" viewBox="0 0 920 430" role="img" aria-label="Straight staircase plan drawing">
      <rect class="part" x="${x}" y="${y}" width="${w}" height="${h}"/>
      ${Array.from({ length: d.treads }, (_, i) => {
        const yy = y + i * h / Math.max(1, d.treads);
        return `<line class="gridline" x1="${x}" y1="${yy}" x2="${x + w}" y2="${yy}"/>`;
      }).join("")}
      <line class="axis" x1="${x + w / 2}" y1="${y + h - 15}" x2="${x + w / 2}" y2="${y + 15}"/>
      <text class="dim" x="${x + w + 18}" y="${y + h / 2}">${d.going.toFixed(0)} mm GOING</text>
      <text class="dim" x="${x}" y="25">${d.risers} RISERS × ${d.riser.toFixed(1)} mm</text>
      <text class="dim" x="${x + w / 2 - 12}" y="${y + h / 2}">UP</text>
      <text class="dim" x="360" y="405">STRAIGHT FLIGHT PLAN - NOT TO SCALE</text>
    </svg>`;
}

function renderReturnPlan(d) {
  const scale = Math.min(650 / Math.max(d.footprintWidth, 1), 300 / Math.max(d.footprintLength, 1));
  const run = d.flight1Treads * d.tread * scale;
  const flightW = d.width * scale;
  const gap = (d.stairType === "openwell" ? d.well : 0) * scale;
  const landingDepth = Math.max(35, d.landing * scale);
  const x = 110;
  const y = 40;
  const totalW = flightW * 2 + gap;
  const flightY = y + landingDepth;
  const stepLines = (fx, count) => Array.from({ length: count }, (_, i) => {
    const yy = flightY + (i + 1) * run / Math.max(1, count);
    return `<line class="gridline" x1="${fx}" y1="${yy}" x2="${fx + flightW}" y2="${yy}"/>`;
  }).join("");
  const leftX = x;
  const rightX = x + flightW + gap;
  const wellMarkup = gap > 0
    ? `<rect x="${x + flightW}" y="${flightY}" width="${gap}" height="${run}" fill="#fff" stroke="#718096" stroke-dasharray="6 4"/><text class="dim" x="${x + flightW + gap / 2 - 22}" y="${flightY + run / 2}">WELL</text>`
    : "";
  $("plan").innerHTML = `
    <svg id="planSvg" viewBox="0 0 920 430" role="img" aria-label="${d.stairType} staircase plan drawing">
      <rect class="part" x="${x}" y="${y}" width="${totalW}" height="${landingDepth}"/>
      <text class="dim" x="${x + totalW / 2 - 40}" y="${y + landingDepth / 2}">LANDING</text>
      <rect class="part" x="${leftX}" y="${flightY}" width="${flightW}" height="${run}"/>
      <rect class="part" x="${rightX}" y="${flightY}" width="${flightW}" height="${run}"/>
      ${stepLines(leftX, d.flight1Treads)}
      ${stepLines(rightX, d.flight2Treads)}
      ${wellMarkup}
      <line class="axis" x1="${leftX + flightW / 2}" y1="${flightY + run - 12}" x2="${leftX + flightW / 2}" y2="${flightY + 10}"/>
      <line class="axis" x1="${rightX + flightW / 2}" y1="${flightY + 12}" x2="${rightX + flightW / 2}" y2="${flightY + run - 10}"/>
      <text class="dim" x="${leftX + flightW / 2 - 10}" y="${flightY + run / 2}">UP</text>
      <text class="dim" x="${rightX + flightW / 2 - 10}" y="${flightY + run / 2}">UP</text>
      <text class="dim" x="${x}" y="25">${d.stairType === "openwell" ? "OPEN-WELL" : "DOG-LEGGED"} PLAN - NOT TO SCALE</text>
      <text class="dim" x="${x}" y="${flightY + run + 25}">Flight width ${d.width} mm | Landing ${d.landing} mm${gap > 0 ? ` | Well ${d.well} mm` : ""}</text>
    </svg>`;
}

function polar(cx, cy, radius, angleDegrees) {
  const angle = angleDegrees * Math.PI / 180;
  return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
}

function renderCircularPlan(d) {
  const cx = 460;
  const cy = 210;
  const outer = 150;
  const scale = outer / (d.innerRadius + d.width);
  const inner = d.innerRadius * scale;
  const sweep = d.sweepDegrees;
  const start = -90;
  let shape;
  if (sweep === 360) {
    shape = `<circle class="part" cx="${cx}" cy="${cy}" r="${outer}"/><circle cx="${cx}" cy="${cy}" r="${inner}" fill="white" stroke="#172033" stroke-width="1.5"/>`;
  } else {
    const p1 = polar(cx, cy, outer, start);
    const p2 = polar(cx, cy, outer, start + sweep);
    const p3 = polar(cx, cy, inner, start + sweep);
    const p4 = polar(cx, cy, inner, start);
    const largeArc = sweep > 180 ? 1 : 0;
    shape = `<path class="part" d="M ${p1[0]} ${p1[1]} A ${outer} ${outer} 0 ${largeArc} 1 ${p2[0]} ${p2[1]} L ${p3[0]} ${p3[1]} A ${inner} ${inner} 0 ${largeArc} 0 ${p4[0]} ${p4[1]} Z"/>`;
  }
  const stepLines = Array.from({ length: d.treads + 1 }, (_, i) => {
    const angle = start + sweep * i / Math.max(1, d.treads);
    const p1 = polar(cx, cy, inner, angle);
    const p2 = polar(cx, cy, outer, angle);
    return `<line class="gridline" x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}"/>`;
  }).join("");
  $("plan").innerHTML = `
    <svg id="planSvg" viewBox="0 0 920 430" role="img" aria-label="Circular staircase plan drawing">
      ${shape}
      ${stepLines}
      <circle cx="${cx}" cy="${cy}" r="3" fill="#172033"/>
      <text class="dim" x="${cx - 78}" y="${cy + 5}">INNER VOID</text>
      <text class="dim" x="335" y="25">CIRCULAR PLAN - NOT TO SCALE</text>
      <text class="dim" x="330" y="395">Inner radius ${d.innerRadius} mm | Width ${d.width} mm | Sweep ${sweep}°</text>
      <text class="dim" x="330" y="414">Walkline radius ${d.walklineRadius.toFixed(0)} mm | Tread at walkline ${d.tread.toFixed(0)} mm</text>
    </svg>`;
}

function renderElevation(d) {
  const baseX = 85;
  const baseY = 345;
  const isReturn = d.stairType === "doglegged" || d.stairType === "openwell";
  const flight1Risers = isReturn ? Math.ceil(d.risers / 2) : d.risers;
  const flight2Risers = isReturn ? d.risers - flight1Risers : 0;
  const flight1Treads = Math.max(0, flight1Risers - 1);
  const flight2Treads = Math.max(0, flight2Risers - 1);
  const flight1Run = flight1Treads * d.tread;
  const flight2Run = flight2Treads * d.tread;
  const landingRun = isReturn ? d.landing : 0;
  const horizontalExtent = isReturn
    ? Math.max(flight1Run, flight2Run) + landingRun
    : d.going;
  const scale = Math.min(700 / Math.max(horizontalExtent, 1), 250 / d.height);
  const stepW = d.tread * scale;
  const stepH = d.riser * scale;
  const flight1RunPx = flight1Run * scale;
  const flight2RunPx = flight2Run * scale;
  const landingPx = landingRun * scale;
  const floorY = baseY - d.height * scale;
  let geometry;
  let description;
  let extentX;

  if (isReturn) {
    const intermediateY = baseY - flight1Risers * stepH;
    const firstEndX = baseX + flight1RunPx;
    const secondStartX = firstEndX + landingPx;
    const secondEndX = secondStartX - flight2RunPx;
    let firstPath = `M ${baseX} ${baseY} v ${-stepH}`;
    for (let i = 0; i < flight1Treads; i++) firstPath += ` h ${stepW} v ${-stepH}`;
    firstPath += ` L ${firstEndX} ${baseY} Z`;

    let secondPath = `M ${secondStartX} ${intermediateY} v ${-stepH}`;
    for (let i = 0; i < flight2Treads; i++) secondPath += ` h ${-stepW} v ${-stepH}`;
    secondPath += ` L ${secondEndX} ${intermediateY} Z`;

    geometry = `
      <path class="step" d="${firstPath}"/>
      <rect class="part" x="${firstEndX}" y="${intermediateY - 3}" width="${landingPx}" height="6"/>
      <path class="step" d="${secondPath}"/>
      <line class="axis" x1="${baseX - 20}" y1="${baseY}" x2="${firstEndX + 15}" y2="${baseY}"/>
      <line class="axis" x1="${Math.min(secondEndX, baseX) - 15}" y1="${floorY}" x2="${Math.max(secondEndX, baseX) + 20}" y2="${floorY}"/>
      <text class="dim" x="${firstEndX}" y="${intermediateY - 10}">INTERMEDIATE LANDING</text>
      <text class="dim" x="${baseX}" y="${baseY + 25}">LOWER FLOOR</text>
      <text class="dim" x="${Math.max(baseX, secondEndX)}" y="${floorY - 8}">UPPER FLOOR</text>
      <text class="dim" x="${baseX + flight1RunPx / 2 - 35}" y="${baseY - flight1Risers * stepH / 2}">FLIGHT 1</text>
      <text class="dim" x="${secondEndX + flight2RunPx / 2 - 35}" y="${intermediateY - flight2Risers * stepH / 2}">FLIGHT 2</text>`;
    description = `${d.stairType} return-stair side elevation`;
    extentX = Math.max(firstEndX + landingPx, secondStartX, secondEndX);
  } else {
    let path = `M ${baseX} ${baseY} v ${-stepH}`;
    for (let i = 0; i < d.treads; i++) path += ` h ${stepW} v ${-stepH}`;
    const endX = baseX + d.going * scale;
    path += ` L ${endX} ${baseY} Z`;
    geometry = `
      <path class="step" d="${path}"/>
      <line class="axis" x1="${baseX - 15}" y1="${baseY}" x2="${endX + 15}" y2="${baseY}"/>
      <line class="axis" x1="${baseX - 15}" y1="${floorY}" x2="${endX + 15}" y2="${floorY}"/>
      <text class="dim" x="${baseX + (endX - baseX) / 2 - 35}" y="${baseY + 24}">${d.going.toFixed(0)} mm GOING</text>`;
    description = d.stairType === "circular"
      ? "Circular stair developed elevation along walking line"
      : "Straight staircase side elevation";
    extentX = endX;
  }

  const title = d.stairType === "circular"
    ? "CIRCULAR - DEVELOPED ELEVATION AT WALKING LINE"
    : `${d.stairType.toUpperCase()} ELEVATION - SCHEMATIC / NOT TO SCALE`;
  $("elevation").innerHTML = `
    <svg id="elevationSvg" viewBox="0 0 920 430" role="img" aria-label="${description}">
      ${geometry}
      <line class="axis" x1="${baseX - 15}" y1="${floorY}" x2="${Math.min(900, extentX + 20)}" y2="${floorY}"/>
      <text class="dim" x="${baseX}" y="25">${title}</text>
      <text class="dim" x="${baseX}" y="43">Floor height ${d.height} mm | R ${d.riser.toFixed(1)} mm | T ${d.tread.toFixed(1)} mm | ${d.pitch.toFixed(1)}°</text>
      ${d.stairType === "circular" ? `<text class="dim" x="${baseX}" y="405">Inner radius ${d.innerRadius} mm | Sweep ${d.sweepDegrees}° | Not a structural helical section</text>` : ""}
    </svg>`;
}

function update() {
  try {
    const d = calculate();
    renderSummary(d);
    renderPlan(d);
    renderElevation(d);
  } catch (error) {
    $("summary").innerHTML = `<div class="notice">${escapeXml(error.message)}</div>`;
    $("checks").innerHTML = "";
    $("plan").innerHTML = "";
    $("elevation").innerHTML = "";
  }
}

$("stairType").addEventListener("change", () => {
  const type = $("stairType").value;
  $("wellField").hidden = type !== "openwell";
  $("radiusField").hidden = type !== "circular";
  $("sweepField").hidden = type !== "circular";
  $("treadField").hidden = type === "circular";
  $("landingField").hidden = type === "circular" || type === "straight";
  update();
});

$("calculator").addEventListener("submit", (event) => {
  event.preventDefault();
  update();
});

$("downloadSvg").addEventListener("click", () => {
  const svgs = ["planSvg", "elevationSvg"]
    .map((id) => $(id)?.outerHTML)
    .filter(Boolean);
  if (!svgs.length) return;
  const drawings = svgs.map((svg, index) =>
    svg.replace("<svg ", `<svg x="0" y="${index * 440}" width="920" height="430" `)
  ).join("");
  const blob = new Blob([
    `<svg xmlns="http://www.w3.org/2000/svg" width="920" height="${svgs.length * 440}" viewBox="0 0 920 ${svgs.length * 440}">${drawings}</svg>`
  ], { type: "image/svg+xml" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "staircase-plan-elevation.svg";
  link.click();
  URL.revokeObjectURL(link.href);
});

update();
const initialType = $("stairType").value;
$("wellField").hidden = initialType !== "openwell";
$("radiusField").hidden = initialType !== "circular";
$("sweepField").hidden = initialType !== "circular";
$("treadField").hidden = initialType === "circular";
$("landingField").hidden = initialType === "circular" || initialType === "straight";
