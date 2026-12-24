// The map: a road through every room, bottom to top, chasing the stolen door.
const WorldMap = (() => {
  const STEP = 92, HEAD = 150, FOOT = 40;
  let nodes = [], chosen = 0, onPick = () => {};
  const open = (i, save) => save.done || i <= save.max;
  const starSvg = on => `<svg viewBox="0 0 24 24" class="${on ? 'on' : ''}"><path d="M12 2l3 6.500 7 .8-5.200 4.800 1.400 7L12 17.600 5.800 21.100l1.400-7L2 9.300l7-.8z"/></svg>`;

  function build(save, stages) {
    const box = $('land'), w = $('map').clientWidth, amp = Math.min(w * .27, 230), tall = ROOMS.map(r => HEAD + FOOT + (r.loops.length - 1) * STEP), H = tall.reduce((a, b) => a + b, 0) + 130;
    let bottom = H, html = ''; nodes = [];
    ROOMS.forEach((room, r) => {
      const h = tall[r] + (r ? 0 : 130), c = LOOKS[r], top = bottom - h, wave = (y, a, k, p) => { let d = `M0 ${h + 60}V${y}`; for (let x = 0; x <= w + 24; x += 24) d += `L${x} ${(y + Math.sin(x / k + p) * a).toFixed(1)}`; return d + `V${h + 60}Z`; };
      room.loops.forEach((_, l) => { const i = nodes.length; nodes.push({ r, l, x: w / 2 + Math.sin(i * .82 + .5) * amp, y: bottom - (r ? 0 : 130) - FOOT - (l ? HEAD - 40 + (l - 1) * STEP + 12 : 50) }); });
      const n = nodes[nodes.length - room.loops.length], s = n.x > w / 2 ? -1 : 1, mx = s < 0 ? Math.max(70, w * .2) : Math.min(w - 70, w * .8);
      const side = nodes[nodes.length - 1].x > w / 2 ? 'left' : 'right';
      html += `<svg class="ground" style="top:${top - 60}px;height:${h + 61}px;z-index:${29 - r}" viewBox="0 0 ${w} ${h + 60}" preserveAspectRatio="none" aria-hidden="true"><path fill="${c[0]}" d="${wave(34, 14, 95, r * 2)}"/><path fill="${c[1]}" d="${wave(h * .52, 22, 130, r + 1)}"/><path fill="${mix(c[1], c[2], .16)}" d="${wave(h - 8, 12, 80, r * 3)}"/>${markSvg(r, mx, h - (r ? 62 : 192), w < 600 ? .8 : 1.15)}${w > 760 ? markSvg(r, s < 0 ? w * .93 : w * .07, h * .74, .8) + markSvg(r, s < 0 ? w * .82 : w * .18, h * .9, .55) : ''}</svg>
        <h3 style="top:${bottom - h + 58}px;${side}:max(18px,${w / 2 - 360}px);text-align:${side};color:${parseInt(c[0].slice(3, 5), 16) < 90 ? '#fff' : c[2]}">${room.name}</h3>`;
      bottom = top;
    });
    const road = list => list.map((n, i) => { if (!i) return `M${n.x} ${n.y}`; const p = list[i - 1], my = (p.y + n.y) / 2; return `C${p.x} ${my} ${n.x} ${my} ${n.x} ${n.y}`; }).join('');
    const upto = nodes.filter((_, i) => open(i, save));
    html += `<svg class="road" style="height:${H}px" viewBox="0 0 ${w} ${H}" aria-hidden="true"><path d="${road(nodes)}" stroke="#00000030" stroke-width="22"/><path d="${road(nodes)}" stroke="#ffffff70" stroke-width="12"/><path d="${road(upto)}" stroke="#fff" stroke-width="12"/></svg>`;
    html += nodes.map((n, i) => {
      const c = LOOKS[n.r], ok = open(i, save), stars = save.stars[n.r] || 0;
      return `<button class="node ${n.l ? 'stone' : 'gate'}" data-i="${i}" ${ok ? '' : 'disabled'} style="left:${n.x}px;top:${n.y}px;--c:${c[2]};--k:${ok ? c[3] : mix(c[1], c[2], .45)}" aria-label="${ROOMS[n.r].name}${n.l ? ', again '.repeat(n.l) : ''}${ok ? '' : ', locked'}">${n.l ? 'again' : n.r + 1}</button>`
        + (n.l ? '' : `<span class="stars" style="left:${n.x}px;top:${n.y + 34}px;background:${c[2]}" ${ok ? '' : 'hidden'} aria-hidden="true">${[1, 2, 3].map(k => starSvg(stars >= k)).join('')}</span>`);
    }).join('') + `<div id="me"></div>`;
    box.style.height = H + 'px'; box.innerHTML = html;
    box.onclick = e => { const b = e.target.closest('.node'); if (b && !b.disabled) { chosen = +b.dataset.i; pick(chosen); onPick(chosen); } };
  }
  function place(i) { const n = nodes[i], me = $('me'); me.innerHTML = GUY(LOOKS[n.r]); me.style.left = n.x + 'px'; me.style.top = n.y - (n.l ? 22 : 46) + 'px'; }
  function pick(i) { place(i); document.querySelectorAll('.node').forEach(b => b.classList.toggle('now', +b.dataset.i === i)); }
  const scroll = (i, smooth) => $('map').scrollTo({ top: nodes[i].y - $('map').clientHeight * .5, behavior: smooth ? 'smooth' : 'auto' });
  return {
    // from: where the little guy walks in from, when he has just finished a room
    show(save, stages, i, from, cb) {
      onPick = cb; chosen = i; build(save, stages); pick(from ?? i); scroll(from ?? i);
      if (from !== undefined && from !== null) setTimeout(() => { if ($('world').hidden || chosen !== i) return; pick(i); scroll(i, !calm.matches); $('me').classList.add('hop'); }, 450);
      cb(i);
    },
    get chosen() { return chosen; }
  };
})();
