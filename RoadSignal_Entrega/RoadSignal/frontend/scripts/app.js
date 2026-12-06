"use strict";

const main = document.querySelector("#main");
const sidebar = document.querySelector("#sidebar");
document.querySelector(".skip").addEventListener("click", event => {
  event.preventDefault();
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: "start" });
});
const detail = document.querySelector("#detail");
const cityPreview = document.querySelector("#cityPreview");
const immersiveMap = document.querySelector("#immersiveMap");
const menu = document.querySelector("#mobileMenu");
const toast = document.querySelector("#toast");
const center = [9.9966, -84.1162];
const bounds = { minLat: 9.90, maxLat: 10.20, minLng: -84.24, maxLng: -84.02 };
const statuses = {
  pending: { name: "Pendiente", icon: "clock" },
  progress: { name: "En proceso", icon: "progress" },
  done: { name: "Resuelto", icon: "check" }
};
const severities = { low: "Impacto bajo", medium: "Impacto moderado", high: "Impacto alto" };
const severityOf = report => Object.hasOwn(severities, report.severity) ? report.severity : "medium";
const matchesStatus = (item, filter) => !filter || item.status === filter || (filter === "open" && item.status !== "done");
const places = [
  ["Parque Nicolás Ulloa", 9.99878, -84.11688],
  ["Mercado Central", 9.99796, -84.11934],
  ["Universidad Nacional", 9.99881, -84.11123],
  ["Estadio Eladio Rosabal Cordero", 10.00011, -84.12129],
  ["Parque de Los Ángeles", 9.99474, -84.11636],
  ["Sector de Fátima", 10.00347, -84.11767]
];
function practiceReports() {
  const observations = [
    ["Hueco al salir del cruce", "Costado norte", "El borde del hueco queda junto a la línea de alto y obliga a desplazarse hacia el centro del carril.", "high"],
    ["Pavimento levantado junto al caño", "Acera este", "Se desprendió una franja de asfalto junto al drenaje. El resto del carril permanece libre.", "low"],
    ["Hundimiento en el paso peatonal", "Cruce cercano", "Hay una depresión que retiene agua y dificulta ver el borde del paso cuando llueve.", "high"],
    ["Bache cerca de la parada", "Bahía de buses", "La capa superior del pavimento se desprendió donde se detienen los buses.", "medium"],
    ["Grietas alrededor de un parche", "Acceso oeste", "El parche anterior presenta fisuras y pequeñas piedras sueltas en el borde.", "low"],
    ["Dos huecos sobre la calle lateral", "Calle lateral", "Hay dos huecos separados por pocos metros. El segundo es más ancho y ocupa parte del carril.", "high"],
    ["Desnivel en una tapa de registro", "Salida sur", "La tapa quedó más baja que el pavimento y se siente un golpe al pasar sobre ella.", "medium"]
  ];
  const offsets = [[.0014,-.0006],[.0007,.0015],[.0004,.0008],[-.0008,.0019],[-.0005,-.0016],[-.0018,-.0003],[.0018,.0012]];
  const repairs = [
    "Se repuso el asfalto y se verificó el paso.",
    "Se sellaron las grietas y se retiró el material suelto.",
    "Se niveló el tramo y se dejó libre el acceso."
  ];
  const now = new Date();
  now.setUTCHours(18,0,0,0);
  return places.flatMap(([place,lat,lng], area) => observations.map((_, item) => {
    const [title, side, description, severity] = observations[(item + area * 2) % observations.length];
    const [a,b] = offsets[item];
    const days = 2 + (area * 9 + item * 5) % 27;
    const created = now.getTime() - days * 86400000 - area * 3600000;
    const stamp = time => new Date(time).toISOString();
    const status = ["pending","progress","done","progress","done","pending","done"][(item + area) % 7];
    const history = [{ status:"pending", at:stamp(created), actor:"Ciudadanía · práctica" }];
    if (status !== "pending") history.push({
      status:"progress", at:stamp(created + 18 * 3600000), actor:"Gestión municipal · práctica",
      note:"Se revisó la ubicación y se registró el daño.", type:"status"
    });
    if (status === "done") history.push({
      status:"done", at:stamp(created + 38 * 3600000), actor:"Gestión municipal · práctica",
      note:repairs[(area+item)%repairs.length], type:"status"
    });
    return {
      id:"HV-" + (201 + area*observations.length + item), title:title + " · " + place,
      description, place:side + " · " + place, lat:lat+a, lng:lng+b,
      created:stamp(created), status, severity, history, mine:(area+item)%3 === 0, photo:""
    };
  }));
}
const seed = [
  [101, 0, "Hundimiento cerca del parque", "Hueco en el carril derecho, cerca del cruce peatonal. Se acumula agua cuando llueve.", "pending", true],
  [102, 1, "Bache frente al mercado", "Abertura en el pavimento junto a la entrada principal del mercado, en el carril hacia el centro.", "progress", true],
  [103, 2, "Hueco en el acceso universitario", "Deterioro de la calzada cerca de la bahía de buses.", "done", true],
  [104, 3, "Pavimento dañado junto al estadio", "Hay un bache amplio en el costado oeste, junto al acceso principal.", "pending", false],
  [105, 4, "Hueco junto a la esquina del parque", "Hay desprendimiento del asfalto junto al paso peatonal.", "progress", false],
  [106, 5, "Bache en vía residencial", "Hundimiento localizado cerca de la intersección.", "done", false]
].map(([id, placeIndex, title, description, status, mine], index) => {
  const [place, lat, lng] = places[placeIndex];
  const created = RoadData.practice
    ? new Date(Date.now() - (index + 2) * 86400000).toISOString()
    : new Date(Date.UTC(2026, 10, 27 - index, 17, 30)).toISOString();
  const history = [{ status: "pending", at: created, actor: "Ciudadanía · demo" }];
  if (status !== "pending") {
    history.push({ status: "progress", at: new Date(Date.parse(created) + 28800000).toISOString(), actor: "Gestión municipal · demo" });
  }
  if (status === "done") {
    history.push({ status, at: new Date(Date.parse(created) + 86400000).toISOString(), actor: "Gestión municipal · demo" });
  }
  return { id: "HV-" + id, place, lat, lng, title, description, status, mine, severity: index === 0 || index === 3 ? "high" : index === 5 ? "low" : "medium", photo: "", created, history };
});
if (RoadData.practice) seed.push(...practiceReports());
let reports = RoadData.spring ? [] : seed;
let reportRevision = 0;
let activePage = "";
let activeProfile = "citizen";
let followChanged = false;
let initialData = false;
const requestedReport = new URL(location.href).searchParams.get("reporte");
let pendingReportLink = RoadData.spring && /^RS-[A-F0-9]{10}$/.test(requestedReport ?? "") ? requestedReport : "";
let refreshInFlight;
let refreshQueued = false;
const explorerFilters = { term: "", status: "", severity: "", locate: "", inView: false, camera: null };
let overviewMapStatus = "";
let municipalMode = "board";
let activityPeriod = 14;
let mapCleanup;
let sceneCleanup;
let chronicleCleanup;
const chronicleState = { day:null, report:"" };
let timer;
let photoPreviewUrl;
let lastCreated = "";
let cityScene;
let cityReports = [];
let routeTransition;
let routeGeneration = 0;
const listingFilters = {
  reportes: { term: "", status: "", severity: "", order: "recent", tracked: false },
  municipal: { term: "", status: "", severity: "", order: "recent", tracked: false }
};
const savedWatchlist = RoadData.readPreference("watchlist", []);
const watchlist = new Set(Array.isArray(savedWatchlist) ? savedWatchlist : []);
const normalize = value => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const defaultProfiles = { citizen: "Ciudadanía", staff: "Gestión municipal", analyst: "Análisis vial" };
const roleLabels = { citizen: "Ciudadanía", staff: "Administración municipal", analyst: "Análisis" };
const workViews = {
  staff:{ name:"Operaciones", icon:"grid", route:"municipal", description:"Revisá la bandeja y actualizá el estado de los reportes." },
  analyst:{ name:"Análisis vial", icon:"progress", route:"analista", description:"Consultá tendencias, compará ubicaciones y exportá datos." },
  citizen:{ name:"Atención ciudadana", icon:"user", route:"inicio", description:"Consultá el portal, creá reportes y revisá su seguimiento." }
};
const defaultRole = RoadData.spring || "citizen";
const savedRole = RoadData.readPreference("activeRole", defaultRole);
if (Object.hasOwn(roleLabels, savedRole)) activeProfile = savedRole;
else activeProfile = defaultRole;
if (RoadData.spring === "citizen") activeProfile = "citizen";
const profileNames = { ...defaultProfiles, ...RoadData.readPreference("profiles", {}) };
const profileName = key => typeof profileNames[key] === "string" && profileNames[key].trim() ? profileNames[key].trim().slice(0, 36) : defaultProfiles[key];
const dateFormat = new Intl.DateTimeFormat("es-CR", { dateStyle: "medium", timeZone: "America/Costa_Rica" });
const timeFormat = new Intl.DateTimeFormat("es-CR", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Costa_Rica" });
const e = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[character]));
const icon = (name, className = "") => `<svg aria-hidden="true" class="${className}"><use href="#i-${name}"/></svg>`;
const link = (page, label, symbol, type = "") => `<a class="button ${type}" href="#${page}">${symbol ? icon(symbol) : ""}${label}</a>`;
const sorted = (items) => [...items].sort((a,b) => Date.parse(b.created) - Date.parse(a.created));

function mergeReport(report) {
  reportRevision++;
  reports = [report, ...reports.filter(item => item.id !== report.id)];
}

function notify(message, cue) {
  let target = toast;
  const dialog = detail.open ? detail : cityPreview.open ? cityPreview : immersiveMap.open ? immersiveMap : null;
  if (dialog) {
    target = dialog.querySelector("[data-dialog-feedback]");
    if (!target) {
      target = document.createElement("div");
      target.className = "dialog-feedback";
      target.setAttribute("data-dialog-feedback", "");
      target.setAttribute("role", "status");
      dialog.append(target);
    }
    toast.hidden = true;
  }
  target.textContent = message;
  target.dataset.tone = cue === "warning" ? "warning" : "info";
  target.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { target.hidden = true; }, 4500);
  if (cue) playCue(cue);
}

function playCue(kind) { RoadAudio.play(kind); }
document.addEventListener("pointerdown", RoadAudio.unlock, { passive: true });
document.addEventListener("keydown", event => {
  if (event.key === "Enter" || event.key === " ") RoadAudio.unlock();
});

function pill(status) {
  return `<span class="status ${status}"><b></b>${statuses[status].name}</span>`;
}

function stats(items) {
  const groups = [
    ["Total de reportes", "list", "", items.length],
    ...Object.entries(statuses).map(([key, value]) => [value.name, value.icon, key, items.filter(item => item.status === key).length])
  ];
  return `<div class="stats" aria-label="Indicadores">${groups.map(([label, iconName, key, count]) => `<div class="stat">
    <span class="stat-icon ${key}">${icon(iconName)}</span><div><strong>${count}</strong><small>${label}</small></div>
  </div>`).join("")}</div>`;
}

function statusOverview(items) {
  const resolved = items.filter(item => item.status === "done").length;
  const rate = items.length ? Math.round(resolved * 100 / items.length) : 0;
  return `<section class="panel overview"><header class="panel-head"><div><h2>Distribución de estados</h2><p>Indicadores de los reportes de prueba.</p></div>${icon("progress")}</header>
    <div class="overview-inner">
      <div class="resolution"><div class="resolution-ring" style="--rate:${rate}%" aria-hidden="true"><strong>${rate}<span>%</span></strong></div><div><b>Tasa de resolución</b><small>${resolved} de ${items.length} reportes resueltos</small></div></div>
      ${Object.entries(statuses).map(([key, value]) => {
        const count = items.filter(item => item.status === key).length;
        return `<div class="meter-row"><div>${pill(key)}<strong>${count}</strong></div>
          <meter class="${key}" min="0" max="${Math.max(1, items.length)}" value="${count}" aria-label="${value.name}"></meter></div>`;
      }).join("")}
    </div></section>`;
}

function row(item) {
  return `<button class="report-row" type="button" data-id="${e(item.id)}">
    <span class="row-icon">${icon("pin")}</span>
    <span class="row-meta"><strong>${e(item.title)}</strong><small>${e(item.id)} · ${e(item.place)} · ${dateFormat.format(new Date(item.created))}</small></span>
    <span class="row-labels">${watchlist.has(item.id) ? icon("star", "tracked-icon") : ""}${severityOf(item) === "high" ? '<span class="impact high">Impacto alto</span>' : ""}${pill(item.status)}</span>${icon("chev", "row-chev")}
  </button>`;
}

function list(items, message) {
  return items.length ? sorted(items).map(row).join("") : `<div class="empty">${message}</div>`;
}

function mapPanel(title, text, interactive = false) {
  return `<section class="panel"><header class="panel-head"><div><h2>${title}</h2><p>${text}</p></div>${icon("map")}</header>
    <div id="reportMap" class="map" role="region" aria-label="Mapa interactivo de Heredia"></div>
    <div class="map-legend">${interactive ? '<button type="button" class="map-filter" data-map-status="" aria-pressed="true">Todos</button>' : ""}
    ${Object.entries(statuses).map(([key, value]) => interactive
      ? `<button type="button" class="map-filter legend-item ${key}" data-map-status="${key}" aria-pressed="false"><b></b>${value.name}</button>`
      : `<span class="legend-item ${key}"><b></b>${value.name}</span>`).join("")}
    ${interactive ? '<span id="mapCount" class="map-count" aria-live="polite"></span>' : ""}</div>
  </section>`;
}

function toolsPanel() {
  const impact = reports.filter(item => item.status !== "done" && severityOf(item) === "high").length;
  const tracked = reports.filter(item => watchlist.has(item.id)).length;
  return `<section class="tool-deck" aria-label="Herramientas de RoadSignal">
    <button type="button" data-open-command><span class="tool-icon">${icon("search")}</span><span><strong>Localizar reporte</strong><small>Código, lugar o descripción</small></span>${icon("chev", "tool-chevron")}</button>
    <button type="button" data-report-tool="tracked"><span class="tool-icon amber">${icon("star")}</span><span><strong>En seguimiento</strong><small>${tracked} ${tracked === 1 ? "reporte guardado" : "reportes guardados"}</small></span>${icon("chev", "tool-chevron")}</button>
    <button type="button" data-report-tool="priority"><span class="tool-icon coral">${icon("alert")}</span><span><strong>Atención prioritaria</strong><small>${impact} ${impact === 1 ? "caso abierto de impacto alto" : "casos abiertos de impacto alto"}</small></span>${icon("chev", "tool-chevron")}</button>
    <button type="button" data-compare><span class="tool-icon">${icon("compass")}</span><span><strong>Comparar incidencias</strong><small>Medí la distancia entre dos reportes</small></span>${icon("chev", "tool-chevron")}</button>
  </section>`;
}

function recentMovements() {
  const movements = reports.flatMap(report => report.history.map(entry => ({ report, entry })))
    .sort((a, b) => Date.parse(b.entry.at) - Date.parse(a.entry.at)).slice(0, 6);
  return `<section class="panel movement-panel"><header class="panel-head"><div><h2>Últimos movimientos</h2><p>Registros, cambios de estado y notas del espacio.</p></div>${icon("clock")}</header>
    <div class="movement-list">${movements.length ? movements.map(({ report, entry }) =>
      `<button class="movement" type="button" data-id="${e(report.id)}"><span class="movement-point ${entry.status}"></span>
        <span><strong>${e(report.title)}</strong><small>${entry.type === "note" ? "Nota de seguimiento" : statuses[entry.status].name} · ${e(report.id)}</small></span>
        <time datetime="${e(entry.at)}">${timeFormat.format(new Date(entry.at))}</time></button>`).join("")
    : '<p class="empty">Los movimientos aparecerán al registrar o actualizar un reporte.</p>'}</div></section>`;
}

function priorityReports(items = reports) {
  return [...items].filter(item => item.status !== "done" && severityOf(item) === "high")
    .sort((a, b) => Date.parse(a.created) - Date.parse(b.created));
}

function dispatchPanel() {
  const urgent = priorityReports();
  return `<section class="dispatch" aria-label="Atención prioritaria">
    <header><span class="dispatch-alert">${icon("alert")}</span><div><h2>Atención prioritaria</h2><p>Casos abiertos de impacto alto</p></div><strong class="dispatch-count">${urgent.length}</strong></header>
    <div class="dispatch-list">${urgent.length ? urgent.slice(0,3).map(item =>
      `<button type="button" data-id="${e(item.id)}"><span><b>${e(item.title)}</b><small>${e(item.place)} · ${e(item.id)}</small></span>${pill(item.status)}</button>`).join("")
      : '<p>No hay casos abiertos de impacto alto en este espacio.</p>'}</div>
    <button class="dispatch-action" type="button" data-report-tool="priority">${RoadData.spring === "citizen" ? "Ver reportes prioritarios en el mapa" : "Abrir bandeja de prioridad"} ${icon("chev")}</button></section>`;
}

function coveragePanel() {
  const points = places.map(([name, lat, lng]) => ({
    name, count: reports.filter(item => item.status !== "done" && distanceMeters(lat, lng, item.lat, item.lng) <= 300).length
  })).sort((a,b) => b.count - a.count);
  return `<section class="panel coverage-panel"><header class="panel-head"><div><h2>Cobertura por referencia</h2><p>Casos abiertos a 300 m o menos de cada punto. Los radios pueden superponerse.</p></div>${icon("compass")}</header>
    <div class="coverage-list">${points.map(point => `<div><span>${e(point.name)}</span><meter min="0" max="${Math.max(1,points[0].count)}" value="${point.count}" aria-label="${e(point.name)}"></meter><b>${point.count}</b></div>`).join("")}</div></section>`;
}

function signalRadar() {
  const groups = Object.entries(statuses).map(([id, item]) => ({ id, name:item.name, count:reports.filter(report=>report.status === id).length }));
  return `<section class="panel signal-radar"><header class="panel-head"><div><h2>Pulso vial</h2><p>Elegí un estado para aislarlo en el mapa.</p></div>${icon("progress")}</header>
    <div class="radar-console"><div class="radar-scope" aria-hidden="true"><i></i><i></i><i></i><span class="radar-beam"></span>
    ${groups.map(({id,count})=>`<span class="radar-node ${id}" data-radar-node="${id}" ${count ? "" : "hidden"}></span>`).join("")}
    <div class="radar-total"><strong data-radar-total>${reports.length}</strong><small>reportes</small></div></div>
    <div class="radar-choices">${groups.map(({id,name,count})=>`<button type="button" class="radar-choice ${id}" data-map-status="${id}" aria-pressed="false"><span>${name}</span><strong>${count}</strong></button>`).join("")}</div></div></section>`;
}

function openCityPreview(historical = null, focusId = "") {
  if (cityPreview.open || typeof cityPreview.showModal !== "function") return;
  cityScene?.dispose();
  cityScene = undefined;
  const source = historical?.records ?? reports;
  const available = sorted(source).filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lng));
  const preferred = available.find(item => item.id === focusId);
  const sample = preferred ? [preferred, ...available.filter(item => item.id !== focusId)].slice(0,60) : available.slice(0,60);
  cityPreview.querySelector("#cityDescription").textContent = historical
    ? "Estado al cierre del " + historical.label + ". Las fichas muestran el historial completo."
    : "Maqueta ilustrativa de Heredia. Los marcadores siguen las coordenadas de los reportes.";
  cityReports = sample;
  showCityReports("");
  const legend = cityPreview.querySelector(".city-legend");
  const stage = cityPreview.querySelector(".city-stage");
  stage.dataset.mode = "night";
  setCityMode("night");
  cityPreview.querySelector("[data-city-pins]").setAttribute("aria-pressed","true");
  const overheadButton = cityPreview.querySelector('[data-city-camera="overhead"]');
  overheadButton.setAttribute("aria-pressed", "false");
  cityPreview.querySelector(".city-selection").textContent = sample.length < source.length
    ? "La maqueta muestra hasta 60 reportes con ubicación."
    : "Elegí un reporte para ver su ubicación y abrir su ficha.";
  legend.innerHTML = [{ key:"", name:"Todos", count:sample.length },
    ...Object.entries(statuses).map(([key, value]) => ({ key, name:value.name, count:sample.filter(item => item.status === key).length }))
  ].map(({ key, name, count }) => `<button type="button" class="city-filter ${key}" data-city-filter="${key}" aria-pressed="${!key}"><span>${name}</span><strong>${count}</strong></button>`).join("");
  cityPreview.showModal();
  cityPreview.classList.remove("city-unavailable");
  try {
    const scale = stage.querySelector(".city-zoom");
    scale.textContent = "100%";
    cityScene = RoadCity.mount(stage, sample, (value, overhead) => {
      scale.textContent = Math.round(value * 100) + "%";
      overheadButton.setAttribute("aria-pressed", String(overhead));
    }, historical ? reports : sample);
    if (!cityScene) cityPreview.classList.add("city-unavailable");
  } catch {
    cityPreview.classList.add("city-unavailable");
  }
  if (cityPreview.classList.contains("city-unavailable")) notify("La vista 3D no está disponible en este navegador.");
  if (preferred) selectCityReport(preferred.id);
  playCue("map");
}

function showCityReports(filter) {
  const list = cityPreview.querySelector(".city-report-list");
  const visible = cityReports.filter(item => !filter || item.status === filter);
  list.innerHTML = visible.length ? visible.map(item => `<div class="city-case ${item.status}">
    <button type="button" data-city-highlight="${e(item.id)}" aria-pressed="false"><span>${e(item.title)}</span><small>${e(item.place)} · ${statuses[item.status].name}</small></button>
    <button type="button" class="icon-button" data-city-open="${e(item.id)}" aria-label="Abrir ficha ${e(item.id)}">${icon("list")}</button></div>`).join("") :
    '<p class="empty">No hay reportes de este estado en la maqueta.</p>';
}

function selectCityReport(id) {
  const item = cityReports.find(candidate => candidate.id === id);
  if (!item) return;
  cityScene?.select(id, true);
  for (const button of cityPreview.querySelectorAll("[data-city-highlight]")) button.setAttribute("aria-pressed", String(button.dataset.cityHighlight === id));
  cityPreview.querySelector(".city-selection").innerHTML = `<div>${pill(item.status)}<strong>${e(item.title)}</strong><small>${e(item.place)}</small></div><div class="city-selection-actions"><button type="button" class="button" data-city-open="${e(id)}">Ver reporte</button><button type="button" class="button flat" data-city-map="${e(id)}">Ubicar en el mapa vial</button></div>`;
}

cityPreview.addEventListener("click", event => {
  const filter = event.target.closest("[data-city-filter]");
  const camera = event.target.closest("[data-city-camera]");
  const highlight = event.target.closest("[data-city-highlight]");
  const report = event.target.closest("[data-city-open]");
  const mapped = event.target.closest("[data-city-map]");
  if (event.target.closest("#closeCity")) cityPreview.close();
  else if (mapped) {
    cityPreview.close();
    if (immersiveMap.open) immersiveMap.close();
    locateInExplorer(mapped.dataset.cityMap);
  }
  else if (highlight) {
    selectCityReport(highlight.dataset.cityHighlight);
    if (highlight.matches(".city-pin")) cityPreview.querySelector(".city-selection [data-city-open]")?.focus();
    playCue("map");
  } else if (report) {
    cityPreview.close();
    openDetail(report.dataset.cityOpen);
  }
  else if (filter) {
    cityScene?.setFilter(filter.dataset.cityFilter);
    showCityReports(filter.dataset.cityFilter);
    cityPreview.querySelector(".city-selection").textContent = "Elegí un reporte de este grupo para ubicarlo.";
    for (const button of cityPreview.querySelectorAll(".city-pin")) button.setAttribute("aria-pressed", "false");
    for (const button of cityPreview.querySelectorAll("[data-city-filter]")) button.setAttribute("aria-pressed", String(button === filter));
    playCue("map");
  } else if (camera && cityScene?.camera) {
    cityScene.camera(camera.dataset.cityCamera);
    playCue("tap");
  }
});
function setCityMode(mode) {
  cityScene?.setMode(mode);
  for (const option of cityPreview.querySelectorAll("[data-city-mode]")) {
    option.setAttribute("aria-pressed", String(option.dataset.cityMode === mode));
  }
}
cityPreview.querySelector(".city-mode").addEventListener("click", event => {
  const mode = event.target.closest("[data-city-mode]")?.dataset.cityMode;
  if (!mode) return;
  setCityMode(mode);
  playCue("tap");
});
cityPreview.querySelector("[data-city-pins]").addEventListener("click", event => {
  const control = event.currentTarget;
  const visible = control.getAttribute("aria-pressed") !== "true";
  control.setAttribute("aria-pressed",String(visible));
  cityScene?.setPins(visible);
});
cityPreview.addEventListener("close", () => {
  if (cityPreview.open) return;
  cityScene?.dispose();
  cityScene = undefined;
});

function chronicleTeaser() {
  const days = dailyActivity(reports, 21);
  const max = Math.max(1, ...days.map(day => day.count));
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const bars = days.map((day, i) => `<i style="--level:${day.count / max * 100}%;--wait:${i * 19}ms"></i>`).join("");
  return `<section class="chronicle-teaser"><div class="chronicle-teaser-copy"><h2>Heredia en el tiempo</h2>
    <p>Avanzá por las fechas y mirá cuándo apareció cada reporte, cuándo se atendió y cuáles se resolvieron.</p>
    ${link("historia","Explorar historial","clock")}</div>
    <div class="chronicle-teaser-art"><div class="chronicle-preview-chart" aria-hidden="true">${bars}</div>
    <p class="chronicle-preview-meta"><span>Últimos 21 días</span><strong>${total} ${total === 1 ? "reporte nuevo" : "reportes nuevos"}</strong></p></div></section>`;
}

const roadSceneImages = {};

function renderedRoadScene(variant) {
  return '<div class="road-render road-render--' + variant + '" aria-hidden="true">' +
    '<span class="road-ground"></span>' +
    '<div class="road-object"><img src="' + (roadSceneImages[variant] ?? "/road-" + variant + ".jpg") + '" alt="" decoding="async" width="760" height="760">' +
    '<span class="road-lamp road-lamp--truck"></span><span class="road-lamp road-lamp--background"></span>' +
    '<span class="road-scan"></span></div></div>';
}

function mountPageRoadScene() {
  sceneCleanup?.();
  sceneCleanup = RoadDiorama.mountArtwork(main.querySelector(".scene-page .road-render"));
}

function dashboard() {
  main.innerHTML = `<section class="hero hero-cover" aria-labelledby="coverTitle"><div class="hero-photo" aria-hidden="true"></div><div class="hero-track" aria-hidden="true"><i></i><i></i><i></i></div><div class="hero-copy"><p class="eyebrow">${icon("pin")} Cantón central de Heredia</p>
    <h1 id="coverTitle">El estado de<br><em>nuestras calles.</em></h1><p>Reportá un hueco, encontralo en el mapa y consultá si ya está en reparación.</p>
    <div class="hero-actions">${link("reportar", "Crear reporte", "plus")}${link("visor", "Explorar mapa", "map", "hero-secondary")}<button class="button hero-secondary city-trigger" data-show-city type="button">${icon("compass")} Ciudad en 3D</button></div>
  </div><div class="hero-art" aria-hidden="true"><div class="hero-scene"><div class="hero-ground">
    <span class="hero-grid"></span><span class="road one"></span><span class="road two"></span><span class="road three"></span>
    <span class="city-block block-a"></span><span class="city-block block-b"></span><span class="city-block block-c"></span>
  </div><span class="hero-orbit"></span><span class="hero-pin main-pin">${icon("pin")}</span>
    <span class="hero-pin mini-pin">${icon("check")}</span><span class="hero-pin tiny-pin">${icon("clock")}</span></div>
  </div><canvas class="signal-scene diorama-canvas" aria-hidden="true"></canvas>${renderedRoadScene("operations")}<div class="hero-coordinates" aria-hidden="true"><i></i><span>10.00° N<br>84.12° O</span></div></section>
  <section class="start-paths" aria-label="Accesos para empezar">
    <a href="#reportar">${icon("plus")}<span><strong>Vi un hueco</strong><small>Enviá una foto y marcá el lugar.</small></span></a>
    <a href="#visor">${icon("map")}<span><strong>Quiero ver mi zona</strong><small>Buscá por barrio, calle o referencia.</small></span></a>
    <a href="#reportes">${icon("clock")}<span><strong>Ya envié un reporte</strong><small>Consultá su estado y los cambios.</small></span></a>
  </section>
  ${stats(reports)}
  ${chronicleTeaser()}
  <div class="dashboard control-grid home-overview">
    <div class="dashboard-side">${mapPanel("Mapa de incidencias", "Reportes por ubicación y estado.", true)}</div>
    <div class="dashboard-side">${dispatchPanel()}<section class="panel"><header class="panel-head"><div><h2>Reportes recientes</h2><p>Últimos registros de este espacio.</p></div></header>
    ${list(sorted(reports.filter(item => item.mine)).slice(0, 3), "Todavía no tenés reportes.")}
    <div class="map-legend">${link("reportes", "Ver mis reportes", "list", "flat")}</div></section>${signalRadar()}</div>
  </div>${toolsPanel()}<div class="dashboard control-grid">${recentMovements()}${coveragePanel()}</div>`;
  sceneCleanup = RoadDiorama.mountArtwork(main.querySelector(".road-render--operations"), main.querySelector(".signal-scene"), "operations");
  const cover = main.querySelector(".hero-cover");
  if (window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
    let frame = 0, x = 0, y = 0;
    function paintCover() {
      frame = 0;
      cover.style.setProperty("--cover-x", x + "px");
      cover.style.setProperty("--cover-y", y + "px");
    }
    cover.addEventListener("pointermove", event => {
      const rect = cover.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      x = ((event.clientX - rect.left) / rect.width - .5) * 17;
      y = ((event.clientY - rect.top) / rect.height - .5) * 10;
      if (!frame) frame = requestAnimationFrame(paintCover);
    }, { passive:true });
    cover.addEventListener("pointerleave", () => { x = y = 0; if (!frame) frame = requestAnimationFrame(paintCover); });
    const dispose = sceneCleanup;
    sceneCleanup = () => { if (frame) cancelAnimationFrame(frame); dispose(); };
    sceneCleanup.filter = dispose.filter;
  }
  const map = mountMap(document.querySelector("#reportMap"), { records: reports, open: openDetail });
  mapCleanup = map.destroy;
  const filters = [...main.querySelectorAll("[data-map-status]")];
  const count = main.querySelector("#mapCount");
  function filterOverview() {
    const visible = overviewMapStatus ? reports.filter(item => item.status === overviewMapStatus) : reports;
    map.update(visible);
    sceneCleanup?.filter?.(overviewMapStatus);
    for (const filter of filters) filter.setAttribute("aria-pressed", String(filter.dataset.mapStatus === overviewMapStatus));
    for (const dot of main.querySelectorAll("[data-radar-node]")) dot.classList.toggle("muted", Boolean(overviewMapStatus) && overviewMapStatus !== dot.dataset.radarNode);
    main.querySelector("[data-radar-total]").textContent = visible.length;
    count.textContent = visible.length + " en el mapa";
  }
  for (const button of filters) {
    button.addEventListener("click", () => {
      overviewMapStatus = button.dataset.mapStatus;
      filterOverview();
    });
  }
  filterOverview();
}

function locateInExplorer(id) {
  Object.assign(explorerFilters, { term:"", status:"", severity:"", locate:id });
  if (activePage === "visor") render(true);
  else location.hash = "visor";
}

function mapExplorer() {
  main.innerHTML = `<header class="page-head scene-page"><div><h1>Mapa de reportes</h1><p>Incidencias viales, puntos de referencia y reportes por zona.</p></div>
  <div class="spatial-actions"><button class="button city-trigger" type="button" data-show-city>${icon("compass")} Ciudad en 3D</button>${link("historia","Ver por fecha","clock")}<button class="button" type="button" data-compare>${icon("map")} Comparar reportes</button><button class="button" type="button" id="exportMap" title="Descargar los reportes visibles para usarlos en otra herramienta de mapas">${icon("download")} Descargar mapa</button>
  ${activeProfile === "citizen" ? link("reportar","Nuevo reporte","plus","primary") : ""}</div>${renderedRoadScene("junction")}</header>
  <div class="explorer-grid">${mapPanel("Mapa vial", "Ubicación y estado de los reportes visibles.")}
    <section class="panel explorer-sidebar"><header class="panel-head"><div><h2>Buscar reportes</h2><p>Resultados del mapa y filtros de búsqueda.</p></div>${icon("list")}</header>
    <div class="explorer-filters"><label>Buscar<input id="explorerSearch" class="field" type="search" placeholder="Lugar, código o título"></label>
    <label>Estado<select id="explorerStatus"><option value="">Todos los estados</option><option value="open">Casos abiertos</option>${Object.entries(statuses).map(([key,s]) => `<option value="${key}">${s.name}</option>`).join("")}</select></label>
    <label>Impacto<select id="explorerSeverity"><option value="">Todos los niveles</option>${Object.entries(severities).map(([key,label]) => `<option value="${key}">${label}</option>`).join("")}</select></label>
    <label>Lugar de referencia<select id="explorerPlace"><option value="">Centrar el mapa en…</option>${places.map(([name],i) => `<option value="${i}">${e(name)}</option>`).join("")}</select></label>
    <button type="button" class="button flat" id="explorerGeolocate">${icon("compass")} Ubicarme</button>
    <button type="button" class="button flat" id="clearExplorer">Limpiar filtros</button></div>
    <div class="explorer-viewport-tools"><label><input id="explorerInView" type="checkbox"> Solo esta zona</label><button id="explorerFit" class="button flat" type="button">${icon("expand")} Encuadrar resultados</button></div>
    <p id="explorerCount" class="result-count" aria-live="polite"></p><div id="explorerResults" class="explorer-results"></div></section></div>`;
  mountPageRoadScene();
  const mapElement = main.querySelector("#reportMap");
  const limitToView = main.querySelector("#explorerInView");
  const fitResults = main.querySelector("#explorerFit");
  const indexed = sorted(reports).map(item => ({ item, text:normalize([item.id,item.title,item.place,item.description].join(" ")) }));
  let matched = [];
  let viewportIds = new Set();
  let lastListKey;
  const map = mountMap(mapElement, { records:[], open:openDetail, zoom:15, explorer:true, camera:explorerFilters.camera,
    onViewport(displayed, camera) {
      explorerFilters.camera = camera;
      viewportIds = new Set(displayed.map(({item}) => item.id));
      if (limitToView.checked) updateList();
    },
    city:id => openCityPreview(null,id),
    onInspect(id) {
      explorerFilters.locate = id;
      for (const item of main.querySelectorAll(".explorer-case")) item.classList.toggle("is-located",item.dataset.reportCase === id);
    }
  });
  mapCleanup = map.destroy;
  const search = main.querySelector("#explorerSearch");
  const status = main.querySelector("#explorerStatus");
  const severity = main.querySelector("#explorerSeverity");
  const results = main.querySelector("#explorerResults");
  const exportButton = main.querySelector("#exportMap");
  const clearButton = main.querySelector("#clearExplorer");
  search.value = explorerFilters.term;
  status.value = explorerFilters.status;
  severity.value = explorerFilters.severity;
  limitToView.checked = explorerFilters.inView;
  limitToView.addEventListener("change", () => { explorerFilters.inView = limitToView.checked; updateList(); });
  fitResults.addEventListener("click", () => map.fit());
  let visible = [];
  exportButton.addEventListener("click", () => {
    downloadFile("RoadSignal_Incidencias.geojson", "application/geo+json", JSON.stringify(toGeoJSON(visible), null, 2));
    notify("GeoJSON descargado.", "success");
  });
  function update() {
    const term = normalize(search.value.trim());
    Object.assign(explorerFilters, { term: search.value, status: status.value, severity: severity.value });
    matched = indexed.filter(({item,text}) => matchesStatus(item,status.value) &&
      (!severity.value || severityOf(item) === severity.value) && text.includes(term)).map(({item}) => item);
    fitResults.disabled = matched.length === 0;
    clearButton.disabled = !term && !status.value && !severity.value;
    map.update(matched);
    updateList();
  }
  function updateList() {
    visible = limitToView.checked ? matched.filter(item => viewportIds.has(item.id)) : matched;
    const key = (limitToView.checked ? "view:" : "all:") + visible.map(item => item.id).join(",");
    if (key === lastListKey) return;
    lastListKey = key;
    exportButton.disabled = visible.length === 0;
    main.querySelector("#explorerCount").textContent = visible.length + (visible.length === 1 ? " incidencia" : " incidencias") + (limitToView.checked ? " en esta zona" : "");
    results.innerHTML = visible.length ? visible.map(item => `<article class="explorer-case${item.id === explorerFilters.locate ? " is-located" : ""}" data-report-case="${e(item.id)}">
      <div><small>${e(item.id)}</small><strong>${e(item.title)}</strong><small>${e(item.place)}</small></div>
      <div class="explorer-actions">${pill(item.status)}<button class="button flat" type="button" data-locate="${e(item.id)}">${icon("pin")} Ubicar</button><button class="button flat" type="button" data-id="${e(item.id)}">Ver ficha</button></div></article>`).join("")
    : '<p class="empty">' + (matched.length && limitToView.checked ? "Mové el mapa o encuadrá los resultados para ver otras zonas." : "No hay incidencias que coincidan con estos filtros.") + '</p>';
  }
  search.addEventListener("input", update);
  status.addEventListener("change", update);
  severity.addEventListener("change", update);
  main.querySelector("#explorerPlace").addEventListener("change", event => {
    if (event.target.value === "") return;
    const [,lat,lng] = places[Number(event.target.value)];
    explorerFilters.locate = "";
    map.center(lat,lng);
    mapElement.scrollIntoView({ block:"nearest" });
  });
  const nearMe = main.querySelector("#explorerGeolocate");
  nearMe.addEventListener("click", () => {
    if (!navigator.geolocation) {
      notify("La ubicación automática no está disponible. Elegí un lugar de referencia.");
      return;
    }
    nearMe.disabled = true;
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      nearMe.disabled = false;
      if (!nearMe.isConnected) return;
      const { latitude:lat, longitude:lng } = coords;
      if (lat < bounds.minLat || lat > bounds.maxLat || lng < bounds.minLng || lng > bounds.maxLng) {
        notify("Tu ubicación está fuera del área del proyecto. Podés buscar un lugar en Heredia.");
        return;
      }
      map.showUser(lat,lng);
      mapElement.scrollIntoView({ block:"nearest" });
    }, () => {
      nearMe.disabled = false;
      if (nearMe.isConnected) notify("No se pudo acceder a tu ubicación. Elegí un lugar de referencia.");
    }, { timeout:8000 });
  });
  clearButton.addEventListener("click", () => {
    search.value = status.value = severity.value = "";
    explorerFilters.locate = "";
    update();
    search.focus();
  });
  results.addEventListener("click", event => {
    const button = event.target.closest("[data-locate]");
    const record = button && reports.find(item => item.id === button.dataset.locate);
    if (record) {
      explorerFilters.locate = record.id;
      map.center(record.lat, record.lng, record.id);
      for (const selected of results.querySelectorAll(".is-located")) selected.classList.remove("is-located");
      button.closest(".explorer-case").classList.add("is-located");
      mapElement.scrollIntoView({ block:"nearest" });
      playCue("tap");
    }
  });
  update();
  const located = matched.find(item => item.id === explorerFilters.locate);
  if (located) map.center(located.lat, located.lng, located.id);
}

const localDayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Costa_Rica", year: "numeric", month: "2-digit", day: "2-digit"
});
function localDayKey(date) {
  const fields = Object.fromEntries(localDayFormat.formatToParts(date).map(part => [part.type, part.value]));
  return fields.year + "-" + fields.month + "-" + fields.day;
}
function dailyActivity(items, period, now = Date.now()) {
  const counts = new Map();
  for (const report of items) {
    const stamp = Date.parse(report.created);
    if (!Number.isFinite(stamp)) continue;
    const key = localDayKey(stamp);
    counts.set(key, 1 + (counts.get(key) ?? 0));
  }
  const end = Date.parse(localDayKey(now) + "T12:00:00Z");
  return Array.from({ length: period }, (_, i) => {
    const date = new Date(end - (period - 1 - i) * 86400000);
    return { date, count: counts.get(localDayKey(date)) ?? 0 };
  });
}
function analytics() {
  const days = dailyActivity(reports, activityPeriod);
  const max = Math.max(1, ...days.map(day => day.count));
  const open = reports.filter(report => report.status !== "done");
  const resolutionHours = reports.filter(report => report.status === "done").flatMap(report => {
    const resolved = report.history.findLast(entry => entry.status === "done" && entry.type !== "note");
    const hours = (Date.parse(resolved?.at) - Date.parse(report.created)) / 3600000;
    return Number.isFinite(hours) && hours >= 0 ? [hours] : [];
  });
  const meanHours = resolutionHours.length ? Math.round(resolutionHours.reduce((sum, hours) => sum + hours, 0) / resolutionHours.length) : null;
  main.innerHTML = `<header class="page-head scene-page"><div><h1>${activePage === "analista" ? "Mesa de análisis" : "Actividad vial"}</h1><p>Indicadores y tendencias del espacio de demostración.</p></div>
    <div class="spatial-actions">${link("historia","Heredia en el tiempo","clock")}<button type="button" class="button" data-compare>${icon("compass")} Comparar</button><button type="button" class="button" id="analyticsCsv">${icon("download")} Exportar CSV</button></div>${renderedRoadScene(activePage === "analista" ? "survey" : "crew")}</header>
    ${stats(reports)}
    <div class="dashboard"><div class="dashboard-side"><section class="panel"><header class="panel-head"><div><h2>Reportes por día</h2><p>Últimos ${activityPeriod} días · ${days.reduce((sum, day) => sum + day.count, 0)} reportes</p></div>
    <div class="period-selector" aria-label="Periodo">${[7,14,30].map(days => `<button type="button" data-period="${days}" aria-pressed="${days === activityPeriod}">${days} d</button>`).join("")}</div></header>
    <ol class="signal-chart" style="--days:${activityPeriod}" aria-label="Cantidad de reportes por día">${days.map(({ date, count }, index) =>
      `<li title="${dateFormat.format(date)}: ${count}" aria-label="${dateFormat.format(date)}: ${count}"><strong>${count || ""}</strong>
      <span class="chart-axis"><b style="--bar:${count ? (count / max) * 100 : 2}%"></b></span><small>${activityPeriod < 30 || index % 4 === 0 ? date.getUTCDate() : ""}</small><button type="button" data-chart-day="${index}" aria-label="${dateFormat.format(date)}: ${count} reportes" aria-pressed="false"></button></li>`).join("")}</ol>
    <p class="chart-readout" id="chartReadout" aria-live="polite">Seleccioná un día para ver su actividad.</p></section>${recentMovements()}</div>
    <div class="dashboard-side">${statusOverview(reports)}<section class="panel metrics"><h2>Atención de reportes</h2>
    <dl><div><dt>Casos abiertos</dt><dd>${open.length}</dd></div><div><dt>Impacto alto pendiente</dt><dd>${open.filter(item => severityOf(item) === "high").length}</dd></div><div><dt>Tiempo medio de resolución</dt><dd>${meanHours === null ? "—" : meanHours + " h"}</dd></div></dl></section>${coveragePanel()}</div></div>`;
  mountPageRoadScene();
  document.querySelector("#analyticsCsv").addEventListener("click", () => exportCsv(sorted(reports)));
  const dayButtons = [...main.querySelectorAll("[data-chart-day]")];
  for (const button of dayButtons) button.addEventListener("click", () => {
    const day = days[Number(button.dataset.chartDay)];
    for (const choice of dayButtons) choice.setAttribute("aria-pressed", String(choice === button));
    main.querySelector("#chartReadout").textContent = dateFormat.format(day.date) + " · " + day.count + (day.count === 1 ? " reporte" : " reportes");
    playCue("tap");
  });
  for (const button of main.querySelectorAll("[data-period]")) button.addEventListener("click", () => {
    activityPeriod = Number(button.dataset.period);
    analytics();
    main.querySelector('[data-period="' + activityPeriod + '"]').focus();
  });
}

function listing(municipal) {
  const records = municipal ? reports : reports.filter(item => item.mine);
  const savedFilters = listingFilters[municipal ? "municipal" : "reportes"];
  main.innerHTML = `<header class="page-head scene-page"><div><h1>${municipal ? "Panel municipal" : "Mis reportes"}</h1>
    <p>${municipal ? "Consultá la bandeja, revisá ubicaciones y actualizá el estado de los reportes de prueba." : "Consultá tus reportes y revisá su historial de atención."}</p></div>
    ${municipal ? `<button class="button" id="exportReport" type="button">${icon("download")} Exportar CSV</button>` : link("reportar", "Nuevo reporte", "plus", "primary")}${renderedRoadScene(municipal ? "depot" : "neighborhood")}</header>
  ${!municipal && lastCreated ? `<div class="receipt" role="status">${icon("check")}<div><strong>Reporte registrado</strong><p>Tu código de seguimiento es <b>${e(lastCreated)}</b>.</p></div><button class="button" type="button" data-id="${e(lastCreated)}">Ver detalle</button></div>` : ""}
  ${stats(records)}
  <div class="${municipal ? "dashboard municipal-grid" : ""}"><section class="panel"><header class="panel-head"><div>
    <h2>${municipal ? "Bandeja de reportes" : "Historial de reportes"}</h2><p>Buscá por código, título o ubicación.</p></div>
    ${municipal ? '<div class="period-selector" aria-label="Distribución"><button type="button" data-layout="board">Tablero</button><button type="button" data-layout="list">Lista</button></div>' : ""}
    </header>
  <div class="filters case-filters"><label class="filter-label">Buscar<input class="field" id="filterText" type="search" placeholder="Código, lugar o descripción"></label>
    <label class="filter-label">Estado<select id="filterStatus"><option value="">Todos los estados</option><option value="open">Casos abiertos</option>
    ${Object.entries(statuses).map(([key, value]) => `<option value="${key}">${value.name}</option>`).join("")}</select></label>
    <label class="filter-label">Impacto<select id="filterSeverity"><option value="">Todos los niveles</option>
    ${Object.entries(severities).map(([key, value]) => `<option value="${key}">${value}</option>`).join("")}</select></label>
    <label class="filter-label">Orden<select id="filterOrder"><option value="recent">Más recientes</option><option value="old">Más antiguos</option></select></label></div>
  <div class="results-tools"><div class="result-count" id="count" aria-live="polite"></div><label class="watch-filter"><input type="checkbox" id="filterTracked"> ${municipal ? "Solo guardados" : "Guardados del espacio"}</label><button class="button flat" id="clearFilters" type="button" hidden>Limpiar filtros</button></div>
  <div id="results"></div></section>
  ${municipal ? `<div class="dashboard-side">${mapPanel("Mapa municipal", "Los marcadores siguen los filtros de la bandeja.")}${statusOverview(records)}</div>` : ""}</div>`;
  mountPageRoadScene();
  const search = document.querySelector("#filterText");
  const status = document.querySelector("#filterStatus");
  const severity = document.querySelector("#filterSeverity");
  const tracked = document.querySelector("#filterTracked");
  const order = document.querySelector("#filterOrder");
  const clear = document.querySelector("#clearFilters");
  const exportButton = document.querySelector("#exportReport");
  const results = document.querySelector("#results");
  const count = document.querySelector("#count");
  const map = municipal ? mountMap(document.querySelector("#reportMap"), { records, open: openDetail }) : null;
  if (map) mapCleanup = map.destroy;
  let matching = [];
  search.value = savedFilters.term;
  status.value = savedFilters.status;
  severity.value = savedFilters.severity;
  tracked.checked = savedFilters.tracked;
  order.value = savedFilters.order;
  function filter() {
    Object.assign(savedFilters, { term: search.value, status: status.value, severity: severity.value, order: order.value, tracked: tracked.checked });
    const term = normalize(search.value.trim());
    matching = sorted((tracked.checked ? reports : records).filter(item =>
      matchesStatus(item,status.value) &&
      (!severity.value || severityOf(item) === severity.value) &&
      (!tracked.checked || watchlist.has(item.id)) &&
      normalize([item.id, item.title, item.place, item.description].join(" ")).includes(term)));
    if (order.value === "old") matching.reverse();
    const board = municipal && municipalMode === "board";
    results.classList.toggle("case-board", board);
    results.innerHTML = board ? Object.entries(statuses).map(([key, value]) => {
      const column = matching.filter(item => item.status === key);
      return `<section class="board-column ${key}"><header><h3>${value.name}</h3><b>${column.length}</b></header>
      <div>${column.length ? column.map(item => `<button class="board-ticket" type="button" data-id="${e(item.id)}">
        <small>${e(item.id)}</small><strong>${e(item.title)}</strong><span>${e(item.place)}</span><span class="impact ${severityOf(item)}">${severities[severityOf(item)]}</span>
      </button>`).join("") : '<p>Sin casos</p>'}</div></section>`;
    }).join("") : matching.length ? matching.map(row).join("") : '<div class="empty">No hay reportes que coincidan con los filtros.</div>';
    count.textContent = matching.length === 1 ? "1 reporte encontrado" : matching.length + " reportes encontrados";
    clear.hidden = !term && !status.value && !severity.value && !tracked.checked && order.value === "recent";
    if (exportButton) exportButton.disabled = !matching.length;
    if (map) map.update(matching);
  }
  search.addEventListener("input", filter);
  status.addEventListener("change", filter);
  severity.addEventListener("change", filter);
  tracked.addEventListener("change", filter);
  order.addEventListener("change", filter);
  clear.addEventListener("click", () => {
    search.value = status.value = severity.value = "";
    tracked.checked = false;
    order.value = "recent";
    filter();
    search.focus();
  });
  exportButton?.addEventListener("click", () => exportCsv(matching));
  const layouts = [...main.querySelectorAll("[data-layout]")];
  function markLayout() {
    for (const control of layouts) control.setAttribute("aria-pressed", String(control.dataset.layout === municipalMode));
  }
  for (const control of layouts) control.addEventListener("click", () => {
    municipalMode = control.dataset.layout;
    markLayout();
    filter();
  });
  markLayout();
  filter();
}

function csvCell(value) {
  const text = String(value ?? "");
  const safe = /^\s*[=+@\t\r-]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function exportCsv(items) {
  const rows = [
    ["Código", "Título", "Referencia", "Estado", "Impacto", "Fecha de registro"],
    ...items.map(item => [item.id, item.title, item.place, statuses[item.status].name, severities[severityOf(item)], item.created])
  ];
  const csv = "\uFEFF" + rows.map(row => row.map(csvCell).join(",")).join("\r\n");
  downloadFile("RoadSignal_Reportes.csv", "text/csv;charset=utf-8", csv);
}

function toGeoJSON(items) {
  return { type: "FeatureCollection", features: items.map(item => ({
    type: "Feature", id: item.id, geometry: { type: "Point", coordinates: [item.lng, item.lat] },
    properties: { title: item.title, reference: item.place, status: statuses[item.status].name, severity: severities[severityOf(item)] }
  })) };
}

function downloadFile(name, type, data) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const download = document.createElement("a");
  download.href = url;
  download.download = name;
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function openComparison() {
  detail.setAttribute("aria-labelledby", "dialogTitle");
  const options = sorted(reports).map(item => `<option value="${e(item.id)}">${e(item.id)} · ${e(item.title)}</option>`).join("");
  const select = label => `<label>${label}<select><option value="">Elegí un reporte</option>${options}</select></label>`;
  detail.innerHTML = `<header class="dialog-head"><div><h2 id="dialogTitle">Comparar incidencias</h2><p>Distancia en línea recta entre dos puntos reportados.</p></div><button type="button" class="icon-button" data-close aria-label="Cerrar">${icon("x")}</button></header>
    <div class="dialog-body"><div class="comparison-pickers">${select("Primer reporte")}${select("Segundo reporte")}</div><div id="comparisonResults" aria-live="polite"></div></div>`;
  const selects = [...detail.querySelectorAll("select")];
  const output = detail.querySelector("#comparisonResults");
  let comparisonMap;
  const cleanMap = () => { comparisonMap?.destroy(); comparisonMap = null; };
  function compare() {
    cleanMap();
    const [a,b] = selects.map(input => reports.find(item => item.id === input.value));
    if (!a || !b) {
      output.textContent = "Seleccioná dos reportes para ver su distancia.";
      return;
    }
    if (a.id === b.id) {
      output.textContent = "Elegí dos reportes distintos.";
      return;
    }
    const meters = distanceMeters(a.lat,a.lng,b.lat,b.lng);
    const distance = RoadAtlas.distanceLabel(meters);
    output.innerHTML = `<p class="comparison-distance"><strong>${distance}</strong> de distancia en línea recta</p><div class="map atlas-comparison" aria-label="Mapa de la distancia entre ambos reportes"></div><div class="comparison-grid">${[a,b].map(item => `<div class="comparison-card"><small>${e(item.id)}</small><strong>${e(item.title)}</strong><small>${e(item.place)}</small><div>${pill(item.status)}</div></div>`).join("")}</div>`;
    comparisonMap = mountMap(output.querySelector(".atlas-comparison"), { records:[a,b], distance:[[a.lat,a.lng],[b.lat,b.lng]] });
  }
  detail.querySelector("[data-close]").addEventListener("click", () => detail.close());
  detail.addEventListener("close",cleanMap,{ once:true });
  for (const input of selects) input.addEventListener("change", compare);
  compare();
  if (!detail.open) detail.showModal();
}

function sameDraft(submitted, current) {
  return current != null && Object.entries(submitted).every(([field, value]) => current[field] === value);
}

function bindForm() {
  main.innerHTML = `<header class="page-head repair-cover"><div><h1>Nuevo reporte</h1><p>Contá qué pasó, agregá una foto y marcá dónde está el hueco.</p></div>${link("reportes", "Mis reportes", "list")}<canvas class="diorama-canvas repair-diorama" aria-hidden="true"></canvas>${renderedRoadScene("repair")}</header>
  <div class="draft-strip"><div><strong>Prepará tu reporte</strong><small id="draftState" role="status">El texto y las coordenadas se guardan en este navegador.</small></div>
    <button type="button" class="button" id="useExample">${icon("note")} Usar ejemplo</button></div>
  <div class="form-checklist" aria-label="Avance del reporte">
    <span id="stepDetails">${icon("list")} Detalles</span><span id="stepPhoto">${icon("image")} Fotografía</span><span id="stepLocation">${icon("pin")} Ubicación</span>
  </div>
  <div class="report-progress"><progress id="reportProgress" max="3" value="0" aria-label="Pasos completados"></progress><span id="reportProgressLabel">0 de 3 pasos completos</span></div>
  <form id="reportForm" class="two-columns">
    <section class="panel"><header class="panel-head"><div><h2>Detalles del reporte</h2><p>Describí el problema y adjuntá una foto de prueba.</p></div>${icon("list")}</header>
    <div class="form-body"><label>Título<input class="field" name="title" required minlength="5" maxlength="75" placeholder="Ej. Hueco frente al parque"></label>
    <label>Referencia de ubicación<input class="field" name="place" required minlength="3" maxlength="90" placeholder="Ej. Frente a la entrada principal"></label>
    <label>Impacto en el tránsito<select name="severity">
      ${Object.entries(severities).map(([key, value]) => `<option value="${key}" ${key === "medium" ? "selected" : ""}>${value}</option>`).join("")}
    </select><span class="help">Usá impacto alto cuando el daño obstaculice un carril o un paso peatonal.</span></label>
    <label>Descripción<textarea name="description" required minlength="12" maxlength="600" placeholder="Indicá cómo identificar el hueco y en qué parte de la calzada está."></textarea><span class="field-meta"><span class="help">Mínimo 12 caracteres.</span><span class="help" id="descriptionCount">0 / 600</span></span></label>
    <label class="photo-field">${icon("image")} Fotografía<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required><span class="help">JPG, PNG o WebP · Máximo 8 MB.</span></label>
    <img class="photo-preview" alt="Vista previa de la fotografía seleccionada" id="photoPreview" hidden>
    </div></section>
    <section class="panel" id="reportLocation"><header class="panel-head"><div><h2>Ubicación del hueco</h2><p>Elegí un lugar cercano o tocá el punto exacto en el mapa.</p></div>${icon("pin")}</header>
    <div class="section-pad"><div class="report-location-options"><label class="filter-label">Cerca de<select id="placePick"><option value="">Seleccioná un lugar conocido</option>
    ${places.map(([name], index) => `<option value="${index}">${e(name)}</option>`).join("")}</select></label>
    <button class="button" type="button" id="geo">${icon("compass")} Usar mi ubicación</button></div>
    <div id="reportMap" class="map select-map" role="region" aria-label="Seleccionar ubicación en el mapa"></div>
    ${RoadData.spring ? '<details id="leafletPicker" class="coordinate-details"><summary>Marcá el punto en el mapa de calles</summary><div class="final-map" aria-label="Mapa Leaflet para marcar la ubicación"></div></details>' : ""}
    <div class="atlas-location-confirm"><p class="location-readout" id="locationReadout" aria-live="polite"></p><button type="button" class="button" id="pinMapCenter">${icon("pin")} Marcar el centro del mapa</button></div>
    <details class="coordinate-details"><summary>Ingresar coordenadas manualmente</summary>
    <div class="coords"><label class="filter-label">Latitud<input class="field" type="number" name="lat" step="any" required min="${bounds.minLat}" max="${bounds.maxLat}" placeholder="9.99878"></label>
    <label class="filter-label">Longitud<input class="field" type="number" name="lng" step="any" required min="${bounds.minLng}" max="${bounds.maxLng}" placeholder="-84.11688"></label></div></details>
    <div class="map-extra"><p class="inline-note warning" id="duplicates" role="status" hidden></p></div>
    </div></section>
    <div class="report-submit"><p id="formError" class="inline-note error" role="alert" hidden></p>
      <div class="form-actions"><button class="button primary" type="submit">${icon("plus")} Enviar reporte</button>${link("inicio", "Volver al inicio", "")}</div></div>
    </form>`;
  sceneCleanup = RoadDiorama.mountArtwork(main.querySelector(".road-render--repair"), main.querySelector(".repair-diorama"), "repair");
  const form = document.querySelector("#reportForm");
  const image = document.querySelector("#photoPreview");
  const error = document.querySelector("#formError");
  const warning = document.querySelector("#duplicates");
  const { lat, lng, photo, place, description, title, severity } = form.elements;
  const draftState = document.querySelector("#draftState");
  const steps = ["Details", "Photo", "Location"].map(key => document.querySelector("#step" + key));
  const descriptionCount = document.querySelector("#descriptionCount");
  const locationReadout = document.querySelector("#locationReadout");
  const validCoords = (a, b) => a >= bounds.minLat && a <= bounds.maxLat && b >= bounds.minLng && b <= bounds.maxLng;
  function updateChecklist() {
    descriptionCount.textContent = description.value.length + " / 600";
    const complete = [
      title.value.trim().length >= 5 && place.value.trim().length >= 3 && description.value.trim().length >= 12,
      photo.files.length > 0 && photo.validity.valid,
      validCoords(lat.valueAsNumber, lng.valueAsNumber)
    ];
    const completed = complete.filter(Boolean).length;
    const locationText = complete[2] ? "Ubicación marcada. Tocá otro punto si necesitás corregirla." : "Falta marcar el lugar del hueco.";
    if (locationReadout.textContent !== locationText) locationReadout.textContent = locationText;
    document.querySelector("#reportProgress").value = completed;
    document.querySelector("#reportProgressLabel").textContent = completed + " de 3 pasos completos";
    for (const [index, step] of steps.entries()) {
      step.classList.toggle("complete", complete[index]);
      step.setAttribute("aria-label", step.textContent.trim() + (complete[index] ? ": completo" : ": pendiente"));
    }
  }
  const draftFields = () => ({ title: title.value, place: place.value, description: description.value,
    lat: lat.value, lng: lng.value, severity: severity.value });
  function saveDraft() {
    const fields = draftFields();
    const hasContent = [fields.title, fields.place, fields.description, fields.lat, fields.lng].some(Boolean) || fields.severity !== "medium";
    if (RoadData.writePreference("draft", hasContent ? fields : null)) {
      draftState.textContent = hasContent ? "Borrador guardado. La fotografía se vuelve a adjuntar al regresar." : "El texto y las coordenadas se guardan en este navegador.";
    }
  }
  form.addEventListener("input", event => {
    updateChecklist();
    if (event.target !== photo) saveDraft();
  });
  form.addEventListener("invalid", event => {
    if (event.target !== lat && event.target !== lng) return;
    if (event.target.closest("details").open) return;
    event.preventDefault();
    if (event.target === lat || lat.validity.valid) {
      locationReadout.textContent = "Marcá el hueco en el mapa o elegí un lugar cercano para continuar.";
      if (title.validity.valid && place.validity.valid && description.validity.valid && photo.validity.valid) document.querySelector("#placePick").focus();
    }
  }, true);
  function setError(message) {
    error.textContent = message;
    error.hidden = !message;
  }
  function warnNearby(a, b) {
    const nearby = reports.filter(item => item.status !== "done" && distanceMeters(a, b, item.lat, item.lng) <= 75);
    warning.textContent = nearby.length ? "Posibles duplicados a 75 m o menos: " + nearby.map(item => item.id).join(", ") + ". Revisá si se trata del mismo hueco." : "";
    warning.hidden = !nearby.length;
  }
  let leafletMarker;
  function setLocation(a, b, recenter) {
    if (!validCoords(a, b)) {
      notify("La ubicación está fuera del área configurada para esta demostración.");
      return;
    }
    lat.value = a.toFixed(5);
    lng.value = b.toFixed(5);
    leafletMarker?.setLatLng([a,b]).setOpacity(1);
    map.select(a, b, recenter);
    warnNearby(a, b);
    updateChecklist();
    saveDraft();
  }
  const map = mountMap(document.querySelector("#reportMap"), { zoom: 15, choose: setLocation });
  mapCleanup = map.destroy;
  const leafletPicker = main.querySelector("#leafletPicker");
  let leafletMap;
  if (leafletPicker && RoadData.spring) {
    leafletPicker.addEventListener("toggle", () => {
      if (!leafletPicker.open || !window.L) return;
      const pin = validCoords(lat.valueAsNumber,lng.valueAsNumber) ? [lat.valueAsNumber,lng.valueAsNumber] : null;
      if (!leafletMap) {
        const L = window.L;
        leafletMap = L.map(leafletPicker.querySelector(".final-map"),{ scrollWheelZoom:false }).setView(pin ?? center,15);
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{ maxZoom:18, attribution:"&copy; OpenStreetMap" }).addTo(leafletMap);
        leafletMarker = L.marker(pin ?? center,{ opacity:pin ? 1 : 0 }).addTo(leafletMap);
        leafletMap.on("click",({ latlng }) => setLocation(latlng.lat,latlng.lng,false));
      } else {
        if (pin) leafletMarker.setLatLng(pin).setOpacity(1);
        leafletMap.invalidateSize();
      }
    });
    mapCleanup = () => { leafletMap?.remove(); map.destroy(); };
  }
  document.querySelector("#pinMapCenter").addEventListener("click", () => map.markCenter());
  const draft = RoadData.readPreference("draft", null);
  if (draft && typeof draft === "object") {
    for (const field of [title, place, description, lat, lng, severity]) {
      if (typeof draft[field.name] === "string") field.value = draft[field.name];
    }
    if (!Object.hasOwn(severities, severity.value)) severity.value = "medium";
    if (validCoords(lat.valueAsNumber, lng.valueAsNumber)) {
      map.select(lat.valueAsNumber, lng.valueAsNumber, true);
      warnNearby(lat.valueAsNumber, lng.valueAsNumber);
    }
    draftState.textContent = "Borrador recuperado. Adjuntá una fotografía para enviarlo.";
  }
  document.querySelector("#useExample").addEventListener("click", () => {
    if (!title.value) title.value = "Hundimiento junto al paso peatonal";
    if (!place.value) place.value = "Costado este del Parque Nicolás Ulloa";
    if (!description.value) description.value = "El hundimiento ocupa una parte de la calzada cerca del cruce. Tiene agua acumulada y es difícil verlo de noche.";
    if (!validCoords(lat.valueAsNumber, lng.valueAsNumber)) setLocation(9.99860, -84.11642, true);
    updateChecklist();
    saveDraft();
    notify("Datos de ejemplo listos. Adjuntá una imagen de prueba.", "tap");
  });
  for (const field of [lat, lng]) {
    field.addEventListener("input", () => {
      const a = lat.valueAsNumber;
      const b = lng.valueAsNumber;
      if (validCoords(a, b)) {
        map.select(a, b, true);
        leafletMarker?.setLatLng([a,b]).setOpacity(1);
        warnNearby(a, b);
      } else {
        map.select(null, null, false);
        leafletMarker?.setOpacity(0);
        warning.hidden = true;
      }
    });
  }
  document.querySelector("#placePick").addEventListener("change", (event) => {
    if (event.target.value === "") return;
    const [name, a, b] = places[Number(event.target.value)];
    place.value = name;
    setLocation(a, b, true);
  });
  const geolocation = document.querySelector("#geo");
  geolocation.addEventListener("click", () => {
    if (!navigator.geolocation) {
      notify("La ubicación automática no está disponible. Usá el mapa o las referencias rápidas.");
      return;
    }
    geolocation.disabled = true;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        if (form.isConnected) setLocation(position.coords.latitude, position.coords.longitude, true);
        geolocation.disabled = false;
      },
      () => {
        if (form.isConnected) notify("No se pudo acceder a tu ubicación. Podés marcarla manualmente.");
        geolocation.disabled = false;
      },
      { timeout: 8000 }
    );
  });
  photo.addEventListener("change", async () => {
    const file = photo.files[0];
    if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
    photoPreviewUrl = null;
    image.hidden = true;
    photo.setCustomValidity("");
    if (!file) {
      updateChecklist();
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
      photo.setCustomValidity("Seleccioná una imagen JPG, PNG o WebP de hasta 8 MB.");
      photo.reportValidity();
      updateChecklist();
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    photoPreviewUrl = previewUrl;
    image.src = previewUrl;
    try {
      await image.decode();
      if (photoPreviewUrl !== previewUrl || !form.isConnected) return;
      image.hidden = false;
    } catch {
      if (photoPreviewUrl !== previewUrl || !form.isConnected) return;
      URL.revokeObjectURL(previewUrl);
      photoPreviewUrl = null;
      image.removeAttribute("src");
      photo.setCustomValidity("Elegí una fotografía que el navegador pueda abrir.");
      photo.reportValidity();
    }
    updateChecklist();
  });
  let pendingReport;
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submit = form.querySelector("[type=submit]");
    if (submit.disabled) return;
    const data = new FormData(form);
    const submittedDraft = draftFields();
    const submittedPhoto = photo.files[0];
    const title = data.get("title").trim();
    const description = data.get("description").trim();
    const reference = data.get("place").trim();
    if (title.length < 5 || description.length < 12 || reference.length < 3) {
      setError("Revisá que el título tenga al menos 5 caracteres, la referencia 3 y la descripción 12.");
      return;
    }
    setError("");
    const originalLabel = submit.innerHTML;
    submit.disabled = true;
    submit.textContent = "Guardando reporte…";
    try {
      const compressed = await compressImage(data.get("photo"));
      if (!form.isConnected) return;
      const created = new Date().toISOString();
      const fields = {
        title, description, place: reference, lat: Number(data.get("lat")), lng: Number(data.get("lng")), severity: data.get("severity"),
        photo: compressed
      };
      if (!pendingReport || Object.keys(fields).some(key => pendingReport[key] !== fields[key])) {
        pendingReport = { ...fields, id:RoadData.id() };
      }
      const record = { ...pendingReport,
        status: "pending", mine: true, created,
        actor: profileName("citizen"), history: [{ status: "pending", at: created, actor: profileName("citizen") + " · demo" }]
      };
      const saved = await RoadData.create(record, seed);
      mergeReport(saved);
      lastCreated = saved.id;
      const unchanged = sameDraft(submittedDraft, draftFields()) && photo.files[0] === submittedPhoto;
      if (sameDraft(submittedDraft, RoadData.readPreference("draft", null)) && (!form.isConnected || unchanged)) {
        RoadData.writePreference("draft", null);
      }
      if (form.isConnected && location.hash === "#reportar" && unchanged) {
        Object.assign(listingFilters.reportes, { term: "", status: "", severity: "", order: "recent", tracked: false });
        location.hash = "reportes";
      } else if (activePage !== "reportar") {
        refreshQueued = true;
        flushRefresh();
      }
      notify("Se guardó el reporte " + saved.id + ".", "success");
    } catch (error) {
      const message = error.message || "No se pudo guardar el reporte.";
      if (form.isConnected) setError(message);
      else notify(message, "warning");
    } finally {
      submit.disabled = false;
      submit.innerHTML = originalLabel;
    }
  });
  updateChecklist();
}

async function compressImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error("Elegí una fotografía que el navegador pueda abrir.");
    }
    const ratio = Math.min(1, 840 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("El navegador no pudo preparar la fotografía.");
    for (const [size, quality] of [[1,.72],[1,.55],[.78,.55],[.58,.5]]) {
      canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio * size));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio * size));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      const jpeg = canvas.toDataURL("image/jpeg", quality);
      if (jpeg.startsWith("data:image/jpeg;base64,") && jpeg.length <= 550_000) return jpeg;
    }
    throw new Error("No se pudo reducir la foto. Elegí una imagen de menor tamaño.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function distanceMeters(a, b, c, d) {
  return RoadAtlas.distance([a,b], [c,d]);
}

function openLinkedReport() {
  if (!pendingReportLink || !initialData || document.querySelector("#signalIntro").open ||
      detail.open || cityPreview.open || immersiveMap.open) return;
  const id = pendingReportLink;
  pendingReportLink = "";
  if (reports.some(item => item.id === id)) openDetail(id);
  else notify("No se encontró el reporte " + id + ".", "warning");
}

function openDetail(id) {
  const record = reports.find(item => item.id === id);
  if (!record) return;
  const hasPhoto = /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(record.photo);
  detail.setAttribute("aria-labelledby", "dialogTitle");
  detail.innerHTML = `<header class="dialog-head"><div><span class="case-id">${e(record.id)}</span> ${pill(record.status)}<h2 id="dialogTitle">${e(record.title)}</h2></div>
    <div class="dialog-actions"><button type="button" class="icon-button" data-track aria-label="Guardar en seguimiento" aria-pressed="${watchlist.has(id)}">${icon("star")}</button><button type="button" class="icon-button" data-copy aria-label="Copiar código">${icon("copy")}</button><button type="button" class="icon-button" data-print aria-label="Imprimir detalle">${icon("print")}</button>
    <button type="button" class="icon-button" data-close aria-label="Cerrar detalle">${icon("x")}</button></div></header>
    <div class="dialog-body"><dl class="case-meta">
      <div><dt>Ubicación</dt><dd>${e(record.place)}</dd></div><div><dt>Fecha de registro</dt><dd>${dateFormat.format(new Date(record.created))}</dd></div>
      <div><dt>Coordenadas</dt><dd>${record.lat.toFixed(5)}, ${record.lng.toFixed(5)}</dd></div>
      <div><dt>Impacto registrado</dt><dd><span class="impact ${severityOf(record)}">${severities[severityOf(record)]}</span></dd></div></dl>
    <div><h3>Descripción</h3><p>${e(record.description)}</p></div>
    ${hasPhoto ? `<img src="${e(record.photo)}" alt="Fotografía del hueco reportado">` : record.hasPhoto ? `<p class="inline-note" data-photo="${e(id)}">Cargando fotografía…</p>` : `<p class="inline-note">Este registro de ejemplo no tiene una fotografía adjunta.</p>`}
    <div class="case-map-links"><button type="button" class="button" data-open-case-map>${icon("map")} Ubicar en el mapa</button><button type="button" class="button" data-open-case-city>${icon("compass")} Ver en 3D</button>
    ${RoadData.spring ? `<button type="button" class="button" data-share-case>${icon("copy")} Compartir ficha</button>` : ""}</div>
    <div><h3>Historial de atención</h3><ol class="timeline">${record.history.map(entry => `<li>
      <strong>${entry.type === "note" ? "Nota de seguimiento" : statuses[entry.status].name}</strong>
      <small>${timeFormat.format(new Date(entry.at))} · ${e(entry.actor)}</small>${entry.note ? `<p>${e(entry.note)}</p>` : ""}
    </li>`).join("")}</ol><button type="button" class="button flat" data-chronicle-jump>${icon("clock")} Ver en el mapa histórico</button></div>
    ${activePage === "municipal" ? `<form id="changeStatus" class="form-body" style="padding:0"><label>Actualizar estado<select name="status">
    ${Object.entries(statuses).map(([key, value]) => `<option value="${key}" ${key === record.status ? "selected" : ""}>${value.name}</option>`).join("")}
    </select></label><label>Nota de seguimiento <span class="help">Opcional · Visible en el historial ciudadano</span>
    <textarea name="note" maxlength="300" rows="2" placeholder="Ej. Se verificó la ubicación del hueco."></textarea></label>
    <div><button class="button primary" type="submit">Guardar actualización</button></div></form>` : ""}</div>`;
  detail.querySelector("[data-close]").addEventListener("click", () => detail.close());
  detail.querySelector("[data-open-case-map]").addEventListener("click", () => {
    detail.close();
    if (immersiveMap.open) immersiveMap.close();
    locateInExplorer(id);
  });
  detail.querySelector("[data-open-case-city]").addEventListener("click", () => {
    detail.close();
    openCityPreview(null,id);
  });
  detail.querySelector("[data-chronicle-jump]").addEventListener("click", () => {
    chronicleState.report = id;
    detail.close();
    if (activePage === "historia") render(true);
    else location.hash = "historia";
  });
  detail.querySelector("[data-share-case]")?.addEventListener("click", async event => {
    const control = event.currentTarget;
    const target = new URL("/", location.href);
    target.searchParams.set("reporte", id);
    target.hash = "visor";
    try {
      await navigator.clipboard.writeText(target.href);
      if (control.isConnected) notify("Enlace de la ficha copiado.", "success");
    } catch {
      if (!control.isConnected) return;
      let field = detail.querySelector("[data-share-url]");
      if (!field) {
        field = document.createElement("input");
        field.className = "field";
        field.readOnly = true;
        field.dataset.shareUrl = "";
        field.setAttribute("aria-label", "Enlace de la ficha");
        control.closest(".case-map-links").after(field);
      }
      field.value = target.href;
      field.focus();
      field.select();
    }
  });
  detail.querySelector("[data-print]").addEventListener("click", () => window.print());
  detail.querySelector("[data-copy]").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(id);
      notify("Código copiado: " + id, "success");
    } catch {
      const code = detail.querySelector(".case-id");
      const range = document.createRange();
      range.selectNodeContents(code);
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
      notify("Seleccioné el código para que podás copiarlo.");
    }
  });
  detail.querySelector("[data-track]").addEventListener("click", event => {
    const saved = !watchlist.has(id);
    if (saved) watchlist.add(id);
    else watchlist.delete(id);
    const persisted = RoadData.writePreference("watchlist", [...watchlist]);
    followChanged = true;
    event.currentTarget.setAttribute("aria-pressed", String(saved));
    notify(saved ? (persisted ? "Reporte guardado en seguimiento." : "Reporte guardado para esta sesión.") : "Reporte retirado del seguimiento.", "tap");
  });
  const photoTarget = detail.querySelector("[data-photo]");
  if (photoTarget) {
    RoadData.photo(id).then(photo => {
      if (!photoTarget.isConnected) return;
      if (!/^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(photo)) {
        photoTarget.textContent = "El reporte no tiene una fotografía disponible.";
        return;
      }
      const image = new Image();
      image.alt = "Fotografía del hueco reportado";
      image.addEventListener("error", () => {
        photoTarget.textContent = "No se pudo mostrar la fotografía.";
        image.replaceWith(photoTarget);
      }, { once: true });
      image.src = photo;
      photoTarget.replaceWith(image);
    }).catch(() => { photoTarget.textContent = "No se pudo cargar la fotografía."; });
  }
  detail.querySelector("#changeStatus")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const editor = event.currentTarget;
    const data = new FormData(editor);
    const status = data.get("status");
    const note = data.get("note").trim();
    const current = reports.find(item => item.id === id);
    if (!current || !Object.hasOwn(statuses, status)) return;
    if (current.version !== record.version || current.status !== record.status || current.history.length !== record.history.length) {
      notify("Este caso cambió mientras lo tenías abierto. Copiá tu nota y volvé a abrir la ficha.", "warning");
      return;
    }
    if (status === current.status && !note) {
      notify("Elegí un estado distinto o escribí una nota de seguimiento.", "warning");
      return;
    }
    const entry = { status, at: new Date().toISOString(), actor: profileName("staff") + " · demo", note, type: status === current.status ? "note" : "status" };
    const next = { ...current, status, history: [...current.history, entry] };
    const button = editor.querySelector("[type=submit]");
    if (button.disabled) return;
    button.disabled = true;
    try {
      mergeReport(await RoadData.update(next, entry, current.version, seed));
      if (activePage === "municipal") {
        const stillEditing = detail.open && editor.isConnected;
        if (!detail.open || stillEditing) render(false);
        if (stillEditing) openDetail(id);
        if (detail.open && !stillEditing) refreshQueued = true;
      }
      notify("Se guardó la actualización de " + id + ".", "success");
    } catch (error) {
      if (error.code === "report_conflict") {
        notify("Este caso cambió en otro dispositivo. Copiá tu nota y volvé a abrir la ficha.", "warning");
        void refresh();
      } else notify(error.message || "No se pudo guardar el cambio.", "warning");
    } finally {
      button.disabled = false;
    }
  });
  if (!detail.open) detail.showModal();
}

function mountMap(element, settings) {
  let locationCenter = [...(settings.camera?.center ?? center)];
  let zoom = settings.camera?.zoom ?? settings.zoom ?? 14;
  let records = settings.records ?? [];
  let projectedZoom;
  let projectedRecords;
  let selection = null;
  let userPoint = null;
  let focused = "";
  let layerMode = "points";
  let showNames = false;
  let measuring = false;
  let measurement = settings.distance ?? [];
  let inspection = "";
  let drag = null;
  let pinch = null;
  let lastWheel = -Infinity;
  const pointers = new Map();
  let mapFrame;
  const tiles = new Map();
  const markers = new Map();
  element.tabIndex = 0;
  element.classList.toggle("atlas-explorer", Boolean(settings.explorer));
  const initialStyle = RoadData.readPreference("atlasPalette", "street");
  element.dataset.atlas = initialStyle === "night" ? "night" : "street";
  if (!element.hasAttribute("aria-label")) element.setAttribute("aria-label","Mapa interactivo");
  if (!element.hasAttribute("role")) element.setAttribute("role","region");
  element.innerHTML = `<div class="map-layer" aria-hidden="true"></div><div class="map-layer atlas-halos" aria-hidden="true"></div><div class="map-layer atlas-references" aria-hidden="true"></div><div class="map-layer atlas-markers"></div>
    <svg class="atlas-distance" aria-hidden="true"><line/><circle r="7"/><circle r="7"/></svg>
    <div class="atlas-target" aria-hidden="true"></div>
    <span class="atlas-user-dot" title="Tu ubicación aproximada" aria-hidden="true" hidden></span>
    <span class="map-fallback" hidden></span>
    <div class="atlas-toolbar"><div class="atlas-palette" role="group" aria-label="Apariencia del mapa"><button type="button" class="map-filter" data-map-style="street">Calles</button><button type="button" class="map-filter" data-map-style="night">Noche</button></div>
    ${settings.explorer ? `<div class="atlas-tools" role="group" aria-label="Herramientas del mapa">
      <button type="button" class="map-filter" data-measure aria-pressed="false">${icon("measure")} Medir</button>
      <button type="button" class="map-filter" data-layers aria-expanded="false">${icon("layers")} Capas</button>
      <button type="button" class="map-filter" data-expand-map aria-haspopup="dialog">${icon("expand")} Ampliar</button></div>` : ""}</div>
    <div class="map-ctrl">
      <button type="button" class="icon-button" data-zoom="1" aria-label="Acercar mapa" title="Acercar (+)">${icon("plus")}</button>
      <button type="button" class="icon-button" data-zoom="-1" aria-label="Alejar mapa" title="Alejar (−)">${icon("minus")}</button>
      <button type="button" class="icon-button" data-reset aria-label="Centrar mapa en Heredia" title="Centrar en Heredia">${icon("compass")}</button>
      ${settings.choose ? "" : '<button type="button" class="icon-button" data-fit aria-label="Encuadrar los reportes visibles" title="Ver todos los resultados">' + icon("map") + '</button>'}
    </div><div class="atlas-instruments"><span data-scale></span><span data-center></span>${settings.explorer ? '<span data-map-visible></span>' : ""}</div>
    <output class="atlas-measure-readout" role="status" hidden></output>
    ${settings.explorer ? `<div class="atlas-layers" hidden><strong>Qué mostrar</strong><label>Reportes<select data-layer-mode><option value="points">Marcadores</option><option value="density">Concentración de reportes</option><option value="impact">Resaltar impacto alto</option></select></label><label class="atlas-checkbox"><input type="checkbox" data-map-names> Lugares de referencia</label><p data-layer-hint>Los marcadores se agrupan cuando están cerca.</p></div>` : ""}
    <aside class="atlas-inspection" aria-label="Reporte seleccionado" hidden></aside>
    <div class="atlas-cluster-panel" hidden></div>
    <a class="map-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>`;
  const [tileLayer, haloLayer, references, markerLayer] = element.querySelectorAll(".map-layer");
  const fallback = element.querySelector(".map-fallback");
  const clusterPanel = element.querySelector(".atlas-cluster-panel");
  const fitButton = element.querySelector("[data-fit]");
  const scaleLabel = element.querySelector("[data-scale]");
  const centerLabel = element.querySelector("[data-center]");
  const paletteButtons = [...element.querySelectorAll("[data-map-style]")];
  const measureButton = element.querySelector("[data-measure]");
  const measureReadout = element.querySelector(".atlas-measure-readout");
  const [distanceLine, ...distancePoints] = element.querySelector(".atlas-distance").children;
  const inspector = element.querySelector(".atlas-inspection");
  const userDot = element.querySelector(".atlas-user-dot");
  const visibleReadout = element.querySelector("[data-map-visible]");
  const layerPanel = element.querySelector(".atlas-layers");
  const layerButton = element.querySelector("[data-layers]");
  const expandButton = element.querySelector("[data-expand-map]");
  const parent = element.parentElement;
  const nextSibling = element.nextSibling;
  function restoreMap() {
    if (!immersiveMap.contains(element)) return;
    parent.insertBefore(element, nextSibling);
    scheduleLayout();
    if (expandButton?.isConnected && !detail.open && !cityPreview.open) expandButton.focus({ preventScroll:true });
  }
  function closeExpanded() { if (immersiveMap.open && immersiveMap.contains(element)) immersiveMap.close(); }
  if (expandButton && typeof immersiveMap.showModal === "function") {
    expandButton.addEventListener("click", () => {
      if (immersiveMap.open) return;
      immersiveMap.querySelector(".immersive-map-stage").append(element);
      immersiveMap.showModal();
      scheduleLayout();
      playCue("map");
    });
    immersiveMap.addEventListener("close", restoreMap);
  } else if (expandButton) expandButton.hidden = true;
  const projection = (lat, lng) => RoadAtlas.project(lat, lng, zoom);
  const unproject = (x, y) => RoadAtlas.unproject(x, y, zoom);
  const labelNodes = places.map(([name]) => {
    const node = document.createElement("span");
    node.textContent = name;
    references.append(node);
    return node;
  });
  const haloNodes = new Map();
  function markPalette() {
    for (const button of paletteButtons) button.setAttribute("aria-pressed", String(button.dataset.mapStyle === element.dataset.atlas));
  }
  markPalette();
  function updateTileStatus() {
    const active = [...tiles.values()];
    const failed = active.filter(image => image.dataset.tileState === "failed").length;
    fallback.hidden = failed === 0;
    if (failed) {
      const label = failed === active.length ? "Mapa base sin conexión. Los marcadores siguen disponibles." : "Algunas calles no pudieron cargarse.";
      if (fallback.textContent !== label) fallback.textContent = label;
    }
    references.classList.toggle("is-fallback", showNames || (failed > 0 && failed === active.length));
  }
  function setLayerPanel(open) {
    if (!layerPanel) return;
    layerPanel.hidden = !open;
    layerButton.setAttribute("aria-expanded", String(open));
  }
  function markPoint(point) {
    if (!measuring) {
      settings.choose?.(...point, false);
      return;
    }
    if (measurement.length === 2) measurement = [];
    measurement.push(point);
    const [first,second] = measurement;
    measureReadout.textContent = second
      ? RoadAtlas.distanceLabel(RoadAtlas.distance(first, second)) + " en línea recta. Tocá otro punto para volver a medir."
      : "Primer punto marcado. Elegí el segundo.";
    layout();
    playCue("map");
  }
  function setMeasuring(value) {
    measuring = value;
    measurement = [];
    measureButton?.setAttribute("aria-pressed", String(value));
    element.classList.toggle("atlas-measuring", value);
    measureReadout.hidden = !value;
    measureReadout.textContent = value ? "Elegí dos puntos. Con teclado, usá las flechas y Enter." : "";
    inspector.hidden = true;
    inspection = "";
    setLayerPanel(false);
    layout();
  }
  function inspect(id) {
    const item = settings.explorer && records.find(record => record.id === id);
    inspection = item ? id : "";
    inspector.hidden = !item;
    if (!item) { focused = ""; return; }
    clusterPanel.hidden = true;
    focused = id;
    const place = e(item.place);
    inspector.innerHTML = `<header><span>${pill(item.status)}</span><button type="button" class="icon-button" data-dismiss-inspect aria-label="Cerrar vista rápida">${icon("x")}</button></header>
      <strong>${e(item.title)}</strong><small>${place}</small>
      <div class="atlas-inspect-actions"><button type="button" class="button primary" data-inspect-open>Ver ficha</button><button type="button" class="button" data-inspect-city>Ver en 3D</button></div>`;
    settings.onInspect?.(id);
  }
  function tileCoordinates(event) {
    const rect = element.getBoundingClientRect();
    return [event.clientX - rect.left - element.clientWidth / 2, event.clientY - rect.top - element.clientHeight / 2];
  }
  function anchoredZoom(amount, offset = [0,0]) {
    const next = RoadAtlas.clamp(zoom + amount, RoadAtlas.MIN, RoadAtlas.MAX);
    if (zoom === next) return;
    locationCenter = RoadAtlas.zoomAround(locationCenter, zoom, next, ...offset);
    zoom = next;
    scheduleLayout();
  }
  function scheduleLayout() {
    if (mapFrame !== undefined) return;
    mapFrame = requestAnimationFrame(() => {
      mapFrame = undefined;
      layout();
    });
  }
  function layout() {
    const width = element.clientWidth;
    const height = element.clientHeight;
    if (!width || !height) return;
    const midpoint = projection(...locationCenter);
    const left = midpoint[0] - width / 2;
    const top = midpoint[1] - height / 2;
    const usedTiles = new Set();
    for (let x = Math.floor(left / 256); x <= Math.floor((left + width - 1) / 256); x++) {
      for (let y = Math.floor(top / 256); y <= Math.floor((top + height - 1) / 256); y++) {
        const tileNumber = 2 ** zoom;
        if (y < 0 || y >= tileNumber) continue;
        const key = zoom + "/" + x + "/" + y;
        usedTiles.add(key);
        let image = tiles.get(key);
        if (!image) {
          image = document.createElement("img");
          image.alt = "";
          image.draggable = false;
          image.referrerPolicy = "strict-origin-when-cross-origin";
          image.addEventListener("error", () => {
            image.dataset.tileState = "failed";
            image.hidden = true;
            if (tiles.get(key) === image) updateTileStatus();
          });
          image.addEventListener("load", () => {
            image.dataset.tileState = "loaded";
            if (tiles.get(key) === image) updateTileStatus();
          });
          image.src = "https://tile.openstreetmap.org/" + zoom + "/" + ((x % tileNumber + tileNumber) % tileNumber) + "/" + y + ".png";
          tiles.set(key, image);
          tileLayer.append(image);
        }
        image.style.left = Math.round(x * 256 - left) + "px";
        image.style.top = Math.round(y * 256 - top) + "px";
      }
    }
    for (const [key, image] of tiles) {
      if (!usedTiles.has(key)) {
        image.remove();
        tiles.delete(key);
      }
    }
    updateTileStatus();
    if (!projectedRecords || projectedZoom !== zoom) {
      projectedZoom = zoom;
      projectedRecords = records.filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lng)).map(item => {
        const [x,y] = projection(item.lat,item.lng);
        return {item,x,y};
      });
    }
    const displayed = projectedRecords.map(({item,x,y}) => {
      return { item, x: x - left, y: y - top };
    }).filter(point => point.x >= -10 && point.x <= width + 10 && point.y >= -10 && point.y <= height + 10);
    if (visibleReadout) {
      const summary = displayed.length + " de " + records.length + " en vista";
      if (visibleReadout.textContent !== summary) visibleReadout.textContent = summary;
    }
    settings.onViewport?.(displayed,{center:[...locationCenter],zoom});
    if (userPoint) {
      const [x,y] = projection(...userPoint);
      userDot.style.left = x-left + "px";
      userDot.style.top = y-top + "px";
      userDot.hidden = false;
    }
    const groups = RoadAtlas.cluster(displayed, zoom >= 17 ? 28 : zoom >= 16 ? 34 : 42);
    if (selection) {
      const [x,y] = projection(...selection);
      groups.push({ x:x-left, y:y-top, items:[{ id:"selection", status:"selected" }] });
    }
    const distances = measurement.map(point => projection(...point));
    const setAttributes = (node, properties) => {
      for (const [key,value] of Object.entries(properties)) node.setAttribute(key, value);
    };
    distanceLine.style.display = distances.length === 2 ? "" : "none";
    if (distances.length === 2) {
      const [[a,b],[c,d]] = distances;
      setAttributes(distanceLine,{ x1:a-left, y1:b-top, x2:c-left, y2:d-top });
    }
    for (const [index,point] of distancePoints.entries()) {
      const xy = distances[index];
      point.style.display = xy ? "" : "none";
      if (xy) setAttributes(point,{ cx:xy[0]-left, cy:xy[1]-top });
    }
    for (const [i, [,lat,lng]] of places.entries()) {
      const [x,y] = projection(lat,lng);
      labelNodes[i].style.transform = "translate(" + (x-left) + "px," + (y-top) + "px)";
    }
    const visibleHalos = new Set();
    if (layerMode !== "points") for (const {item,x,y} of displayed) {
      if (layerMode === "impact" && (item.status === "done" || severityOf(item) !== "high")) continue;
      visibleHalos.add(item.id);
      let halo = haloNodes.get(item.id);
      if (!halo) {
        halo = document.createElement("i");
        haloNodes.set(item.id,halo);
        haloLayer.append(halo);
      }
      halo.style.left = x + "px";
      halo.style.top = y + "px";
    }
    for (const [id,halo] of haloNodes) if (!visibleHalos.has(id)) {
      halo.remove();
      haloNodes.delete(id);
    }
    const usedMarkers = new Set();
    for (const group of groups) {
      const item = group.items[0];
      const isGroup = group.items.length > 1;
      const key = group.items.map(record => record.id + ":" + record.status).join(",");
      usedMarkers.add(key);
      let marker = markers.get(key);
      if (!marker) {
        const selected = item.id === "selection";
        marker = document.createElement(selected ? "span" : "button");
        marker.className = "map-marker " + (isGroup ? "atlas-group" : item.status);
        let groupLabel = "";
        if (isGroup) {
          const { paint, counts, lead } = RoadAtlas.composition(group.items);
          marker.style.setProperty("--cluster-colors", paint ?? "#b1c5e2");
          marker.innerHTML = '<span class="cluster-face"><span class="cluster-glyph">' + icon(lead) +
            '</span><strong class="cluster-total">' + group.items.length + '</strong><i class="cluster-meter" aria-hidden="true"></i></span>';
          const breakdown = [[counts.pending,counts.pending === 1 ? "pendiente" : "pendientes"],[counts.progress,"en proceso"],[counts.done,counts.done === 1 ? "resuelto" : "resueltos"]]
            .filter(([count]) => count).map(([count,label]) => count + " " + label).join(", ");
          groupLabel = group.items.length + " reportes cercanos: " + breakdown;
          marker.title = groupLabel;
        } else {
          marker.innerHTML = '<span class="pin-glyph">' + icon(selected ? "pin" : RoadAtlas.glyph(item.status)) + '</span>';
        }
        marker.setAttribute("aria-label", isGroup ? groupLabel : selected ? "Ubicación seleccionada" : item.id + ": " + item.title + ", " + statuses[item.status].name);
        if (!selected) {
          marker.type = "button";
          if (!isGroup) marker.title = item.title;
          marker.addEventListener("click", () => {
            if (measuring) {
              const [x,y] = clusterPoint(marker);
              markPoint(unproject(x,y));
              return;
            }
            if (!isGroup) {
              clusterPanel.hidden = true;
              if (settings.explorer) { inspect(item.id); layout(); inspector.querySelector("[data-inspect-open]").focus({ preventScroll:true }); }
              else settings.open?.(item.id);
              return;
            }
            clusterPanel.innerHTML = '<header><strong>Reportes cercanos</strong><button class="icon-button" type="button" data-close-cluster aria-label="Cerrar lista">×</button></header>' +
              group.items.map(record => `<button class="atlas-cluster-item" type="button" data-cluster-id="${e(record.id)}"><strong>${e(record.title)}</strong><span>${e(record.id)} · ${statuses[record.status].name}</span></button>`).join("");
            clusterPanel.hidden = false;
            clusterPanel.querySelector("button").focus();
            clusterPanel.onkeydown = event => {
              if (event.key === "Escape") { clusterPanel.hidden = true; marker.focus(); }
            };
            clusterPanel.onclick = event => {
              const close = event.target.closest("[data-close-cluster]");
              const report = event.target.closest("[data-cluster-id]");
              if (close || report) {
                clusterPanel.hidden = true;
                if (close) marker.focus();
                if (report) {
                  if (settings.explorer) { inspect(report.dataset.clusterId); layout(); inspector.querySelector("[data-inspect-open]").focus({ preventScroll:true }); }
                  else settings.open?.(report.dataset.clusterId);
                }
              }
            };
          });
        }
        markers.set(key, marker);
        markerLayer.append(marker);
      }
      marker.classList.toggle("atlas-focused", group.items.some(record => record.id === focused));
      marker.style.left = group.x + "px";
      marker.style.top = group.y + "px";
    }
    for (const [id, marker] of markers) {
      if (!usedMarkers.has(id)) {
        marker.remove();
        markers.delete(id);
      }
    }
    element.querySelector('[data-zoom="1"]').disabled = zoom >= RoadAtlas.MAX;
    element.querySelector('[data-zoom="-1"]').disabled = zoom <= RoadAtlas.MIN;
    if (fitButton) fitButton.disabled = records.length === 0;
    const scale = RoadAtlas.scale(locationCenter[0], zoom);
    scaleLabel.style.width = Math.round(scale.pixels) + "px";
    scaleLabel.textContent = scale.text;
    centerLabel.textContent = locationCenter[0].toFixed(4) + "°, " + locationCenter[1].toFixed(4) + "°";
  }
  function clusterPoint(marker) {
    const [x,y] = projection(...locationCenter);
    return [x - element.clientWidth / 2 + parseFloat(marker.style.left), y - element.clientHeight / 2 + parseFloat(marker.style.top)];
  }
  function centerOn(lat,lng,id) {
    if (settings.explorer) inspect(id);
    focused = id || "";
    locationCenter = [lat,lng];
    zoom = Math.max(16,zoom);
    layout();
  }
  element.addEventListener("click", (event) => {
    const control = event.target.closest("[data-zoom], [data-reset], [data-map-style], [data-fit], [data-layers], [data-measure], [data-dismiss-inspect], [data-inspect-open], [data-inspect-city]");
    if (!control) return;
    playCue("map");
    if (control === layerButton) {
      setLayerPanel(layerPanel.hidden);
      return;
    }
    if (control === measureButton) {
      setMeasuring(!measuring);
      if (measuring) element.focus({ preventScroll:true });
      return;
    }
    if (control.hasAttribute("data-dismiss-inspect")) {
      const selected = element.querySelector(".atlas-focused");
      inspect("");
      selected?.focus({ preventScroll:true });
      layout();
      return;
    }
    if (control.hasAttribute("data-inspect-open")) { settings.open?.(inspection); return; }
    if (control.hasAttribute("data-inspect-city")) {
      settings.city?.(inspection);
      return;
    }
    if (control.dataset.mapStyle) {
      element.dataset.atlas = control.dataset.mapStyle;
      RoadData.writePreference("atlasPalette", control.dataset.mapStyle);
      markPalette();
      return;
    }
    clusterPanel.hidden = true;
    if (control === fitButton) {
      fitView();
      return;
    }
    if (control.hasAttribute("data-reset")) {
      locationCenter = [...center];
      zoom = settings.zoom ?? 14;
    } else {
      zoom = RoadAtlas.clamp(zoom + Number(control.dataset.zoom), RoadAtlas.MIN, RoadAtlas.MAX);
    }
    layout();
  });
  layerPanel?.addEventListener("change", event => {
    if (event.target.matches("[data-layer-mode]")) {
      layerMode = event.target.value;
      element.dataset.atlasLayer = layerMode;
      layerPanel.querySelector("[data-layer-hint]").textContent = {
        points:"Los marcadores se agrupan cuando están cerca.",
        density:"El brillo aumenta donde coinciden más reportes visibles.",
        impact:"El halo resalta los casos abiertos de impacto alto."
      }[layerMode];
    } else if (event.target.matches("[data-map-names]")) showNames = event.target.checked;
    layout();
  });
  function fitView() {
    const candidates = pendingFit && Array.isArray(settings.fit) ? settings.fit : records;
    const fitted = RoadAtlas.fit(candidates.filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lng)), element.clientWidth, element.clientHeight);
    if (fitted) { locationCenter = fitted.center; zoom = fitted.zoom; }
    layout();
  }
  element.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && layerPanel && !layerPanel.hidden) {
      event.preventDefault();
      setLayerPanel(false);
      layerButton.focus();
      return;
    }
    if (event.key === "Escape" && measuring) {
      event.preventDefault();
      setMeasuring(false);
      measureButton.focus();
      return;
    }
    if (event.target !== element) return;
    if (event.key === "+" || event.key === "=" || event.key === "-") {
      event.preventDefault();
      zoom = RoadAtlas.clamp(zoom + (event.key === "-" ? -1 : 1), RoadAtlas.MIN, RoadAtlas.MAX);
      layout();
    }
    const movement = { ArrowLeft: [-70, 0], ArrowRight: [70, 0], ArrowUp: [0, -70], ArrowDown: [0, 70] }[event.key];
    if (movement) {
      event.preventDefault();
      const [x, y] = projection(...locationCenter);
      locationCenter = unproject(x + movement[0], y + movement[1]);
      layout();
    }
    if (event.key === "Enter" && (settings.choose || measuring)) {
      event.preventDefault();
      markPoint([...locationCenter]);
    }
  });
  if (settings.explorer) {
    element.addEventListener("dblclick", event => {
      if (measuring || event.target.closest("button,a,select,input,.atlas-layers,.atlas-inspection")) return;
      anchoredZoom(1, tileCoordinates(event));
      playCue("map");
    });
    element.addEventListener("wheel", event => {
      if (event.ctrlKey || event.metaKey || event.target.closest(".atlas-layers,.atlas-cluster-panel,.atlas-inspection")) return;
      if (!immersiveMap.contains(element) && document.activeElement !== element && !event.shiftKey) return;
      event.preventDefault();
      if (event.timeStamp - lastWheel < 160 || !event.deltaY) return;
      lastWheel = event.timeStamp;
      anchoredZoom(event.deltaY < 0 ? 1 : -1, tileCoordinates(event));
    }, { passive:false });
  }
  element.addEventListener("pointerdown", (event) => {
    if (pointers.size >= 2 || event.button !== 0 || event.target.closest("button,a,input,select,label,.atlas-cluster-panel,.atlas-layers,.atlas-inspection")) return;
    clusterPanel.hidden = true;
    setLayerPanel(false);
    const point = tileCoordinates(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 1) {
      drag = { start:point, midpoint:projection(...locationCenter), moved:false };
    } else {
      const [a,b] = pointers.values();
      const target = gesture(a,b);
      const [x,y] = projection(...locationCenter);
      pinch = { size:Math.max(8,target.size), origin:unproject(x+target.x,y+target.y), zoom };
      drag = null;
    }
    element.setPointerCapture(event.pointerId);
  });
  function gesture(a,b) {
    return { size:Math.hypot(a[0]-b[0],a[1]-b[1]), x:(a[0]+b[0])/2, y:(a[1]+b[1])/2 };
  }
  element.addEventListener("pointermove", (event) => {
    if (!pointers.has(event.pointerId)) return;
    const point = tileCoordinates(event);
    pointers.set(event.pointerId, point);
    if (pinch && pointers.size === 2) {
      const [a,b] = pointers.values();
      const next = gesture(a,b);
      zoom = RoadAtlas.clamp(pinch.zoom + Math.round(Math.log2(Math.max(8,next.size)/pinch.size)), RoadAtlas.MIN, RoadAtlas.MAX);
      const [x,y] = projection(...pinch.origin);
      locationCenter = unproject(x-next.x,y-next.y);
      scheduleLayout();
      return;
    }
    if (!drag) return;
    const dx = point[0] - drag.start[0];
    const dy = point[1] - drag.start[1];
    if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    drag.moved = true;
    element.classList.add("is-dragging");
    locationCenter = unproject(drag.midpoint[0] - dx, drag.midpoint[1] - dy);
    scheduleLayout();
  });
  element.addEventListener("pointerup", (event) => {
    if (!pointers.has(event.pointerId)) return;
    if (drag && !drag.moved && (settings.choose || measuring)) {
      const [offsetX,offsetY] = tileCoordinates(event);
      const [x, y] = projection(...locationCenter);
      markPoint(unproject(x+offsetX, y+offsetY));
    }
    cancelDrag(event);
  });
  function cancelDrag(event) {
    if (!pointers.delete(event.pointerId)) return;
    pinch = null;
    const remaining = pointers.values().next().value;
    drag = remaining ? { start:remaining, midpoint:projection(...locationCenter), moved:true } : null;
    element.classList.remove("is-dragging");
  }
  element.addEventListener("pointercancel", cancelDrag);
  element.addEventListener("lostpointercapture", cancelDrag);
  let pendingFit = Boolean(settings.distance || settings.fit);
  function fitWhenReady() {
    if (pendingFit && element.clientWidth && element.clientHeight) {
      fitView();
      pendingFit = false;
      return;
    }
    scheduleLayout();
  }
  const observer = new ResizeObserver(fitWhenReady);
  observer.observe(element);
  fitWhenReady();
  return {
    update(next) { records = next; projectedRecords = undefined; clusterPanel.hidden = true; if (inspection && !records.some(record => record.id === inspection)) inspect(""); layout(); },
    center:centerOn,
    fit:fitView,
    showUser(lat,lng) {
      userPoint = [lat,lng];
      centerOn(lat,lng);
      notify("Ubicación aproximada marcada en azul.");
    },
    markCenter() { markPoint([...locationCenter]); },
    focus() { element.focus(); },
    select(lat, lng, recenter) {
      selection = lat === null ? null : [lat, lng];
      if (recenter && selection) locationCenter = selection;
      layout();
    },
    destroy() {
      if (expandButton) {
        immersiveMap.removeEventListener("close", restoreMap);
        closeExpanded();
        if (immersiveMap.contains(element)) element.remove();
      }
      observer.disconnect();
      if (mapFrame !== undefined) cancelAnimationFrame(mapFrame);
    }
  };
}

const routes = new Map([
  ["inicio", "Vista general"], ["reportar", "Nuevo reporte"], ["reportes", "Mis reportes"], ["visor", "Explorador vial"], ["municipal", "Panel municipal"], ["actividad", "Actividad vial"], ["analista", "Mesa de análisis"], ["historia", "Heredia en el tiempo"]
]);

function profilePanel() {
  if (RoadData.spring) {
    detail.setAttribute("aria-labelledby","dialogTitle");
    const email = document.querySelector('meta[name="roadsignal-account"]')?.content;
    detail.innerHTML = `<header class="dialog-head"><div><h2 id="dialogTitle">Mi cuenta</h2><p>Portal RoadSignal</p></div><button class="icon-button" type="button" data-close aria-label="Cerrar">${icon("x")}</button></header>
      <div class="dialog-body"><div class="account-role-card workspace-account" data-account-role="${RoadData.spring}"><span class="account-role-icon">${icon(RoadData.spring === "staff" ? "grid" : "user")}</span><div><strong>${e(RoadData.accountName)}</strong><p>${e(email)}</p><span class="workspace-permission">${roleLabels[RoadData.spring]}</span></div></div>
      ${RoadData.spring === "staff" ? `<section aria-labelledby="workViewTitle"><h3 id="workViewTitle">Vista de trabajo</h3><p class="help">Elegí las herramientas que querés tener a mano. El permiso administrador sigue activo.</p><div class="profile-grid">${Object.entries(workViews).map(([key,view]) =>
        `<button type="button" class="profile-option" data-work-view="${key}" aria-pressed="${activeProfile === key}">${icon(view.icon)}<strong>${view.name}</strong><span>${view.description}</span></button>`).join("")}</div></section>` : ""}
      <div class="spatial-actions">${RoadData.spring === "citizen" ? link("reportes","Mis reportes","list","primary") : ""}<a class="button" href="${workspaceDestination()}">${icon("compass")} Entrar a práctica</a><button type="button" class="button flat" data-account-logout>${icon("logout")} Cerrar sesión</button></div></div>`;
    detail.querySelector("[data-close]").addEventListener("click",() => detail.close());
    detail.querySelector("[data-account-logout]").addEventListener("click",() => document.querySelector(".final-logout")?.requestSubmit());
    for (const shortcut of detail.querySelectorAll('a[href^="#"]')) shortcut.addEventListener("click",() => detail.close());
    for (const control of detail.querySelectorAll("[data-work-view]")) control.addEventListener("click", () => {
      const role = control.dataset.workView;
      activeProfile = role;
      detail.close();
      const target = workViews[role].route;
      if (activePage === target) render(true);
      else location.hash = target;
      notify("Vista de trabajo: " + workViews[role].name + ".", "success");
    });
    if (!detail.open) detail.showModal();
    return;
  }
  detail.setAttribute("aria-labelledby", "dialogTitle");
  detail.innerHTML = `<header class="dialog-head"><div><h2 id="dialogTitle">Perfiles de RoadSignal</h2><p>Roles de práctica · Datos ficticios</p></div>
    <button type="button" class="icon-button" data-close aria-label="Cerrar">${icon("x")}</button></header>
    <div class="dialog-body"><div class="profile-grid">
      <button type="button" class="profile-option" data-role="citizen" aria-pressed="${activeProfile === "citizen"}">
        ${icon("user")}<strong>Ciudadanía</strong><span>Creá reportes, consultá el historial y guardá casos en seguimiento.</span></button>
      <button type="button" class="profile-option" data-role="staff" aria-pressed="${activeProfile === "staff"}">
        ${icon("grid")}<strong>Administración</strong><span>Filtrá casos por impacto, actualizá estados y exportá el listado.</span></button>
      <button type="button" class="profile-option" data-role="analyst" aria-pressed="${activeProfile === "analyst"}">
        ${icon("progress")}<strong>Análisis</strong><span>Consultá tendencias, compará ubicaciones y exportá datos.</span></button>
    </div><details class="profile-settings"><summary>Nombres de los perfiles</summary><form id="profileNames" class="form-body profile-form"><label>Nombre del perfil ciudadano<input class="field" name="citizen" maxlength="36" value="${e(profileName("citizen"))}"></label>
    <label>Nombre del perfil de administración<input class="field" name="staff" maxlength="36" value="${e(profileName("staff"))}"></label>
    <label>Nombre del perfil de análisis<input class="field" name="analyst" maxlength="36" value="${e(profileName("analyst"))}"></label>
    <button type="submit" class="button primary">Guardar nombres</button></form></details>
    <p class="inline-note">Los nombres se guardan en este navegador. Los tres perfiles son de demostración.</p></div>`;
  detail.querySelector("[data-close]").addEventListener("click", () => detail.close());
  for (const control of detail.querySelectorAll("[data-role]")) {
    control.addEventListener("click", () => {
      const next = { staff: "municipal", analyst: "analista", citizen: "inicio" }[control.dataset.role];
      detail.close();
      location.hash = next;
    });
  }
  detail.querySelector("#profileNames").addEventListener("submit", event => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    for (const key of Object.keys(defaultProfiles)) profileNames[key] = fields.get(key).trim().slice(0, 36) || defaultProfiles[key];
    const saved = RoadData.writePreference("profiles", profileNames);
    updateProfileDisplay();
    notify(saved ? "Nombres de perfil guardados." : "Nombres actualizados para esta sesión.", "success");
  });
  if (!detail.open) detail.showModal();
}

function updateProfileDisplay() {
  const name = RoadData.accountName || profileName(activeProfile);
  document.querySelector("#topRole").textContent = name;
  document.querySelector("#profileMenu").title = (RoadData.spring === "staff" ? workViews[activeProfile].name : roleLabels[activeProfile]) + " · " + name;
  document.querySelector("#profileMenu").setAttribute("aria-label", (RoadData.spring ? "Mi cuenta · " : "Perfiles de práctica · ") + roleLabels[activeProfile]);
  const initials = name.split(/\s+/).slice(0, 2).map(word => [...word][0]).join("").toUpperCase();
  document.querySelector("#profileAvatar").textContent = initials;
}

function openCommand() {
  if (detail.open) return;
  const shortcuts = [
    ["reportar", "Crear reporte", "plus"], ["reportes", "Mis reportes", "list"],
    ["visor", "Explorador vial", "map"], ["actividad", "Actividad vial", "progress"], ["historia", "Heredia en el tiempo", "clock"]
  ];
  if (RoadData.spring !== "citizen") shortcuts.push(["municipal","Administración","grid"]);
  detail.setAttribute("aria-labelledby", "dialogTitle");
  detail.innerHTML = `<header class="dialog-head"><h2 id="dialogTitle">Buscar en RoadSignal</h2><button type="button" class="icon-button" data-close aria-label="Cerrar">${icon("x")}</button></header>
    <div class="dialog-body command-body"><label for="commandInput">Código, lugar, título o descripción</label><input id="commandInput" class="field" type="search" autocomplete="off" placeholder="Por ejemplo, mercado">
    <div id="commandResults" class="command-results"></div><p id="commandCount" class="help" aria-live="polite"></p>
    <div class="command-links">${shortcuts.map(([page,label,symbol]) => link(page,label,symbol)).join("")}</div></div>`;
  const input = detail.querySelector("#commandInput");
  const results = detail.querySelector("#commandResults");
  const count = detail.querySelector("#commandCount");
  function search() {
    const query = normalize(input.value.trim());
    const matching = sorted(reports.filter(report => !query || normalize([report.id, report.title, report.place, report.description].join(" ")).includes(query)));
    results.innerHTML = matching.length ? matching.slice(0, 7).map(row).join("") : "";
    count.textContent = query ? (matching.length === 1 ? "1 resultado" : matching.length + " resultados") : "Reportes recientes";
  }
  detail.querySelector("[data-close]").addEventListener("click", () => detail.close());
  for (const anchor of detail.querySelectorAll("a[href]")) anchor.addEventListener("click", () => detail.close());
  results.addEventListener("click", event => {
    const button = event.target.closest("[data-id]");
    if (button) openDetail(button.dataset.id);
  });
  input.addEventListener("input", search);
  input.addEventListener("keydown", event => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      results.querySelector("[data-id]")?.focus();
    }
    if (event.key === "Enter" && !event.isComposing) {
      event.preventDefault();
      results.querySelector("[data-id]")?.click();
    }
  });
  search();
  detail.showModal();
  input.focus();
}

const navigationGroups = {
  explorar: [
    ["inicio", "grid", "Vista general"], ["visor", "map", "Mapa de reportes"],
    ["actividad", "progress", "Actividad vial"], ["historia", "clock", "Heredia en el tiempo"]
  ],
  ciudadania: [["reportar", "plus", "Nuevo reporte"], ["reportes", "list", "Mis reportes"]],
  municipal: [["municipal", "list", "Bandeja municipal"], ["analista", "progress", "Mesa de análisis"]]
};

function renderNavigation(profile) {
  const { explorar, ciudadania, municipal } = navigationGroups;
  const title = { analyst: "Análisis vial", staff: "Operaciones municipales", citizen: RoadData.spring === "staff" ? "Atención ciudadana" : "Portal ciudadano" };
  const sections = [];
  if (profile === "staff") sections.push(["Gestión municipal", municipal.slice(0, 1)]);
  if (profile === "analyst") sections.push(["Análisis", municipal.slice(1)]);
  if (profile === "citizen" || (profile === "staff" && RoadData.spring)) sections.push(["Reportes", ciudadania]);
  const canOpenHome = profile === "citizen" || Boolean(RoadData.spring);
  sections.unshift(["Explorar", canOpenHome ? explorar : explorar.slice(1)]);
  document.querySelector(".nav-title span").textContent = title[profile];
  document.querySelector("#navigation").innerHTML = sections.map(([label, pages]) => {
    const links = pages.map(([page, glyph, name]) =>
      '<a href="#' + page + '" data-page="' + page + '"' + (page === activePage ? ' aria-current="page"' : "") +
      '><span class="nav-glyph">' + icon(glyph) + '</span><span>' + name + '</span>' +
      '<span class="nav-chevron" aria-hidden="true">' + icon("chev") + "</span></a>");
    return '<div class="nav-group"><span class="nav-heading">' + label + "</span>" + links.join("") + "</div>";
  }).join("");
}

function workspaceDestination() {
  const page = RoadData.practice && ["municipal","analista"].includes(activePage) ? "inicio" : activePage;
  return (RoadData.practice ? "/" : "/practica") + "?cambio=1#" + page;
}

function updateWorkspace() {
  const toolbar = document.querySelector("#workspaceToolbar");
  const switching = RoadData.practice || Boolean(RoadData.spring);
  toolbar.hidden = !switching;
  if (!switching) return;
  toolbar.querySelector(".workspace-icon").innerHTML = icon(RoadData.practice ? "compass" : "map");
  toolbar.querySelector("#workspaceMode").textContent = RoadData.practice ? "Modo práctica" : "Portal normal";
  toolbar.querySelector("#workspaceDescription").textContent = RoadData.practice ? "Reportes ficticios · Cambios en este navegador" : "Reportes reales · Cambios compartidos";
  const modeSwitch = toolbar.querySelector("#modeSwitch");
  modeSwitch.href = workspaceDestination();
  modeSwitch.querySelector("span").textContent = RoadData.practice ? "Volver al portal" : "Entrar a práctica";
  const role = toolbar.querySelector("#workspaceRole");
  role.hidden = RoadData.spring !== "staff" && !RoadData.practice;
  role.innerHTML = icon(workViews[activeProfile].icon) + "<span>" + workViews[activeProfile].name + "</span>";
  role.setAttribute("aria-label", "Cambiar vista de trabajo. Actual: " + workViews[activeProfile].name);
}

function render(shouldFocus = false) {
  const requested = location.hash.slice(1) || (pendingReportLink ? "visor" : "");
  activePage = routes.has(requested) ? requested : "inicio";
  if (RoadData.spring === "citizen" && ["municipal","analista"].includes(activePage)) activePage = "inicio";
  document.body.dataset.view = activePage;
  document.body.dataset.mode = RoadData.practice ? "practice" : "portal";
  if (detail.open) detail.close();
  if (mapCleanup) mapCleanup();
  if (sceneCleanup) sceneCleanup();
  if (chronicleCleanup) chronicleCleanup();
  if (photoPreviewUrl) URL.revokeObjectURL(photoPreviewUrl);
  photoPreviewUrl = null;
  mapCleanup = null;
  sceneCleanup = null;
  chronicleCleanup = null;
  if (RoadData.spring !== "citizen") {
    if (activePage === "municipal") activeProfile = "staff";
    if (activePage === "analista") activeProfile = "analyst";
    if (!RoadData.spring && ["inicio", "reportar", "reportes"].includes(activePage)) activeProfile = "citizen";
  }
  document.body.dataset.profile = activeProfile;
  if (RoadData.readPreference("activeRole", "citizen") !== activeProfile) RoadData.writePreference("activeRole", activeProfile);
  document.querySelector("#crumb").textContent = routes.get(activePage);
  updateProfileDisplay();
  renderNavigation(activeProfile);
  updateWorkspace();
  document.querySelector("#switchRole span").textContent = RoadData.spring ? "Mi cuenta" : "Cambiar perfil";
  sidebar.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
  if (activePage === "inicio") dashboard();
  if (activePage === "reportar") bindForm();
  if (activePage === "reportes" || activePage === "municipal") listing(activePage === "municipal");
  if (activePage === "actividad" || activePage === "analista") analytics();
  if (activePage === "visor") mapExplorer();
  if (activePage === "historia") {
    main.innerHTML = RoadChronicle.layout(icon, link, renderedRoadScene("archive"));
    mountPageRoadScene();
    chronicleCleanup = RoadChronicle.mount(main,reports,e,chronicleState,(element, records) =>
      mountMap(element,{ records, open:openDetail, zoom:15, fit:reports }));
  }
  if (RoadData.spring && !reports.length && ["inicio","visor","actividad","historia","municipal","analista"].includes(activePage)) {
    const anchor = main.querySelector(".page-head") ?? main.firstElementChild;
    const practiceUrl = workspaceDestination();
    anchor?.insertAdjacentHTML("afterend", `<section class="panel report-empty-overview" aria-label="Estado de los reportes"><div class="section-pad">
      <strong>Todavía no hay reportes registrados</strong>
      <p>Podés abrir esta misma vista con reportes ficticios o crear el primer reporte en el portal.</p>
      <div class="spatial-actions"><a class="button primary" href="${practiceUrl}">${icon("compass")} Ver reportes de ejemplo</a>
      ${link("reportar","Crear reporte","plus","flat")}</div></div></section>`);
  }
  const nativeTransition = document.documentElement?.classList.contains("road-route-motion");
  for (const [index, section] of [...main.children].entries()) {
    if (!nativeTransition) section.classList.add("view-enter");
    section.style.setProperty("--section-delay", Math.min(index, 6) * 45 + "ms");
  }
  if (shouldFocus) {
    main.focus();
    window.scrollTo(0, 0);
  }
}
main.addEventListener("click", (event) => {
  const button = event.target.closest("[data-id]");
  if (button) openDetail(button.dataset.id);
  const historicalLocation = event.target.closest("[data-chronicle-locate]");
  if (historicalLocation) {
    locateInExplorer(historicalLocation.dataset.chronicleLocate);
  }
  if (event.target.closest("[data-open-command]")) openCommand();
  if (event.target.closest("[data-compare]")) openComparison();
  if (event.target.closest("[data-show-city]")) openCityPreview();
  if (event.target.closest("[data-chronicle-city]") && chronicleState.preview) openCityPreview(chronicleState.preview);
  const tool = event.target.closest("[data-report-tool]")?.dataset.reportTool;
  if (tool === "tracked") {
    Object.assign(listingFilters.reportes, { term: "", status: "", severity: "", order: "recent", tracked: true });
    location.hash = "reportes";
  }
  if (tool === "priority") {
    if (RoadData.spring === "citizen") {
      Object.assign(explorerFilters,{ term:"",status:"open",severity:"high",locate:"" });
      location.hash = "visor";
      return;
    }
    Object.assign(listingFilters.municipal, { term: "", status: "open", severity: "high", order: "recent", tracked: false });
    location.hash = "municipal";
  }
});
document.querySelector("#profileMenu").addEventListener("click", profilePanel);
document.querySelector("#workspaceRole").addEventListener("click", profilePanel);
immersiveMap.querySelector("[data-close-immersive]").addEventListener("click", () => immersiveMap.close());
document.querySelector("#commandSearch").addEventListener("click", openCommand);
detail.addEventListener("close", () => {
  if (!followChanged) return;
  followChanged = false;
  if (!detail.open && activePage !== "reportar") render(false);
});
document.querySelector("#switchRole").addEventListener("click", () => {
  playCue("tap");
  profilePanel();
});
menu.addEventListener("click", () => menu.setAttribute("aria-expanded", String(sidebar.classList.toggle("open"))));
document.addEventListener("click", event => {
  if (event.target.closest('[data-id],[data-close]')) {
    playCue("tap");
  }
  if (event.target.closest(".map-marker,[data-map-status]")) playCue("map");
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (document.querySelector("#signalIntro").open || cityPreview.open || immersiveMap.open) return;
    openCommand();
  }
  if (event.key === "Escape" && sidebar.classList.contains("open")) {
    sidebar.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
    menu.focus();
  }
});
window.addEventListener("hashchange", () => {
  playCue("route");
  if (cityPreview.open) cityPreview.close();
  const generation = ++routeGeneration;
  routeTransition?.skipTransition?.();
  const prefersReduction = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduction || typeof document.startViewTransition !== "function" || document.querySelector("#signalIntro").open) {
    document.documentElement.classList.remove("road-route-motion");
    render(true);
    return;
  }
  document.documentElement.classList.add("road-route-motion");
  try {
    routeTransition = document.startViewTransition(() => {
      if (generation === routeGeneration) render(true);
    });
    routeTransition.finished.catch(() => {}).finally(() => {
      if (generation === routeGeneration) document.documentElement.classList.remove("road-route-motion");
    });
  } catch {
    document.documentElement.classList.remove("road-route-motion");
    render(true);
  }
});
document.querySelector("#shareSpace").hidden = !RoadData.online || (RoadData.spring && ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname));
if (RoadData.spring) document.querySelector("#shareSpace span").textContent = "Compartir portal";
document.querySelector("#leaveSpace").hidden = !RoadData.shared;
document.querySelector("#shareSpace").addEventListener("click", async () => {
  const text = RoadData.shareUrl();
  try {
    await navigator.clipboard.writeText(text);
    notify(RoadData.spring ? "Se copió el enlace del portal." : "Se copió el enlace del espacio. Quien lo reciba puede probar los perfiles de demostración.", "success");
  } catch {
    detail.innerHTML = `<div class="dialog-head"><h2 id="dialogTitle">${RoadData.spring ? "Compartir portal" : "Compartir espacio"}</h2>
      <button type="button" class="icon-button" aria-label="Cerrar">${icon("x")}</button></div>
      <div class="dialog-body"><label>Enlace<input class="field" readonly value="${e(text)}"></label></div>`;
    detail.querySelector("button").addEventListener("click", () => detail.close());
    detail.setAttribute("aria-labelledby", "dialogTitle");
    if (!detail.open) detail.showModal();
    detail.querySelector("input").select();
  }
});
function dataSignature(items) {
  return JSON.stringify(items.map(({ id, status, version, mine, history }) =>
    [id,status,version ?? null,mine,RoadData.spring ? null : history])
    .sort((a, b) => a[0].localeCompare(b[0])));
}

const syncControl = document.querySelector("#syncReports");
const syncLabel = document.querySelector("#syncLabel");
const syncClock = new Intl.DateTimeFormat("es-CR",{ hour:"numeric",minute:"2-digit",timeZone:"America/Costa_Rica" });
let lastSync;
function showSync(state, label) {
  syncControl.dataset.sync = state;
  syncControl.disabled = state === "loading";
  syncLabel.textContent = label;
  const timing = lastSync && RoadData.online ? " · Última consulta " + syncClock.format(lastSync) : "";
  syncControl.title = label + timing + " · Actualizar reportes";
  syncControl.setAttribute("aria-label", syncControl.title);
}

async function refreshReports(manual) {
  const revision = reportRevision;
  showSync("loading", "Actualizando");
  try {
    const current = await RoadData.load(seed);
    if (revision !== reportRevision) {
      refreshQueued = true;
      return;
    }
    const changed = dataSignature(current) !== dataSignature(reports);
    reports = current;
    if (changed && activePage !== "reportar") {
      if (detail.open || cityPreview.open || immersiveMap.open) refreshQueued = true;
      else {
        const focused = document.activeElement;
        const focusedId = focused?.id;
        render(false);
        const replacement = focusedId && document.getElementById(focusedId);
        if (replacement && replacement !== focused) {
          replacement.focus({ preventScroll: true });
          if (typeof focused.selectionStart === "number") replacement.setSelectionRange(focused.selectionStart,focused.selectionEnd,focused.selectionDirection);
        }
      }
    }
    initialData = true;
    openLinkedReport();
    lastSync = new Date();
    showSync("ready", RoadData.online ? "Al día" : "En este equipo");
    if (manual) notify(RoadData.online ? (changed ? "Reportes sincronizados." : "Los reportes ya estaban al día.") : "Reportes locales listos.", "success");
  } catch {
    showSync("error", "Reintentar");
    if (manual || !initialData) notify("No se pudo actualizar. Podés reintentar desde la barra superior.", "warning");
  }
}

function refresh(manual = false) {
  refreshInFlight ??= refreshReports(manual).finally(() => {
    refreshInFlight = undefined;
    flushRefresh();
  });
  return refreshInFlight;
}
function flushRefresh() {
  if (!refreshQueued || refreshInFlight || detail.open || cityPreview.open || immersiveMap.open) return;
  refreshQueued = false;
  if (syncControl.dataset.sync === "loading") void refresh();
  else if (activePage !== "reportar") render(false);
}
detail.addEventListener("close", flushRefresh);
cityPreview.addEventListener("close", flushRefresh);
immersiveMap.addEventListener("close", flushRefresh);
syncControl.addEventListener("click", () => { void refresh(true); });
let refreshedAt = Date.now();
window.addEventListener("focus", () => {
  if (RoadData.online && Date.now() - refreshedAt > 2500) {
    refreshedAt = Date.now();
    void refresh();
  }
});
window.addEventListener("online", () => { if (RoadData.online) void refresh(); });
render();
const workspaceArrival = new URL(location.href);
if (workspaceArrival.searchParams.get("cambio") === "1" && (RoadData.practice || RoadData.spring)) {
  document.querySelector("#workspaceToolbar").classList.add("workspace-arrival");
  notify(RoadData.practice ? "Entraste a práctica. Los cambios se guardan en este navegador." : "Volviste al portal normal. Estás viendo los reportes compartidos.", "success");
  workspaceArrival.searchParams.delete("cambio");
  history.replaceState(history.state, "", workspaceArrival);
}
document.querySelector("#signalIntro").addEventListener("close", openLinkedReport);
RoadIntro.firstVisit();
void refresh();
