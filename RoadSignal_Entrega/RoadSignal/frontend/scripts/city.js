"use strict";

const RoadCity = (() => {
  const CENTER = [9.998, -84.116];
  const LIMIT = 5;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const color = { pending: "#ffc283", progress: "#9de0ff", done: "#abffd1" };
  const palettes = {
    night: { ground: [34, 73, 90], slab: "#111a35", edge: "#927fd197", road: "#1c294b", main: "#2b4263", paint: "#8eaed2a1", water: "#286995", waterEdge: "#74d9ff", facades: ["#56739d","#51538e","#537c87","#76669b"], window: "#ffe4b0", tree: "#4a9c86" },
    day: { ground: [106, 157, 135], slab: "#263c59", edge: "#a9e8d3ad", road: "#526378", main: "#586885", paint: "#fff3cccf", water: "#59a6c1", waterEdge: "#acf3f9", facades: ["#a4bdd5","#c2adcd","#82aca4","#cfb5b0"], window: "#354c6e", tree: "#3b7a63" },
    terrain: { ground: [55, 102, 109], slab: "#172a40", edge: "#90d6b8a0", road: "#42636b", main: "#647880", paint: "#e4f4cba2", water: "#3982ad", waterEdge: "#9becff", facades: [], window: "#e1ffda", tree: "#54a88d" }
  };

  function locations(reports, area = reports) {
    const center = RoadAtlas.project(...CENTER, 0);
    const records = reports.filter(item => Number.isFinite(item.lat) && Number.isFinite(item.lng) && Object.hasOwn(color, item.status));
    const points = records.map(item => {
      const [x, z] = RoadAtlas.project(item.lat, item.lng, 0);
      return { item, x: x - center[0], z: z - center[1] };
    });
    const extent = area.reduce((size, item) => {
      if (!Number.isFinite(item.lat) || !Number.isFinite(item.lng)) return size;
      const [x,z] = RoadAtlas.project(item.lat,item.lng,0);
      return Math.max(size, Math.abs(x-center[0]), Math.abs(z-center[1]));
    }, .006);
    return points.map(point => ({ item: point.item, x: point.x * 3.9 / extent, z: point.z * 3.9 / extent }));
  }

  const river = z => -2.95 + .42 * Math.sin(z * .88) + .24 * Math.cos(z * 1.75);
  function ground(x, z) {
    const upland = .16 + .78 * Math.exp(-((x - 3.05) ** 2 + (z + 3.2) ** 2) * .19);
    const hills = .11 * Math.sin(x * 1.2 + z * .64) + .07 * Math.cos(z * 1.48 - x * .22);
    return upland + hills - .12 * Math.exp(-((x - river(z)) ** 2) * 8);
  }

  const buildings = [];
  const trees = [];
  const vertex = (x, z, offset = 0) => [x, ground(x, z) + offset, z];
  const corners = [[-LIMIT,-LIMIT],[LIMIT,-LIMIT],[LIMIT,LIMIT],[-LIMIT,LIMIT]];
  const outline = corners.flatMap(([x,z], i) => {
    const [xx,zz] = corners[(i + 1) % 4];
    return Array.from({ length:20 }, (_, step) => vertex(x + (xx-x)*step/20, z + (zz-z)*step/20));
  });
  const stream = Array.from({ length:51 }, (_, i) => {
    const z = -4.9 + i * .196;
    return vertex(river(z), z, .043);
  });
  const cells = [];
  for (let z = -LIMIT; z < LIMIT; z += .5) {
    for (let x = -LIMIT; x < LIMIT; x += .5) {
      cells.push({ x: x+.25, z:z+.25, level:ground(x+.25,z+.25),
        vertices: [vertex(x,z),vertex(x+.5,z),vertex(x+.5,z+.5),vertex(x,z+.5)] });
    }
  }
  const streets = Array.from({ length:11 }, (_, index) => {
    const i = index - 5;
    const n = i * .86;
    return { main: i === 0 || i === 2, runs: [
      Array.from({ length:41 }, (_, step) => {
        const x = -4.78 + step * .239;
        return vertex(x, n, .069 + Math.max(0,.25 - Math.abs(x - river(n))) * .28);
      }),
      Array.from({ length:41 }, (_, step) => {
        const z = -4.78 + step * .239;
        return vertex(n, z, .065 + Math.max(0,.25 - Math.abs(n - river(z))) * .27);
      })
    ] };
  });
  for (let row = -5; row < 5; row++) {
    for (let col = -5; col < 5; col++) {
      const ix = row * 37 + col * 19 + 379;
      const x = col * .86 + .44;
      const z = row * .86 + .43;
      const nearRiver = Math.abs(x - river(z)) < .66;
      if (nearRiver || (row < -2 && col > 0) || ix % 7 === 0) {
        for (let i = 0; i < 3; i++) trees.push({ x: x + (i - 1) * .19, z: z + Math.sin(ix + i * 4) * .23, size: .12 + (ix + i) % 4 * .022 });
      } else {
        const central = Math.hypot(x, z) < 2.5;
        buildings.push({ x: x - .22, z: z - .19, width: .29 + ix % 4 * .045, depth: .30 + ix % 3 * .054,
          height: .14 + ix % 6 * (central ? .115 : .049), type: ix % 4, crown: ix % 5 === 0 });
        if (ix % 3 === 1) buildings.push({ x: x + .24, z: z + .06, width: .15, depth: .22, height: .12 + ix % 5 * .036, type: (ix + 2) % 4 });
      }
    }
  }

  const arterialPaths = streets.filter(street => street.main).flatMap(street => street.runs);
  const bridges = [-2.58, 0, 1.72].map(z => ({ x:river(z), z }));
  const plazas = [{ x:.26, z:.26 }, { x:2.83, z:-1.43 }, { x:-1.5, z:2.82 }];
  const crossings = [-2.58,-.86,.86,2.58].flatMap(z => [-.86,0,1.72].map(x => ({x,z})));
  const riverWalk = stream.map(([x,,z]) => vertex(x+.22,z,.031));
  const cityObjects = [...buildings,...trees];
  const ridge = Array.from({length:4}, (_, index) => {
    const radius = .48 + index * .32;
    return Array.from({length:49}, (_, step) => {
      const angle = step * Math.PI / 24;
      return vertex(3.05 + Math.cos(angle) * radius, -3.2 + Math.sin(angle) * radius, .018);
    });
  });

  function mount(stage, reports, onView, area = reports) {
    const canvas = stage.querySelector("canvas");
    const pins = stage.querySelector(".city-pins");
    const lights = stage.querySelector(".city-road-lights");
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const defaults = { yaw: -.66, pitch: .68, scale: 1, x: 0, z: 0 };
    const camera = { ...defaults };
    const goal = { ...defaults };
    const points = locations(reports, area);
    const compass = stage.querySelector(".city-compass-needle");
    const lanes = lights ? arterialPaths.map((_, index) => {
      const light = document.createElement("i");
      light.style.setProperty("--trip", (9 + index * 2) + "s");
      light.style.setProperty("--delay", (-2 - index * 2) + "s");
      return light;
    }) : [];
    lights?.replaceChildren(...lanes);
    const buttons = points.map(({ item }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.hidden = true;
      button.className = "city-pin " + item.status;
      button.dataset.cityHighlight = item.id;
      button.setAttribute("aria-label", item.title);
      button.setAttribute("aria-pressed", "false");
      button.title = item.title;
      const badge = document.createElement("span");
      badge.innerHTML = '<svg aria-hidden="true"><use href="#i-' + RoadAtlas.glyph(item.status) + '"/></svg>';
      badge.setAttribute("aria-hidden", "true");
      button.append(badge);
      return button;
    });
    pins.replaceChildren(...buttons);
    let frame = 0, width = 0, height = 0, filter = "", selected = "", mode = "night", showPins = true;
    let pixelUnit = 1;
    const fingers = new Map();
    const controller = new AbortController();
    const { signal } = controller;

    function draw() {
      if (!width || !height) return;
      const swatch = palettes[mode];
      const sine = Math.sin(camera.yaw), cosine = Math.cos(camera.yaw);
      const slope = Math.sin(camera.pitch), rising = Math.cos(camera.pitch);
      const unit = Math.min(width / 14.8, height / (13.1 * slope + 1.5)) * camera.scale;
      pixelUnit = unit;
      const depth = (x, z) => (x - camera.x) * sine + (z - camera.z) * cosine;
      const backToFront = (a,b) => depth(a.x,a.z) - depth(b.x,b.z);
      const project = (x, y, z) => {
        const perspective = 1 + depth(x, z) * (1 - slope) * .047;
        return [
          width * .5 + ((x - camera.x) * cosine - (z - camera.z) * sine) * unit * perspective,
          height * .52 + (depth(x, z) * slope - y * rising) * unit * perspective
        ];
      };
      function path(vertices, fill, stroke, lineWidth = 1) {
        ctx.beginPath();
        vertices.forEach(([x, y, z], index) => {
          const position = project(x, y, z);
          if (index) ctx.lineTo(...position);
          else ctx.moveTo(...position);
        });
        if (fill) {
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = lineWidth;
          ctx.stroke();
        }
      }
      function cuboid(x, z, w, d, base, top, fills) {
        const corners = [[x,z],[x+w,z],[x+w,z+d],[x,z+d]];
        const edges = corners.map(([a,b], i) => {
          const [c,e] = corners[(i + 1) % 4];
          return { vertices: [[a,base,b],[c,base,e],[c,top,e],[a,top,b]], depth: depth((a+c)/2,(b+e)/2), fill: fills[i % 2] };
        });
        edges.sort((a,b) => a.depth - b.depth).slice(-2).forEach(side => path(side.vertices, side.fill, "#17294288", .55));
        path(corners.map(([a,b]) => [a,top,b]), fills[2], "#bad5e36b", .55);
      }
      function pitchedRoof(x,z,w,d,top,ink) {
        const left = [x+w*.5,top+.11,z-.02];
        const right = [x+w*.5,top+.11,z+d+.02];
        path([[x-.025,top,z-.02],[x-.025,top,z+d+.02],right,left],ink,"#162939b0",.65);
        path([[x+w+.025,top,z-.02],[x+w+.025,top,z+d+.02],right,left],swatch.facades[3],"#233747c4",.65);
        path([left,right],null,"#dfd8c875",.68);
      }

      ctx.clearRect(0, 0, width, height);
      const floor = y => corners.map(([x,z]) => [x,y,z]);
      const shadow = ctx.createRadialGradient(width*.5,height*.76,9,width*.5,height*.76,Math.min(width,height)*.48);
      shadow.addColorStop(0,"#060f23ba");
      shadow.addColorStop(1,"#060f2300");
      ctx.fillStyle = shadow;
      ctx.fillRect(0,height*.5,width,height*.5);
      for (const layer of [-.71,-.54,-.37]) path(floor(layer), layer === -.37 ? swatch.slab : "#131e39", swatch.edge, 1);
      for (let i = 0; i < outline.length; i++) {
        const a = outline[i], b = outline[(i + 1) % outline.length];
        if (depth((a[0]+b[0])/2,(a[2]+b[2])/2) < depth(0,0)) continue;
        path([a,b,[b[0],-.37,b[2]],[a[0],-.37,a[2]]], swatch.slab, swatch.edge, .55);
      }
      for (const { vertices, level } of [...cells].sort(backToFront)) {
        const light = mode === "terrain" ? Math.floor(level * 9) * 8 : Math.floor(level * 16) * 2;
        const earth = swatch.ground.map((channel, i) => channel + light * (i === 2 ? .55 : 1));
        const fill = "rgb(" + earth.join(",") + ")";
        path(vertices, fill, mode === "terrain" ? "#bbead24a" : fill, .65);
      }

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const contour of ridge) path(contour,null,mode === "terrain" ? "#d0fae5ac" : "#c5f4cf50",Math.max(.65,unit*.013));
      for (const {x,z} of plazas) {
        const lot = (w,d) => [vertex(x-w,z-d,.028),vertex(x+w,z-d,.028),vertex(x+w,z+d,.028),vertex(x-w,z+d,.028)];
        path(lot(.23,.23),mode === "night" ? "#47746c" : "#9ebca0",swatch.edge,1);
        path(lot(.079,.079),swatch.water,swatch.waterEdge,.75);
        if (unit > 26) {
          path([vertex(x-.2,z,.036),vertex(x+.2,z,.036)],null,swatch.paint,.7);
          path([vertex(x,z-.2,.036),vertex(x,z+.2,.036)],null,swatch.paint,.7);
        }
      }
      path(stream, null, swatch.waterEdge, Math.max(2, unit * .23));
      path(stream, null, swatch.water, Math.max(1.6, unit * .17));
      path(stream, null, "#bcedf77a", .8);
      path(riverWalk,null,mode === "terrain" ? "#bdf0baa3" : "#9accac72",Math.max(.7,unit*.022));
      for (const { main, runs } of streets) {
        if (mode === "terrain" && !main) continue;
        for (const street of runs) {
          path(street, null, swatch.edge, unit * (main ? .21 : .105));
          path(street, null, main ? swatch.main : swatch.road, unit * (main ? .17 : .076));
          if (main) {
            ctx.setLineDash([Math.max(2, unit*.09),Math.max(2, unit*.08)]);
            path(street, null, swatch.paint, Math.max(.65, unit * .016));
            ctx.setLineDash([]);
          }
        }
      }
      for (const {x,z} of bridges) {
        const rail = offset => [vertex(x-.27,z+offset,.172),vertex(x+.27,z+offset,.172)];
        path(rail(-.09),null,swatch.paint,Math.max(.8,unit*.014));
        path(rail(.09),null,swatch.paint,Math.max(.8,unit*.014));
      }
      if (mode !== "terrain") {
        const detailed = unit > 32;
        if (detailed) for (const {x,z} of crossings) {
          for (let stripe=-2;stripe<=2;stripe++) {
            const start = x+stripe*.038;
            path([vertex(start,z+.12,.079),vertex(start,z+.213,.079)],null,swatch.paint,Math.max(.7,unit*.016));
          }
          const px = x+.18, pz = z-.17;
          const base = ground(px,pz);
          path([[px,base,pz],[px,base+.31,pz],[px-.087,base+.31,pz]],null,swatch.paint,Math.max(.85,unit*.015));
          const [lx,ly] = project(px-.087,base+.31,pz);
          ctx.fillStyle = mode === "night" ? "#ffeab3" : "#fbf3dd";
          ctx.fillRect(lx-1,ly-1,2,2);
        }
        const objects = cityObjects.slice().sort(backToFront);
        for (const object of objects) {
          const { x, z, size, type, crown } = object;
          const base = ground(x, z) + .025;
          if (size) {
            const p = project(x,base + size*.72,z);
            path([[x,base,z],[x,base+size*.63,z]],null,"#193634",Math.max(.6,unit*.026));
            const shade = ctx.createRadialGradient(p[0]-unit*size*.15,p[1]-unit*size*.16,0,...p,Math.max(1,unit*size*.47));
            shade.addColorStop(0,mode === "night" ? "#89b8a0" : "#a9d6a5");
            shade.addColorStop(.62,swatch.tree);
            shade.addColorStop(1,"#183e43");
            ctx.fillStyle = shade;
            ctx.beginPath();
            ctx.arc(...p,Math.max(1,unit*size*.47),0,Math.PI*2);
            ctx.fill();
            continue;
          }
          const { width: w, depth: d, height: h } = object;
          const top = base + h;
          path([vertex(x,z,.034),vertex(x+w+h*.44,z+h*.26,.034),
            vertex(x+w+h*.44,z+d+h*.26,.034),vertex(x,z+d,.034)],mode === "night" ? "#09172e55" : "#16263e3e");
          cuboid(x,z,w,d,base,top,[swatch.facades[type],swatch.road,swatch.facades[(type+1)%4]]);
          if (detailed && h < .37 && !crown) pitchedRoof(x,z,w,d,top,mode === "night" ? "#926c70" : "#af7568");
          if (h > .27 && unit > 24) {
            const rim = [[x+.025,top+.015,z+.025],[x+w-.025,top+.015,z+.025],
              [x+w-.025,top+.015,z+d-.025],[x+.025,top+.015,z+d-.025],[x+.025,top+.015,z+.025]];
            path(rim,null,mode === "night" ? "#d5e6f66a" : "#fffcdf94",.65);
          }
          if (crown) cuboid(x+w*.25,z+d*.22,w*.5,d*.55,top,top+.14,[swatch.main,swatch.road,swatch.facades[type]]);
          if (h > .46 && unit > 22) {
            const wall = cosine > 0 ? z+d+.004 : z-.004;
            for (let y = base+.16; y < top-.07; y += .125) {
              ctx.setLineDash([1.4,2.6]);
              path([[x+.05,y,wall],[x+w-.04,y,wall]],null,swatch.window,.85);
              ctx.setLineDash([]);
            }
          }
        }
      }
      lanes.forEach((light, index) => {
        const road = arterialPaths[index].map(vertex => project(...vertex).map(Math.round).join(" "));
        light.style.offsetPath = 'path("M' + road.join(" L") + '")';
      });
      const north = Math.atan2(sine, cosine * slope);
      compass.style.rotate = north + "rad";
      points.forEach(({ item, x, z }, i) => {
        const pin = buttons[i];
        const top = ground(x,z) + (selected === item.id ? .82 : .57);
        const [left, y] = project(x,top,z);
        const visible = showPins && (!filter || item.status === filter) && left > 12 && left < width-12 && y > 13 && y < height-13;
        pin.hidden = !visible;
        if (!visible) return;
        pin.style.transform = "translate3d(" + left + "px," + y + "px,0) translate(-50%,-50%)";
        pin.style.zIndex = selected === item.id ? "100" : String(20 + Math.round(depth(x,z) * 2));
        const [baseX,baseY] = project(...vertex(x,z,.091));
        ctx.beginPath();
        ctx.ellipse(baseX,baseY,Math.max(4,unit*.12),Math.max(2,unit*.061),0,0,Math.PI*2);
        ctx.strokeStyle = color[item.status];
        ctx.lineWidth = selected === item.id ? 1.7 : .7;
        ctx.stroke();
        path([vertex(x,z,.09),[x,top,z]],null,color[item.status],selected === item.id ? 2.1 : .95);
      });
    }

    function update() {
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        let moving = false;
        for (const key of Object.keys(camera)) {
          const delta = goal[key] - camera[key];
          if (!reduced.matches && Math.abs(delta) > .001) {
            camera[key] += delta * .29;
            moving = true;
          } else camera[key] = goal[key];
        }
        draw();
        if (moving) update();
      });
    }

    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2800000/(width*height)));
      const pixelsWide = Math.round(width*ratio), pixelsHigh = Math.round(height*ratio);
      if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
        canvas.width = pixelsWide;
        canvas.height = pixelsHigh;
        ctx.setTransform(ratio,0,0,ratio,0,0);
      }
      update();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    function zoom(amount) {
      goal.scale = clamp(goal.scale * amount, .72, 3.15);
      onView(goal.scale, goal.pitch > 1.4);
      update();
    }
    function pan(dx,dy) {
      if (!pixelUnit) return;
      const sin = Math.sin(goal.yaw), cos = Math.cos(goal.yaw);
      const x = dx / pixelUnit, z = dy / (pixelUnit * Math.sin(goal.pitch));
      goal.x = clamp(goal.x - x*cos - z*sin,-5,5);
      goal.z = clamp(goal.z + x*sin - z*cos,-5,5);
      update();
    }
    canvas.addEventListener("pointerdown", event => {
      if (event.button !== 0 || fingers.size >= 2) return;
      fingers.set(event.pointerId, [event.clientX, event.clientY]);
      canvas.setPointerCapture(event.pointerId);
      canvas.classList.add("dragging");
    }, { signal });
    canvas.addEventListener("pointermove", event => {
      const last = fingers.get(event.pointerId);
      if (!last) return;
      const next = [event.clientX, event.clientY];
      fingers.set(event.pointerId, next);
      if (fingers.size === 2) {
        const other = [...fingers.entries()].find(([id]) => id !== event.pointerId)[1];
        const before = Math.hypot(last[0] - other[0], last[1] - other[1]);
        const after = Math.hypot(next[0] - other[0], next[1] - other[1]);
        pan((next[0]-last[0])/2,(next[1]-last[1])/2);
        if (before > 8 && after > 8) zoom(after / before);
        return;
      }
      if (event.shiftKey) {
        pan(next[0]-last[0],next[1]-last[1]);
        return;
      }
      goal.yaw += (next[0] - last[0]) * .009;
      goal.pitch = clamp(goal.pitch + (next[1] - last[1]) * .007, .35, 1.55);
      onView(goal.scale, goal.pitch > 1.4);
      update();
    }, { signal });
    canvas.addEventListener("lostpointercapture", event => {
      fingers.delete(event.pointerId);
      if (!fingers.size) canvas.classList.remove("dragging");
    }, { signal });
    canvas.addEventListener("wheel", event => {
      if (event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      zoom(event.deltaY > 0 ? .9 : 1.11);
    }, { signal, passive:false });
    resize();

    return {
      dispose() { observer.disconnect(); controller.abort(); cancelAnimationFrame(frame); pins.replaceChildren(); lights?.replaceChildren(); },
      setFilter(status) { filter = status; selected = ""; update(); },
      setMode(next) { if (Object.hasOwn(palettes,next)) { mode = next; stage.dataset.mode = next; update(); } },
      setPins(visible) { showPins = visible; update(); },
      select(id, focus) {
        selected = id;
        const point = points.find(p => p.item.id === id);
        if (focus && point) {
          goal.x = point.x * .76;
          goal.z = point.z * .76;
          goal.scale = Math.max(goal.scale, 1.15);
          onView(goal.scale, goal.pitch > 1.4);
        }
        update();
      },
      camera(command) {
        if (command === "closer" || command === "farther") zoom(command === "closer" ? 1.23 : 1/1.23);
        else {
          if (command === "reset") Object.assign(goal, defaults);
          if (command === "left" || command === "right") goal.yaw += command === "left" ? -.36 : .36;
          if (command === "overhead") goal.pitch = goal.pitch > 1.4 ? defaults.pitch : 1.53;
          onView(goal.scale, goal.pitch > 1.4);
          update();
        }
        return goal.pitch > 1.4;
      }
    };
  }
  return { locations, mount };
})();
