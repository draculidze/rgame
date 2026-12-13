const Piano = (() => {
  const names = ['До','До♯','Ре','Ре♯','Ми','Фа','Фа♯','Соль','Соль♯','Ля','Ля♯','Си'];

  function voice(audio, midi) {
    if (!audio) return () => {};
    const now = audio.currentTime;
    const frequency = 440 * 2 ** ((midi - 69) / 12);
    const master = audio.createGain();
    master.gain.value = 0.13;
    master.connect(audio.destination);
    // Higher partials decay earlier, leaving the fundamental ringing.
    let remaining = 4;
    for (const [multiple, level, decay] of [[1,1,1.8],[2,.45,.95],[3,.19,.53],[4,.10,.26]]) {
      const tone = audio.createOscillator();
      const envelope = audio.createGain();
      tone.frequency.value = frequency * multiple;
      envelope.gain.setValueAtTime(.0001,now);
      envelope.gain.linearRampToValueAtTime(level,now+.009);
      envelope.gain.setTargetAtTime(.0001,now+.009,decay);
      tone.connect(envelope);
      envelope.connect(master);
      tone.onended = () => {
        tone.disconnect();
        envelope.disconnect();
        if (--remaining === 0) master.disconnect();
      };
      tone.start(now);
      tone.stop(now+7);
    }
    return () => master.gain.setTargetAtTime(0,audio.currentTime,.028);
  }

  function open(panel, getAudio, isPlaying) {
    panel.replaceChildren();
    const fingers = new Map(), voices = new Map();
    for (const octave of [4,5]) {
      const label = document.createElement('span');
      label.className = 'octave';
      label.textContent = octave === 4 ? 'Первая октава' : 'Вторая октава';
      const row = document.createElement('div');
      row.className = 'piano-row';
      let whites = 0;
      names.forEach((name, i) => {
        const key = document.createElement('button');
        const sharp = name.endsWith('♯');
        key.className = sharp ? 'ivory accidental' : 'ivory';
        key.dataset.note = String(12 * (octave+1) + i);
        key.setAttribute('aria-label',name+', '+label.textContent.toLowerCase());
        if (sharp) key.style.left = (whites * 100 / 7)+'%';
        else { whites++; key.textContent = name; }
        row.appendChild(key);
      });
      panel.append(label,row);
    }
    function lift(id) {
      const key = fingers.get(id);
      fingers.delete(id);
      if (!key || Array.from(fingers.values()).includes(key)) return;
      voices.get(key)();
      voices.delete(key);
      key.classList.remove('pressed');
    }
    function press(id,key) {
      if (fingers.get(id) === key) return;
      lift(id);
      fingers.set(id,key);
      if (!key || voices.has(key)) return;
      key.classList.add('pressed');
      voices.set(key,voice(getAudio(),Number(key.dataset.note)));
    }
    function hit(e) {
      const el = document.elementFromPoint(e.clientX,e.clientY);
      return el && panel.contains(el) && el.hasAttribute('data-note') ? el : null;
    }
    panel.onpointerdown = e => {
      if (!isPlaying() || e.button !== 0 || !hit(e)) return;
      e.preventDefault();
      panel.setPointerCapture(e.pointerId);
      press(e.pointerId,hit(e));
    };
    panel.onpointermove = e => {
      if (isPlaying() && fingers.has(e.pointerId)) press(e.pointerId,hit(e));
    };
    panel.onpointerup = panel.onpointercancel = panel.onlostpointercapture = e => lift(e.pointerId);
    panel.onkeydown = e => {
      if (isPlaying() && e.target.dataset.note && ['Space','Enter'].includes(e.code)) {
        e.preventDefault();press(e.code,e.target);
      }
    };
    panel.onkeyup = e => lift(e.code);
    return {release(){for (const id of fingers.keys()) lift(id);}};
  }
  return {open};
})();
