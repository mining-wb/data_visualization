import { cloneData } from "./utils.js";

const vizRegistry = new Map();

export function storeVizState(id, renderer, data) {
  vizRegistry.set(id, { renderer, data: cloneData(data) });
}

export function renderInModal(id, selector = "#viz-modal-viz") {
  const entry = vizRegistry.get(id);
  if (!entry) return;
  const target = d3.select(selector);
  target.selectAll("*").remove();
  entry.renderer(entry.data, { selector, skipStore: true });
}

export function restoreViz(id) {
  const entry = vizRegistry.get(id);
  if (!entry) return;
  entry.renderer(entry.data, { skipStore: true });
}

export function setupExpandInteractions() {
  const modal = document.getElementById("viz-modal");
  if (!modal) return;

  const closeBtn = document.getElementById("viz-modal-close");
  const backdrop = modal.querySelector(".viz-modal-backdrop");
  const titleEl = document.getElementById("viz-modal-title");
  const modalCanvas = d3.select("#viz-modal-viz");
  let currentId = null;

  const closeModal = () => {
    if (!modal.classList.contains("active")) return;
    modal.classList.remove("active");
    document.body.classList.remove("modal-open");
    modalCanvas.selectAll("*").remove();
    if (currentId) {
      restoreViz(currentId);
      currentId = null;
    }
  };

  document.querySelectorAll(".expand-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.target;
      currentId = target;
      if (titleEl) titleEl.textContent = btn.dataset.title || "";
      modal.classList.add("active");
      document.body.classList.add("modal-open");
      modalCanvas.selectAll("*").remove();
      renderInModal(target);
    });
  });

  closeBtn?.addEventListener("click", closeModal);
  backdrop?.addEventListener("click", closeModal);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
  });
}

