const $ = (id) => document.getElementById(id);

function number(id) {
  return Number($(id).value);
}

function calculate() {
  const height = number("height");
  const preferredRiser = number("riser");
  const tread = number("tread");
  const width = number("width");
  const landing = number("landing");
  const headroom = number("headroom");
  const waist = number("waist");
  const span = number("span");
  const fck = number("fck");
  const fy = number("fy");
  const cover = number("cover");
  const barDia = number("bar");
  const live = number("live");
  const finishes = number("finishes");

  if ([height, preferredRiser, tread, width, landing, headroom, waist, span, fck, fy, cover, barDia, live, finishes].some((v) => !Number.isFinite(v) || v < 0)) {
    throw new Error("Enter valid positive input values.");
  }
  if (height <= 0 || preferredRiser <= 0 || tread <= 0 || width <= 0 || landing <= 0 || headroom <= 0 || waist <= 0 || span <= 0) {
    throw new Error("Geometry values must be greater than zero.");
  }

  const risers = Math.max(1, Math.round(height / preferredRiser));
  const riser = height / risers;
  const treads = risers - 1;
  const going = treads * tread;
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
    metric("Risers", d.risers) +
    metric("Treads", d.treads) +
    metric("Riser / tread", `${d.riser.toFixed(1)} / ${d.tread.toFixed(1)} mm`) +
    metric("Total going", `${d.going.toFixed(0)} mm`) +
    metric("Pitch", `${d.pitch.toFixed(1)}°`) +
    metric("2R + T", `${d.blondel.toFixed(1)} mm`) +
    metric("Factored load", `${d.factoredLoad.toFixed(2)} kN/m²`) +
    metric("Design moment", `${d.moment.toFixed(2)} kN·m/m`) +
    metric("Effective depth", `${d.effectiveDepth.toFixed(1)} mm`) +
    metric("Main steel", d.requiredSteel === Infinity ? "Section inadequate" : `${d.barDia} mm @ ${d.spacing} mm c/c`) +
    metric("Ast required", d.requiredSteel === Infinity ? "—" : `${d.requiredSteel.toFixed(0)} mm²/m`) +
    metric("Distribution steel", `≥ ${d.distributionSteel.toFixed(0)} mm²/m`);

  $("checks").innerHTML = Object.entries(d.checks).map(([name, result]) =>
    `<div class="check"><span class="badge ${result.pass ? "pass" : "fail"}">${result.pass ? "PASS" : "CHECK"}</span><div><strong>${name}</strong><br><span class="dim">${result.detail}</span></div></div>`
  ).join("");
}

function escapeXml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function renderPlan(d) {
  const scale = 780 / Math.max(d.going + 2 * d.landing, d.width);
  const w = d.width * scale;
  const h = d.going * scale;
  const x = 70;
  const y = 35;
  const landW = d.landing * scale;
  $("plan").innerHTML = `
    <svg id="planSvg" viewBox="0 0 920 430" role="img" aria-label="Staircase plan drawing">
      <rect class="part" x="${x}" y="${y}" width="${w}" height="${h}"/>
      ${Array.from({ length: d.treads }, (_, i) => {
        const yy = y + i * h / d.treads;
        return `<line class="gridline" x1="${x}" y1="${yy}" x2="${x + w}" y2="${yy}"/>`;
      }).join("")}
      <rect class="part" x="${x}" y="${y + h}" width="${w}" height="${Math.min(landW, 180)}"/>
      <line class="axis" x1="${x + w / 2}" y1="${y - 15}" x2="${x + w / 2}" y2="${y + h + Math.min(landW, 180) + 15}"/>
      <text class="dim" x="${x}" y="${y + h + 195}">UP</text>
      <text class="dim" x="${x + w / 2 - 60}" y="${y + h + 215}">PLAN - NOT TO SCALE</text>
      <text class="dim" x="${x + w / 2 - 60}" y="405">W = ${d.width} mm</text>
      <text class="dim" x="${x + w + 15}" y="${y + h / 2}">${d.going.toFixed(0)} mm going</text>
      <text class="dim" x="${x}" y="25">${d.risers} RISERS × ${d.riser.toFixed(1)} mm</text>
    </svg>`;
}

function renderElevation(d) {
  const maxX = d.going;
  const scale = 760 / Math.max(maxX, d.height);
  const baseX = 80;
  const baseY = 350;
  const stepW = d.tread * scale;
  const stepH = d.riser * scale;
  let path = `M ${baseX} ${baseY}`;
  for (let i = 0; i < d.treads; i++) {
    path += ` h ${stepW} v ${-stepH}`;
  }
  path += ` L ${baseX + d.going * scale} ${baseY} Z`;

  $("elevation").innerHTML = `
    <svg id="elevationSvg" viewBox="0 0 920 430" role="img" aria-label="Staircase elevation drawing">
      <g>
        <path class="step" d="${path}"/>
        <line class="axis" x1="${baseX - 20}" y1="${baseY}" x2="${baseX + d.going * scale + 50}" y2="${baseY}"/>
        <line class="axis" x1="${baseX}" y1="${baseY - d.height * scale - 20}" x2="${baseX}" y2="${baseY + 20}"/>
        ${Array.from({ length: d.treads }, (_, i) => {
          const x = baseX + i * stepW;
          const y = baseY - i * stepH - stepH;
          return `<circle cx="${x}" cy="${y}" r="2" fill="#172033"/>`;
        }).join("")}
        <text class="dim" x="${baseX + d.going * scale / 2 - 50}" y="${baseY + 28}">${d.going.toFixed(0)} mm GOING</text>
        <text class="dim" transform="translate(25 ${baseY - d.height * scale / 2 + 45}) rotate(-90)" x="0" y="0">${d.height.toFixed(0)} mm FLOOR HEIGHT</text>
        <text class="dim" x="${baseX + d.going * scale + 15}" y="${baseY - d.height * scale / 2}">${d.waist} mm WAIST SLAB</text>
        <text class="dim" x="${baseX}" y="25">ELEVATION - NOT TO SCALE</text>
        <text class="dim" x="${baseX}" y="42">R = ${d.riser.toFixed(1)} mm | T = ${d.tread.toFixed(1)} mm | ${d.pitch.toFixed(1)}°</text>
      </g>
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
  }
}

$("calculator").addEventListener("submit", (event) => {
  event.prevent = true;
  event.preventDefault();
  update();
});

$("downloadSvg").addEventListener("click", () => {
  const svgs = ["planSvg", "elevationSvg"]
    .map((id) => $(id)?.outerHTML)
    .filter(Boolean);
  if (!svgs.length) return;
  const blob = new Blob([`<svg xmlns="http://www.w3.org/2000/svg"><g transform="translate(0,0)">${svgs.join("")}</g></svg>`], { type: "image/svg+xml" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "staircase-plan-elevation.svg";
  link.click();
  URL.revokeObjectURL(link.href);
});

update();
