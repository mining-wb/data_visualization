import { API_BASE, clusterPalette } from "./core/constants.js";
import { fetchJSON } from "./core/utils.js";
import { setupExpandInteractions } from "./core/vizRegistry.js";
import { renderScatterView } from "./views/scatterView.js";
import { renderPortraitView } from "./views/portraitView.js";
import { renderQuestionView } from "./views/questionView.js";
import { renderWeekHeatmap } from "./views/weekHeatmap.js";
import { renderStudentView } from "./views/studentView.js";
import { renderClusterConfig } from "./views/clusterConfigView.js";

const state = {
  rawStudents: [],
  filteredStudents: [],
  titles: [],
  trend: [],
  heatmap: [],
  clusters: 3,
  knowledgeSummary: [],
  knowledgeGraph: null,
  fetchToken: 0,
};

document.addEventListener("DOMContentLoaded", initApp);

async function initApp() {
  try {
    const students = await fetchJSON(`${API_BASE}/student/`);
    state.rawStudents = enrichStudents(students || []);
    initFilters(state.rawStudents);
    attachFilterListeners();
    await updateDashboard();
    setupExpandInteractions();
  } catch (error) {
    console.error("初始化失败", error);
    const messageTarget = d3.select("#scatter-view");
    messageTarget.selectAll("*").remove();
    messageTarget
      .append("div")
      .attr("class", "empty-state error")
      .text("数据加载失败，请检查后端服务是否可用。");
  }
}

function enrichStudents(items) {
  const numericKeys = ["score", "time_control", "memory", "explore", "enthusiasm", "rank"];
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

function attachFilterListeners() {
  const classSelect = document.getElementById("global-class-filter");
  const majorSelect = document.getElementById("global-major-filter");
  const clusterInput = document.getElementById("cluster-count");
  const refreshBtn = document.getElementById("refresh-btn");

  [classSelect, majorSelect].forEach((el) => {
    el?.addEventListener("change", () => updateDashboard());
  });

  clusterInput?.addEventListener("change", () => {
    const val = Number(clusterInput.value);
    state.clusters = Number.isFinite(val) ? Math.min(Math.max(val, 2), 8) : 3;
    clusterInput.value = state.clusters;
    updateDashboard();
  });

  refreshBtn?.addEventListener("click", () => updateDashboard());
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

async function updateDashboard() {
  const filters = getFilterState();
  state.clusters = Math.min(Math.max(filters.clusters, 2), 8);

  const filtered = state.rawStudents.filter((student) => {
    const classMatch = filters.classId === "all" || student.class_id === filters.classId;
    const majorMatch = filters.major === "all" || student.major === filters.major;
    return classMatch && majorMatch;
  });

  state.filteredStudents = assignClusters(filtered, state.clusters);

  renderScatterView(state.filteredStudents);
  renderPortraitView(state.filteredStudents);
  renderStudentView({
    students: state.filteredStudents,
    titles: state.titles,
    filters,
  });
  renderClusterConfig(state.filteredStudents, state.rawStudents);

  const fetchId = ++state.fetchToken;

  const baseParams = {
    class_id: filters.classId !== "all" ? filters.classId : undefined,
    major: filters.major !== "all" ? filters.major : undefined,
  };

  try {
    const [titlePayload, trendPayload] = await Promise.all([
      fetchJSON(`${API_BASE}/title${buildQuery({ ...baseParams, limit: 120 })}`),
      fetchJSON(`${API_BASE}/trend/week${buildQuery(baseParams)}`),
    ]);

    if (fetchId !== state.fetchToken) {
      return;
    }

    state.titles = (titlePayload?.titles || []).map(normalizeTitle);
    state.knowledgeSummary = titlePayload?.knowledge_summary || [];
    state.knowledgeGraph = titlePayload?.knowledge_graph || null;

    state.trend = trendPayload?.trend || [];
    state.heatmap = trendPayload?.knowledge_heatmap || [];

    renderStudentView({
      students: state.filteredStudents,
      titles: state.titles,
      filters,
    });
    renderQuestionView({ titles: state.titles, knowledgeSummary: state.knowledgeSummary });
    renderWeekHeatmap({ data: state.heatmap, filters });
  } catch (error) {
    console.error("数据刷新失败", error);
  }
}

function assignClusters(students, clusterCount) {
  if (!students.length) return [];
  const scores = students.map((s) => s.score);
  const quantile = d3.scaleQuantile().domain(scores).range(d3.range(clusterCount));
  return students.map((student) => {
    const index = clusterCount > 1 ? quantile(student.score) : 0;
    return {
      ...student,
      clusterIndex: index,
      clusterLabel: `Cluster ${index + 1}`,
      clusterColor: clusterPalette[index % clusterPalette.length],
    };
  });
}

