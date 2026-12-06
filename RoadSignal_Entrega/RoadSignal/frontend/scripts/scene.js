"use strict";

const RoadScene = (() => {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const blocks = [];
  for (let x = -3; x <= 3; x++) {
    for (let z = -3; z <= 3; z++) {
      const n = Math.abs(x * 11 + z * 7);
      if ((x === 0 && z === 0) || n % 5 === 0) continue;
      blocks.push({ x: x + 0.42, z: z + 0.42, height: 0.20 + (n % 8) * 0.063,
        width: 0.46 + (n % 3) * 0.06, depth: 0.48 + (n % 4) * 0.04, color: (x * 3 + z * 7 + 35) % 5, tall: n % 7 === 2 });
    }
  }
  const palette = {
    ocean: ["#234c8c", "#182c68", "#376db0", "#72a8d6"],
    teal: ["#13666b", "#14415b", "#2f9a8c", "#80dec2"],
    violet: ["#59408d", "#36275f", "#865cb5", "#b492dc"],
    coral: ["#99556b", "#6f354f", "#bc7081", "#f6a99b"],
    base: ["#26375e", "#182846", "#233d61", "#567aaf"]
  };
  const reportColors = { pending:"#ffb982", progress:"#8acfff", done:"#a3f5be" };
  const districts = [
    [-3,-2],[-2,-3],[3,-2],[2,-3],[-3,0],[3,0],[0,-3],[-2,2],[2,2],[1,3],
    [-1,3],[-3,-1],[3,1],[-1,-2],[1,-2],[-2,1],[2,-1],[0,3]
  ];
  function signals(reports) {
    return reports.filter(report => Object.hasOwn(reportColors, report.status)).slice(0, districts.length)
      .map((report, index) => [...districts[index], reportColors[report.status], report.status, report.id]);
  }

  function mount(canvas, options = {}) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return () => {};
    let width = 0;
    let height = 0;
    let frame = 0;
    let seen = true;
    let last = 0;
    let tilt = 0;
    let target = 0;
    let cameraAngle = 0;
    let cameraScale = 1;
    let zoomTarget = 1;
    let elapsed = 0;
    const host = canvas.closest(".hero, .signal-intro, .city-stage");
    if (!host) return () => {};
    let reportSignals = options.reports ? signals(options.reports) : null;
    let filter = "";
    let highlight = "";
    const buildingColors = [palette.ocean, palette.violet, palette.teal, palette.ocean, palette.coral];

    function draw(time) {
      if (!width || !height) return;
      const reveal = options.cinematic ? 1 - Math.exp(-time / 850) : 1;
      const angle = 0.66 + tilt + (options.cinematic ? (.35 * (1 - reveal)) : 0);
      const sine = Math.sin(angle);
      const cosine = Math.cos(angle);
      const unit = Math.min(width * 0.083, height * 0.155) * cameraScale * (.87 + .13 * reveal);
      const ground = height * (.63 + .12 * (1 - reveal));
      const project = (x, y, z) => {
        const side = x * cosine - z * sine;
        const deep = x * sine + z * cosine;
        return [width * 0.54 + side * unit, ground + (deep * 0.49 - y * 0.86) * unit];
      };
      function shape(vertices, fill, stroke) {
        ctx.beginPath();
        for (const [i, xyz] of vertices.entries()) {
          const [x, y] = project(...xyz);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
      function line(a, b, color, size, dashes = []) {
        ctx.beginPath();
        ctx.moveTo(...project(...a));
        ctx.lineTo(...project(...b));
        ctx.strokeStyle = color;
        ctx.lineWidth = size;
        ctx.setLineDash(dashes);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      function box(x, z, w, d, h, colors, floor = 0) {
        const y = h + floor;
        shape([[x + w,floor,z],[x + w,floor,z + d],[x + w,y,z + d],[x + w,y,z]], colors[0], colors[3]);
        shape([[x,floor,z + d],[x + w,floor,z + d],[x + w,y,z + d],[x,y,z + d]], colors[1], colors[3]);
        shape([[x,y,z],[x + w,y,z],[x + w,y,z + d],[x,y,z + d]], colors[2], colors[3]);
      }
      ctx.clearRect(0, 0, width, height);
      const light = ctx.createRadialGradient(width * .56, height * .50, 0, width * .56, height * .50, Math.max(width, height) * .55);
      light.addColorStop(0, "#62e9f441");
      light.addColorStop(.65, "#9553ec29");
      light.addColorStop(1, "#10192a00");
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, width, height);
      box(-4.05, -3.65, 8.42, 8.05, 0.30, palette.base, -0.30);
      // Echo the street grid below the raised terrain to make the model's depth legible.
      for (const depth of [-.40,-.59]) {
        const shade = depth < -.5 ? "#a39de844" : "#8ac9ff8a";
        line([-4.05,depth,4.4],[4.37,depth,4.4],shade,1);
        line([4.37,depth,-3.65],[4.37,depth,4.4],shade,1);
      }
      for (let n = -3; n <= 4; n++) {
        line([n,0,-3.6], [n,0,4.35], "#6daba950", Math.max(2, unit * .11));
        line([-4,0,n], [4.3,0,n], "#6daba950", Math.max(2, unit * .11));
        line([n,0,-3.6], [n,0,4.35], "#9bc8b776", 0.8, [3, 5]);
        line([-4,0,n], [4.3,0,n], "#9bc8b776", 0.8, [3, 5]);
      }
      line([-3.9,0,0], [0,0,0], "#65ddffcd", 2);
      line([0,0,0], [0,0,3.9], "#ba93ffdd", 2);
      const scan = ((time / 3000) % 1) * 8 - 4;
      line([-4, .02, scan], [4.3, .02, scan], options.cinematic ? "#f5d6ffad" : "#a9ceff40", 1.45);
      const visible = [...blocks].sort((a, b) => (a.x-b.x)*sine + (a.z-b.z)*cosine);
      for (const b of visible) {
        const color = buildingColors[b.color];
        const towerHeight = (b.tall ? b.height + .44 : b.height) * (.60 + reveal * .40);
        box(b.x, b.z, b.width, b.depth, towerHeight, color);
        for (let floor = .29; floor < towerHeight - .05; floor += b.tall ? .18 : .24) {
          line([b.x+.12,floor,b.z+b.depth+.006], [b.x+b.width-.09,floor,b.z+b.depth+.006], "#e4eeffae", .85, [2, 3]);
        }
      }
      const beacons = reportSignals ?? [[-2.7,2.1,"#ffc183"], [2.4,-2.5,"#bf9dff"], [2.4,1.2,"#72ebff"]];
      for (const [i, [x,z,color,status,id]] of beacons.entries()) {
        if (filter && status !== filter) continue;
        const emphasized = Boolean(highlight) && highlight === id;
        const phase = (time / 2200 + i / 3) % 1;
        const tower = (.63 + Math.sin(phase * Math.PI) * .36) + (emphasized ? .9 : 0);
        line([x,0,z], [x,tower,z], color + (emphasized ? "ff" : "90"), emphasized ? 2 : 1.1);
        const point = project(x,tower,z);
        ctx.beginPath();
        ctx.arc(...point,Math.max(2,unit * (emphasized ? .10 : .047)),0,2*Math.PI);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(...project(x,0,z), unit * (.12 + phase * .42), unit * (.05 + phase * .19), 0, 0, 2 * Math.PI);
        ctx.strokeStyle = color + Math.round((1-phase)*210).toString(16).padStart(2,"0");
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      const pathColors = ["#9affde","#c197ff","#ffc186","#75ecff"];
      for (const [i, route] of [[0,-2],[-1,0],[2,0],[0,2]].entries()) {
        const step = ((time / (5700 + i * 600) + i * 0.26) % 1) * 3.4;
        const [x, y] = route[0] === 0 ? project(step - 1.7,0.035,route[1]) : project(route[0],0.035,step - 1.7);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(2.2, unit * .049), 0, Math.PI * 2);
        ctx.shadowColor = pathColors[i];
        ctx.shadowBlur = 12;
        ctx.fillStyle = pathColors[i];
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      const [pinX, pinY] = project(0, 1.65 + Math.sin(time / 620) * .11, 0);
      const [floorX, floorY] = project(0, 0, 0);
      const pulse = (time % 2150) / 2150;
      ctx.strokeStyle = "rgba(121,255,210," + (1 - pulse) * .66 + ")";
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.ellipse(floorX,floorY,unit*(.33 + pulse*.83),unit*(.15 + pulse*.35),0,0,Math.PI*2);
      ctx.stroke();
      const size = Math.max(18, unit * .53);
      ctx.save();
      ctx.translate(pinX, pinY);
      const chrome = ctx.createLinearGradient(-size, -size, size, size);
      chrome.addColorStop(0,"#eefff8");
      chrome.addColorStop(.51,"#73f4c8");
      chrome.addColorStop(1,"#289b7f");
      ctx.beginPath();
      ctx.moveTo(0,size*1.14);
      ctx.bezierCurveTo(-size*.9,size*.36,-size,-size*.19,-size*.79,-size*.66);
      ctx.bezierCurveTo(-size*.40,-size*1.38,size*.54,-size*1.38,size*.86,-size*.58);
      ctx.bezierCurveTo(size*1.09,-size*.02,size*.73,size*.46,0,size*1.14);
      ctx.shadowBlur = 25;
      ctx.shadowColor = "#51f3c8a6";
      ctx.fillStyle = chrome;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = "#d4fff0";
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0,-size*.35,size*.28,0,Math.PI*2);
      ctx.fillStyle = "#133940";
      ctx.fill();
      ctx.restore();
    }

    function loop(timestamp) {
      frame = 0;
      if (!seen || document.hidden || reduced.matches) return;
      if (timestamp - last > 32) {
        elapsed += Math.min(timestamp - last, 45);
        last = timestamp;
        tilt += (cameraAngle + target - tilt) * 0.15;
        cameraScale += (zoomTarget - cameraScale) * .14;
        draw(elapsed);
      }
      frame = requestAnimationFrame(loop);
    }
    function start() {
      if (!frame && seen && !document.hidden && !reduced.matches) frame = requestAnimationFrame(loop);
    }
    function resize() {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const scale = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw(elapsed);
    }
    function point(event) {
      const rect = host.getBoundingClientRect();
      if (!rect.width || event.pointerType === "touch") return;
      target = ((event.clientX - rect.left) / rect.width - .5) * .23;
    }
    function reset() { target = 0; }
    const resizeObserver = new ResizeObserver(resize);
    const intersection = new IntersectionObserver(entries => {
      seen = entries.at(-1).isIntersecting;
      start();
    });
    resizeObserver.observe(canvas);
    intersection.observe(canvas);
    host.addEventListener("pointermove", point);
    host.addEventListener("pointerleave", reset);
    reduced.addEventListener("change", start);
    document.addEventListener("visibilitychange", start);
    resize();
    start();
    canvas.classList.add("ready");
    const dispose = () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersection.disconnect();
      host.removeEventListener("pointermove", point);
      host.removeEventListener("pointerleave", reset);
      reduced.removeEventListener("change", start);
      document.removeEventListener("visibilitychange", start);
    };
    dispose.filter = status => {
      filter = status;
      highlight = "";
      draw(elapsed);
    };
    dispose.highlight = id => {
      highlight = id;
      draw(elapsed);
    };
    dispose.camera = command => {
      if (command === "zoom") zoomTarget = zoomTarget > 1 ? 1 : 1.28;
      else cameraAngle = Math.max(-.31, Math.min(.29, cameraAngle + (command === "left" ? -.12 : .12)));
      if (reduced.matches) {
        tilt = cameraAngle;
        cameraScale = zoomTarget;
        draw(elapsed);
      }
      return zoomTarget > 1;
    };
    return dispose;
  }

  return { mount, signals };
})();
