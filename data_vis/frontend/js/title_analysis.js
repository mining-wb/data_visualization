import { API_BASE } from "./core/constants.js";
import { fetchJSON, displayMessage } from "./core/utils.js";
import { renderQuestionView } from "./views/questionView.js";

const state = {
  classOptions: [],
  majorOptions: [],
  knowledgeOptions: [],
  titles: [],
  knowledgeSummary: [],
  filters: {
    classId: "all",
    major: "all",
    knowledge: "all",
  },
  loading: false,
};

document.addEventListener("DOMContentLoaded", initTitleAnalysisPage);

async function initTitleAnalysisPage() {
  try {
    await loadStudentFilters();
    attachEventListeners();
    await refreshQuestionView();
  } catch (error) {
    console.error("初始化题目视图失败", error);
    const container = d3.select("#question-view");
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
  const knowledgeSelect = document.getElementById("knowledge-filter");
  const refreshBtn = document.getElementById("refresh-btn");

  classSelect?.addEventListener("change", () => {
    state.filters.classId = classSelect.value;
    refreshQuestionView();
  });
  majorSelect?.addEventListener("change", () => {
    state.filters.major = majorSelect.value;
    refreshQuestionView();
  });
  knowledgeSelect?.addEventListener("change", () => {
    state.filters.knowledge = knowledgeSelect.value;
    renderCurrentView();
  });
  refreshBtn?.addEventListener("click", () => refreshQuestionView(true));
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

function parseKnowledge(raw) {
  if (!raw) return ["未知"];
  return String(raw)
    .replace(/[;,]/g, " ")
    .split(" ")
    .map((token) => token.trim())
    .filter(Boolean);
}

function normalizeTitle(item) {
  const submitCount = Number(item.submit_count || item.norm_sbmnum || 0);
  return {
    title_id: String(item.title_id),
    knowledge: item.knowledge || "未知",
    sub_knowledge: item.sub_knowledge || "",
    difficulty: Number(item.difficulty || 0),
    difficulty_level: item.difficulty_level || "Unknown",
    avg_score_rate: Number(item.avg_score_rate || 0),
    t_mean_tc: Number(item.t_mean_tc || 0),
    fullscore: Number(item.fullscore || 0),
    norm_sbmnum: Number(item.norm_sbmnum || 0),
    submit_count: Number.isFinite(Number(item.submit_count)) ? Number(item.submit_count) : submitCount,
    avg_score: Number(item.avg_score || 0),
    knowledge_tokens: parseKnowledge(item.knowledge),
  };
}

function updateKnowledgeOptions(summary = [], titles = []) {
  const optionsFromSummary = summary.map((item) => item.knowledge).filter(Boolean);
  const optionsFromTitles = titles
    .flatMap((item) => item.knowledge_tokens || parseKnowledge(item.knowledge))
    .filter(Boolean);

  const unique = Array.from(new Set([...optionsFromSummary, ...optionsFromTitles])).sort();
  state.knowledgeOptions = unique;

  const current = state.filters.knowledge;
  const finalCurrent = current !== "all" && !unique.includes(current) ? "all" : current;
  state.filters.knowledge = finalCurrent;

  fillSelect("knowledge-filter", ["all", ...unique], finalCurrent);
}

async function refreshQuestionView(forceRefresh = false) {
  if (state.loading) return;
  state.loading = true;

  const container = d3.select("#question-view");

  try {
    const query = {
      class_id: state.filters.classId,
      major: state.filters.major,
      limit: 120,
    };
    if (forceRefresh) {
      query.refresh = 1;
    }

    const payload = await fetchJSON(`${API_BASE}/title${buildQuery(query)}`);
    state.titles = (payload?.titles || []).map(normalizeTitle);
    state.knowledgeSummary = payload?.knowledge_summary || [];

    updateKnowledgeOptions(state.knowledgeSummary, state.titles);
    renderCurrentView();
  } catch (error) {
    console.error("获取题目数据失败", error);
    container.selectAll("*").remove();
    displayMessage(container, "题目数据获取失败，请稍后再试。", "error");
  } finally {
    state.loading = false;
  }
}

function renderCurrentView() {
  const container = d3.select("#question-view");
  if (!state.titles.length) {
    container.selectAll("*").remove();
    displayMessage(container, "暂无题目数据", "info");
    return;
  }

  const selectedKnowledge = state.filters.knowledge;
  const filteredTitles =
    selectedKnowledge === "all"
      ? state.titles
      : state.titles.filter((item) => (item.knowledge_tokens || []).includes(selectedKnowledge));

  const summary =
    selectedKnowledge === "all"
      ? state.knowledgeSummary
      : state.knowledgeSummary.filter((item) => item.knowledge === selectedKnowledge);

  renderQuestionView(
    {
      titles: filteredTitles,
      knowledgeSummary: summary,
    },
    { skipStore: true }
  );
}

function buildQuery(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "" || value === "all") {
      return;
    }
    search.set(key, value);
  });
  const query = search.toString();
  return query ? `?${query}` : "";
}
