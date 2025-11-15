import { createTooltip, displayMessage } from "../core/utils.js";
import { storeVizState } from "../core/vizRegistry.js";

export function renderQuestionView(payload, options = {}) {
  const titles = Array.isArray(payload) ? payload : payload?.titles || [];
  const knowledgeSummary = Array.isArray(payload)
    ? options.knowledgeSummary || []
    : payload?.knowledgeSummary || options.knowledgeSummary || [];

  const container = d3.select(options.selector || "#question-view");
  container.selectAll("*").remove();

  if (!titles.length) {
    displayMessage(container, "暂无题目数据");
    if (!options.skipStore) storeVizState("question-view", renderQuestionView, payload);
    return;
  }

  const sorted = [...titles].sort((a, b) => b.submit_count - a.submit_count).slice(0, 8);

  const summaryWrapper = container.append("div").attr("class", "question-summary");
  const topKnowledge = knowledgeSummary.slice(0, 5);
  if (topKnowledge.length) {
    const summaryList = summaryWrapper.append("div").attr("class", "question-summary-list");
    summaryList
      .append("h4")
      .attr("class", "summary-title")
      .text("高频知识点 (Top 5)");

    const list = summaryList.append("ul");
    list
      .selectAll("li")
      .data(topKnowledge)
      .enter()
      .append("li")
      .attr("class", "summary-item")
      .text((d) => `${d.knowledge} · 提交 ${d.total_submit ?? d.count ?? 0}`);
  }

  const chartContainer = container.append("div").attr("class", "question-chart");

  const width = chartContainer.node().clientWidth || container.node().clientWidth || 600;
  const height = 320;
  const margin = { top: 40, right: 60, bottom: 60, left: 70 };

  const svg = chartContainer.append("svg").attr("width", width).attr("height", height);

  const x = d3
    .scaleBand()
    .domain(sorted.map((d) => d.title_id))
    .range([margin.left, width - margin.right])
    .padding(0.25);

  const yLeft = d3
    .scaleLinear()
    .domain([0, d3.max(sorted, (d) => d.submit_count) || 1])
    .nice()
    .range([height - margin.bottom, margin.top]);

  const yRight = d3.scaleLinear().domain([0, 1]).range([height - margin.bottom, margin.top]);

  const tooltip = createTooltip(container);
  tooltip.style("opacity", 0);

  svg
    .append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).tickFormat((d) => d.slice(0, 8) + (d.length > 8 ? "…" : "")))
    .selectAll("text")
    .attr("transform", "rotate(-30)")
    .attr("text-anchor", "end")
    .attr("font-size", "0.7rem");

  svg
    .append("g")
    .attr("class", "y-left-axis")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(yLeft).ticks(5))
    .selectAll("text")
    .attr("font-size", "0.7rem");

  svg
    .append("g")
    .attr("class", "y-right-axis")
    .attr("transform", `translate(${width - margin.right},0)`)
    .call(d3.axisRight(yRight).ticks(5).tickFormat(d3.format(".0%")))
    .selectAll("text")
    .attr("font-size", "0.7rem");

  svg
    .append("text")
    .attr("x", margin.left)
    .attr("y", margin.top - 16)
    .attr("fill", "#94a3b8")
    .attr("font-size", "0.75rem")
    .text("提交次数");

  svg
    .append("text")
    .attr("x", width - margin.right)
    .attr("y", margin.top - 16)
    .attr("fill", "#94a3b8")
    .attr("font-size", "0.75rem")
    .attr("text-anchor", "end")
    .text("平均得分率");

  svg
    .selectAll(".submit-bar")
    .data(sorted)
    .enter()
    .append("rect")
    .attr("class", "submit-bar")
    .attr("x", (d) => x(d.title_id) + x.bandwidth() * 0.1)
    .attr("y", (d) => yLeft(d.submit_count))
    .attr("width", x.bandwidth() * 0.8)
    .attr("height", (d) => yLeft(0) - yLeft(d.submit_count))
    .attr("fill", "rgba(59,130,246,0.7)")
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .html(
          `<strong>${d.title_id}</strong><br/>知识点：${d.knowledge}<br/>提交次数：${d.submit_count}<br/>平均得分率：${(
            d.avg_score_rate * 100
          ).toFixed(1)}%`
        )
        .style("left", `${event.offsetX + 16}px`)
        .style("top", `${event.offsetY - 24}px`);
    })
    .on("mouseleave", () => tooltip.style("opacity", 0));

  const line = d3
    .line()
    .x((d) => x(d.title_id) + x.bandwidth() / 2)
    .y((d) => yRight(d.avg_score_rate))
    .curve(d3.curveMonotoneX);

  svg
    .append("path")
    .datum(sorted)
    .attr("class", "score-line")
    .attr("fill", "none")
    .attr("stroke", "#f97316")
    .attr("stroke-width", 2)
    .attr("d", line);

  svg
    .selectAll(".score-point")
    .data(sorted)
    .enter()
    .append("circle")
    .attr("class", "score-point")
    .attr("cx", (d) => x(d.title_id) + x.bandwidth() / 2)
    .attr("cy", (d) => yRight(d.avg_score_rate))
    .attr("r", 4)
    .attr("fill", "#facc15")
    .attr("stroke", "#f97316")
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .html(
          `<strong>${d.title_id}</strong><br/>平均得分率：${(d.avg_score_rate * 100).toFixed(
            1
          )}%<br/>提交次数：${d.submit_count}`
        )
        .style("left", `${event.offsetX + 16}px`)
        .style("top", `${event.offsetY - 24}px`);
    })
    .on("mouseleave", () => tooltip.style("opacity", 0));

  if (!options.skipStore) {
    storeVizState(
      "question-view",
      (data, renderOptions) => renderQuestionView(data, renderOptions),
      { titles, knowledgeSummary }
    );
  }
}

