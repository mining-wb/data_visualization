import { API_BASE } from "./core/constants.js";
import { fetchJSON, displayMessage } from "./core/utils.js";
import { renderScatterView } from "./views/scatterView.js";
import { renderStudentView } from "./views/studentView.js";
import { renderWeekHeatmap } from "./views/weekHeatmap.js";

const state = {
  rawStudents: [],
  filteredStudents: [],
  titles: [],
  heatmap: [],
  clusters: 3,
  fetchToken: 0,
};

document.addEventListener("DOMContentLoaded", initClassDashboard);

async function initClassDashboard() {
  try {
    const students = await fetchJSON(`${API_BASE}/student/`);
    state.rawStudents = enrichStudents(students || []);
    initFilters(state.rawStudents);
    attachEventListeners();
    await refreshDashboard();
  } catch (error) {
    console.error("初始化班级视图失败", error);
    const container = d3.select("#scatter-view");
    container.selectAll("*").remove();
    displayMessage(container, "初始化失败，请检查后端服务是否可用。", "error");
  }
}

function enrichStudents(items) {
  const numericKeys = ["score", "memory"];
  return items.map((item) => {
    const enriched = { ...item };
    numericKeys.forEach((key) => {
      enriched[key] = Number.isFinite(Number(item[key])) ? Number(item[key]) : 0;
    });
    enriched.student_id = String(item.student_id);
    enriched.class_id = item.class_id || "未知";
    enriched.major = item.major || "未知";
    return enriched;
  });
}

function initFilters(students) {
  const classSelect = document.getElementById("global-class-filter");
  const majorSelect = document.getElementById("global-major-filter");
  const clusterInput = document.getElementById("cluster-count");

  if (!classSelect || !majorSelect || !clusterInput) return;

  const classOptions = Array.from(new Set(students.map((s) => s.class_id))).sort();
  const majorOptions = Array.from(new Set(students.map((s) => s.major))).sort();

  fillSelect(classSelect, ["All", ...classOptions]);
  fillSelect(majorSelect, ["All", ...majorOptions]);

  clusterInput.value = state.clusters;
}

function fillSelect(selectEl, options) {
  if (!selectEl) return;
  selectEl.innerHTML = "";
  options.forEach((opt) => {
    const option = document.createElement("option");
    option.value = opt === "All" ? "all" : opt;
    option.textContent = opt;
    selectEl.appendChild(option);
  });
}

function attachEventListeners() {
  const classSelect = document.getElementById("global-class-filter");
  const majorSelect = document.getElementById("global-major-filter");
  const clusterInput = document.getElementById("cluster-count");
  const refreshBtn = document.getElementById("refresh-btn");

  [classSelect, majorSelect].forEach((el) => {
    el?.addEventListener("change", () => refreshDashboard());
  });

  clusterInput?.addEventListener("change", () => {
    const val = Number(clusterInput.value);
    state.clusters = Number.isFinite(val) ? Math.min(Math.max(val, 2), 8) : 3;
    clusterInput.value = state.clusters;
    refreshDashboard();
  });

  refreshBtn?.addEventListener("click", () => refreshDashboard(true));
}

function getFilterState() {
  const classSelect = document.getElementById("global-class-filter");
  const majorSelect = document.getElementById("global-major-filter");
  const clusterInput = document.getElementById("cluster-count");
  return {
    classId: classSelect?.value || "all",
    major: majorSelect?.value || "all",
    clusters: Number(clusterInput?.value || state.clusters) || state.clusters,
  };
}

function assignClusters(students, clusterCount) {
  if (!students.length) return [];
  const scores = students.map((s) => s.score);
  const quantile = d3.scaleQuantile().domain(scores).range(d3.range(clusterCount));
  return students.map((student) => {
    const index = clusterCount > 1 ? quantile(student.score) : 0;
    const palette = ["#3b82f6", "#22c55e", "#f97316", "#8b5cf6", "#14b8a6", "#facc15", "#ef4444", "#6366f1"];
    return {
      ...student,
      clusterIndex: index,
      clusterLabel: `Cluster ${index + 1}`,
      clusterColor: palette[index % palette.length],
    };
  });
}

function normalizeTitle(item) {
  return {
    title_id: item.title_id,
    knowledge: item.knowledge || "未知",
    sub_knowledge: item.sub_knowledge || "",
    difficulty: Number(item.difficulty || 0),
    difficulty_level: item.difficulty_level || "Unknown",
    avg_score_rate: Number(item.avg_score_rate || 0),
    t_mean_tc: Number(item.t_mean_tc || 0),
    fullscore: Number(item.fullscore || 0),
    norm_sbmnum: Number(item.norm_sbmnum || 0),
    submit_count: Number(item.submit_count || 0),
    avg_score: Number(item.avg_score || 0),
  };
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "all") {
      search.set(key, value);
    }
  });
  const query = search.toString();
  return query ? `?${query}` : "";
}

async function refreshDashboard(forceRefresh = false) {
  const filters = getFilterState();
  state.clusters = Math.min(Math.max(filters.clusters, 2), 8);

  const filtered = state.rawStudents.filter((student) => {
    const classMatch = filters.classId === "all" || student.class_id === filters.classId;
    const majorMatch = filters.major === "all" || student.major === filters.major;
    return classMatch && majorMatch;
  });

  state.filteredStudents = assignClusters(filtered, state.clusters);

  if (!state.filteredStudents.length) {
    const scatterContainer = d3.select("#scatter-view");
    const studentContainer = d3.select("#student-view");
    const heatmapContainer = d3.select("#week-heatmap");
    scatterContainer.selectAll("*").remove();
    studentContainer.selectAll("*").remove();
    heatmapContainer.selectAll("*").remove();
    displayMessage(scatterContainer, "暂无符合条件的学生数据", "info");
    displayMessage(studentContainer, "暂无题目统计数据", "info");
    displayMessage(heatmapContainer, "暂无周度数据", "info");
    return;
  }

  renderScatterView(state.filteredStudents, { skipStore: true });

  const fetchId = ++state.fetchToken;

  const baseParams = {
    class_id: filters.classId !== "all" ? filters.classId : undefined,
    major: filters.major !== "all" ? filters.major : undefined,
    limit: 120,
  };

  if (forceRefresh) {
    baseParams.refresh = 1;
  }

  try {
    const [titlePayload, trendPayload] = await Promise.all([
      fetchJSON(`${API_BASE}/title${buildQuery(baseParams)}`),
      fetchJSON(`${API_BASE}/trend/week${buildQuery({ class_id: baseParams.class_id, major: baseParams.major })}`),
    ]);

    if (fetchId !== state.fetchToken) {
      return;
    }

    state.titles = (titlePayload?.titles || []).map(normalizeTitle);
    state.heatmap = trendPayload?.knowledge_heatmap || [];

    renderStudentView(
      {
        students: state.filteredStudents,
        titles: state.titles,
        filters,
      },
      { skipStore: true }
    );
    renderWeekHeatmap({ data: state.heatmap, filters }, { skipStore: true });
  } catch (error) {
    console.error("刷新班级视图失败", error);
    const studentContainer = d3.select("#student-view");
    studentContainer.selectAll("*").remove();
    displayMessage(studentContainer, "题目或热力图数据加载失败。", "error");
  }
}
