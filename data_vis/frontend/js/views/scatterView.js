import { clusterPalette } from "../core/constants.js";
import { createTooltip, displayMessage } from "../core/utils.js";
import { storeVizState } from "../core/vizRegistry.js";

export function renderScatterView(students, options = {}) {
  const container = d3.select(options.selector || "#scatter-view");
  container.selectAll("*").remove();

  const legendEl = document.getElementById("scatter-summary");
  if (!students.length) {
    if (legendEl) legendEl.textContent = "未找到符合筛选条件的学生。";
    if (!options.skipStore) storeVizState("scatter-view", renderScatterView, students);
    displayMessage(container, "暂无数据可显示");
    return;
  }

  const width = container.node().clientWidth || 360;
  const height = container.node().clientHeight || 320;
  const margin = { top: 20, right: 20, bottom: 36, left: 48 };

  const svg = container.append("svg").attr("width", width).attr("height", height);

  const x = d3
    .scaleLinear()
    .domain(d3.extent(students, (d) => d.memory))
    .nice()
    .range([margin.left, width - margin.right]);

  const y = d3
    .scaleLinear()
    .domain(d3.extent(students, (d) => d.score))
    .nice()
    .range([height - margin.bottom, margin.top]);

  const tooltip = createTooltip(container);

  svg
    .append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x).ticks(5))
    .selectAll("text")
    .attr("font-size", "0.75rem");

  svg
    .append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y).ticks(5))
    .selectAll("text")
    .attr("font-size", "0.75rem");

  svg
    .append("text")
    .attr("x", width / 2)
    .attr("y", height - 6)
    .attr("text-anchor", "middle")
    .attr("font-size", "0.75rem")
    .text("Memory Bonus");

  svg
    .append("text")
    .attr("x", -(height / 2))
    .attr("y", 18)
    .attr("transform", "rotate(-90)")
    .attr("text-anchor", "middle")
    .attr("font-size", "0.75rem")
    .text("Score");

  svg
    .selectAll("circle")
    .data(students)
    .enter()
    .append("circle")
    .attr("cx", (d) => x(d.memory))
    .attr("cy", (d) => y(d.score))
    .attr("r", 5)
    .attr("fill", (d) => d.clusterColor)
    .attr("fill-opacity", 0.75)
    .attr("stroke", "rgba(27,31,58,0.25)")
    .on("mousemove", (event, d) => {
      tooltip
        .style("opacity", 1)
        .html(
          `<strong>${d.student_id}</strong><br/>Cluster: ${d.clusterLabel}<br/>Score: ${(d.score * 100).toFixed(
            1
          )}%<br/>Memory Bonus: ${(d.memory * 100).toFixed(1)}%`
        )
        .style("left", `${event.offsetX + 16}px`)
        .style("top", `${event.offsetY - 24}px`);
    })
    .on("mouseleave", () => tooltip.style("opacity", 0));

  if (legendEl) {
    const clusterSummary = d3.rollups(
      students,
      (items) => items.length,
      (d) => d.clusterLabel
    );
    legendEl.innerHTML = clusterSummary
      .map(
        ([label, count]) =>
          `<span class="legend-dot" style="background:${clusterPalette[
            (Number(label.replace("Cluster ", "")) - 1) % clusterPalette.length
          ]}"></span>${label}: ${count}`
      )
      .join("　");
  }

  if (!options.skipStore) storeVizState("scatter-view", renderScatterView, students);
}

