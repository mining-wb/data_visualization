export function createTooltip(container) {
  let selection = container.select ? container : d3.select(container);
  let tooltip = selection.select(".viz-tooltip");
  if (tooltip.empty()) {
    tooltip = selection
      .append("div")
      .attr("class", "viz-tooltip")
      .style("opacity", 0);
  }
  return tooltip;
}

export function displayMessage(container, text, variant = "info") {
  const selection = container.select ? container : d3.select(container);
  selection.selectAll("*").remove();
  selection
    .append("div")
    .attr("class", `empty-state ${variant}`)
    .text(text);
}

export async function fetchJSON(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`请求失败: ${res.status}`);
  }
  return res.json();
}

export function cloneData(data) {
  try {
    if (typeof structuredClone === "function") {
      return structuredClone(data);
    }
  } catch (error) {
    // ignore and fallback
  }
  return JSON.parse(JSON.stringify(data));
}

