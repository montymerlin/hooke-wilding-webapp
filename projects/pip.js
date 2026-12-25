/* global window */
/*
  Pip, drawn in SVG and posed like a puppet.

  const pip = HookePip(svgGroup);     builds Pip inside an SVG element, standing on its origin, about 340 units tall
  pip.pose({ x, y, mood, hands, … });  anything left out goes back to the resting pose below

  Pip comes in three shapes: a head on its own (`body: 0`), a head and body on a wheel (`wheel: 1`), and the whole
  robot with legs (`legs: 1`).
*/
(function () {
  const line = "#53301f";
  const rest = {
    x: 0, y: 0, scale: 1,
    body: 1, legs: 1, wheel: 0, roll: 0,     // which parts there are, and how far the wheel has turned
    bob: 0, lean: 0, squash: 0,              // the body: up and down, side to side, and squashed (+) or stretched (-)
    head: [0, 0], tilt: 0, turn: 0,          // turn: -1 looks left, 1 looks right
    look: [0, 0], mood: "happy", blink: 0, blush: .5, glow: 1, sway: 0,
    hands: [[-78, -98], [78, -98]],          // left as we see it, then right
    feet: [[-27, 0, 0], [27, 0, 0]],         // each with an angle
    wear: "", hold: ""
  };

  const outline = `stroke="${line}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const boot = () => `<g><path d="M-17-46h33v24c10 2 21 7 21 17v5h-54Z" fill="#f2bd3d" ${outline}/><path d="M-17-46h33v9h-33Z" fill="#fbdc83" ${outline}/><path d="M-17-5h54v5h-54Z" fill="#b9791f" ${outline}/><path d="M-9-30v18" stroke="#fff3c4" stroke-width="4" stroke-linecap="round"/></g>`;
  const mitt = flip => `<g transform="scale(${flip} 1)"><path d="M-12-15c12-7 27 0 27 15S3 20-9 15c-9-4-11-22-3-30Z" fill="#ec8b62" ${outline}/><path d="M-9-10c-9-7-17-2-15 5 1 6 8 8 14 5" fill="#ec8b62" ${outline}/><path d="M4-9q6 3 6 9" fill="none" stroke="#fbc3a3" stroke-width="3.5" stroke-linecap="round"/></g>`;
  // Ears made of solar panel, in the shape of leaves.
  const ear = flip => `<g transform="scale(${flip} 1)"><path d="M0 0C8-34 42-50 74-44 72-12 44 12 6 10Z" fill="#2c5670" ${outline}/><path d="M4 4C22-14 46-32 74-44M22-13l3-21M40-26l1-19M27-17l27 11M45-30l22 1" fill="none" stroke="#8fc4d3" stroke-width="2" stroke-linecap="round"/></g>`;

  const mouths = {
    happy: '<path d="M-12-2q12 13 24 0" fill="none"/>',
    joy: '<path d="M-14-4h28q-2 17-14 17T-14-4Z" fill="#ffe9a8" stroke="none"/>',
    oh: '<ellipse cx="0" cy="3" rx="6.5" ry="8" fill="none"/>',
    worried: '<path d="M-11 5q5-7 11-3t11-3" fill="none"/>',
    sleepy: '<path d="M-6 1q6 5 12 0" fill="none"/>',
    thinking: '<path d="M-8 2h15" fill="none"/>'
  };
  const eyes = {
    round: '<ellipse rx="10.5" ry="15" fill="#ffeeb4"/><circle cx="-3.5" cy="-6" r="3.6" fill="#fff"/>',
    big: '<ellipse rx="13.5" ry="18" fill="#ffeeb4"/><circle cx="-4.5" cy="-7" r="4.6" fill="#fff"/>',
    arc: '<path d="M-12 5q12-19 24 0" fill="none" stroke="#ffeeb4" stroke-width="6.5" stroke-linecap="round"/>',
    shut: '<path d="M-11-2q11 11 22 0" fill="none" stroke="#ffeeb4" stroke-width="5.5" stroke-linecap="round"/>'
  };
  const moods = { happy: ["round", "happy"], joy: ["arc", "joy"], oh: ["big", "oh"], worried: ["round", "worried"], sleepy: ["shut", "sleepy"], thinking: ["round", "thinking"] };

  // Things worn on the head, drawn from the top of it.
  const worn = {
    torch: `<path d="M-80 36q80-26 160 0v13q-80-26-160 0Z" fill="#3f6d7c" ${outline}/><path d="M-20 10h40v32h-40Z" fill="#e3b34a" ${outline}/><circle cy="26" r="17" fill="#fffbe2" ${outline}/>`,
    sunhat: `<path d="M-112 20q30-20 58-20 0-46 54-46t54 46q28 0 58 20-50 18-112 18T-112 20Z" fill="#efcf86" ${outline}/><path d="M-54 0q54 18 108 0v-13q-54 18-108 0Z" fill="#d8694a" ${outline}/><path d="M-84 20q84 18 168 0M-38-28q38 10 76 0" fill="none" stroke="#c79a49" stroke-width="2.5"/>`,
    bobble: `<path d="M-70 24C-70-30-34-48 0-48s70 18 70 72Z" fill="#6d8a45" ${outline}/><path d="M-58-8l14 12 14-12 14 12L0-8l14 12L28-8 42 4 56-8" fill="none" stroke="#f7ecd2" stroke-width="5" stroke-linejoin="round"/><path d="M-77 14q77 22 154 0v18q-77 22-154 0Z" fill="#f7ecd2" ${outline}/><path d="M-52 22v14M-26 27v14M0 29v14M26 27v14M52 22v14" stroke="#cdb98d" stroke-width="3"/><circle cy="-56" r="17" fill="#f7ecd2" ${outline}/>`,
    leaf: ""
  };
  const held = {
    can: `<g transform="translate(6 14)"><path d="M-22-10q0-30 26-30t26 30" fill="none" stroke="${line}" stroke-width="9"/><path d="M-22-10q0-30 26-30t26 30" fill="none" stroke="#6fa3a6" stroke-width="4.5"/><path d="M34 26l52-44 7 7-59 56Z" fill="#5d9396" ${outline}/><path d="M80-32l24 22-10 8-22-22Z" fill="#8cc0bf" ${outline}/><path d="M-32-10h70l-5 60h-60Z" fill="#7fb4b5" ${outline}/><path d="M-20 0l3 40" stroke="#c5e2dc" stroke-width="6" stroke-linecap="round"/></g>`,
    book: `<g transform="translate(-4-8) rotate(-6)"><path d="M-62-34h58q6 0 8 5 2-5 8-5h58v66h-58q-6 0-8 5-2-5-8-5h-58Z" fill="#a94f3a" ${outline}/><path d="M-56-40h52q6 0 8 6v62q-2-5-8-5h-52ZM64-40H12q-6 0-8 6v62q2-5 8-5h52Z" fill="#fffaf0" ${outline}/><path d="M-46-24h32M-46-12h36M-46 0h28M20-24h34M20-12h28M20 0h34" stroke="#b7ab8c" stroke-width="3" stroke-linecap="round"/></g>`,
    umbrella: `<g><path d="M0 14V-250" stroke="${line}" stroke-width="8" stroke-linecap="round"/><path d="M0 12V-250" stroke="#c99a5b" stroke-width="3.5"/><path d="M-150-196C-136-272-66-304 0-304s136 32 150 108q-24-20-50 0-24-22-50 0-26-22-50 0-26-22-50 0-26-22-50 0-26-20-50 0Z" fill="#e3b34a" ${outline}/><path d="M-50-196C-46-250-22-292 0-304 22-292 46-250 50-196q-26-22-50 0-26-22-50 0Z" fill="#f7ecd2" ${outline}/><path d="M0-304v-14" stroke="${line}" stroke-width="6" stroke-linecap="round"/></g>`,
    mug: `<g transform="translate(2-14)"><path d="M18-8q20-2 18 12T16 16" fill="none" stroke="${line}" stroke-width="8"/><path d="M-20-16h40v32q0 8-8 8h-24q-8 0-8-8Z" fill="#6fa3a6" ${outline}/><path d="M-8-30q-7-8 0-16t0-16M8-30q-7-8 0-16t0-16" fill="none" stroke="#fffaf0" stroke-width="4" stroke-linecap="round" opacity=".9"/></g>`,
    beans: `<g transform="translate(0-18)"><path d="M-26-22h52v46q0 7-8 7h-36q-8 0-8-7Z" fill="#c96a48" ${outline}/><path d="M-30-30h60v11h-60Z" fill="#e58f68" ${outline}/><path d="M-6-30c-2-18-4-28 2-44" fill="none" stroke="#5c7f3b" stroke-width="5" stroke-linecap="round"/><path d="M-6-52c-20-2-26-14-26-22 16-2 26 8 26 22ZM-5-60c18 0 26-12 26-22-16 0-26 8-26 22Z" fill="#8fb455" ${outline}/></g>`
  };

  const limb = (d, w = 17) => `<path d="${d}" stroke="${line}" stroke-width="${w + 5}"/><path d="${d}" stroke="#d9c6a0" stroke-width="${w - 1}"/><path d="${d}" stroke="#a88f68" stroke-width="${w - 1}" stroke-dasharray="2.5 6" stroke-linecap="butt"/>`;
  let made = 0;

  window.HookePip = function (host) {
    const id = `pip${++made}`;
    host.innerHTML = `
      <defs>
        <radialGradient id="${id}s" cx=".34" cy=".2" r=".95"><stop offset="0" stop-color="#ffb692"/><stop offset=".42" stop-color="#ea855c"/><stop offset="1" stop-color="#cf6440"/></radialGradient>
        <radialGradient id="${id}b" cx=".34" cy=".18" r="1"><stop offset="0" stop-color="#fffaf0"/><stop offset=".6" stop-color="#f3e4c3"/><stop offset="1" stop-color="#dcc391"/></radialGradient>
        <linearGradient id="${id}g" x2=".3" y2="1"><stop offset="0" stop-color="#2f5058"/><stop offset="1" stop-color="#1a2f35"/></linearGradient>
        <radialGradient id="${id}w" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#e6f4e4"/><stop offset="1" stop-color="#9fcbbf"/></radialGradient>
        <radialGradient id="${id}h"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".8"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient>
        <clipPath id="${id}c"><circle cy="-147" r="27"/></clipPath>
      </defs>
      <g data-p="root">
        <g data-p="wheel"><path d="M-15-62v26M15-62v26" stroke="${line}" stroke-width="13" stroke-linecap="round"/><path d="M-15-62v26M15-62v26" stroke="#a88f68" stroke-width="7" stroke-linecap="round"/><g transform="translate(0-38)"><g data-p="spin"><circle r="37" fill="#4b4a45" ${outline}/><circle r="37" fill="none" stroke="#77736a" stroke-width="7" stroke-dasharray="7 9.6"/><circle r="23" fill="#f2bd3d" ${outline}/><path d="M0-23V23M-23 0H23M-16-16 16 16M-16 16 16-16" stroke="${line}" stroke-width="3"/><circle r="7" fill="#f7ecd2" ${outline}/></g></g></g>
        <g data-p="legs"><g data-p="legL" fill="none" stroke-linecap="round"></g><g data-p="legR" fill="none" stroke-linecap="round"></g><g data-p="footL"><g data-p="bootL">${boot()}</g></g><g data-p="footR"><g data-p="bootR">${boot()}</g></g></g>
        <g data-p="torso"><path d="M-46-205h92c16 18 24 48 20 78-4 30-26 46-66 46s-62-16-66-46c-4-30 4-60 20-78Z" fill="url(#${id}b)" ${outline}/><path d="M-61-108q61 26 122 0M-61-108c8 20 30 27 61 27s53-7 61-27" fill="#ea855c" ${outline}/><circle cy="-147" r="31" fill="#e3b34a" ${outline}/><circle cy="-147" r="27" fill="url(#${id}w)"/><g clip-path="url(#${id}c)"><path d="M-30-134q30-9 60 0v20h-60Z" fill="#7a5233"/><g data-p="seedling"><path d="M0-136v-20" stroke="#4f7f3e" stroke-width="4" stroke-linecap="round"/><path d="M0-152c-12 0-16-7-16-12 10-1 16 4 16 12ZM0-155c11 0 16-7 16-12-10-1-16 4-16 12Z" fill="#7fb04e" stroke="#3c632f" stroke-width="1.5"/></g></g><path d="M-19-158q5-10 14-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/></g>
        <g data-p="scarf"><path d="M-58-212h116v24q-58 16-116 0Z" fill="#d8694a" ${outline}/><path d="M20-194h30l10 66-34 4Z" fill="#d8694a" ${outline}/><path d="M25-160l30-4M27-146l31-4" stroke="#f7ecd2" stroke-width="5"/><path d="M-34-206v16M-6-203v16M22-204v16" stroke="#f7ecd2" stroke-width="5"/></g>
        <g data-p="head">
          <g data-p="sprout"><path d="M0-122c-2-12-1-20 1-32" fill="none" stroke="${line}" stroke-width="10" stroke-linecap="round"/><path d="M0-120c-2-14-1-22 1-34" fill="none" stroke="#6d9a45" stroke-width="5" stroke-linecap="round"/><path d="M1-150c-28 3-42-12-44-28 25-4 43 7 44 28Z" fill="#8fbb52" ${outline}/><path d="M1-152c4-26 24-36 46-32-1 22-20 35-46 32Z" fill="#a9cf63" ${outline}/><path d="M-6-154q-14-4-24-15M10-157q12-4 24-17" fill="none" stroke="#54803a" stroke-width="2.5" stroke-linecap="round"/></g>
          <g data-p="earL">${ear(-1)}</g><g data-p="earR">${ear(1)}</g>
          <rect x="-84" y="-126" width="168" height="126" rx="54" fill="url(#${id}s)" ${outline}/>
          <path d="M-58-108q18-10 44-10" fill="none" stroke="#ffe0cd" stroke-width="7" stroke-linecap="round" opacity=".9"/>
          <g data-p="face"><rect x="-64" y="-104" width="128" height="86" rx="39" fill="#f7ecd2" ${outline}/><rect x="-57" y="-97" width="114" height="72" rx="33" fill="url(#${id}g)" ${outline}/><path d="M-42-76q5-13 21-14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".28"/>
            <g data-p="features"><g data-p="glow"><circle cx="-25" cy="-64" r="30" fill="url(#${id}h)" opacity=".42"/><circle cx="25" cy="-64" r="30" fill="url(#${id}h)" opacity=".42"/></g><g data-p="eyeL"></g><g data-p="eyeR"></g><g data-p="blush" fill="#ff8f86"><ellipse cx="-41" cy="-45" rx="9" ry="6"/><ellipse cx="41" cy="-45" rx="9" ry="6"/></g><g data-p="mouth" transform="translate(0-44)" stroke="#ffeeb4" stroke-width="5" stroke-linecap="round"></g></g>
          </g>
          <g data-p="wear" transform="translate(0-126)"></g>
        </g>
        <g data-p="arms" stroke-linecap="round"><g data-p="held"></g><g data-p="armL" fill="none"></g><g data-p="armR" fill="none"></g><g data-p="handL">${mitt(-1)}</g><g data-p="handR">${mitt(1)}</g></g>
      </g>`;
    const part = {};
    host.querySelectorAll("[data-p]").forEach(n => { part[n.dataset.p] = n; });
    const was = {};
    const move = (name, value) => { if (was[name] !== value) { was[name] = value; part[name].setAttribute("transform", value); } };
    const show = (name, on) => { const key = `${name}?`; if (was[key] !== on) { was[key] = on; part[name].style.display = on ? "" : "none"; } };
    const fill = (name, html) => { const key = `${name}=`; if (was[key] !== html) { was[key] = html; part[name].innerHTML = html; } };
    const r1 = v => Math.round(v * 10) / 10;

    // A bendy arm or leg. It hangs in a curve, and pulls straight as the hand gets further away.
    const reach = (ax, ay, bx, by, length, side) => {
      const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, slack = Math.sqrt(Math.max(0, length * length - d * d)) * .62;
      return `M${r1(ax)} ${r1(ay)}Q${r1((ax + bx) / 2 - dy / d * slack * side)} ${r1((ay + by) / 2 + dx / d * slack * side)} ${r1(bx)} ${r1(by)}`;
    };

    function pose(given) {
      const o = Object.assign({}, rest, given);
      const hasBody = o.body > .02, up = o.bob, sq = o.squash;
      move("root", `translate(${r1(o.x)} ${r1(o.y)}) scale(${o.scale})`);
      show("torso", hasBody); show("arms", hasBody); show("legs", hasBody && o.legs > .3); show("wheel", hasBody && o.wheel > .55);
      show("scarf", hasBody && o.wear === "bobble");
      // Without legs, the body sits lower, on the wheel or on the ground.
      const drop = hasBody ? (1 - Math.max(o.legs, o.wheel * .84)) * 84 : 198;
      const bodyAt = `translate(${r1(o.lean * 6)} ${r1(drop - up)}) rotate(${r1(o.lean * 5)} 0-90) translate(0-90) scale(${(1 + sq * .1).toFixed(3)} ${(1 - sq * .12).toFixed(3)}) translate(0 90)`;
      move("torso", bodyAt); move("scarf", bodyAt);
      move("spin", `rotate(${r1(o.roll)})`);
      const hx = o.head[0] + o.lean * 13, hy = o.head[1] - 198 + drop - up + sq * 13;
      move("head", `translate(${r1(hx)} ${r1(hy)}) rotate(${r1(o.tilt)}) scale(${(1 + sq * .07).toFixed(3)} ${(1 - sq * .08).toFixed(3)})`);
      move("face", `translate(${r1(o.turn * 13)} 0)`);
      move("features", `translate(${r1(o.turn * 9 + o.look[0] * 6)} ${r1(o.look[1] * 5)})`);
      const flap = o.sway * 5;
      move("earL", `translate(${r1(-77 + o.turn * 5)} -66) rotate(${r1(-flap)}) scale(${(1 + o.turn * .16).toFixed(3)} 1)`);
      move("earR", `translate(${r1(77 + o.turn * 5)} -66) rotate(${r1(flap)}) scale(${(1 - o.turn * .16).toFixed(3)} 1)`);
      move("sprout", `translate(${r1(o.turn * -4)} ${o.wear === "sunhat" ? -42 : 0}) rotate(${r1(o.sway * 9 - o.lean * 6)} 0-122)`);
      show("sprout", o.wear !== "bobble");
      const [eye, mouth] = moods[o.mood] || moods.happy;
      const lid = eye === "arc" || eye === "shut" ? 1 : Math.max(.08, 1 - o.blink);
      fill("eyeL", eyes[eye]); fill("eyeR", eyes[eye]); fill("mouth", mouths[mouth]);
      const brow = o.mood === "worried" ? 9 : 0;
      move("eyeL", `translate(-25 -64) rotate(${brow}) scale(1 ${lid.toFixed(2)})`); move("eyeR", `translate(25 -64) rotate(${-brow}) scale(1 ${lid.toFixed(2)})`);
      part.blush.style.opacity = o.blush.toFixed(2); part.glow.style.opacity = o.glow.toFixed(2);
      fill("wear", worn[o.wear] || "");
      move("wear", `translate(${r1(o.turn * 7)} -126)`);
      if (!hasBody) return;
      [["L", 0, -1], ["R", 1, 1]].forEach(([s, i, side]) => {
        const [x, y] = o.hands[i], sx = side * 60 + o.lean * 9, sy = -181 + drop - up, hyy = y + drop - up;
        fill(`arm${s}`, limb(reach(sx, sy, x, hyy, 104, side)));
        move(`hand${s}`, `translate(${r1(x)} ${r1(hyy)}) rotate(${r1(Math.atan2(y + 181, Math.abs(x - side * 60)) * 57.3 * side * .55 - side * 30)})`);
        if (o.legs > .02) {
          const [fx, fy, turn] = o.feet[i];
          fill(`leg${s}`, limb(reach(side * 27 + o.lean * 4, -92 + drop - up, fx, fy - 40, 62, -side), 19));
          if (!i) move("bootL", `scale(${o.turn > .35 ? 1 : -1} 1)`); else move("bootR", `scale(${o.turn < -.35 ? -1 : 1} 1)`);
          move(`foot${s}`, `translate(${r1(fx)} ${r1(fy)}) rotate(${r1(turn)})`);
        }
      });
      // Things are held in the right hand, except the book, which takes both.
      fill("held", held[o.hold] || "");
      const both = o.hold === "book", at = both ? [(o.hands[0][0] + o.hands[1][0]) / 2, (o.hands[0][1] + o.hands[1][1]) / 2] : o.hands[1];
      move("held", `translate(${r1(at[0])} ${r1(at[1] + drop - up)}) rotate(${r1(o.holdTurn || 0)})`);
    }
    pose({});
    return { pose, part };
  };
})();
