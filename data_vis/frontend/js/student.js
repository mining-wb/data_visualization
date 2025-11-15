const API_BASE = "http://127.0.0.1:5000/api";

document.addEventListener("DOMContentLoaded", () => {
  initStudentSelect();
});

async function initStudentSelect() {
  try {
    const res = await fetch(`${API_BASE}/student/`);
    const students = await res.json();
    const select = document.getElementById("student-select");
    students.forEach((stu) => {
      const option = document.createElement("option");
      option.value = stu.student_id;
      option.textContent = `${stu.student_name || "学生"} (${stu.student_id})`;
      select.appendChild(option);
    });
    if (students.length > 0) {
      select.value = students[0].student_id;
      await loadStudentDetail(students[0].student_id);
    }
    select.addEventListener("change", (evt) => {
      loadStudentDetail(evt.target.value);
    });
  } catch (error) {
    console.error("加载学生列表失败", error);
  }
}

async function loadStudentDetail(studentId) {
  try {
    const res = await fetch(`${API_BASE}/student/${studentId}`);
    if (!res.ok) throw new Error("学生画像接口返回异常");
    const data = await res.json();
    renderScoreBarChart(data);
    renderKnowledgeRadar(data);
    renderAnomalyHeatmap(data);
  } catch (error) {
    console.error("加载学生画像失败", error);
  }
}

function renderScoreBarChart(data) {
  const container = d3.select("#score-bar-chart");
  container.selectAll("*").remove();

  const stats = data.stats?.[0] ?? {};
  const barData = [
    { label: "平均得分", value: Number(stats.avg_score ?? stats.score ?? 0) },
    { label: "提交次数", value: Number(stats.submit_count ?? stats.submission_count ?? 0) },
    { label: "正确率", value: Number(stats.accuracy ?? stats.correct_rate ?? 0) * 100 },
  ];

  const width = 360;
  const height = 220;
  const margin = { top: 20, right: 20, bottom: 40, left: 60 };

  const svg = container
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const x = d3
    .scaleBand()
    .domain(barData.map((d) => d.label))
    .range([margin.left, width - margin.right])
    .padding(0.3);

  const y = d3
    .scaleLinear()
    .domain([0, d3.max(barData, (d) => d.value) || 1])
    .nice()
    .range([height - margin.bottom, margin.top]);

  const tooltip = container
    .append("div")
    .attr("class", "chart-tooltip")
    .style("opacity", 0);

  svg
    .selectAll("rect")
    .data(barData)
    .enter()
    .append("rect")
    .attr("x", (d) => x(d.label))
    .attr("y", (d) => y(d.value))
    .attr("width", x.bandwidth())
    .attr("height", (d) => y(0) - y(d.value))
    .attr("fill", "#3f8efc")
    .on("mouseover", (event, d) => {
      tooltip.style("opacity", 1).html(`${d.label}<br>${d.value.toFixed(1)}`);
      tooltip.style("left", `${event.offsetX}px`).style("top", `${event.offsetY - 28}px`);
    })
    .on("mouseout", () => tooltip.style("opacity", 0));

  svg
    .append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x));

  svg
    .append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));
}

function renderKnowledgeRadar(data) {
  const container = d3.select("#knowledge-radar-chart");
  container.selectAll("*").remove();

  const knowledge = data.extra?.knowledge_points ?? data.student?.[0]?.knowledge_points;
  const entries = Object.entries(knowledge || { 知识点A: 0.7, 知识点B: 0.5, 知识点C: 0.4 });
  const radarData = entries.map(([axis, value]) => ({ axis, value: Number(value) }));

  const size = 280;
  const radius = size / 2;
  const levels = 5;

  const svg = container
    .append("svg")
    .attr("width", size)
    .attr("height", size);

  const g = svg.append("g").attr("transform", `translate(${size / 2},${size / 2})`);

  const angleSlice = (Math.PI * 2) / radarData.length;
  const rScale = d3.scaleLinear().domain([0, 1]).range([0, radius]);

  for (let level = 0; level <= levels; level++) {
    const levelFactor = (radius / levels) * level;
    g.selectAll(`.levels-${level}`)
      .data(radarData)
      .enter()
      .append("line")
      .attr("x1", (d, i) => levelFactor * Math.cos(angleSlice * i - Math.PI / 2))
      .attr("y1", (d, i) => levelFactor * Math.sin(angleSlice * i - Math.PI / 2))
      .attr("x2", (d, i) => levelFactor * Math.cos(angleSlice * (i + 1) - Math.PI / 2))
      .attr("y2", (d, i) => levelFactor * Math.sin(angleSlice * (i + 1) - Math.PI / 2))
      .attr("stroke", "#ccc")
      .attr("stroke-width", 0.5);
  }

  g.selectAll(".axis")
    .data(radarData)
    .enter()
    .append("line")
    .attr("x1", 0)
    .attr("y1", 0)
    .attr("x2", (d, i) => rScale(1) * Math.cos(angleSlice * i - Math.PI / 2))
    .attr("y2", (d, i) => rScale(1) * Math.sin(angleSlice * i - Math.PI / 2))
    .attr("stroke", "#999");

  g.selectAll(".axis-label")
    .data(radarData)
    .enter()
    .append("text")
    .attr("x", (d, i) => rScale(1.1) * Math.cos(angleSlice * i - Math.PI / 2))
    .attr("y", (d, i) => rScale(1.1) * Math.sin(angleSlice * i - Math.PI / 2))
    .attr("dy", "0.35em")
    .attr("text-anchor", "middle")
    .text((d) => d.axis);

  const radarLine = d3
    .lineRadial()
    .radius((d) => rScale(d.value))
    .angle((d, i) => i * angleSlice)
    .curve(d3.curveLinearClosed);

  g.append("path")
    .datum(radarData)
    .attr("d", radarLine)
    .attr("fill", "rgba(63, 142, 252, 0.4)")
    .attr("stroke", "#3f8efc")
    .attr("stroke-width", 2);
}

function renderAnomalyHeatmap(data) {
  const container = d3.select("#anomaly-heatmap");
  container.selectAll("*").remove();

  const anomalies = data.extra?.anomalies || [
    { type: "迟交", week: "Week1", count: 0 },
    { type: "迟交", week: "Week2", count: 2 },
    { type: "漏交", week: "Week1", count: 1 },
    { type: "漏交", week: "Week2", count: 3 },
  ];

  const weeks = Array.from(new Set(anomalies.map((d) => d.week)));
  const types = Array.from(new Set(anomalies.map((d) => d.type)));

  const gridSize = 28;
  const width = weeks.length * gridSize + 120;
  const height = types.length * gridSize + 80;

  const svg = container
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const colorScale = d3
    .scaleSequential(d3.interpolateOrRd)
    .domain([0, d3.max(anomalies, (d) => d.count) || 1]);

  const tooltip = container
    .append("div")
    .attr("class", "chart-tooltip")
    .style("opacity", 0);

  svg
    .selectAll("rect")
    .data(anomalies)
    .enter()
    .append("rect")
    .attr("x", (d) => weeks.indexOf(d.week) * gridSize + 80)
    .attr("y", (d) => types.indexOf(d.type) * gridSize + 20)
    .attr("width", gridSize - 4)
    .attr("height", gridSize - 4)
    .attr("fill", (d) => colorScale(d.count))
    .on("mouseover", (event, d) => {
      tooltip.style("opacity", 1).html(`${d.type} - ${d.week}<br>数量：${d.count}`);
      tooltip.style("left", `${event.offsetX}px`).style("top", `${event.offsetY - 28}px`);
    })
    .on("mouseout", () => tooltip.style("opacity", 0));

  svg
    .selectAll(".week-label")
    .data(weeks)
    .enter()
    .append("text")
    .attr("class", "week-label")
    .attr("x", (d, i) => i * gridSize + 80 + gridSize / 2)
    .attr("y", 12)
    .attr("text-anchor", "middle")
    .text((d) => d);

  svg
    .selectAll(".type-label")
    .data(types)
    .enter()
    .append("text")
    .attr("class", "type-label")
    .attr("x", 60)
    .attr("y", (d, i) => i * gridSize + 20 + gridSize / 2)
    .attr("dy", "0.35em")
    .attr("text-anchor", "end")
    .text((d) => d);
}

