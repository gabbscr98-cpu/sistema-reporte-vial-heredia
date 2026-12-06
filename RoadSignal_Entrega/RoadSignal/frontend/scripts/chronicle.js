"use strict";

const RoadChronicle = (() => {
  const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone:"America/Costa_Rica", year:"numeric", month:"2-digit", day:"2-digit" });
  const longDate = new Intl.DateTimeFormat("es-CR", { timeZone:"America/Costa_Rica", dateStyle:"full" });
  const shortDate = new Intl.DateTimeFormat("es-CR", { timeZone:"America/Costa_Rica", day:"numeric", month:"short" });
  const labels = { pending:"Pendientes", progress:"En proceso", done:"Resueltos" };
  const symbols = { pending:"!", progress:"•", done:"✓" };
  const actionLabels = { pending:"Pasó a pendiente", progress:"Pasó a revisión o reparación", done:"Se marcó como resuelto" };
  const mapWidth = 780;
  const mapHeight = 470;

  function dayOf(stamp) {
    const parts = Object.fromEntries(dayKey.formatToParts(stamp).map(part => [part.type,part.value]));
    return parts.year + "-" + parts.month + "-" + parts.day;
  }

  function collect(records) {
    const days = new Set();
    const entries = records.flatMap(item => {
      const stamp = Date.parse(item.created);
      if (!Number.isFinite(stamp)) return [];
      const points = [{ stamp, day:dayOf(stamp), status:"pending", label:"Se registró el reporte" }];
      for (const event of Array.isArray(item.history) ? item.history : []) {
        const time = Date.parse(event.at);
        if (!Number.isFinite(time) || time < stamp) continue;
        const note = event.type === "note";
        if (!note && (!Object.hasOwn(labels,event.status) || (time === stamp && event.status === "pending"))) continue;
        points.push({ stamp:time, day:dayOf(time), status:note ? "" : event.status,
          label:note ? "Se agregó una nota" : actionLabels[event.status] });
      }
      points.sort((a,b) => a.stamp-b.stamp);
      points.forEach(point => days.add(point.day));
      return [{ item, points }];
    });
    return { entries, dates:[...days].sort() };
  }

  function snapshot(entries, day) {
    const states = [];
    const changes = [];
    const totals = { pending:0, progress:0, done:0 };
    for (const { item, points } of entries) {
      let status;
      for (const point of points) {
        if (point.day > day) break;
        if (point.status) status = point.status;
        if (point.day === day) changes.push({ ...point, item });
      }
      if (!status) continue;
      totals[status]++;
      states.push({ item, status });
    }
    return { states, changes:changes.sort((a,b) => b.stamp-a.stamp), totals };
  }

  function geography(entries) {
    const center = RoadAtlas.project(9.998, -84.116, 0);
    const locations = new Map();
    let radiusX = .0055, radiusY = .0045;
    for (const { item } of entries) {
      if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) continue;
      const [px,py] = RoadAtlas.project(item.lat,item.lng,0);
      const x = px-center[0], y = py-center[1];
      locations.set(item.id,{ x,y });
      radiusX = Math.max(radiusX,Math.abs(x));
      radiusY = Math.max(radiusY,Math.abs(y));
    }
    const unit = Math.min(mapWidth*.39/radiusX,mapHeight*.39/radiusY);
    for (const point of locations.values()) {
      point.x = mapWidth/2 + point.x*unit;
      point.y = mapHeight/2 + point.y*unit;
    }
    return locations;
  }

  function atlasArt() {
    const contours = Array.from({ length:17 }, (_,i) => {
      const lift = i * 15;
      return `<path transform="translate(${i * 2 - 12} ${lift})" d="M-80 120c137-96 194 68 309 28s140-158 271-129 108 140 220 119l123-37"/>`;
    }).join("");
    return `<svg class="chronicle-lines" viewBox="0 0 780 470" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id="chronicleInk" x2="0" y2="1"><stop stop-color="#70cbd3" stop-opacity=".58"/><stop offset="1" stop-color="#a994fe" stop-opacity=".27"/></linearGradient></defs>
      <g class="chronicle-contours">${contours}</g>
      <path class="chronicle-water-glow" d="M-20 434c175-35 103-202 228-200s123 138 264 104 143-107 316-75"/>
      <path class="chronicle-water" d="M-20 434c175-35 103-202 228-200s123 138 264 104 143-107 316-75"/>
      <path class="chronicle-crosshair" d="M390 0v470M0 235h780"/>
      <circle class="chronicle-compass" cx="390" cy="235" r="129"/><circle class="chronicle-compass" cx="390" cy="235" r="194"/>
      </svg>`;
  }

  function layout(icon, link, artwork) {
    return `<header class="page-head chronicle-heading scene-page"><div><h1>Heredia en el tiempo</h1><p>Recorré el historial de reportes y mirá cómo cambia el mapa con cada fecha.</p></div><div class="spatial-actions">
      <button type="button" class="button city-trigger" data-chronicle-city>${icon("compass")} Ver esta fecha en 3D</button>${link("visor","Mapa de reportes","map")}</div>${artwork}</header>
      <section class="chronicle" aria-label="Historial visual de los reportes">
        <div class="chronicle-console">
          <div class="chronicle-geo-switch" role="group" aria-label="Tipo de mapa histórico">
            <button type="button" class="button" data-history-map="scheme" aria-pressed="true">Esquema</button>
            <button type="button" class="button" data-history-map="street" aria-pressed="false">Calles de Heredia</button>
          </div>
          <div class="chronicle-stage" role="group" aria-label="Mapa esquemático por fecha">${atlasArt()}
            <div class="chronicle-date"><span>Fecha del historial</span><strong data-chronicle-date></strong></div>
            <div class="chronicle-north" aria-hidden="true">N</div>
            <div class="chronicle-pins"></div>
            <div class="chronicle-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
            <div class="chronicle-caption">Mapa esquemático · Ubicación relativa de los reportes</div>
          </div>
          <div class="map chronicle-geo-map" aria-label="Mapa de calles con reportes de la fecha seleccionada" hidden></div>
          <div class="chronicle-player">
            <div class="chronicle-quick"><label>Ir a fecha<input type="date" data-chronicle-jump-date></label>
              <label>Velocidad<select data-chronicle-speed><option value="2350">Lenta</option><option value="1550" selected>Normal</option><option value="850">Rápida</option></select></label></div>
            <label class="chronicle-range-label" for="chronicleRange">Fecha del historial <span data-chronicle-count></span></label>
            <input id="chronicleRange" type="range" min="0" value="0" step="1">
            <div class="chronicle-endpoints"><span data-chronicle-first></span><span data-chronicle-last></span></div>
            <div class="chronicle-controls">
              <button class="button primary" type="button" data-chronicle="play" aria-pressed="false">Reproducir</button>
              <div role="group" aria-label="Mover por fechas">
                <button class="button" type="button" data-chronicle="back">Anterior</button>
                <button class="button" type="button" data-chronicle="next">Siguiente</button>
                <button class="button" type="button" data-chronicle="last">Última fecha</button>
              </div>
            </div>
          </div>
        </div>
        <aside class="chronicle-story" aria-label="Resumen de la fecha">
          <div class="chronicle-ledger"><h2>Estado en esa fecha</h2><dl data-chronicle-totals></dl></div>
          <div class="chronicle-log">
            <h2 data-chronicle-list-heading>Cambios del día</h2>
            <p data-chronicle-log-summary role="status"></p>
            <button class="button flat chronicle-reset" type="button" data-chronicle="clear" hidden>Volver a los cambios del día</button>
            <div class="chronicle-events"></div>
          </div>
        </aside>
      </section>
      `;
  }

  function mount(root, records, escape, state, mountStreet) {
    const { dates, entries } = collect(records);
    const locations = geography(entries);
    const range = root.querySelector("#chronicleRange");
    const play = root.querySelector('[data-chronicle="play"]');
    const pins = root.querySelector(".chronicle-pins");
    const events = root.querySelector(".chronicle-events");
    const stage = root.querySelector(".chronicle-stage");
    const streetElement = root.querySelector(".chronicle-geo-map");
    const heading = root.querySelector("[data-chronicle-list-heading]");
    const summary = root.querySelector("[data-chronicle-log-summary]");
    const clear = root.querySelector('[data-chronicle="clear"]');
    const calendar = root.querySelector("[data-chronicle-jump-date]");
    const speed = root.querySelector("[data-chronicle-speed]");
    const controller = new AbortController();
    const { signal } = controller;
    const target = entries.find(entry => entry.item.id === state.report)?.points.at(-1)?.day ?? state.day;
    const indexFor = day => dates.findLastIndex(date => date <= day);
    let index = target ? Math.max(0,indexFor(target)) : Math.max(0,dates.length-1);
    let calendarDay = target && target !== dates[index] ? target : "";
    let timer = 0;
    let selection = null;
    let groups = [];
    let lastState;
    let statusById;
    let streetMap;
    const validDate = date => new Date(date + "T12:00:00Z");
    range.max = Math.max(0,dates.length-1);
    range.disabled = dates.length < 2;
    play.disabled = dates.length < 2;
    calendar.disabled = dates.length === 0;
    calendar.min = dates[0] ?? "";
    calendar.max = dates.at(-1) ?? "";
    speed.value = state.speed || "1550";
    root.querySelector("[data-chronicle-first]").textContent = dates.length ? shortDate.format(validDate(dates[0])) : "";
    root.querySelector("[data-chronicle-last]").textContent = dates.length ? shortDate.format(validDate(dates.at(-1))) : "";
    function stop() {
      if (timer) window.clearTimeout(timer);
      timer = 0;
      play.textContent = "Reproducir";
      play.setAttribute("aria-pressed","false");
      stage.classList.remove("chronicle-playing");
    }
    function list() {
      const changes = lastState.changes;
      const unique = new Set();
      const today = changes.filter(({ item }) => {
        if (unique.has(item.id)) return false;
        unique.add(item.id);
        return true;
      });
      const items = selection === null ? today.map(change => change.item) : groups[selection].items;
      heading.textContent = selection === null ? "Cambios del día" : items.length === 1 ? "Reporte seleccionado" : "Reportes en este punto";
      summary.textContent = selection === null ? (changes.length === 1 ? "1 cambio registrado." : changes.length + " cambios registrados.") : "";
      clear.hidden = selection === null;
      events.innerHTML = items.length ? items.map(item => {
        const status = statusById.get(item.id);
        const update = changes.find(change => change.item.id === item.id);
        return `<article class="chronicle-event ${status}"><span>${escape(item.place)}</span><strong>${escape(item.title)}</strong><small>${update ? update.label : labels[status]}</small><div class="chronicle-file-links"><button type="button" class="button flat" data-id="${escape(item.id)}">Ver ficha</button><button type="button" class="button flat" data-chronicle-locate="${escape(item.id)}">Ubicar en el mapa</button></div></article>`;
      }).join("") : '<p class="chronicle-empty">Los reportes aparecerán acá cuando tengan cambios en la fecha seleccionada.</p>';
    }
    function render() {
      const day = calendarDay || dates[index];
      range.value = index;
      calendar.value = day ?? "";
      const formatted = day ? longDate.format(validDate(day)) : "Sin historial";
      range.setAttribute("aria-valuetext", formatted);
      root.querySelector("[data-chronicle-date]").textContent = formatted;
      root.querySelector("[data-chronicle-count]").textContent = calendarDay ? "Sin cambios ese día" : day ? (index+1) + " de " + dates.length : "";
      for (const key of ["back","next","last"]) root.querySelector('[data-chronicle="' + key + '"]').disabled = key === "back" ? index === 0 && !calendarDay : index >= dates.length-1;
      lastState = snapshot(entries,day);
      statusById = new Map(lastState.states.map(({ item,status }) => [item.id,status]));
      state.preview = day ? { label:formatted, records:lastState.states.map(({ item, status }) => ({ ...item,status })) } : null;
      if (streetMap) streetMap.update(state.preview?.records ?? []);
      root.querySelector("[data-chronicle-city]").disabled = !state.preview?.records.some(item => locations.has(item.id));
      root.querySelector("[data-chronicle-totals]").innerHTML = Object.entries(lastState.totals).map(([key,count]) => `<div class="${key}"><dt>${labels[key]}</dt><dd>${count}</dd></div>`).join("");
      const changed = new Set(lastState.changes.map(event => event.item.id));
      const points = lastState.states.flatMap(state => {
        const location = locations.get(state.item.id);
        return location ? [{ ...location,item:state.item }] : [];
      });
      const radius = (stage.clientWidth || streetElement.clientWidth) < 490 ? 46 : 33;
      groups = RoadAtlas.cluster(points,radius);
      const selected = groups.findIndex(group => group.items.some(item => item.id === state.report));
      selection = selected >= 0 ? selected : null;
      state.report = "";
      pins.innerHTML = groups.map((group,i) => {
        const count = group.items.length;
        const status = count === 1 ? statusById.get(group.items[0].id) : "group";
        const label = count === 1 ? group.items[0].title : count + " reportes en esta zona";
        const hot = group.items.some(item => changed.has(item.id));
        return `<button type="button" class="chronicle-pin ${status}${hot ? " chronicle-pin-changed" : ""}" data-chronicle-pin="${i}" aria-label="${escape(label)}" aria-pressed="${i === selection}" title="${escape(label)}" style="--pin-x:${(group.x/mapWidth*100).toFixed(3)}%;--pin-y:${(group.y/mapHeight*100).toFixed(3)}%"><span aria-hidden="true">${count > 1 ? count : symbols[status]}</span></button>`;
      }).join("");
      state.day = calendarDay || (index < dates.length-1 ? day : null);
      list();
    }
    function step(value) {
      calendarDay = "";
      index = Math.max(0,Math.min(value,dates.length-1));
      selection = null;
      render();
    }
    function tick() {
      step(index+1);
      if (index === dates.length-1) stop();
      else timer = window.setTimeout(tick,Number(speed.value));
    }
    range.addEventListener("input", () => {
      stop();
      step(Number(range.value));
    }, { signal });
    calendar.addEventListener("change", () => {
      if (!calendar.value || !calendar.validity.valid) { calendar.value = calendarDay || dates[index] || ""; return; }
      stop();
      index = Math.max(0,indexFor(calendar.value));
      calendarDay = dates[index] === calendar.value ? "" : calendar.value;
      render();
    }, { signal });
    speed.addEventListener("change", () => { state.speed = speed.value; }, { signal });
    root.addEventListener("click", event => {
      const pin = event.target.closest("[data-chronicle-pin]");
      const control = event.target.closest("[data-chronicle]");
      const view = event.target.closest("[data-history-map]");
      if (view) {
        const streets = view.dataset.historyMap === "street";
        for (const button of root.querySelectorAll("[data-history-map]")) button.setAttribute("aria-pressed", String(button === view));
        stage.hidden = streets;
        streetElement.hidden = !streets;
        state.street = streets;
        if (streets && !streetMap) streetMap = mountStreet(streetElement, state.preview?.records ?? []);
        if (!streets) render();
      } else if (pin) {
        stop();
        const chosen = Number(pin.dataset.chroniclePin);
        selection = selection === chosen ? null : chosen;
        for (const button of pins.querySelectorAll("button")) button.setAttribute("aria-pressed",String(Number(button.dataset.chroniclePin) === selection));
        list();
        if (selection !== null && event.detail === 0) heading.focus();
        else if (selection !== null && stage.clientWidth < 600) heading.scrollIntoView({ block:"nearest" });
      } else if (control) {
        const action = control.dataset.chronicle;
        if (action === "play") {
          if (timer) stop();
          else {
            if (index === dates.length-1) step(0);
            play.textContent = "Pausar";
            play.setAttribute("aria-pressed","true");
            stage.classList.add("chronicle-playing");
            timer = window.setTimeout(tick,Number(speed.value));
          }
        } else if (action === "clear") {
          selection = null;
          for (const marker of pins.querySelectorAll("button")) marker.setAttribute("aria-pressed","false");
          list();
          heading.focus();
        } else {
          stop();
          step(action === "last" ? dates.length-1 : index + (action === "next" ? 1 : calendarDay ? 0 : -1));
        }
      } else if (event.target.closest("[data-id],[data-chronicle-locate],[data-chronicle-city]")) stop();
    }, { signal });
    heading.tabIndex = -1;
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); }, { signal });
    render();
    if (state.street && mountStreet) root.querySelector('[data-history-map="street"]').click();
    return () => { stop(); controller.abort(); streetMap?.destroy(); };
  }

  return { collect, snapshot, layout, mount };
})();
