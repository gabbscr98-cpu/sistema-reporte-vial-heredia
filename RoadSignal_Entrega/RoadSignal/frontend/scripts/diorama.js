"use strict";

const RoadDiorama = (() => {
  const materials = {
    foundation: ["#223146", "#141e32", "#485b6d", "#71849a"],
    pavement: ["#536371", "#364655", "#a9b7ba", "#758a98"],
    structure: ["#345368", "#22364e", "#60798d", "#779aaf"],
    steel: ["#566879", "#334559", "#9dadb7", "#afc3ce"],
    dark: ["#1e2d42", "#101a2b", "#33485f", "#516a82"],
    glass: ["#20445e", "#17304e", "#5494aa", "#8bdaea"],
    plant: ["#37645a", "#244941", "#709f7d", "#91b392"],
    amber: ["#c27b36", "#8f4e1f", "#ffd47c", "#ffe4a3"]
  };
  const states = {pending:"#ffd38a", progress:"#75dbff", done:"#95f0c7"};

  function mount(canvas, variant) {
    const context = canvas?.getContext("2d");
    if (!context) return () => {};
    const repair = variant === "repair";
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const host = canvas.closest(".hero, .page-head") ?? canvas;
    let width=0, height=0, elapsed=0, last=0, frame=0, target=0, rotation=0;
    let onscreen=true, activeStatus="";
    const vehicle = repair
      ? ["#bf8d49","#815a30","#f2d48b","#ffe2a4"]
      : ["#217ba0","#195272","#65c2db","#9ee7ef"];

    function draw(time) {
      if (width < 1 || height < 1) return;
      const angle = .68 + rotation;
      const sine = Math.sin(angle), cosine = Math.cos(angle);
      const unit = Math.min(width / 14.5, height / 8.4);
      const project = ([x,y,z]) => [
        width * .5 + ((x-5)*cosine-(z-4)*sine)*unit,
        height * .55 + (((x-5)*sine+(z-4)*cosine)*.52-y*.88)*unit
      ];
      function face(vertices, fill, stroke) {
        context.beginPath();
        vertices.forEach((point,index) => context[index ? "lineTo" : "moveTo"](...project(point)));
        context.closePath();
        context.fillStyle = fill;
        context.fill();
        if (stroke) {
          context.strokeStyle = stroke;
          context.lineWidth = .62;
          context.stroke();
        }
      }
      function line(a,b,color,weight=.7) {
        context.beginPath();
        context.moveTo(...project(a));
        context.lineTo(...project(b));
        context.strokeStyle=color;
        context.lineWidth=weight;
        context.stroke();
      }
      function floor(x,z,w,d,color,b=.023) {
        face([[x,b,z],[x+w,b,z],[x+w,b,z+d],[x,b,z+d]],color);
      }
      function box(x,z,w,d,h,paint,base=0) {
        const top=base+h;
        face([[x+w,base,z],[x+w,base,z+d],[x+w,top,z+d],[x+w,top,z]],paint[0],paint[3]);
        face([[x,base,z+d],[x+w,base,z+d],[x+w,top,z+d],[x,top,z+d]],paint[1],paint[3]);
        face([[x,top,z],[x+w,top,z],[x+w,top,z+d],[x,top,z+d]],paint[2],paint[3]);
      }
      function beacon(x,y,z,color,strength) {
        const [u,v]=project([x,y,z]);
        const radius=Math.max(2,unit*.31);
        const glow=context.createRadialGradient(u,v,0,u,v,radius);
        glow.addColorStop(0,color);
        glow.addColorStop(1,color+"00");
        context.save();
        context.globalAlpha=strength;
        context.fillStyle=glow;
        context.fillRect(u-radius,v-radius,radius*2,radius*2);
        context.fillStyle="#f4fcf3";
        context.beginPath();
        context.arc(u,v,Math.max(1.1,unit*.035),0,Math.PI*2);
        context.fill();
        context.restore();
      }
      function planter(x,z,w) {
        box(x,z,w,.63,.24,materials.pavement);
        for (let i=0;i<4;i++) {
          const offset=.1 + (i%2)*.27;
          box(x+offset,z+.08+Math.floor(i/2)*.25,w*.32,.23,.34+(i%2)*.13,materials.plant,.23);
        }
      }
      function cone(x,z) {
        floor(x-.16,z-.16,.32,.32,"#222c3b");
        face([[x-.14,.04,z+.13],[x+.14,.04,z+.13],[x,.51,z]],"#e18341","#ffae64");
        face([[x+.14,.04,z+.13],[x+.14,.04,z-.13],[x,.51,z]],"#ac5c32","#dc854c");
        line([x-.074,.24,z+.067],[x+.073,.24,z+.067],"#fff4df",Math.max(1.4,unit*.052));
      }
      function lamp(x,z) {
        box(x-.09,z-.10,.25,.25,.10,materials.steel);
        box(x,z,.075,.075,1.74,materials.dark,.08);
        box(x-.16,z-.08,.41,.21,.087,materials.steel,1.79);
        beacon(x+.17,1.80,z+.1,"#ffdda2",.64);
      }
      function barricade(x,z) {
        for (const support of [x,x+1.1]) box(support,z,.07,.10,.69,materials.steel);
        box(x-.10,z-.02,1.36,.14,.24,materials.amber,.43);
        for (let n=0;n<5;n++) {
          const stripe=x-.02+n*.24;
          line([stripe,.46,z+.126],[stripe+.14,.65,z+.126],"#fff1d1",Math.max(1.1,unit*.043));
        }
      }
      function truck(x,z) {
        floor(x-.14,z-.10,3.14,1.39,"#0a1324b9",.036);
        for (const tire of [x+.42,x+2.36]) {
          const [px,py]=project([tire,.18,z+1.04]);
          context.fillStyle="#111a29";
          context.strokeStyle="#677987";
          context.beginPath();
          context.ellipse(px,py,unit*.23,unit*.27, -.2,0,Math.PI*2);
          context.fill();
          context.stroke();
          context.fillStyle="#9eacba";
          context.beginPath();
          context.ellipse(px,py,unit*.095,unit*.12,-.2,0,Math.PI*2);
          context.fill();
        }
        box(x,z,2.9,1.03,.30,vehicle,.24);
        box(x,z+.08,1.05,.87,.15,materials.steel,.55);
        box(x+.17,z+.15,.73,.73,.055,materials.dark,.71);
        box(x+1.08,z+.07,1,.89,.46,vehicle,.54);
        box(x+1.24,z+.05,.72,.93,.30,materials.glass,.72);
        box(x+1.14,z+.02,.94,.97,.055,vehicle,1.03);
        line([x+1.52,.76,z+.99],[x+1.52,1.02,z+.99],"#153549",Math.max(.7,unit*.024));
        line([x+1.28,.95,z+.99],[x+1.84,.95,z+.99],"#bde7e8a0",.7);
        box(x+1.94,z+1.04,.12,.12,.084,materials.steel,.73);
        for (let stripe=0;stripe<3;stripe++) {
          const strip=.34+stripe*.06;
          line([x+2.91,strip,z+.35],[x+2.91,strip,z+.70],"#34475f",Math.max(.65,unit*.022));
        }
        box(x+2.08,z+.04,.78,.95,.16,vehicle,.55);
        line([x+.96,.44,z+1.04],[x+2.87,.44,z+1.04],"#e5f6f4",Math.max(1,unit*.039));
        line([x+2.91,.37,z+.08],[x+2.91,.37,z+.97],"#a0bacb",Math.max(1,unit*.037));
        box(x+1.44,z+.30,.34,.44,.082,repair ? materials.amber : materials.glass,1.10);
        const cycle = (time % 1650)/1650;
        for (const span of [.33,.65]) beacon(x+1.63,1.20,z+span,repair ? "#ffc56d" : "#79dbff",reduced.matches ? .65 : cycle < .32 ? .97 : .26);
        beacon(x+2.91,.48,z+.16,"#fff4d5",.72);
        beacon(x+2.91,.48,z+.89,"#fff4d5",.72);
      }

      context.clearRect(0,0,width,height);
      const ambient=context.createRadialGradient(width*.54,height*.58,0,width*.54,height*.58,Math.max(width,height)*.58);
      ambient.addColorStop(0,repair ? "#ffd17632" : "#76cfff38");
      ambient.addColorStop(1,"#20304700");
      context.fillStyle=ambient;
      context.fillRect(0,0,width,height);
      box(.15,.17,9.7,7.6,.21,materials.foundation,-.56);
      box(0,0,10,8,.35,materials.foundation,-.35);
      floor(.12,3.88,9.76,3.18,"#263746");
      floor(.12,7.10,9.76,.68,"#7b9099");
      floor(.12,3.60,9.76,.28,"#81949b");
      for(let x=.48;x<10;x+=1.06) floor(x,5.39,.46,.043,"#d7cba1");
      for(let x=.57;x<2.05;x+=.27) floor(x,4.12,.13,2.78,"#c8d6d1");
      for(let x=.22;x<10;x+=.57) line([x,.036,7.10],[x,.036,7.78],"#526773");

      if (repair) {
        box(.58,1.13,2.33,2.04,.19,materials.pavement);
        box(.78,1.36,1.75,.45,.37,materials.dark,.19);
        box(.91,1.50,1.18,.24,.13,materials.amber,.56);
        for (const x of [3.0,6.4,8.0]) planter(x,1.2,.78);
        for (const x of [4.15,4.61,5.08]) box(x,2.17,.35,.38,.43,materials.steel);
        box(6.22,.58,2.9,.17,1.03,materials.structure);
        box(6.22,.58,.17,1.42,.93,materials.structure);
        box(7.97,.80,.94,.45,.54,materials.dark);
        box(8.03,.78,.83,.47,.07,materials.amber,.54);
        barricade(2.26,3.36);
        barricade(4.45,3.36);
        lamp(9.35,3.40);
        const hole=[[1.88,.04,4.81],[2.12,.04,4.54],[2.64,.04,4.61],[2.89,.04,4.96],[2.61,.04,5.21],[2.12,.04,5.13]];
        face(hole,"#0d1621","#111c27");
        for(const [x,z] of [[1.61,4.38],[2.90,4.47],[3.12,5.42],[1.96,5.53]]) cone(x,z);
        const truckPosition=repair && !reduced.matches ? 4.87 + .66 * Math.sin(time/2200) : 5;
        truck(truckPosition,5.61);
        for(const x of [4.45,4.82,8.38]) cone(x,7.38);
      } else {
        box(.65,.64,8.70,2.87,.19,materials.pavement);
        box(.67,.64,8.62,.25,2.36,materials.structure,.15);
        box(.67,.64,.24,2.53,2.26,materials.structure,.15);
        box(.63,.60,8.76,.48,.13,materials.steel,2.48);
        box(.60,.64,.40,2.61,.11,materials.steel,2.42);
        for (const x of [.99,3.18,5.36,7.52,8.84]) box(x,.92,.24,.29,2.12,materials.steel,.16);
        for(const x of [1.18,2.12,3.34,4.24,5.52,6.45]) {
          box(x,1.12,.82,.12,.81,materials.glass,1.21);
          for(let stripe=0;stripe<3;stripe++) {
            const length=.24+((stripe + Math.round(time/700))%4)*.08;
            line([x+.09,1.34+stripe*.15,1.25],[x+.09+length,1.34+stripe*.15,1.25],stripe===1?"#a3ebd7":"#71c8ed");
          }
        }
        box(1.11,1.51,5.99,.72,.16,materials.steel,.79);
        for(const x of [1.26,3.32,5.24,6.65]) box(x,1.74,.25,.30,.65,materials.dark,.16);
        for(const x of [1.82,4.46]) {
          box(x,2.61,.52,.56,.29,materials.dark,.19);
          box(x,2.92,.52,.20,.40,materials.steel,.42);
        }
        box(7.47,1.15,1.39,.24,1.87,materials.dark,.16);
        box(7.67,1.42,.95,.09,1.44,materials.glass,.27);
        line([8.11,.34,1.53],[8.11,1.66,1.53],"#719ba9");
        planter(.65,3.03,.86);
        planter(8.72,2.40,.68);
        truck(4.56,5.60);
        lamp(9.31,7.45);
        const signalColor=states[activeStatus] ?? states.progress;
        for (const x of [1.10,5.53,8.83]) beacon(x,2.22,1.21,signalColor,.43+.35*(1+Math.sin(time/620+x))/2);
      }
    }

    function loop(now) {
      frame=0;
      if (!onscreen || document.hidden || reduced.matches) return;
      if(now-last>=41) {
        elapsed+=Math.min(now-last,90);
        last=now;
        rotation+=(target-rotation)*.15;
        draw(elapsed);
      }
      frame=requestAnimationFrame(loop);
    }
    function start() {
      if (!frame && onscreen && !document.hidden && !reduced.matches) {
        last=performance.now();
        frame=requestAnimationFrame(loop);
      }
    }
    function resize() {
      width=canvas.clientWidth;
      height=canvas.clientHeight;
      const ratio=Math.min(devicePixelRatio || 1,1.7);
      canvas.width=Math.round(width*ratio);
      canvas.height=Math.round(height*ratio);
      context.setTransform(ratio,0,0,ratio,0,0);
      draw(elapsed);
    }
    function point(event) {
      if(event.pointerType==="touch") return;
      const rect=host.getBoundingClientRect();
      if(rect.width) target=Math.max(-.17,Math.min(.17,((event.clientX-rect.left)/rect.width-.5)*.35));
    }
    function reset() {target=0}
    function motionChanged() {
      if(reduced.matches){cancelAnimationFrame(frame);frame=0;elapsed=0;target=0;rotation=0;draw(0)}
      else start();
    }
    const resizeObserver=new ResizeObserver(resize);
    const viewportObserver=new IntersectionObserver(([entry])=>{
      onscreen=entry.isIntersecting;
      if(!onscreen){cancelAnimationFrame(frame);frame=0}
      else start();
    });
    canvas.classList.add("ready");
    resizeObserver.observe(canvas);
    viewportObserver.observe(canvas);
    host.addEventListener("pointermove",point,{passive:true});
    host.addEventListener("pointerleave",reset);
    document.addEventListener("visibilitychange",start);
    reduced.addEventListener("change",motionChanged);
    resize();
    start();
    const dispose=()=>{
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      viewportObserver.disconnect();
      host.removeEventListener("pointermove",point);
      host.removeEventListener("pointerleave",reset);
      document.removeEventListener("visibilitychange",start);
      reduced.removeEventListener("change",motionChanged);
    };
    dispose.filter=status=>{activeStatus=status;draw(elapsed)};
    return dispose;
  }
  function mountArtwork(element, canvas, variant) {
    if (!element) return mount(canvas, variant);
    const image=element.querySelector("img");
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const host=element.closest(".hero, .page-head");
    const events=new AbortController();
    let fallback, filter="";
    let frame=0, point;
    function ready() {
      element.classList.add("ready");
      fallback?.();
      fallback=undefined;
      canvas?.classList.remove("ready");
    }
    function useFallback() {
      if (fallback) return;
      fallback=mount(canvas,variant);
      fallback.filter?.(filter);
    }
    if (image.complete) {
      if (image.naturalWidth) ready();
      else useFallback();
    } else {
      image.addEventListener("load",ready,{once:true,signal:events.signal});
      image.addEventListener("error",useFallback,{once:true,signal:events.signal});
    }
    const observer=new IntersectionObserver(([entry])=>element.classList.toggle("is-visible",entry.isIntersecting));
    observer.observe(element);
    function aim() {
      frame=0;
      const rect=host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x=(point.clientX-rect.left)/rect.width-.5;
      const y=(point.clientY-rect.top)/rect.height-.5;
      element.style.setProperty("--perspective-x",x*13+"px");
      element.style.setProperty("--perspective-y",y*9+"px");
      element.style.setProperty("--road-yaw",x*9+"deg");
      element.style.setProperty("--road-pitch",y*-7+"deg");
    }
    host?.addEventListener("pointermove",event=>{
      if (reduced.matches || event.pointerType==="touch") return;
      point=event;
      if (!frame) frame=requestAnimationFrame(aim);
    },{passive:true,signal:events.signal});
    host?.addEventListener("pointerleave",()=>{
      cancelAnimationFrame(frame);
      frame=0;
      for (const property of ["--perspective-x","--perspective-y","--road-yaw","--road-pitch"]) element.style.removeProperty(property);
    },{signal:events.signal});
    const dispose=()=>{events.abort();observer.disconnect();cancelAnimationFrame(frame);fallback?.()};
    dispose.filter=status=>{filter=status;element.dataset.status=status;fallback?.filter?.(status)};
    return dispose;
  }
  return { mount, mountArtwork };
})();
