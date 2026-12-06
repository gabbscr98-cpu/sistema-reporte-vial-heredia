"use strict";

const RoadData = (() => {
  const legacyKey = "heredia-vial-reports-v1";
  const spaceKey = "roadsignal-space-v1";
  const localKey = "roadsignal-local-v1";
  const online = document.querySelector('meta[name="roadsignal-api"]').content === "on";
  const practice = document.querySelector('meta[name="roadsignal-practice"]')?.content === "on" && !online;
  const backendRole = document.querySelector('meta[name="roadsignal-spring"]')?.content;
  const spring = backendRole === "staff" || backendRole === "citizen" ? backendRole : null;
  const accountName = document.querySelector('meta[name="roadsignal-name"]')?.content;
  const csrf = document.querySelector('meta[name="roadsignal-csrf"]')?.content;
  const csrfHeader = document.querySelector('meta[name="roadsignal-csrf-header"]')?.content;
  const url = new URL(location.href);
  const pattern = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
  const uuid = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
  };
  const get = key => {
    try { return localStorage.getItem(key); } catch { return null; }
  };
  const set = (key, value) => localStorage.setItem(key, value);
  const supplied = url.searchParams.get("espacio");
  const saved = get(spaceKey);
  const explicitSpace = online && pattern.test(supplied ?? "");
  const personalSpace = pattern.test(saved ?? "") ? saved.toLowerCase() : uuid();
  const space = explicitSpace ? supplied.toLowerCase() : personalSpace;
  try { if (online && !spring && !explicitSpace) set(spaceKey, personalSpace); } catch { /* The current tab still has its workspace. */ }
  const localSpace = spring ? "spring:" + document.querySelector('meta[name="roadsignal-account"]').content : online ? space : practice ? "practice" : "standalone";
  const profileKey = "roadsignal-citizen:" + localSpace;
  const storedProfile = get(profileKey);
  const profile = pattern.test(storedProfile ?? "") ? storedProfile : uuid();
  try { set(profileKey, profile); } catch { /* Keep the profile for this tab. */ }
  let databasePromise;

  function localDatabase() {
    databasePromise ??= new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) {
        reject(new Error("El navegador no ofrece IndexedDB."));
        return;
      }
      const request = indexedDB.open("RoadSignal", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("workspaces");
      request.onblocked = () => reject(new Error("La base local está bloqueada por otra ventana."));
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
    return databasePromise;
  }

  async function transact(mode, apply) {
    const db = await localDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("workspaces", mode);
      const collection = tx.objectStore("workspaces");
      const request = collection.get(localSpace);
      let result;
      request.onsuccess = () => {
        try {
          result = apply(request.result);
          if (mode === "readwrite") collection.put(result, localSpace);
        } catch (error) {
          tx.abort();
          reject(error);
        }
      };
      tx.oncomplete = () => resolve(result);
      tx.onerror = tx.onabort = () => reject(tx.error ?? new Error("No se pudo completar la operación local."));
    });
  }

  function cached(seed) {
    for (const key of [localKey + localSpace, online || practice ? "" : legacyKey]) {
      try {
        const data = key && JSON.parse(get(key));
        if (Array.isArray(data) && data.length && data.every(row => row && /^(HV-\d+|RS-[A-F0-9]{10})$/.test(row.id) &&
            typeof row.title === "string" && Number.isFinite(row.lat) && Number.isFinite(row.lng) &&
            Number.isFinite(Date.parse(row.created)) && ["pending", "progress", "done"].includes(row.status) && Array.isArray(row.history) &&
            row.history.every(entry => entry && Number.isFinite(Date.parse(entry.at)) && ["pending", "progress", "done"].includes(entry.status)))) return data;
      } catch { /* Try the next available copy. */ }
    }
    return seed;
  }

  function includePracticeExamples(rows, seed) {
    if (!practice || rows === seed) return rows;
    const present = new Set(rows.map(row => row.id));
    return [...rows, ...seed.filter(row => !present.has(row.id))];
  }

  async function localRead(seed) {
    try {
      return await transact("readonly", current => includePracticeExamples(current ?? cached(seed), seed));
    } catch {
      return includePracticeExamples(cached(seed), seed);
    }
  }

  async function localWrite(row, seed) {
    function insert(current) {
      const items = includePracticeExamples(current ?? cached(seed), seed);
      return [row, ...items.filter(item => item.id !== row.id)];
    }
    try {
      await transact("readwrite", insert);
    } catch {
      set(localKey + localSpace, JSON.stringify(insert(null)));
    }
    return row;
  }

  async function request(method, body, id) {
    const query = id ? "?id=" + encodeURIComponent(id) : "";
    const response = await fetch("/api/reports" + query, {
      method,
      headers: spring ? { "content-type":"application/json", [csrfHeader]:csrf } :
        { "content-type": "application/json", "x-roadsignal-space": space, "x-roadsignal-profile": profile },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(method === "GET" ? 90000 : 20000)
    });
    const result = await response.json().catch(() => null);
    if (!response.ok || !result) {
      if (spring && response.status === 401) location.assign("/login");
      const error = new Error(result?.error ?? "RoadSignal no pudo conectarse. Intentá actualizar.");
      error.status = response.status;
      error.code = result?.code;
      throw error;
    }
    return result;
  }

  return {
    online,
    spring,
    practice,
    accountName,
    shared: explicitSpace,
    readPreference(key, fallback) {
      try { return JSON.parse(get("roadsignal-ui:" + localSpace + ":" + key)) ?? fallback; }
      catch { return fallback; }
    },
    writePreference(key, value) {
      try {
        set("roadsignal-ui:" + localSpace + ":" + key, JSON.stringify(value));
        return true;
      } catch { return false; }
    },
    id: () => "RS-" + uuid().replaceAll("-", "").slice(0, 10).toUpperCase(),
    async load(seed) {
      if (spring) return (await request("GET")).reports;
      const local = await localRead(seed);
      if (!online) return local;
      const result = await request("GET");
      return [...result.reports, ...local.filter(item => item.id.startsWith("HV-"))];
    },
    localRead,
    async create(row, seed) {
      return online ? (await request("POST", row)).report : localWrite(row, seed);
    },
    async update(row, entry, version, seed) {
      if (!online || row.id.startsWith("HV-")) return localWrite(row, seed);
      return (await request("PATCH", { id: row.id, status: row.status, note: entry.note, actor: entry.actor.replace(/ · demo$/, ""), version })).report;
    },
    async photo(id) {
      return (await request("GET", undefined, id)).photo;
    },
    shareUrl() {
      const link = new URL(location.href);
      if (spring) return new URL("/", link).href;
      link.searchParams.set("espacio", space);
      link.hash = "inicio";
      return link.href;
    }
  };
})();
