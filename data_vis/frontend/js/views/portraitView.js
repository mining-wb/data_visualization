import { clusterPalette } from "../core/constants.js";
import { displayMessage } from "../core/utils.js";
import { storeVizState } from "../core/vizRegistry.js";

const metrics = [
  { key: "score", label: "Score" },
  { key: "time_control", label: "Time Control" },
  { key: "memory", label: "Memory" },
  { key: "explore", label: "Explore" },
  { key: "enthusiasm", label: "Enthusiasm" },
  { key: "rank", label: "Rank Bonus" },
];

export function renderPortraitView(students, options = {}) {
  const container = d3.select(options.selector || "#portrait-view");
  container.selectAll("*").remove();

  if (!students.length) {
    displayMessage(container, "暂无数据可显示");
    if (!options.skipStore) storeVizState("portrait-view", renderPortraitView, students);
    return;
  }

  const clusterGroups = d3.group(students, (d) => d.clusterLabel);

  const cards = container
    .selectAll(".portrait-item")
    .data(Array.from(clusterGroups, ([label, items]) => ({ label, items })))
    .enter()
    .append("div")
    .attr("class", "portrait-item");

  cards
    .append("div")
    .attr("class", "portrait-title")
    .html((d) => `<strong>${d.label}</strong><br/><span class="portrait-count">${d.items.length} learners</span>`);

  cards.each(function (cluster, index) {
    const averages = metrics.map((metric) => ({
      axis: metric.label,
      value: d3.mean(cluster.items, (d) => d[metric.key]) || 0,
    }));
    drawRadarChart(
      d3.select(this),
      averages,
      {
        size: 180,
        color: clusterPalette[index % clusterPalette.length],
      }
    );
  });

  if (!options.skipStore) storeVizState("portrait-view", renderPortraitView, students);
}

function drawRadarChart(container, data, options = {}) {
  const size = options.size || 180;
  const radius = size / 2 - 24;
  const svg = container.append("svg").attr("width", size).attr("height", size);

  const g = svg.append("g").attr("transform", `translate(${size / 2},${size / 2})`);

  const angleSlice = (Math.PI * 2) / data.length;
  const rScale = d3.scaleLinear().domain([0, 1]).range([0, radius]);

  const levels = 4;
  for (let level = 1; level <= levels; level += 1) {
    const radiusLevel = (radius / levels) * level;
    g.append("circle").attr("r", radiusLevel).attr("fill", "none").attr("stroke", "rgba(27,31,58,0.12)");
  }

  const axis = g.selectAll(".radar-axis").data(data).enter().append("g").attr("class", "radar-axis");

  axis
    .append("line")
    .attr("x1", 0)
    .attr("y1", 0)
    .attr("x2", (_, i) => rScale(1) * Math.cos(angleSlice * i - Math.PI / 2))
    .attr("y2", (_, i) => rScale(1) * Math.sin(angleSlice * i - Math.PI / 2))
    .attr("stroke", "rgba(27,31,58,0.16)");

  axis
    .append("text")
    .attr("x", (_, i) => rScale(1.15) * Math.cos(angleSlice * i - Math.PI / 2))
    .attr("y", (_, i) => rScale(1.15) * Math.sin(angleSlice * i - Math.PI / 2))
    .attr("dy", "0.35em")
    .attr("text-anchor", "middle")
    .attr("font-size", "0.7rem")
    .attr("fill", "#475569")
    .text((d) => d.axis);

  const radarLine = d3
    .lineRadial()
    .radius((d) => rScale(d.value))
    .angle((_, i) => i * angleSlice)
    .curve(d3.curveLinearClosed);

  g.append("path")
    .datum(data)
    .attr("d", radarLine)
    .attr("fill", d3.color(options.color || "#2563eb").copy({ opacity: 0.25 }))
    .attr("stroke", options.color || "#2563eb")
    .attr("stroke-width", 2);
}

