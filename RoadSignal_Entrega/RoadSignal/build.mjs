import { readFile, mkdir, writeFile } from "node:fs/promises";

const file = (name) => new URL(name, import.meta.url);
const onlySpring = process.argv.includes("--spring");
const assets = ["style.css", "signal.css", "studio.css", "operations.css", "spectrum.css", "atlas.css", "design.css", "motion.css", "immersive.css", "terrain.css", "chronicle.css", "maps.css", "data.js", "audio.js", "scene.js", "atlas.js", "city.js", "chronicle.js", "intro.js", "app.js"];
const assetPath = name => (name.endsWith(".css") ? "estilos/" : "scripts/") + name;
const [template, api, heroPhoto, ...contents] = await Promise.all([
  readFile(file("frontend/index.html"), "utf8"),
  onlySpring ? "" : readFile(file("server/api.mjs"), "utf8"),
  readFile(file("frontend/recursos/heredia-dusk.webp")),
  ...assets.map(name => readFile(file("frontend/" + assetPath(name)), "utf8"))
]);
const html = assets.reduce((output, name, index) => {
  const css = name.endsWith(".css");
  const path = assetPath(name);
  const placeholder = css ? '<link rel="stylesheet" href="' + path + '">' : '<script src="' + path + '"></script>';
  if (!output.includes(placeholder)) throw new Error("Recurso ausente en la plantilla: " + name);
  const tag = css ? "style" : "script";
  const body = contents[index].trim().replace(
    'url("../recursos/heredia-dusk.webp")',
    () => 'url("data:image/webp;base64,' + heroPhoto.toString("base64") + '")'
  );
  return output.replace(placeholder, () => "<" + tag + ">\n" + body + "\n</" + tag + ">");
}, template);
const serverHtml = html.replace('name="roadsignal-api" content="off"', 'name="roadsignal-api" content="on"');
const worker = api + "\nconst homepage = " + JSON.stringify(serverHtml) + ";\n" +
  "export default {\n" +
  "  async fetch(request, env) {\n" +
  "    const path = new URL(request.url).pathname;\n" +
  "    if (path.startsWith('/api/')) return handleApi(request, env.DB);\n" +
  "    if (path !== '/' && path !== '/index.html') return new Response('No encontrado.', { status: 404 });\n" +
  "    return new Response(request.method === 'HEAD' ? null : homepage, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' } });\n" +
  "  }\n};\n";
await mkdir(file("dist/"), { recursive: true });
if (!onlySpring) {
  await mkdir(file("dist/server/"), { recursive: true });
  await writeFile(file("dist/index.html"), html, "utf8");
  await writeFile(file("dist/server/index.js"), worker, "utf8");
}
const springHead = "  <meta name=\"roadsignal-spring\" th:content=\"${municipal} ? 'staff' : 'citizen'\">\n  <meta name=\"roadsignal-name\" th:content=\"${displayName}\">\n  <meta name=\"roadsignal-account\" th:content=\"${accountEmail}\">\n  <meta name=\"roadsignal-csrf\" th:content=\"${_csrf.token}\">\n  <meta name=\"roadsignal-csrf-header\" th:content=\"${_csrf.headerName}\">\n  <link rel=\"stylesheet\" href=\"/webjars/leaflet/1.9.4/dist/leaflet.css\">\n  <script src=\"/webjars/leaflet/1.9.4/dist/leaflet.js\" defer></script>\n  <style>.final-map{height:310px;margin-top:8px;color:#192f44;border-radius:10px}.final-logout{margin-top:6px}</style>";
const withoutInlining = markup => markup
  .replaceAll("<script>","<script th:inline=\"none\">")
  .replaceAll("<style>","<style th:inline=\"none\">");
const portal = withoutInlining(serverHtml.replace("</head>",springHead + "\n</head>"))
  .replace('<span class="demo-badge">Demo académica</span>','')
  .replace('<button class="role-switch" id="switchRole"', '<a class="role-switch" href="/practica"><svg aria-hidden="true"><use href="#i-compass"/></svg><span>Modo de práctica</span></a><button class="role-switch" id="switchRole"')
  .replace('<button class="role-switch" id="switchRole"', '<form class="final-logout" method="post" th:action="@{/logout}"><button type="submit" class="role-switch">Cerrar sesión</button></form><button class="role-switch" id="switchRole"')
  .replace('<html lang="es-CR">','<html lang="es-CR" xmlns:th="http://www.thymeleaf.org">');
await writeFile(file("dist/portal.html"),portal,"utf8");
const practice = withoutInlining(html
  .replace("</head>",'<meta name="roadsignal-practice" content="on">\n</head>')
  .replace('Demo académica','Práctica · Datos ficticios')
  .replace('<button class="role-switch" id="switchRole"', '<a class="role-switch" href="/"><svg aria-hidden="true"><use href="#i-user"/></svg><span>Volver al portal</span></a><button class="role-switch" id="switchRole"'));
await writeFile(file("dist/practice.html"),practice,"utf8");
