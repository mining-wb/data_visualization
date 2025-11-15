import { createTooltip } from "../core/utils.js";
import { storeVizState } from "../core/vizRegistry.js";

export function renderWeekHeatmap(payload, options = {}) {
  const data = Array.isArray(payload) ? payload : payload?.data || [];
  const filters = Array.isArray(payload)
    ? options.filters || {}
    : payload?.filters || options.filters || {};

  const container = d3.select(options.selector || "#week-heatmap");
  container.selectAll("*").remove();

  const filterText = `班级：${filters.classId && filters.classId !== "all" ? filters.classId : "全部"} · 专业：${
    filters.major && filters.major !== "all" ? filters.major : "全部"
  }`;

  if (!data.length) {
    container.append("div").attr("class", "heatmap-summary").text(filterText);
    container.append("div").attr("class", "empty-state info").text("暂无周度数据");
    if (!options.skipStore) {
      storeVizState("week-heatmap", renderWeekHeatmap, { data, filters });
    }
    return;
  }

  container.append("div").attr("class", "heatmap-summary").text(`${filterText} · 周提交热力图`);

  const aggregated = d3.rollups(
    data,
    (records) => ({
      avgScore: d3.mean(records, (r) => r.avg_score) || 0,
      submissions: d3.sum(records, (r) => r.submissions || 0),
    }),
    (d) => d.knowledge,
    (d) => d.week
  );

  const knowledgeTotals = aggregated.map(([knowledge, weeks]) => ({
    knowledge,
    total: d3.sum(weeks, ([, stats]) => stats.submissions),
  }));

  const topKnowledge = knowledgeTotals
    .sort((a, b) => b.total - a.total)
    .slice(0, 10)
    .map((d) => d.knowledge);

  const filtered = aggregated.filter(([knowledge]) => topKnowledge.includes(knowledge));

  const weeks = Array.from(new Set(data.map((d) => d.week))).sort((a, b) => new Date(a) - new Date(b));

  const gridData = [];
  filtered.forEach(([knowledge, weekEntries]) => {
    const weekMap = new Map(weekEntries);
    weeks.forEach((week) => {
      const stats = weekMap.get(week) || { avgScore: 0, submissions: 0 };
      gridData.push({
        knowledge,
        week,
        avgScore: stats.avgScore,
        submissions: stats.submissions,
      });
    });
  });

  const width = container.node().clientWidth || 600;
  const height = Math.max(container.node().clientHeight || 360, 320);
  const margin = { top: 48, right: 24, bottom: 48, left: 140 };

  const svg = container.append("svg").attr("width", width).attr("height", height);

  const x = d3.scaleBand().domain(weeks).range([margin.left, width - margin.right]).padding(0.05);

  const y = d3.scaleBand().domain(topKnowledge).range([margin.top, height - margin.bottom]).padding(0.08);

  const extent = d3.extent(gridData, (d) => d.submissions);
  const color = d3
    .scaleSequential(d3.interpolateYlGnBu)
    .domain(extent && extent[0] === extent[1] ? [0, extent[1] || 1] : extent);

  const tooltip = createTooltip(container);
  tooltip.style("opacity", 0);

  svg
    .selectAll("rect")
    .data(gridData)
    .enter()
    .append("rect")
    .attr("x", (d) => x(d.week))
    .attr("y", (d) => y(d.knowledge))
    .attr("width", x.bandwidth())
    .attr("height", y.bandwidth())
    .attr("rx", 6)
    .attr("fill", (d) => color(d.submissions || 0))
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .html(
          `<strong>${d.knowledge}</strong><br/>周起始：${d.week}<br/>提交次数：${d.submissions}<br/>平均得分率：${(
            d.avgScore * 100
          ).toFixed(1)}%`
        )
        .style("left", `${event.offsetX + 18}px`)
        .style("top", `${event.offsetY - 28}px`);
    })
    .on("mouseleave", () => tooltip.style("opacity", 0));

  svg
    .append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).tickFormat((d) => d.slice(5)).tickSize(0))
    .selectAll("text")
    .attr("text-anchor", "end")
    .attr("transform", "rotate(-40)")
    .attr("font-size", "0.7rem");

  svg
    .append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).tickSize(0))
    .selectAll("text")
    .attr("font-size", "0.75rem");

  if (!options.skipStore) {
    storeVizState("week-heatmap", renderWeekHeatmap, { data, filters });
  }
}

