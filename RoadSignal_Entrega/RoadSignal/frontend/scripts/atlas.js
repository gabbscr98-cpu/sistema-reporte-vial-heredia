"use strict";

const RoadAtlas = (() => {
  const MIN = 12;
  const MAX = 18;
  const radians = Math.PI / 180;
  const clamp = (value, a, b) => Math.max(a, Math.min(b, value));
  function project(lat, lng, zoom) {
    const scale = 256 * 2 ** zoom;
    return [scale * (lng + 180) / 360, scale * (1 - Math.asinh(Math.tan(clamp(lat, -85.0511, 85.0511) * radians)) / Math.PI) / 2];
  }
  function unproject(x, y, zoom) {
    const scale = 256 * 2 ** zoom;
    return [Math.atan(Math.sinh(Math.PI * (1 - 2 * clamp(y, 0, scale) / scale))) / radians, x * 360 / scale - 180];
  }
  function fit(records, width, height) {
    if (!records.length || !width || !height) return null;
    const points = records.map(item => project(item.lat, item.lng, 0));
    const xs = points.map(point => point[0]);
    const ys = points.map(point => point[1]);
    const west = Math.min(...xs), east = Math.max(...xs), north = Math.min(...ys), south = Math.max(...ys);
    const zoom = clamp(Math.floor(Math.log2(Math.min(
      Math.max(32, width - 100) / (east - west || 1e-10),
      Math.max(32, height - 126) / (south - north || 1e-10)
    ))), MIN, MAX - 1);
    return { center: unproject((west + east) / 2, (north + south) / 2, 0), zoom };
  }
  function cluster(points, radius) {
    const groups = [];
    for (const point of [...points].sort((a, b) => a.item.id.localeCompare(b.item.id))) {
      const group = groups.find(g => Math.hypot(g.x - point.x, g.y - point.y) <= radius);
      if (!group) groups.push({ x: point.x, y: point.y, items: [point.item] });
      else {
        group.items.push(point.item);
        group.x += (point.x - group.x) / group.items.length;
        group.y += (point.y - group.y) / group.items.length;
      }
    }
    return groups;
  }
  const glyphs = { pending:"map-damage", progress:"map-repair", done:"map-clear" };
  const clusterColors = { pending:"#ffb675", progress:"#8cdbfa", done:"#90e4b3" };
  function glyph(status) { return Object.hasOwn(glyphs,status) ? glyphs[status] : "pin"; }
  function composition(items) {
    const counts = {pending:0,progress:0,done:0};
    for (const item of items) if (Object.hasOwn(counts,item.status)) counts[item.status]++;
    const segments = [];
    let end = 0;
    for (const [status,count] of Object.entries(counts)) if (count) {
      const start = end;
      end += count / items.length * 100;
      segments.push(clusterColors[status] + " " + start + "% " + Math.min(100,end) + "%");
    }
    const leader = Object.keys(counts).find(status => counts[status] > items.length / 2);
    return { lead:leader ? glyph(leader) : "map-fleet", paint:segments.length > 1 ? "linear-gradient(90deg," + segments.join(",") + ")" : segments[0]?.split(" ")[0], counts };
  }
  function scale(lat, zoom, maxPixels = 78) {
    const metersPerPixel = 40075016.69 * Math.cos(lat * radians) / (256 * 2 ** zoom);
    const max = Math.max(1, metersPerPixel * maxPixels);
    const order = 10 ** Math.floor(Math.log10(max));
    const meters = [5,2,1].map(n => n * order).find(n => n <= max) ?? order;
    return { pixels: meters / metersPerPixel, text: meters >= 1000 ? (meters / 1000) + " km" : meters + " m" };
  }
  function zoomAround(center, previousZoom, nextZoom, x, y) {
    const [oldX, oldY] = project(...center, previousZoom);
    const ratio = 2 ** (nextZoom - previousZoom);
    return unproject((oldX + x) * ratio - x, (oldY + y) * ratio - y, nextZoom);
  }
  function distance(a, b) {
    const h = Math.sin((b[0] - a[0]) * radians / 2) ** 2 +
      Math.cos(a[0] * radians) * Math.cos(b[0] * radians) * Math.sin((b[1] - a[1]) * radians / 2) ** 2;
    const root = Math.sqrt(clamp(h, 0, 1));
    return 12742000 * Math.atan2(root, Math.sqrt(1 - root * root));
  }
  const distanceFormat = new Intl.NumberFormat("es-CR", { maximumFractionDigits:2 });
  function distanceLabel(meters) {
    return meters >= 1000 ? distanceFormat.format(meters / 1000) + " km" : Math.round(meters) + " m";
  }
  return { project, unproject, fit, cluster, scale, zoomAround, distance, distanceLabel, glyph, composition, MIN, MAX, clamp };
})();
