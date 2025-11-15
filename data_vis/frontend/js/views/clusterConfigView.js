import { storeVizState } from "../core/vizRegistry.js";

const metrics = [
  { key: "score", label: "Score" },
  { key: "time_control", label: "Time Control" },
  { key: "memory", label: "Memory" },
  { key: "explore", label: "Explore" },
  { key: "enthusiasm", label: "Enthusiasm" },
  { key: "rank", label: "Rank Bonus" },
];

export function renderClusterConfig(filtered, allStudents, options = {}) {
  const container = d3.select(options.selector || "#cluster-config");
  container.selectAll("*").remove();

  metrics.forEach((metric) => {
    const card = container.append("div").attr("class", "config-row");
    card.append("div").attr("class", "config-title").text(metric.label);

    const width = container.node().clientWidth || 600;
    const height = 70;
    const margin = { top: 12, right: 12, bottom: 16, left: 12 };

    const svg = card.append("svg").attr("width", "100%").attr("height", height);

    const allValues = allStudents.map((d) => d[metric.key]);
    const filteredValues = filtered.map((d) => d[metric.key]);

    const x = d3.scaleLinear().domain([0, Math.max(...allValues, 1)]).range([margin.left, width - margin.right]);

    const histogram = d3.histogram().domain(x.domain()).thresholds(20);

    const binsAll = histogram(allValues);
    const binsFiltered = histogram(filteredValues);

    const y = d3.scaleLinear().domain([0, d3.max(binsAll, (d) => d.length) || 1]).range([height - margin.bottom, margin.top]);

    const area = d3
      .area()
      .x((d) => x((d.x0 + d.x1) / 2))
      .y0(height - margin.bottom)
      .y1((d) => y(d.length))
      .curve(d3.curveCatmullRom.alpha(0.5));

    svg
      .append("path")
      .datum(binsAll)
      .attr("fill", "rgba(148, 163, 184, 0.4)")
      .attr("stroke", "rgba(148, 163, 184, 0.6)")
      .attr("d", area);

    svg
      .append("path")
      .datum(binsFiltered)
      .attr("fill", "rgba(59, 130, 246, 0.35)")
      .attr("stroke", "rgba(59, 130, 246, 0.55)")
      .attr("d", area);

    svg
      .append("g")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).ticks(4).tickFormat(d3.format(".0%")))
      .attr("font-size", "0.65rem");
  });

  if (!options.skipStore) {
    storeVizState("cluster-config", (data) => renderClusterConfig(filtered, data), allStudents);
  }
}

