"use strict";

const RoadAudio = (() => {
  const cues = {
    tap: { gap: .13, voices: [[540, 0, .065, .021]] },
    map: { gap: .17, voices: [[392, 0, .11, .025], [588, .047, .13, .014]] },
    route: { gap: .22, voices: [[349, 0, .16, .019], [523, .045, .19, .023]] },
    success: { gap: .38, voices: [[523, 0, .25, .030], [659, .08, .26, .026], [784, .16, .32, .021]] },
    warning: { gap: .38, voices: [[330, 0, .19, .032], [262, .091, .24, .025]] },
    launch: { gap: 2.6, voices: [[174.6, 0, .55, .040], [261.6, .22, .62, .029], [349.2, .45, .63, .024], [523.3, .67, .69, .017]] }
  };
  let audio;
  let master;
  let starting;
  let launchPending = false;
  const last = new Map();

  function play(kind) {
    if (document.hidden) return;
    const cue = cues[kind];
    if (!cue || audio?.state !== "running" || !master) {
      if (kind === "launch") launchPending = true;
      return;
    }
    const time = audio.currentTime;
    if (time - (last.get(kind) ?? -Infinity) < cue.gap) return;
    last.set(kind, time);
    for (const [frequency, delay, duration, volume] of cue.voices) {
      const start = time + delay;
      const tone = audio.createOscillator();
      const envelope = audio.createGain();
      const attack = Math.min(.024, duration * .24);
      tone.type = kind === "warning" ? "triangle" : "sine";
      tone.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(.0001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start + attack);
      envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
      tone.connect(envelope).connect(master);
      tone.start(start);
      tone.stop(start + duration + .02);
      tone.addEventListener("ended", () => {
        tone.disconnect();
        envelope.disconnect();
      }, { once:true });
    }
  }

  function unlock() {
    const Audio = window.AudioContext ?? window.webkitAudioContext;
    if (!Audio || starting || document.hidden || (audio?.state === "running" && !launchPending)) return;
    try {
      if (!audio) {
        audio = new Audio();
        master = audio.createGain();
        master.gain.value = .76;
        master.connect(audio.destination);
      }
      const ready = audio.state === "suspended" ? audio.resume() : Promise.resolve();
      starting = ready.then(() => {
        const intro = document.querySelector("#signalIntro");
        if (launchPending && intro?.open) play("launch");
        launchPending = false;
      }).catch(() => {}).finally(() => { starting = undefined; });
    } catch { /* Audio is optional when the browser disallows it. */ }
  }
  return { play, unlock };
})();
