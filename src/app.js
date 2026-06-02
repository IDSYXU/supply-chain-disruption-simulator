const suppliers = [
  { id: "S1", name: "Shenzhen Components", role: "Electronics supplier", region: "China", tier: 2, capacity: 88, cost: 0.92, leadTime: 18, risk: 68, inventory: 14, x: 130, y: 120 },
  { id: "S2", name: "Kaohsiung Semiconductors", role: "Chip supplier", region: "Taiwan", tier: 2, capacity: 76, cost: 1.15, leadTime: 24, risk: 74, inventory: 10, x: 130, y: 250 },
  { id: "S3", name: "Busan Precision", role: "Machined parts", region: "South Korea", tier: 2, capacity: 83, cost: 1.02, leadTime: 20, risk: 52, inventory: 16, x: 130, y: 380 },
  { id: "M1", name: "Hai Phong Assembly", role: "Final assembly", region: "Vietnam", tier: 1, capacity: 91, cost: 0.86, leadTime: 12, risk: 56, inventory: 9, x: 380, y: 165 },
  { id: "M2", name: "Penang Assembly", role: "Final assembly", region: "Malaysia", tier: 1, capacity: 84, cost: 0.94, leadTime: 14, risk: 49, inventory: 11, x: 380, y: 335 },
  { id: "P1", name: "Singapore Port Hub", role: "Port and consolidation", region: "Singapore", tier: 0, capacity: 93, cost: 1.08, leadTime: 8, risk: 46, inventory: 6, x: 610, y: 250 },
  { id: "D1", name: "Rotterdam DC", role: "EU distribution", region: "Netherlands", tier: 0, capacity: 87, cost: 1.2, leadTime: 11, risk: 39, inventory: 18, x: 800, y: 165 },
  { id: "D2", name: "Dallas DC", role: "US distribution", region: "United States", tier: 0, capacity: 89, cost: 1.18, leadTime: 10, risk: 42, inventory: 17, x: 800, y: 335 }
];

const dependencies = [
  { source: "S1", target: "M1", share: 0.42, transit: 5 },
  { source: "S2", target: "M1", share: 0.36, transit: 7 },
  { source: "S2", target: "M2", share: 0.30, transit: 6 },
  { source: "S3", target: "M2", share: 0.44, transit: 5 },
  { source: "M1", target: "P1", share: 0.56, transit: 4 },
  { source: "M2", target: "P1", share: 0.44, transit: 4 },
  { source: "P1", target: "D1", share: 0.47, transit: 22 },
  { source: "P1", target: "D2", share: 0.53, transit: 19 }
];

const scenarios = [
  {
    id: "port-closure",
    name: "Port closure",
    description: "A capacity shock at the Singapore consolidation hub delays outbound shipments to both regional distribution centers.",
    targetLabel: "Singapore Port Hub",
    propagation: "Downstream delay and capacity loss",
    matcher: (node) => node.id === "P1",
    baseDelay: 16,
    directCost: 0.2
  },
  {
    id: "chip-shortage",
    name: "Semiconductor shortage",
    description: "Chip supply tightens in Taiwan, reducing assembly throughput and increasing component spot-market cost.",
    targetLabel: "Taiwan chip supplier",
    propagation: "Upstream shortage flows into assembly plants",
    matcher: (node) => node.id === "S2",
    baseDelay: 21,
    directCost: 0.34
  },
  {
    id: "fx-shock",
    name: "FX and freight shock",
    description: "A regional currency and freight shock raises landed cost across Southeast Asian production nodes.",
    targetLabel: "Vietnam, Malaysia, Singapore",
    propagation: "Cost pressure with moderate delay",
    matcher: (node) => ["Vietnam", "Malaysia", "Singapore"].includes(node.region),
    baseDelay: 8,
    directCost: 0.42
  },
  {
    id: "factory-outage",
    name: "Assembly outage",
    description: "A temporary production outage at Hai Phong Assembly shifts demand into Penang and exposes single-site concentration.",
    targetLabel: "Hai Phong Assembly",
    propagation: "Capacity loss plus substitute load",
    matcher: (node) => node.id === "M1",
    baseDelay: 18,
    directCost: 0.27
  }
];

const state = {
  scenarioId: "port-closure",
  severity: 70,
  duration: 45,
  inventory: 8,
  sourcing: 25,
  expedite: 15
};

const els = {
  scenarioSelect: document.querySelector("#scenarioSelect"),
  severityInput: document.querySelector("#severityInput"),
  durationInput: document.querySelector("#durationInput"),
  inventoryInput: document.querySelector("#inventoryInput"),
  sourcingInput: document.querySelector("#sourcingInput"),
  expediteInput: document.querySelector("#expediteInput"),
  severityValue: document.querySelector("#severityValue"),
  durationValue: document.querySelector("#durationValue"),
  inventoryValue: document.querySelector("#inventoryValue"),
  sourcingValue: document.querySelector("#sourcingValue"),
  expediteValue: document.querySelector("#expediteValue"),
  resetButton: document.querySelector("#resetButton"),
  scenarioTitle: document.querySelector("#scenarioTitle"),
  scenarioDescription: document.querySelector("#scenarioDescription"),
  scenarioTarget: document.querySelector("#scenarioTarget"),
  scenarioPropagation: document.querySelector("#scenarioPropagation"),
  serviceLevel: document.querySelector("#serviceLevel"),
  costIncrease: document.querySelector("#costIncrease"),
  deliveryDelay: document.querySelector("#deliveryDelay"),
  recoveryTime: document.querySelector("#recoveryTime"),
  networkSvg: document.querySelector("#networkSvg"),
  costSvg: document.querySelector("#costSvg"),
  timelineSvg: document.querySelector("#timelineSvg"),
  nodeTable: document.querySelector("#nodeTable"),
  costCaption: document.querySelector("#costCaption")
};

function clamp(value, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function pct(value) {
  return `${Math.round(value * 100)}%`;
}

function impactColor(value) {
  if (value >= 0.62) return "#bf3232";
  if (value >= 0.34) return "#b86b00";
  return "#257a45";
}

function getScenario() {
  return scenarios.find((scenario) => scenario.id === state.scenarioId) || scenarios[0];
}

function simulate() {
  const scenario = getScenario();
  const severity = state.severity / 100;
  const inventoryBuffer = state.inventory / 30;
  const sourcingCoverage = state.sourcing / 100;
  const expediteCoverage = state.expedite / 100;

  const nodeState = new Map();

  suppliers.forEach((node) => {
    const direct = scenario.matcher(node) ? severity * (0.74 + node.risk / 260) : 0;
    const riskDrag = node.risk / 1000;
    const inventoryShield = clamp((node.inventory + state.inventory) / 52, 0.08, 0.72);
    const substituteShield = sourcingCoverage * (node.tier <= 1 ? 0.42 : 0.22);
    const directImpact = clamp(direct * (1 - inventoryShield * 0.38 - substituteShield) + riskDrag, 0, 0.96);

    nodeState.set(node.id, {
      ...node,
      directImpact,
      impact: directImpact,
      capacityLoss: directImpact * (1 - substituteShield * 0.55),
      addedDelay: directImpact * scenario.baseDelay * (1 - expediteCoverage * 0.52),
      costIncrease: directImpact * scenario.directCost * (1 + node.cost / 3)
    });
  });

  for (let pass = 0; pass < 4; pass += 1) {
    dependencies.forEach((edge) => {
      const source = nodeState.get(edge.source);
      const target = nodeState.get(edge.target);
      const targetInventory = clamp((target.inventory + state.inventory) / 48, 0.06, 0.8);
      const propagated = source.impact * edge.share * (1 - targetInventory) * (1 - sourcingCoverage * 0.45);
      target.impact = clamp(Math.max(target.impact, target.directImpact + propagated), 0, 0.98);
      target.capacityLoss = clamp(Math.max(target.capacityLoss, target.impact * (1 - sourcingCoverage * 0.28)), 0, 0.96);
      target.addedDelay = Math.max(target.addedDelay, source.addedDelay * edge.share + target.impact * edge.transit * 0.42);
      target.costIncrease = Math.max(target.costIncrease, target.impact * scenario.directCost * (1 + target.cost / 2.6));
    });
  }

  const nodes = [...nodeState.values()];
  const terminalNodes = nodes.filter((node) => node.id.startsWith("D"));
  const avgTerminalLoss = terminalNodes.reduce((sum, node) => sum + node.capacityLoss, 0) / terminalNodes.length;
  const weightedCost = nodes.reduce((sum, node) => sum + node.costIncrease * (1 + (3 - node.tier) * 0.1), 0) / nodes.length;
  const avgDelay = terminalNodes.reduce((sum, node) => sum + node.addedDelay, 0) / terminalNodes.length;
  const service = clamp(1 - avgTerminalLoss * 0.82, 0.42, 0.99);
  const recoveryDays = Math.round(state.duration * (0.65 + avgTerminalLoss) * (1 - expediteCoverage * 0.3));

  const costDrivers = [
    { label: "Expedite", value: weightedCost * 0.34 + avgDelay / 1200 },
    { label: "Spot buy", value: weightedCost * 0.28 + severity * 0.025 },
    { label: "Inventory", value: Math.max(0.01, weightedCost * 0.17 - inventoryBuffer * 0.04) },
    { label: "Freight", value: weightedCost * 0.21 + scenario.directCost * 0.04 }
  ];

  const timeline = Array.from({ length: 10 }, (_, week) => {
    const elapsed = week * 7;
    const recovery = clamp(elapsed / Math.max(recoveryDays, 1), 0, 1);
    const curve = 1 - (1 - service) * Math.pow(1 - recovery, 1.75);
    return { week, service: clamp(curve, service, 0.98) };
  });

  return {
    scenario,
    nodes,
    metrics: {
      service,
      weightedCost,
      avgDelay,
      recoveryDays
    },
    costDrivers,
    timeline
  };
}

function line(x1, y1, x2, y2, attrs = "") {
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attrs}></line>`;
}

function text(x, y, content, attrs = "") {
  return `<text x="${x}" y="${y}" ${attrs}>${content}</text>`;
}

function renderNetwork(nodes) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const edgeMarkup = dependencies.map((edge) => {
    const source = byId.get(edge.source);
    const target = byId.get(edge.target);
    const intensity = clamp((source.impact + target.impact) / 2, 0, 1);
    return line(source.x, source.y, target.x, target.y, `stroke="${impactColor(intensity)}" stroke-width="${2 + intensity * 5}" stroke-opacity="0.42"`);
  }).join("");

  const nodeMarkup = nodes.map((node) => {
    const radius = 22 + node.impact * 18;
    const labelY = node.y + radius + 18;
    return `
      <g>
        <circle cx="${node.x}" cy="${node.y}" r="${radius}" fill="${impactColor(node.impact)}" opacity="0.92"></circle>
        <circle cx="${node.x}" cy="${node.y}" r="${radius + 7}" fill="none" stroke="${impactColor(node.impact)}" stroke-opacity="0.18" stroke-width="6"></circle>
        ${text(node.x, node.y + 5, pct(node.impact), `text-anchor="middle" fill="#fff" font-size="14" font-weight="800"`)}
        ${text(node.x, labelY, node.name, `text-anchor="middle" class="node-label"`)}
        ${text(node.x, labelY + 16, node.region, `text-anchor="middle" class="node-meta"`)}
      </g>
    `;
  }).join("");

  els.networkSvg.innerHTML = `
    <rect x="0" y="0" width="900" height="520" fill="#f9fbfc"></rect>
    ${line(60, 70, 860, 70, `stroke="#d7dee8" stroke-dasharray="4 6"`)}
    ${text(65, 52, "Tier 2 suppliers", `class="axis-label"`)}
    ${text(338, 52, "Assembly", `class="axis-label"`)}
    ${text(570, 52, "Port hub", `class="axis-label"`)}
    ${text(760, 52, "Distribution", `class="axis-label"`)}
    ${edgeMarkup}
    ${nodeMarkup}
  `;
}

function renderCostDrivers(costDrivers) {
  const max = Math.max(...costDrivers.map((driver) => driver.value), 0.01);
  const bars = costDrivers.map((driver, index) => {
    const x = 145;
    const y = 54 + index * 64;
    const width = 300 * (driver.value / max);
    const fill = ["#246b9f", "#b86b00", "#157a6e", "#bf3232"][index];
    return `
      ${text(28, y + 22, driver.label, `class="axis-label"`)}
      <rect x="${x}" y="${y}" width="300" height="28" rx="5" fill="#edf2f5"></rect>
      <rect x="${x}" y="${y}" width="${width}" height="28" rx="5" fill="${fill}"></rect>
      ${text(x + width + 10, y + 20, pct(driver.value), `class="chart-value"`)}
    `;
  }).join("");

  els.costSvg.innerHTML = `
    <rect x="0" y="0" width="520" height="330" fill="#fff"></rect>
    ${bars}
    ${line(145, 292, 445, 292, `stroke="#d7dee8"`)}
    ${text(145, 315, "lower", `class="axis-label"`)}
    ${text(402, 315, "higher", `class="axis-label"`)}
  `;
}

function renderTimeline(timeline) {
  const points = timeline.map((point, index) => {
    const x = 52 + index * 45;
    const y = 268 - point.service * 205;
    return { x, y, ...point };
  });
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const circles = points.map((point) => `<circle cx="${point.x}" cy="${point.y}" r="4.5" fill="#157a6e"></circle>`).join("");

  els.timelineSvg.innerHTML = `
    <rect x="0" y="0" width="520" height="330" fill="#fff"></rect>
    ${line(52, 268, 470, 268, `stroke="#d7dee8"`)}
    ${line(52, 62, 52, 268, `stroke="#d7dee8"`)}
    ${line(52, 82, 470, 82, `stroke="#d7dee8" stroke-dasharray="4 6"`)}
    ${text(12, 86, "95%", `class="axis-label"`)}
    ${text(16, 272, "0%", `class="axis-label"`)}
    <path d="${path}" fill="none" stroke="#157a6e" stroke-width="4"></path>
    ${circles}
    ${points.map((point, index) => index % 2 === 0 ? text(point.x, 294, `W${point.week}`, `text-anchor="middle" class="axis-label"`) : "").join("")}
  `;
}

function renderTable(nodes) {
  const rows = [...nodes]
    .sort((a, b) => b.impact - a.impact)
    .slice(0, 6)
    .map((node) => `
      <tr>
        <td>${node.name}</td>
        <td>${node.region}</td>
        <td>${node.role}</td>
        <td><span class="impact-pill" style="background:${impactColor(node.impact)}">${pct(node.impact)}</span></td>
        <td>${node.addedDelay.toFixed(1)}d</td>
      </tr>
    `)
    .join("");
  els.nodeTable.innerHTML = rows;
}

function render() {
  const result = simulate();
  const { scenario, metrics } = result;

  els.severityValue.textContent = `${state.severity}%`;
  els.durationValue.textContent = `${state.duration}d`;
  els.inventoryValue.textContent = `${state.inventory} days`;
  els.sourcingValue.textContent = `${state.sourcing}%`;
  els.expediteValue.textContent = `${state.expedite}%`;

  els.scenarioTitle.textContent = scenario.name;
  els.scenarioDescription.textContent = scenario.description;
  els.scenarioTarget.textContent = scenario.targetLabel;
  els.scenarioPropagation.textContent = scenario.propagation;

  els.serviceLevel.textContent = pct(metrics.service);
  els.costIncrease.textContent = pct(metrics.weightedCost);
  els.deliveryDelay.textContent = `${metrics.avgDelay.toFixed(1)}d`;
  els.recoveryTime.textContent = `${metrics.recoveryDays}d`;
  els.costCaption.textContent = `Total: ${pct(metrics.weightedCost)}`;

  renderNetwork(result.nodes);
  renderCostDrivers(result.costDrivers);
  renderTimeline(result.timeline);
  renderTable(result.nodes);
}

function bindInput(input, key, parser = Number) {
  input.addEventListener("input", () => {
    state[key] = parser(input.value);
    render();
  });
}

function init() {
  els.scenarioSelect.innerHTML = scenarios.map((scenario) => `<option value="${scenario.id}">${scenario.name}</option>`).join("");
  els.scenarioSelect.value = state.scenarioId;
  els.scenarioSelect.addEventListener("change", () => {
    state.scenarioId = els.scenarioSelect.value;
    render();
  });

  bindInput(els.severityInput, "severity");
  bindInput(els.durationInput, "duration");
  bindInput(els.inventoryInput, "inventory");
  bindInput(els.sourcingInput, "sourcing");
  bindInput(els.expediteInput, "expedite");

  els.resetButton.addEventListener("click", () => {
    Object.assign(state, { scenarioId: "port-closure", severity: 70, duration: 45, inventory: 8, sourcing: 25, expedite: 15 });
    els.scenarioSelect.value = state.scenarioId;
    els.severityInput.value = state.severity;
    els.durationInput.value = state.duration;
    els.inventoryInput.value = state.inventory;
    els.sourcingInput.value = state.sourcing;
    els.expediteInput.value = state.expedite;
    render();
  });

  render();
}

init();
