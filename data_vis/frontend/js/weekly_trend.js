import { API_BASE } from "./core/constants.js";
import { fetchJSON, displayMessage } from "./core/utils.js";
import { renderWeekHeatmap } from "./views/weekHeatmap.js";

const state = {
  classOptions: [],
  majorOptions: [],
  weekOptions: [],
  filters: {
    classId: "all",
    major: "all",
    week: "all",
  },
  heatmap: [],
  loading: false,
};

document.addEventListener("DOMContentLoaded", initWeeklyTrendPage);

async function initWeeklyTrendPage() {
  try {
    await Promise.all([loadStudentFilters()]);
    attachEventListeners();
    await refreshHeatmap();
  } catch (error) {
    console.error("初始化周趋势视图失败", error);
    const container = d3.select("#week-heatmap");
    container.selectAll("*").remove();
    displayMessage(container, "初始化失败，请检查服务是否可用。", "error");
  }
}

async function loadStudentFilters() {
  const students = await fetchJSON(`${API_BASE}/student/`);
  state.classOptions = Array.from(new Set(students.map((s) => s.class_id))).filter(Boolean).sort();
  state.majorOptions = Array.from(new Set(students.map((s) => s.major))).filter(Boolean).sort();

  fillSelect("global-class-filter", ["all", ...state.classOptions], state.filters.classId);
  fillSelect("global-major-filter", ["all", ...state.majorOptions], state.filters.major);
}

function attachEventListeners() {
  const classSelect = document.getElementById("global-class-filter");
  const majorSelect = document.getElementById("global-major-filter");
  const weekSelect = document.getElementById("week-filter");
  const refreshBtn = document.getElementById("refresh-btn");

  classSelect?.addEventListener("change", () => {
    state.filters.classId = classSelect.value;
    refreshHeatmap();
  });
  majorSelect?.addEventListener("change", () => {
    state.filters.major = majorSelect.value;
    refreshHeatmap();
  });
  weekSelect?.addEventListener("change", () => {
    state.filters.week = weekSelect.value;
    refreshHeatmap();
  });
  refreshBtn?.addEventListener("click", () => refreshHeatmap(true));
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

function fillSelect(id, options, current) {
  const el = document.getElementById(id);
  if (!el) return;
  el.innerHTML = "";
  options.forEach((value) => {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = value === "all" ? "全部" : value;
    if (value === current) {
      option.selected = true;
    }
    el.appendChild(option);
  });
}

function updateWeekOptions(weeks = []) {
  const sorted = Array.from(new Set(weeks)).sort((a, b) => new Date(a) - new Date(b));
  state.weekOptions = sorted;
  const options = ["all", ...sorted];
  const current = options.includes(state.filters.week) ? state.filters.week : "all";
  state.filters.week = current;
  fillSelect("week-filter", options, current);
}

async function refreshHeatmap(forceRefresh = false) {
  if (state.loading) return;
  state.loading = true;
  const container = d3.select("#week-heatmap");

  try {
    if (forceRefresh) {
      // 强制刷新缓存
      await fetchJSON(`${API_BASE}/trend/week${buildQuery({ refresh: 1 })}`);
    }

    const { classId, major, week } = state.filters;
    const query = buildQuery({ class_id: classId, major, week });
    const payload = await fetchJSON(`${API_BASE}/trend/week${query}`);

    const weeksFromTrend = (payload?.trend || []).map((item) => item.week).filter(Boolean);
    if (!state.weekOptions.length || classId !== "all" || major !== "all") {
      updateWeekOptions(weeksFromTrend);
    } else if (!state.weekOptions.length) {
      updateWeekOptions(weeksFromTrend);
    }

    state.heatmap = payload?.knowledge_heatmap || [];
    renderWeekHeatmap({
      data: state.heatmap,
      filters: {
        classId,
        major,
      },
    });
  } catch (error) {
    console.error("获取周趋势数据失败", error);
    container.selectAll("*").remove();
    displayMessage(container, "周趋势数据获取失败，请稍后重试。", "error");
  } finally {
    state.loading = false;
  }
}

