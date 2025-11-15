import { createTooltip, displayMessage } from "../core/utils.js";
import { storeVizState } from "../core/vizRegistry.js";

export function renderStudentView(payload, options = {}) {
  const data = Array.isArray(payload) ? { students: payload } : payload || {};
  const students = data.students || [];
  const titles = data.titles || [];
  const filters = data.filters || {};

  const container = d3.select(options.selector || "#student-view");
  container.selectAll("*").remove();

  if (!students.length && !titles.length) {
    displayMessage(container, "暂无学生数据");
    if (!options.skipStore) storeVizState("student-view", renderStudentView, data);
    return;
  }

  const summary = container.append("div").attr("class", "student-summary");
  summary.html(
    `班级：${filters.classId && filters.classId !== "all" ? filters.classId : "全部"} · 专业：${
      filters.major && filters.major !== "all" ? filters.major : "全部"
    } · 学生数：${students.length}`
  );

  if (!titles.length) {
    const messageBox = container.append("div").attr("class", "student-empty");
    messageBox.text("暂无题目提交统计可显示");
    if (!options.skipStore) storeVizState("student-view", renderStudentView, data);
    return;
  }

  const grouped = d3
    .rollups(
      titles,
      (items) => ({
        items: items
          .slice()
          .sort((a, b) => b.submit_count - a.submit_count)
          .slice(0, 6),
        total_submissions: d3.sum(items, (d) => d.submit_count || 0),
      }),
      (d) => d.knowledge || "未知"
    )
    .map(([knowledge, stats]) => ({
      knowledge,
      ...stats,
    }))
    .sort((a, b) => b.total_submissions - a.total_submissions)
    .slice(0, 12);

  if (!grouped.length) {
    displayMessage(container, "暂无题目提交统计可显示");
    if (!options.skipStore) storeVizState("student-view", renderStudentView, data);
    return;
  }

  const maxSubmit = d3.max(grouped, (group) => d3.max(group.items, (d) => d.submit_count)) || 1;
  const submitScale = d3.scaleLinear().domain([0, maxSubmit]).nice();
  const scoreScale = d3.scaleLinear().domain([0, 1]);

  const grid = container.append("div").attr("class", "student-metrics-grid");
  const submitColumn = grid.append("div").attr("class", "metrics-column submit");
  const scoreColumn = grid.append("div").attr("class", "metrics-column score");

  submitColumn.append("h4").attr("class", "metrics-title").text("题目提交次数 SubmitNum");
  scoreColumn.append("h4").attr("class", "metrics-title").text("题目平均得分 Score Rate");

  const submitWidth = Math.max((submitColumn.node()?.clientWidth || 320) - 160, 140);
  const scoreWidth = Math.max((scoreColumn.node()?.clientWidth || 320) - 160, 140);
  submitScale.range([0, submitWidth]);
  scoreScale.range([0, scoreWidth]);

  const tooltip = createTooltip(container);
  tooltip.style("opacity", 0);

  const renderMetric = (column, scale, valueAccessor, formatter, fillAccessor) => {
    const groups = column
      .selectAll(".metric-group")
      .data(grouped)
      .enter()
      .append("div")
      .attr("class", "metric-group");

    groups
      .append("div")
      .attr("class", "metric-group-title")
      .text((d) => d.knowledge);

    const rows = groups
      .append("div")
      .attr("class", "metric-rows")
      .selectAll(".metric-row")
      .data((d) => d.items)
      .enter()
      .append("div")
      .attr("class", "metric-row")
      .on("mousemove", (event, d) => {
        tooltip
          .style("opacity", 1)
          .html(
            `<strong>${d.title_id}</strong><br/>知识点：${d.knowledge}<br/>提交次数：${d.submit_count}<br/>平均得分率：${(
              d.avg_score_rate * 100
            ).toFixed(1)}%`
          )
          .style("left", `${event.offsetX + 18}px`)
          .style("top", `${event.offsetY - 24}px`);
      })
      .on("mouseleave", () => tooltip.style("opacity", 0));

    rows.append("span").attr("class", "metric-label").text((d) => d.title_id);

    const bar = rows.append("div").attr("class", "metric-bar");

    bar
      .append("div")
      .attr("class", "metric-bar-fill")
      .style("width", (d) => `${Math.max(scale(valueAccessor(d)), 1)}px`)
      .style("background", fillAccessor);

    rows.append("span").attr("class", "metric-value").text((d) => formatter(valueAccessor(d)));
  };

  renderMetric(
    submitColumn,
    submitScale,
    (d) => d.submit_count || 0,
    (value) => `${value}`,
    () => "rgba(59,130,246,0.75)"
  );

  renderMetric(
    scoreColumn,
    scoreScale,
    (d) => d.avg_score_rate || 0,
    (value) => `${(value * 100).toFixed(1)}%`,
    (d) => `rgba(34,197,94,${0.35 + (d.avg_score_rate || 0) * 0.6})`
  );

  if (!options.skipStore) {
    storeVizState("student-view", renderStudentView, { students, titles, filters });
  }
}

