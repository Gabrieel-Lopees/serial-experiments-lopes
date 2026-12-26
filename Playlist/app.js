/**
 * Assistir Mais Tarde — Lógica principal (Vanilla JS, sem dependências externas)
 *
 * CONTRATO DO categorias.json (v1):
 * {
 *   "version": 1,
 *   "categories": [{ "id": "slug", "name": "Nome", "color": "#3a86ff" }],
 *   "assignments": { "<videoId>": ["<categoryId>", ...] },
 *   "hidden": { "<videoId>": { "hidden_at": "ISO-8601", "reason": null } },
 *   "watched": { "<videoId>": { "watched_at": "ISO-8601" } }
 * }
 *
 * Regras:
 * - videos.json é somente leitura (inventário). Nunca é alterado pelo front.
 * - IDs de vídeos removidos da playlist permanecem em categorias.json como histórico.
 * - Todo texto vindo do JSON é escapado antes de entrar no HTML.
 */

const STORAGE_KEY = "assistir_mais_tarde_categorias_v1";
const STORAGE_UPDATED_KEY = "assistir_mais_tarde_updated_at_v1";
const PAGE_SIZE = 60;

const state = {
  playlist: null,
  videos: [],
  videoById: new Map(),
  categoriesState: createEmptyCategoriesState(),
  lastUpdatedAt: 0,
  fileHandle: null,
  // Filtros e ordenação
  search: "",
  categoryFilter: "all",
  durationFilter: "all",
  watchedFilter: "all",
  sortBy: "position",
  surpriseSeed: Math.floor(Math.random() * 1e9),
  showHidden: false,
  visibleLimit: PAGE_SIZE,
  // Seleção múltipla
  selectedIds: new Set(),
  // Vídeo do dia
  potdOverrideId: null,
};

const els = {};

function createEmptyCategoriesState() {
  return {
    version: 1,
    categories: [],
    assignments: {},
    hidden: {},
    watched: {},
  };
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function slugifyCategory(name) {
  const slug = String(name ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "categoria";
}

function formatDuration(seconds) {
  const sec = Number(seconds);
  if (!Number.isFinite(sec) || sec <= 0) return "0min";
  const hours = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const remSec = Math.floor(sec % 60);
  if (hours > 0) {
    return `${hours}h${String(mins).padStart(2, "0")}min`;
  }
  return `${mins}min${String(remSec).padStart(2, "0")}`;
}

function formatTotalHours(seconds) {
  const hours = Math.round(seconds / 3600);
  return `${hours.toLocaleString("pt-BR")} h`;
}

function sanitizeCategoriesData(raw) {
  const base = createEmptyCategoriesState();
  if (!raw || typeof raw !== "object") return base;

  const cats = Array.isArray(raw.categories) ? raw.categories : [];
  const seenCatIds = new Set();
  for (const c of cats) {
    if (!c || typeof c.id !== "string" || !c.id.trim()) continue;
    const id = c.id.trim();
    if (seenCatIds.has(id)) continue;
    seenCatIds.add(id);
    base.categories.push({
      id,
      name: typeof c.name === "string" && c.name.trim() ? c.name.trim() : id,
      color: typeof c.color === "string" && /^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : "#3a86ff",
    });
  }

  if (raw.assignments && typeof raw.assignments === "object") {
    for (const [vid, list] of Object.entries(raw.assignments)) {
      if (!Array.isArray(list)) continue;
      const valid = [...new Set(list.filter((cid) => seenCatIds.has(cid)))];
      if (valid.length > 0) base.assignments[vid] = valid;
    }
  }

  if (raw.hidden && typeof raw.hidden === "object") {
    for (const [vid, entry] of Object.entries(raw.hidden)) {
      if (entry && typeof entry === "object") {
        base.hidden[vid] = {
          hidden_at: entry.hidden_at || new Date().toISOString(),
          reason: entry.reason ?? null,
        };
      }
    }
  }

  if (raw.watched && typeof raw.watched === "object") {
    for (const [vid, entry] of Object.entries(raw.watched)) {
      if (entry && typeof entry === "object") {
        base.watched[vid] = {
          watched_at: entry.watched_at || new Date().toISOString(),
        };
      }
    }
  }

  return base;
}

function setStatus(text, isError = false) {
  els.saveStatus.textContent = text;
  els.saveStatus.style.color = isError ? "#ff9ba6" : "#7ef29d";
}

function showEnvNotice(msg) {
  els.envNotice.textContent = msg;
  els.envNotice.classList.remove("hidden");
}

function saveToLocalStorage() {
  const now = Date.now();
  state.lastUpdatedAt = now;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.categoriesState));
    localStorage.setItem(STORAGE_UPDATED_KEY, String(now));
    setStatus("Autosave: localStorage");
  } catch (err) {
    setStatus("Erro no localStorage", true);
    console.error(err);
  }
}

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const updatedAt = Number(localStorage.getItem(STORAGE_UPDATED_KEY) || 0);
    return { data: sanitizeCategoriesData(JSON.parse(raw)), updatedAt };
  } catch {
    return null;
  }
}

async function loadInitialCategories() {
  const local = loadFromLocalStorage();
  let remote = null;
  let remoteUpdatedAt = 0;

  try {
    const res = await fetch("categorias.json", { cache: "no-store" });
    if (res.ok) {
      const lastModHeader = res.headers.get("Last-Modified");
      remoteUpdatedAt = lastModHeader ? Date.parse(lastModHeader) || 0 : 0;
      const json = await res.json();
      remote = sanitizeCategoriesData(json);
    }
  } catch {
    // Provável abertura via file:// ou ausência do arquivo no servidor
    if (window.location.protocol === "file:") {
      showEnvNotice(
        "Aviso: você abriu via file://. Para carregar videos.json e categorias.json com segurança, sirva a pasta com um servidor local (ex.: python3 -m http.server). As alterações continuam salvas no localStorage."
      );
    }
  }

  if (remote && (!local || remoteUpdatedAt > local.updatedAt)) {
    state.categoriesState = remote;
    state.lastUpdatedAt = remoteUpdatedAt || Date.now();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.categoriesState));
    localStorage.setItem(STORAGE_UPDATED_KEY, String(state.lastUpdatedAt));
    setStatus("Carregado de categorias.json");
  } else if (local) {
    state.categoriesState = local.data;
    state.lastUpdatedAt = local.updatedAt;
    setStatus("Carregado do localStorage");
  } else if (remote) {
    state.categoriesState = remote;
    setStatus("Carregado de categorias.json");
  } else {
    state.categoriesState = createEmptyCategoriesState();
    setStatus("Estado inicial vazio");
  }
}

async function loadInventory() {
  const res = await fetch("videos.json", { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Falha ao carregar videos.json (HTTP ${res.status})`);
  }
  const data = await res.json();
  state.playlist = data.playlist || null;
  state.videos = Array.isArray(data.videos) ? data.videos : [];
  state.videoById.clear();
  for (const v of state.videos) {
    state.videoById.set(v.id, v);
  }
}

function downloadJsonFallback(content) {
  const blob = new Blob([content], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "categorias.json";
  a.click();
  URL.revokeObjectURL(url);
}

async function saveCategoriesFile() {
  const serialized = JSON.stringify(state.categoriesState, null, 2) + "\n";

  if (typeof window.showSaveFilePicker === "function") {
    try {
      if (!state.fileHandle) {
        state.fileHandle = await window.showSaveFilePicker({
          suggestedName: "categorias.json",
          types: [{ description: "JSON", accept: { "application/json": [".json"] } }],
        });
      }
      const writable = await state.fileHandle.createWritable();
      await writable.write(serialized);
      await writable.close();
      setStatus("Salvo em categorias.json");
      showToast("Arquivo categorias.json gravado no disco.");
      return;
    } catch (err) {
      if (err && err.name === "AbortError") return;
      state.fileHandle = null;
    }
  }

  downloadJsonFallback(serialized);
  setStatus("Baixado categorias.json");
  showToast("Navegador sem File System Access API: download de categorias.json iniciado.");
}

function handleImportFile(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file) return;

  const confirmed = window.confirm(
    "Importar este categorias.json substituirá o estado atual (categorias, ocultos e assistidos). Deseja continuar?"
  );
  if (!confirmed) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || "{}"));
      state.categoriesState = sanitizeCategoriesData(parsed);
      state.selectedIds.clear();
      saveToLocalStorage();
      renderAll();
      showToast("categorias.json importado com sucesso.");
    } catch {
      showToast("Arquivo JSON inválido.", true);
    }
  };
  reader.readAsText(file, "utf-8");
}

function showToast(message, isError = false, undoCallback = null) {
  const toast = document.createElement("div");
  toast.className = "toast-item";
  if (isError) toast.style.borderColor = "#ff6273";

  const span = document.createElement("span");
  span.textContent = message;
  toast.appendChild(span);

  let timerId = null;
  const removeToast = () => {
    if (timerId) clearTimeout(timerId);
    toast.remove();
  };

  if (typeof undoCallback === "function") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "gloss-btn gloss-amber btn-sm";
    btn.textContent = "Desfazer";
    btn.addEventListener("click", () => {
      undoCallback();
      removeToast();
    });
    toast.appendChild(btn);
  }

  els.toastContainer.appendChild(toast);
  timerId = setTimeout(removeToast, 6500);
}

// Hash determinístico para Vídeo do Dia
function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function getTodayKey() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function pickVideoOfTheDay(forceSurprise = false) {
  const pool = state.videos.filter(
    (v) => !state.categoriesState.hidden[v.id] && !state.categoriesState.watched[v.id]
  );
  if (pool.length === 0) return null;

  if (forceSurprise) {
    const idx = Math.floor(Math.random() * pool.length);
    state.potdOverrideId = pool[idx].id;
    return pool[idx];
  }

  if (state.potdOverrideId && state.videoById.has(state.potdOverrideId)) {
    const ov = state.videoById.get(state.potdOverrideId);
    if (!state.categoriesState.hidden[ov.id] && !state.categoriesState.watched[ov.id]) {
      return ov;
    }
  }

  const key = getTodayKey();
  const idx = hashString(key) % pool.length;
  return pool[idx];
}

function getVideoCategories(videoId) {
  const ids = state.categoriesState.assignments[videoId] || [];
  const map = new Map(state.categoriesState.categories.map((c) => [c.id, c]));
  return ids.map((id) => map.get(id)).filter(Boolean);
}

function toggleCategoryAssignment(videoId, catId) {
  const current = new Set(state.categoriesState.assignments[videoId] || []);
  if (current.has(catId)) {
    current.delete(catId);
  } else {
    current.add(catId);
  }
  const arr = [...current];
  if (arr.length > 0) {
    state.categoriesState.assignments[videoId] = arr;
  } else {
    delete state.categoriesState.assignments[videoId];
  }
  saveToLocalStorage();
  renderInventory();
  renderGrid(true);
}

function hideVideos(videoIds, showUndo = true) {
  const previous = {};
  const nowIso = new Date().toISOString();
  let changed = 0;

  for (const id of videoIds) {
    if (!state.categoriesState.hidden[id]) {
      previous[id] = null;
      state.categoriesState.hidden[id] = { hidden_at: nowIso, reason: null };
      state.selectedIds.delete(id);
      changed++;
    }
  }

  if (changed === 0) return;
  saveToLocalStorage();
  renderAll();

  if (showUndo) {
    const idsToRestore = Object.keys(previous);
    showToast(
      changed === 1 ? "Vídeo ocultado." : `${changed} vídeos ocultados.`,
      false,
      () => {
        for (const id of idsToRestore) {
          delete state.categoriesState.hidden[id];
        }
        saveToLocalStorage();
        renderAll();
      }
    );
  }
}

function restoreVideo(videoId) {
  delete state.categoriesState.hidden[videoId];
  saveToLocalStorage();
  renderAll();
  showToast("Vídeo restaurado.");
}

function toggleWatched(videoId) {
  if (state.categoriesState.watched[videoId]) {
    delete state.categoriesState.watched[videoId];
  } else {
    state.categoriesState.watched[videoId] = { watched_at: new Date().toISOString() };
  }
  saveToLocalStorage();
  renderInventory();
  renderPotd();
  renderGrid(true);
}

function matchesDurationFilter(durationSec) {
  const d = Number(durationSec) || 0;
  switch (state.durationFilter) {
    case "short":
      return d <= 600;
    case "medium":
      return d > 600 && d <= 1800;
    case "long":
      return d > 1800 && d <= 3600;
    case "xl":
      return d > 3600;
    default:
      return true;
  }
}

function getFilteredAndSortedVideos() {
  const q = normalizeText(state.search.trim());
  const hiddenMap = state.categoriesState.hidden;
  const watchedMap = state.categoriesState.watched;
  const assignMap = state.categoriesState.assignments;

  const filtered = state.videos.filter((v) => {
    const isHidden = Boolean(hiddenMap[v.id]);
    if (!state.showHidden && isHidden) return false;

    const isWatched = Boolean(watchedMap[v.id]);
    if (state.watchedFilter === "watched" && !isWatched) return false;
    if (state.watchedFilter === "unwatched" && isWatched) return false;

    const cats = assignMap[v.id] || [];
    if (state.categoryFilter === "uncategorized" && cats.length > 0) return false;
    if (
      state.categoryFilter !== "all" &&
      state.categoryFilter !== "uncategorized" &&
      !cats.includes(state.categoryFilter)
    ) {
      return false;
    }

    if (!matchesDurationFilter(v.duration)) return false;

    if (q) {
      const hay = normalizeText(`${v.title || ""} ${v.channel || ""}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (state.sortBy === "title") {
    sorted.sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "pt-BR"));
  } else if (state.sortBy === "duration_asc") {
    sorted.sort((a, b) => (a.duration || 0) - (b.duration || 0));
  } else if (state.sortBy === "duration_desc") {
    sorted.sort((a, b) => (b.duration || 0) - (a.duration || 0));
  } else if (state.sortBy === "surprise") {
    // Embaralha misturando temas de forma estável até clicar em Surpreenda-me ou mudar seed
    sorted.sort((a, b) => hashString(`${state.surpriseSeed}:${a.id}`) - hashString(`${state.surpriseSeed}:${b.id}`));
  } else {
    sorted.sort((a, b) => (a.position || 0) - (b.position || 0));
  }

  return sorted;
}

function renderInventory() {
  const total = state.videos.length;
  const hiddenMap = state.categoriesState.hidden;
  const watchedMap = state.categoriesState.watched;
  const assignMap = state.categoriesState.assignments;

  let hiddenCount = 0;
  let watchedCount = 0;
  let uncategorizedCount = 0;
  let totalSec = 0;

  for (const v of state.videos) {
    totalSec += Number(v.duration) || 0;
    if (hiddenMap[v.id]) hiddenCount++;
    if (watchedMap[v.id]) watchedCount++;
    const cats = assignMap[v.id];
    if (!cats || cats.length === 0) uncategorizedCount++;
  }

  const visibleCount = total - hiddenCount;
  const pct = total > 0 ? Math.round((watchedCount / total) * 100) : 0;

  els.cntTotal.textContent = total.toLocaleString("pt-BR");
  els.cntVisible.textContent = visibleCount.toLocaleString("pt-BR");
  els.cntHidden.textContent = hiddenCount.toLocaleString("pt-BR");
  els.cntWatched.textContent = watchedCount.toLocaleString("pt-BR");
  els.cntUncategorized.textContent = uncategorizedCount.toLocaleString("pt-BR");
  els.watchedPercent.textContent = `${pct}%`;
  els.watchedThermometerFill.style.width = `${pct}%`;

  const title = state.playlist?.title || "Playlist";
  els.playlistMeta.textContent = `${title} · ${total.toLocaleString("pt-BR")} vídeos · ~${formatTotalHours(totalSec)} no inventário`;
}

function renderCategoryControls() {
  const cats = state.categoriesState.categories;

  const filterOpts = [
    `<option value="all">Todas</option>`,
    `<option value="uncategorized">Sem categoria</option>`,
    ...cats.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`),
  ];
  els.categoryFilter.innerHTML = filterOpts.join("");
  els.categoryFilter.value = state.categoryFilter;

  els.bulkCategorySelect.innerHTML = cats.length
    ? cats.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join("")
    : `<option value="">Crie uma categoria primeiro</option>`;

  els.categoryList.innerHTML = cats
    .map(
      (c) => `
      <div class="cat-manage-item" data-cat-id="${escapeHtml(c.id)}">
        <span class="cat-swatch" style="background:${escapeHtml(c.color)}"></span>
        <span>${escapeHtml(c.name)}</span>
        <button type="button" class="gloss-btn gloss-silver btn-sm" data-action="rename-cat">Renomear</button>
        <input type="color" value="${escapeHtml(c.color)}" data-action="color-cat" title="Trocar cor" />
        <button type="button" class="gloss-btn gloss-crimson btn-sm" data-action="delete-cat">Excluir</button>
      </div>
    `
    )
    .join("");
}

function renderPotd() {
  els.potdDateLabel.textContent = `Data: ${getTodayKey()}`;
  const video = pickVideoOfTheDay(false);
  if (!video) {
    els.potdContent.innerHTML = `<p>Nenhum vídeo elegível (todos estão ocultos ou assistidos).</p>`;
    return;
  }

  const channel = video.channel || "Canal desconhecido";
  els.potdContent.innerHTML = `
    <a class="potd-thumb-link" href="${escapeHtml(video.url)}" target="_blank" rel="noopener noreferrer">
      <img src="${escapeHtml(video.thumbnail)}" alt="${escapeHtml(video.title)}" loading="lazy" />
    </a>
    <div>
      <h3 class="potd-title">
        <a href="${escapeHtml(video.url)}" target="_blank" rel="noopener noreferrer" style="color:#fff;text-decoration:none;">
          ${escapeHtml(video.title)}
        </a>
      </h3>
      <div class="potd-meta">
        #${escapeHtml(video.position)} · ${escapeHtml(channel)} · ${escapeHtml(formatDuration(video.duration))}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="gloss-btn gloss-blue btn-sm" href="${escapeHtml(video.url)}" target="_blank" rel="noopener noreferrer">Abrir no YouTube</a>
        <button type="button" class="gloss-btn gloss-green btn-sm" id="btnPotdWatched">Marcar assistido</button>
      </div>
    </div>
  `;

  const btnWatched = document.getElementById("btnPotdWatched");
  if (btnWatched) {
    btnWatched.addEventListener("click", () => toggleWatched(video.id));
  }
}

function renderBulkBar() {
  const count = state.selectedIds.size;
  if (count === 0) {
    els.bulkBar.classList.add("hidden");
    return;
  }
  els.bulkBar.classList.remove("hidden");
  els.bulkCount.textContent = String(count);
}

function renderGrid(preserveLimit = false) {
  if (!preserveLimit) state.visibleLimit = PAGE_SIZE;

  const list = getFilteredAndSortedVideos();
  const slice = list.slice(0, state.visibleLimit);

  els.resultsSummary.textContent = `A mostrar ${slice.length.toLocaleString("pt-BR")} de ${list.length.toLocaleString("pt-BR")} vídeos correspondentes.`;

  const cats = state.categoriesState.categories;
  const hiddenMap = state.categoriesState.hidden;
  const watchedMap = state.categoriesState.watched;

  els.videoGrid.innerHTML = slice
    .map((v) => {
      const isHidden = Boolean(hiddenMap[v.id]);
      const isWatched = Boolean(watchedMap[v.id]);
      const isSelected = state.selectedIds.has(v.id);
      const assignedCats = getVideoCategories(v.id);
      const channel = v.channel || "Canal desconhecido";

      const badgesHtml = assignedCats
        .map(
          (c) =>
            `<span class="tag-badge" style="background:${escapeHtml(c.color)}">${escapeHtml(c.name)}</span>`
        )
        .join("");

      const pickerHtml = cats
        .map((c) => {
          const active = assignedCats.some((ac) => ac.id === c.id);
          return `<button type="button" class="cat-toggle-btn ${active ? "active" : ""}" data-video-id="${escapeHtml(v.id)}" data-cat-id="${escapeHtml(c.id)}">${escapeHtml(c.name)}</button>`;
        })
        .join("");

      return `
        <article class="video-card ${isWatched ? "is-watched" : ""} ${isHidden ? "is-hidden-item" : ""}" data-video-id="${escapeHtml(v.id)}">
          <div class="card-top-strip">
            <label class="select-check-wrap">
              <input type="checkbox" class="bulk-checkbox" data-video-id="${escapeHtml(v.id)}" ${isSelected ? "checked" : ""} />
              <span>#${escapeHtml(v.position)}</span>
            </label>
            <span>${isWatched ? "Assistido" : isHidden ? "Oculto" : ""}</span>
          </div>

          <a class="thumb-frame" href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">
            <img src="${escapeHtml(v.thumbnail)}" alt="${escapeHtml(v.title)}" loading="lazy" />
            <span class="duration-pill">${escapeHtml(formatDuration(v.duration))}</span>
          </a>

          <div class="card-body">
            <h3 class="card-title">
              <a href="${escapeHtml(v.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(v.title)}</a>
            </h3>
            <div class="card-channel">${escapeHtml(channel)}</div>
            ${badgesHtml ? `<div class="card-tags">${badgesHtml}</div>` : ""}
            ${pickerHtml ? `<div class="card-cat-picker">${pickerHtml}</div>` : ""}

            <div class="card-actions">
              <button type="button" class="gloss-btn ${isWatched ? "gloss-silver" : "gloss-green"} btn-sm" data-action="toggle-watched">
                ${isWatched ? "Desmarcar" : "Assistido"}
              </button>
              ${
                isHidden
                  ? `<button type="button" class="gloss-btn gloss-amber btn-sm" data-action="restore">Restaurar</button>`
                  : `<button type="button" class="gloss-btn gloss-crimson btn-sm" data-action="hide">Ocultar</button>`
              }
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  if (slice.length < list.length) {
    els.btnLoadMore.classList.remove("hidden");
    els.btnLoadMore.textContent = `Mostrar mais vídeos (${(list.length - slice.length).toLocaleString("pt-BR")} restantes)`;
  } else {
    els.btnLoadMore.classList.add("hidden");
  }

  renderBulkBar();
}

function renderAll() {
  renderInventory();
  renderCategoryControls();
  renderPotd();
  renderGrid(true);
}

function bindEvents() {
  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderGrid(false);
  });

  els.categoryFilter.addEventListener("change", (e) => {
    state.categoryFilter = e.target.value;
    renderGrid(false);
  });

  els.durationFilter.addEventListener("change", (e) => {
    state.durationFilter = e.target.value;
    renderGrid(false);
  });

  els.watchedFilter.addEventListener("change", (e) => {
    state.watchedFilter = e.target.value;
    renderGrid(false);
  });

  els.sortSelect.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    if (state.sortBy === "surprise") {
      state.surpriseSeed = Math.floor(Math.random() * 1e9);
    }
    renderGrid(false);
  });

  els.showHiddenToggle.addEventListener("change", (e) => {
    state.showHidden = e.target.checked;
    renderGrid(false);
  });

  els.btnClearFilters.addEventListener("click", () => {
    state.search = "";
    state.categoryFilter = "all";
    state.durationFilter = "all";
    state.watchedFilter = "all";
    state.sortBy = "position";
    state.showHidden = false;
    els.searchInput.value = "";
    els.durationFilter.value = "all";
    els.watchedFilter.value = "all";
    els.sortSelect.value = "position";
    els.showHiddenToggle.checked = false;
    renderGrid(false);
  });

  els.btnLoadMore.addEventListener("click", () => {
    state.visibleLimit += PAGE_SIZE;
    renderGrid(true);
  });

  els.btnSurprisePotd.addEventListener("click", () => {
    pickVideoOfTheDay(true);
    renderPotd();
  });

  els.btnSaveJson.addEventListener("click", saveCategoriesFile);
  els.btnImportJson.addEventListener("click", () => els.fileImportInput.click());
  els.fileImportInput.addEventListener("change", handleImportFile);

  // Criar categoria
  els.createCategoryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = els.newCategoryName.value.trim();
    if (!name) return;
    const color = els.newCategoryColor.value || "#3a86ff";
    const baseSlug = slugifyCategory(name);
    let id = baseSlug;
    let suffix = 2;
    const existing = new Set(state.categoriesState.categories.map((c) => c.id));
    while (existing.has(id)) {
      id = `${baseSlug}-${suffix++}`;
    }

    state.categoriesState.categories.push({ id, name, color });
    els.newCategoryName.value = "";
    saveToLocalStorage();
    renderCategoryControls();
    renderGrid(true);
  });

  // Gerir categorias (renomear, cor, excluir)
  els.categoryList.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    const item = btn.closest(".cat-manage-item");
    if (!item) return;
    const catId = item.dataset.catId;
    const cat = state.categoriesState.categories.find((c) => c.id === catId);
    if (!cat) return;

    const action = btn.dataset.action;
    if (action === "rename-cat") {
      const nextName = window.prompt("Novo nome da categoria:", cat.name);
      if (nextName && nextName.trim()) {
        cat.name = nextName.trim();
        saveToLocalStorage();
        renderCategoryControls();
        renderGrid(true);
      }
    } else if (action === "delete-cat") {
      const ok = window.confirm(
        `Excluir a categoria "${cat.name}"? Os vídeos não serão removidos, apenas as atribuições dela.`
      );
      if (!ok) return;
      state.categoriesState.categories = state.categoriesState.categories.filter((c) => c.id !== catId);
      for (const vid of Object.keys(state.categoriesState.assignments)) {
        const filtered = state.categoriesState.assignments[vid].filter((id) => id !== catId);
        if (filtered.length > 0) {
          state.categoriesState.assignments[vid] = filtered;
        } else {
          delete state.categoriesState.assignments[vid];
        }
      }
      if (state.categoryFilter === catId) state.categoryFilter = "all";
      saveToLocalStorage();
      renderAll();
    }
  });

  els.categoryList.addEventListener("change", (e) => {
    const input = e.target;
    if (input.dataset.action !== "color-cat") return;
    const item = input.closest(".cat-manage-item");
    if (!item) return;
    const cat = state.categoriesState.categories.find((c) => c.id === item.dataset.catId);
    if (!cat) return;
    cat.color = input.value;
    saveToLocalStorage();
    renderCategoryControls();
    renderGrid(true);
  });

  // Delegação nos cards da grade
  els.videoGrid.addEventListener("change", (e) => {
    const cb = e.target.closest(".bulk-checkbox");
    if (!cb) return;
    const vid = cb.dataset.videoId;
    if (cb.checked) state.selectedIds.add(vid);
    else state.selectedIds.delete(vid);
    renderBulkBar();
  });

  els.videoGrid.addEventListener("click", (e) => {
    const catBtn = e.target.closest(".cat-toggle-btn");
    if (catBtn) {
      toggleCategoryAssignment(catBtn.dataset.videoId, catBtn.dataset.catId);
      return;
    }

    const actionBtn = e.target.closest("button[data-action]");
    if (!actionBtn) return;
    const card = actionBtn.closest(".video-card");
    if (!card) return;
    const vid = card.dataset.videoId;
    const action = actionBtn.dataset.action;

    if (action === "toggle-watched") toggleWatched(vid);
    else if (action === "hide") hideVideos([vid], true);
    else if (action === "restore") restoreVideo(vid);
  });

  // Ações em lote
  els.btnBulkClear.addEventListener("click", () => {
    state.selectedIds.clear();
    renderGrid(true);
  });

  els.btnBulkAssign.addEventListener("click", () => {
    const catId = els.bulkCategorySelect.value;
    if (!catId || state.selectedIds.size === 0) return;
    for (const vid of state.selectedIds) {
      const set = new Set(state.categoriesState.assignments[vid] || []);
      set.add(catId);
      state.categoriesState.assignments[vid] = [...set];
    }
    saveToLocalStorage();
    renderInventory();
    renderGrid(true);
    showToast("Categoria atribuída aos vídeos selecionados.");
  });

  els.btnBulkHide.addEventListener("click", () => {
    if (state.selectedIds.size === 0) return;
    hideVideos([...state.selectedIds], true);
  });

  // Atalhos de teclado: / foca busca, s surpreenda-me, Esc limpa busca/filtros
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    const isTyping = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

    if (e.key === "/" && !isTyping) {
      e.preventDefault();
      els.searchInput.focus();
    } else if ((e.key === "s" || e.key === "S") && !isTyping && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      pickVideoOfTheDay(true);
      renderPotd();
    } else if (e.key === "Escape") {
      els.btnClearFilters.click();
      els.searchInput.blur();
    }
  });
}

async function init() {
  const ids = [
    "playlistMeta",
    "btnSaveJson",
    "btnImportJson",
    "fileImportInput",
    "saveStatus",
    "envNotice",
    "cntTotal",
    "cntVisible",
    "cntHidden",
    "cntWatched",
    "cntUncategorized",
    "watchedPercent",
    "watchedThermometerFill",
    "potdSection",
    "potdDateLabel",
    "btnSurprisePotd",
    "potdContent",
    "searchInput",
    "btnClearFilters",
    "categoryFilter",
    "durationFilter",
    "watchedFilter",
    "sortSelect",
    "showHiddenToggle",
    "createCategoryForm",
    "newCategoryName",
    "newCategoryColor",
    "categoryList",
    "bulkBar",
    "bulkCount",
    "btnBulkClear",
    "bulkCategorySelect",
    "btnBulkAssign",
    "btnBulkHide",
    "resultsSummary",
    "videoGrid",
    "btnLoadMore",
    "toastContainer",
  ];
  for (const id of ids) els[id] = document.getElementById(id);

  bindEvents();

  try {
    await Promise.all([loadInventory(), loadInitialCategories()]);
    renderAll();
  } catch (err) {
    console.error(err);
    els.playlistMeta.textContent = "Falha ao carregar videos.json.";
    showEnvNotice(
      "Não foi possível carregar videos.json. Certifique-se de que o arquivo está na mesma pasta e rode via servidor local (ex.: python3 -m http.server)."
    );
    setStatus("Erro ao carregar", true);
  }
}

document.addEventListener("DOMContentLoaded", init);