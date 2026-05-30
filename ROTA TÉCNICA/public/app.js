const GOIANIA = [-16.6869, -49.2648];
const STATUS_LABELS = {
  em_atendimento: "Agora",
  atrasado: "Atrasado",
  aguardando: "Proximo",
  finalizado: "Finalizado",
  em_deslocamento: "Em rota",
  disponivel: "Disponivel",
  offline: "Offline"
};

let technicians = [];
let routes = [];
let sheets = [];
let activeFilter = "todos";
let selectedId = "";
let currentSheet = "";
const markers = new Map();

const map = L.map("map", {
  zoomControl: false
}).setView(GOIANIA, 11);

L.control.zoom({ position: "bottomleft" }).addTo(map);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "&copy; OpenStreetMap"
}).addTo(map);

const technicianList = document.querySelector("#technicianList");
const routeFeed = document.querySelector("#routeFeed");
const routeTitle = document.querySelector("#routeTitle");
const searchInput = document.querySelector("#searchInput");
const sheetSelect = document.querySelector("#sheetSelect");
const connectionStatus = document.querySelector("#connectionStatus");
const lastUpdate = document.querySelector("#lastUpdate");
const metricTechs = document.querySelector("#metricTechs");
const metricPending = document.querySelector("#metricPending");
const metricDone = document.querySelector("#metricDone");
const refreshButton = document.querySelector("#refreshButton");

function formatTime(value) {
  if (!value) return "sem horario";
  return new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  }).format(new Date(value));
}

function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getInitials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function markerIcon(technician) {
  return L.divIcon({
    className: "",
    html: `<span class="marker-pin ${technician.status}">${getInitials(technician.name)}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -20]
  });
}

function popupHtml(technician) {
  return `
    <span class="popup-title">${technician.name}</span>
    <div class="popup-copy">
      ${STATUS_LABELS[technician.status] || technician.status}<br>
      ${technician.currentCustomer}<br>
      LOGIN ${technician.currentLocation}<br>
      Mapa: ${technician.currentMappedArea || technician.currentRegion || "Goiania"}<br>
      ${technician.currentPeriod} - ${technician.currentCause}<br>
      ${technician.doneRoutes}/${technician.totalRoutes} OS feitas
    </div>
  `;
}

function filteredTechnicians() {
  const term = normalizeText(searchInput.value);
  return technicians.filter((technician) => {
    const matchesStatus = activeFilter === "todos" || technician.status === activeFilter;
    const haystack = normalizeText(
      `${technician.name} ${technician.currentCustomer} ${technician.currentRegion} ${technician.currentMappedArea} ${technician.currentLocation} ${technician.currentCause} ${technician.notes}`
    );
    return matchesStatus && haystack.includes(term);
  });
}

function selectedRoutes() {
  const selected = technicians.find((technician) => technician.id === selectedId);
  if (!selected) return routes.slice(0, 12);
  const ids = new Set(selected.routeIds);
  return routes.filter((route) => ids.has(route.id));
}

function renderMetrics() {
  metricTechs.textContent = technicians.length;
  metricPending.textContent = routes.filter((route) => !route.done).length;
  metricDone.textContent = routes.filter((route) => route.done).length;
}

function renderSheetSelect() {
  if (!sheets.length) {
    sheetSelect.innerHTML = `<option>${currentSheet || "dados locais"}</option>`;
    return;
  }

  sheetSelect.innerHTML = sheets
    .map((sheet) => `<option value="${sheet}" ${sheet === currentSheet ? "selected" : ""}>${sheet}</option>`)
    .join("");
}

function renderList() {
  const visible = filteredTechnicians();

  technicianList.innerHTML = visible
    .map(
      (technician) => `
      <button class="technician-card ${selectedId === technician.id ? "selected" : ""}" type="button" data-id="${technician.id}">
        <span class="card-top">
          <span>
            <strong>${technician.name}</strong>
            <span class="meta">${technician.currentMappedArea || technician.currentRegion || "Goiania"}</span>
          </span>
          <span class="status-pill ${technician.status}">${STATUS_LABELS[technician.status] || technician.status}</span>
        </span>
        <span class="meta">
          ${technician.currentPeriod} - ${technician.currentCause}<br>
          ${technician.currentCustomer}<br>
          LOGIN ${technician.currentLocation}<br>
          ${technician.doneRoutes}/${technician.totalRoutes} OS feitas - ${technician.pendingRoutes} pendentes
        </span>
      </button>
    `
    )
    .join("");

  if (!visible.length) {
    technicianList.innerHTML = `<div class="technician-card"><span class="meta">Nenhum tecnico encontrado.</span></div>`;
  }
}

function renderRoutes() {
  const selected = technicians.find((technician) => technician.id === selectedId);
  const visibleRoutes = selectedRoutes();
  routeTitle.textContent = selected ? selected.name : `Rotas de ${currentSheet}`;

  routeFeed.innerHTML = visibleRoutes
    .map(
      (route) => `
        <article class="event-item">
          <strong>${route.done ? "Feita" : "Pendente"} - ${route.period || "Sem periodo"}</strong>
          <p>${route.customer}<br>LOGIN ${route.login}<br>Mapa: ${route.mappedArea || route.region || "Goiania"} - ${route.cause}${route.notes ? `<br>${route.notes}` : ""}</p>
        </article>
      `
    )
    .join("");
}

function syncMarkers() {
  const visibleIds = new Set(filteredTechnicians().map((item) => item.id));

  technicians.forEach((technician) => {
    if (!visibleIds.has(technician.id)) {
      const existing = markers.get(technician.id);
      if (existing) map.removeLayer(existing);
      return;
    }

    const latLng = [technician.latitude, technician.longitude];
    const existing = markers.get(technician.id);

    if (existing) {
      existing.setLatLng(latLng);
      existing.setIcon(markerIcon(technician));
      existing.setPopupContent(popupHtml(technician));
    } else {
      const marker = L.marker(latLng, { icon: markerIcon(technician) })
        .addTo(map)
        .bindPopup(popupHtml(technician));
      marker.on("click", () => {
        selectedId = technician.id;
        renderList();
        renderRoutes();
      });
      markers.set(technician.id, marker);
    }
  });

  for (const [id, marker] of markers.entries()) {
    if (!technicians.some((item) => item.id === id) || !visibleIds.has(id)) {
      map.removeLayer(marker);
      markers.delete(id);
    }
  }
}

function focusTechnician(id) {
  const technician = technicians.find((item) => item.id === id);
  if (!technician) return;

  selectedId = id;
  renderList();
  renderRoutes();
  map.setView([technician.latitude, technician.longitude], 14, { animate: true });
  markers.get(id)?.openPopup();
}

function renderAll() {
  renderMetrics();
  renderSheetSelect();
  renderList();
  renderRoutes();
  syncMarkers();
}

async function loadState(options = {}) {
  refreshButton.disabled = true;
  connectionStatus.textContent = "Atualizando";
  connectionStatus.className = "connection-pill";

  const params = new URLSearchParams();
  if (options.sheet) params.set("sheet", options.sheet);
  if (options.refresh) params.set("refresh", "1");
  const response = await fetch(`/api/routes?${params.toString()}`);
  const payload = await response.json();

  technicians = payload.technicians || [];
  routes = payload.routes || [];
  sheets = payload.sheets || [];
  currentSheet = payload.sheetName || "";

  if (!selectedId && technicians[0]) selectedId = technicians[0].id;

  connectionStatus.textContent = payload.source === "google_sheets" ? "Planilha online" : "Dados locais";
  connectionStatus.className = `connection-pill ${payload.source === "google_sheets" ? "online" : "offline"}`;
  lastUpdate.textContent = `Atualizado: ${formatTime(payload.loadedAt)}`;

  renderAll();
  refreshButton.disabled = false;
}

document.querySelector(".segmented").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;

  activeFilter = button.dataset.filter;
  document.querySelectorAll(".segmented button").forEach((item) => {
    item.classList.toggle("active", item === button);
  });
  renderAll();
});

technicianList.addEventListener("click", (event) => {
  const card = event.target.closest("[data-id]");
  if (card) focusTechnician(card.dataset.id);
});

searchInput.addEventListener("input", renderAll);

sheetSelect.addEventListener("change", () => {
  selectedId = "";
  loadState({ sheet: sheetSelect.value, refresh: true });
});

refreshButton.addEventListener("click", () => {
  loadState({ sheet: currentSheet, refresh: true });
});

loadState();
setInterval(() => loadState({ sheet: currentSheet }), 60000);
