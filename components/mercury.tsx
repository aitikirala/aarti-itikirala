"use client"

import { useEffect, useRef } from "react"

/**
 * Liquid-chrome mercury, rendered with a raw WebGL fragment shader.
 *
 *  Shape: every bead is a circle; circles are joined with a tight smooth-union,
 *  so beads stay round and fuse with a crisp fillet instead of gooey strands.
 *  Shading: a lone bead is shaded as a true sphere; big pools get a rounded
 *  rim and a shallow dome, all mirroring a desaturated navy studio.
 *
 *  Behaviour (fixed 120 Hz physics, area is conserved everywhere):
 *   - beads roll and slow like mercury on a tray, and merge when they touch
 *   - the cursor is a bead that absorbs what it touches and grows
 *   - press & hold pulls beads in; release scatters what you gathered
 *   - tapping the pool chips beads off it
 *   - when left alone the pool sheds the odd bead and beads roll back home
 */

const MAX = 40
const RIPPLES = 4

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec4 u_b[${MAX}];       // x, y, radius
uniform vec4 u_rp[${RIPPLES}];  // x, y, age, amplitude
uniform vec2 u_light;
uniform float u_scale;

// Desaturated navy studio: dark floor, silver horizon, slate sky, a softbox.
vec3 env(vec3 r) {
  float y = r.y;
  vec3 floorC = vec3(0.012, 0.020, 0.050);
  vec3 horizon = vec3(0.92, 0.95, 1.0);
  vec3 sky = vec3(0.58, 0.65, 0.82);
  vec3 zenith = vec3(0.26, 0.33, 0.52);
  vec3 c = mix(floorC, horizon, smoothstep(-0.30, 0.0, y));
  c = mix(c, sky, smoothstep(0.0, 0.30, y));
  c = mix(c, zenith, smoothstep(0.45, 1.0, y));
  // dark navy band just under the horizon gives that liquid-chrome contrast
  c *= 1.0 - 0.75 * exp(-abs(y + 0.12) * 14.0);
  c += vec3(0.95, 0.97, 1.0) * exp(-abs(y - 0.015) * 55.0) * 0.9;

  vec2 sb = vec2(r.x - (u_light.x * 0.35 - 0.10), y - (0.60 + u_light.y * 0.10));
  float box = smoothstep(0.26, 0.05, max(abs(sb.x) * 0.75, abs(sb.y) * 1.8));
  c += vec3(1.0) * box * 1.35;

  float strip = smoothstep(0.035, 0.0, abs(r.x - 0.70)) * smoothstep(-0.1, 0.45, y);
  c += vec3(0.75, 0.82, 1.0) * strip * 0.9;
  c *= 0.85 + 0.3 * smoothstep(-1.0, 1.0, r.x * 0.8 + y * 0.3);
  return c;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - 0.5 * u_res) / u_res.y;
  float px = 1.0 / u_res.y;
  float K = 0.028 * u_scale; // fillet size where beads touch

  // ---------- smooth union of circles: distance, gradient, local radius ----------
  float d = 1e3;
  vec2 gd = vec2(0.0, 1.0);
  float rl = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    vec4 b = u_b[i];
    if (b.z <= 0.0) continue;
    vec2 q = p - b.xy;
    float l = length(q) + 1e-6;
    float di = l - b.z;
    float hh = clamp(0.5 + 0.5 * (di - d) / K, 0.0, 1.0);
    d = mix(di, d, hh) - K * hh * (1.0 - hh);
    gd = mix(q / l, gd, hh);
    rl = mix(b.z, rl, hh);
  }
  gd = normalize(gd + 1e-6);

  // ---------- ripples ----------
  vec2 rip = vec2(0.0);
  float ring = 0.0;
  for (int i = 0; i < ${RIPPLES}; i++) {
    vec4 rp = u_rp[i];
    if (rp.w <= 0.0) continue;
    vec2 dd = p - rp.xy;
    float dist = length(dd) + 1e-4;
    float front = rp.z * 0.5;
    float e = exp(-abs(dist - front) * 30.0) * exp(-rp.z * 2.2) * rp.w;
    rip += dd / dist * sin((dist - front) * 48.0) * e;
    ring += e;
  }

  // ---------- background ----------
  vec2 uv = frag / u_res;
  vec3 bg = mix(vec3(0.010, 0.020, 0.058), vec3(0.028, 0.050, 0.120), uv.y);
  bg += vec3(0.04, 0.07, 0.17) * smoothstep(0.9, 0.0, length(p - vec2(0.35, 0.12)));
  // faint reflection pooled on the floor around the metal
  float outside = max(d, 0.0);
  bg += vec3(0.16, 0.22, 0.40) * exp(-outside / (0.05 * u_scale)) * 0.22;
  // tight contact shadow
  bg *= 1.0 - 0.55 * exp(-outside / (0.008 * u_scale));
  bg += vec3(0.5, 0.6, 0.9) * ring * 0.04;
  bg *= mix(1.0, 0.55, smoothstep(0.45, 1.3, length(p * vec2(0.85, 1.0))));

  // ---------- chrome surface ----------
  float s = max(-d, 0.0);                       // depth inside the edge
  float rho = min(0.05 * u_scale, rl);          // rim radius (= bead radius for small beads)
  float rimT = clamp((rho - s) / max(rho, 1e-4), 0.0, 1.0);    // sphere-like rim
  float domeT = 0.5 * clamp(1.0 - s / max(rl, 1e-4), 0.0, 1.0); // shallow dome on pools
  float t = max(rimT, domeT);
  vec3 n = vec3(gd * t, sqrt(max(1.0 - t * t, 0.0)));
  n = normalize(n + vec3(rip * 0.35, 0.0));

  vec3 viewDir = vec3(0.0, 0.0, -1.0);
  vec3 r = reflect(viewDir, n);
  vec3 rd = normalize(vec3(r.x, r.z * 0.62 + r.y * 0.85, 1e-3));
  vec3 col = env(rd);

  float fres = pow(1.0 - n.z, 3.0);
  col *= mix(vec3(0.84, 0.88, 0.98), vec3(1.0), fres);

  vec3 L = normalize(vec3(u_light * 0.6 + vec2(-0.25, 0.55), 0.8));
  float spec = pow(max(dot(n, normalize(L - viewDir)), 0.0), 220.0);
  col += vec3(1.0) * spec * 1.6;

  // the last sliver of rim turns dark, like a real bead's silhouette
  col *= mix(1.0, 0.35, smoothstep(0.86, 1.0, t) * step(domeT, rimT));

  float a = smoothstep(px * 0.9, -px * 0.9, d);
  vec3 outc = mix(bg, col, a);

  outc += (hash(frag + fract(u_time) * 100.0) - 0.5) * 0.014;
  gl_FragColor = vec4(outc, 1.0);
}
`

type Kind = "pool" | "bead" | "cursor"
type Bead = {
  kind: Kind
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** target radius — radii ease toward it so merges swell smoothly */
  tr: number
  ax: number
  ay: number
  phase: number
  /** sim time before which this bead won't merge (fresh splash beads) */
  lock: number
  /** set while this bead is melting into another */
  into: Bead | null
}

const STEP = 1 / 120

export default function Mercury({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const gl = canvas.getContext("webgl", {
      antialias: false,
      premultipliedAlpha: false,
      alpha: false,
      powerPreference: "high-performance",
    })
    if (!gl) {
      canvas.style.background = "radial-gradient(60% 60% at 65% 45%, #34466e 0%, #0b1a3d 45%, #040a1a 100%)"
      return
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s))
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, "a_pos")
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(prog, "u_res")
    const uTime = gl.getUniformLocation(prog, "u_time")
    const uB = gl.getUniformLocation(prog, "u_b")
    const uRp = gl.getUniformLocation(prog, "u_rp")
    const uLight = gl.getUniformLocation(prog, "u_light")
    const uScale = gl.getUniformLocation(prog, "u_scale")

    // ---------- sizing (adaptive resolution) ----------
    const maxScale = Math.min(window.devicePixelRatio || 1, 2)
    const topScale = Math.min(maxScale, 1.5)
    let res = topScale
    let W = 1
    let H = 1
    let cssW = 1
    let cssH = 1
    let aspect = 1
    const applySize = () => {
      W = Math.max(1, Math.round(cssW * res))
      H = Math.max(1, Math.round(cssH * res))
      canvas.width = W
      canvas.height = H
      gl.viewport(0, 0, W, H)
    }
    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      cssW = Math.max(1, rect.width)
      cssH = Math.max(1, rect.height)
      aspect = cssW / cssH
      applySize()
    }
    resize()

    // ---------- scene ----------
    let S = 1 // size scale (smaller on phones)
    let homeX = 0
    let homeY = 0
    let beads: Bead[] = []
    const mk = (kind: Kind, x: number, y: number, r: number): Bead => ({
      kind, x, y, vx: 0, vy: 0, r, tr: r, ax: x, ay: y, phase: Math.random() * Math.PI * 2, lock: 0, into: null,
    })
    const cursor = mk("cursor", 0, 0, 0)
    const ptr = { x: 0, y: 0, active: false, down: false, last: 0, absorbed: 0, noAbsorbUntil: 0 }
    let lastInteract = -1e9

    const layout = () => {
      const portrait = aspect < 1
      S = portrait ? 0.62 : 1
      homeX = portrait ? 0.06 * aspect : 0.2 * aspect
      homeY = portrait ? 0.2 : 0.03
      beads = []
      // the pool: three overlapping lobes that read as one puddle
      beads.push(mk("pool", homeX, homeY, 0.115 * S))
      beads.push(mk("pool", homeX + 0.06 * S, homeY + 0.035 * S, 0.088 * S))
      beads.push(mk("pool", homeX - 0.035 * S, homeY - 0.05 * S, 0.08 * S))
      const n = portrait ? 6 : 9
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.5
        const dist = (0.24 + Math.random() * 0.17) * (portrait ? 0.8 : 1)
        const x = homeX + Math.cos(a) * dist * (portrait ? aspect * 1.4 : 1.25)
        const y = homeY + Math.sin(a) * dist * 0.8
        beads.push(mk("bead", x, y, (0.012 + Math.random() * 0.026) * S))
      }
    }
    layout()

    const ripples = Array.from({ length: RIPPLES }, () => ({ x: 0, y: 0, age: 0, amp: 0 }))
    let rippleIdx = 0
    const addRipple = (x: number, y: number, amp: number) => {
      ripples[rippleIdx] = { x, y, age: 0, amp }
      rippleIdx = (rippleIdx + 1) % RIPPLES
    }
    const light = { x: 0, y: 0 }

    const freeSlots = () => MAX - 1 - beads.length

    /** Break an area into round beads and fling them out from (x, y). */
    const scatter = (x: number, y: number, area: number, speed: number, fromR: number) => {
      const rMin = 0.009 * S
      const rMax = 0.042 * S
      let left = area
      const made: Bead[] = []
      while (left > rMin * rMin && freeSlots() - made.length > 0) {
        let r = Math.sqrt(left * (0.12 + Math.random() * 0.33))
        r = Math.max(rMin, Math.min(rMax, r))
        if (r * r > left) r = Math.sqrt(left)
        left -= r * r
        const a = Math.random() * Math.PI * 2
        const sp = speed * (0.6 + Math.random() * 0.7) * (0.03 / Math.max(r, 0.012)) ** 0.35
        const b = mk("bead", x + Math.cos(a) * (fromR + r * 0.4), y + Math.sin(a) * (fromR + r * 0.4), r * 0.6)
        b.tr = r
        b.lock = simT + 0.5
        b.vx = Math.cos(a) * sp
        b.vy = Math.sin(a) * sp
        made.push(b)
      }
      beads.push(...made)
      return left // whatever didn't fit
    }

    // ---------- input ----------
    const toShader = (cx: number, cy: number) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: (cx - rect.left) / rect.height - (0.5 * rect.width) / rect.height,
        y: 0.5 - (cy - rect.top) / rect.height,
      }
    }
    const inside = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom
    }
    const onMove = (e: PointerEvent) => {
      const p = toShader(e.clientX, e.clientY)
      const isIn = inside(e)
      ptr.x = p.x
      ptr.y = p.y
      if (isIn && !ptr.active) {
        cursor.x = p.x
        cursor.y = p.y
        cursor.vx = cursor.vy = 0
      }
      ptr.active = isIn
      ptr.last = performance.now()
      lastInteract = simT
    }
    const dropCursorMass = () => {
      if (ptr.absorbed > 0) {
        const r = Math.sqrt(ptr.absorbed)
        if (freeSlots() > 0) {
          const b = mk("bead", cursor.x, cursor.y, cursor.r)
          b.tr = r
          b.vx = cursor.vx * 0.5
          b.vy = cursor.vy * 0.5
          beads.push(b)
        }
        ptr.absorbed = 0
      }
    }
    const onLeave = () => {
      ptr.active = false
      ptr.down = false
    }
    const isUi = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null
      return !!t && !!t.closest("a,button,[data-no-splash]")
    }
    const onDown = (e: PointerEvent) => {
      if (!inside(e) || isUi(e)) return
      onMove(e)
      ptr.down = true
    }
    const onUp = (e: PointerEvent) => {
      if (!ptr.down) return
      ptr.down = false
      const x = cursor.x
      const y = cursor.y
      if (ptr.absorbed > 0) {
        // release what you gathered
        const left = scatter(x, y, ptr.absorbed, 0.75 * S, cursor.r * 0.5)
        ptr.absorbed = left
        ptr.noAbsorbUntil = simT + 0.9
        addRipple(x, y, 0.8)
      } else {
        // tap on the pool chips beads off it
        let hit: Bead | null = null
        for (const b of beads) {
          if (b.into) continue
          if (Math.hypot(b.x - ptr.x, b.y - ptr.y) < b.r + 0.01) {
            if (!hit || b.r > hit.r) hit = b
          }
        }
        if (hit) {
          const minR = hit.kind === "pool" ? 0.06 * S : 0
          const take = hit.kind === "pool" ? Math.max(0, Math.min(hit.tr * hit.tr * 0.3, hit.tr * hit.tr - minR * minR)) : hit.tr * hit.tr
          if (take > 0) {
            const left = scatter(ptr.x, ptr.y, take, 0.6 * S, Math.min(hit.r * 0.5, 0.03))
            ptr.noAbsorbUntil = simT + 0.9
            hit.tr = Math.sqrt(Math.max(hit.tr * hit.tr - take + left, 0))
            if (hit.kind === "bead" && hit.tr < 0.004) hit.into = cursor
          }
        }
        for (const b of beads) {
          const dx = b.x - ptr.x
          const dy = b.y - ptr.y
          const d = Math.hypot(dx, dy) + 0.02
          if (b.kind === "bead" && d < 0.3 * S) {
            const f = 0.25 * S * (1 - d / (0.3 * S))
            b.vx += (dx / d) * f
            b.vy += (dy / d) * f
          }
        }
        addRipple(ptr.x, ptr.y, 0.6)
      }
      if (e.pointerType !== "mouse") {
        dropCursorMass()
        ptr.active = false
      }
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointerup", onUp, { passive: true })
    window.addEventListener("pointercancel", onLeave, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    window.addEventListener("blur", onLeave)
    const ro = new ResizeObserver(() => {
      const prev = aspect
      resize()
      if (Math.abs(prev - aspect) > 0.02) layout()
    })
    ro.observe(canvas)

    let visible = true
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) {
        prev = performance.now()
        raf = requestAnimationFrame(tick)
      }
    })
    io.observe(canvas)

    // ---------- physics ----------
    let simT = 0
    let shedTimer = 0

    const step = (dt: number) => {
      simT += dt
      const t = simT * (reduced ? 0.3 : 1)
      if (ptr.active && !ptr.down && performance.now() - ptr.last > 4000) ptr.active = false
      if (!ptr.active) dropCursorMass()

      // cursor bead: critically damped follow; size grows with what it holds
      const baseR = 0.026 * S
      cursor.tr = ptr.active ? Math.min(Math.sqrt(baseR * baseR + ptr.absorbed), 0.1 * S) : 0
      const kC = 260
      const cC = 2 * Math.sqrt(kC)
      cursor.vx += ((ptr.x - cursor.x) * kC - cursor.vx * cC) * dt
      cursor.vy += ((ptr.y - cursor.y) * kC - cursor.vy * cC) * dt
      cursor.x += cursor.vx * dt
      cursor.y += cursor.vy * dt

      const reach = (ptr.down ? 0.5 : 0.18) * S
      const pull = ptr.down ? 2.4 : 0.6
      const idle = simT - lastInteract > 4
      const xMax = aspect / 2 - 0.03
      const yMax = 0.5 - 0.03

      for (const b of beads) {
        if (b.into) continue
        let ax = 0
        let ay = 0
        if (b.kind === "pool") {
          // heavy: drifts slowly around its anchor, leans a little toward the cursor
          const tx = b.ax + Math.sin(t * 0.21 + b.phase) * 0.012 * S
          const ty = b.ay + Math.cos(t * 0.17 + b.phase * 1.7) * 0.01 * S
          ax += (tx - b.x) * 14
          ay += (ty - b.y) * 14
          if (ptr.active) {
            const dx = cursor.x - b.x
            const dy = cursor.y - b.y
            const d = Math.hypot(dx, dy) + 1e-4
            const near = Math.max(0, 1 - d / (0.35 * S))
            ax += (dx / d) * near * near * 0.35
            ay += (dy / d) * near * near * 0.35
          }
          b.vx += ax * dt
          b.vy += ay * dt
          const damp = Math.exp(-dt * 7)
          b.vx *= damp
          b.vy *= damp
        } else {
          // free bead: slow wander, rolls home when idle, drawn to the cursor
          ax += Math.sin(t * 0.37 + b.phase) * 0.004
          ay += Math.cos(t * 0.29 + b.phase * 1.3) * 0.004
          if (idle) {
            ax += (homeX - b.x) * 0.06
            ay += (homeY - b.y) * 0.06
          }
          if (ptr.active) {
            const dx = cursor.x - b.x
            const dy = cursor.y - b.y
            const d = Math.hypot(dx, dy) + 1e-4
            if (d < reach) {
              const f = 1 - d / reach
              ax += (dx / d) * f * f * pull
              ay += (dy / d) * f * f * pull
            }
          }
          // soft walls
          if (b.x > xMax) ax -= (b.x - xMax) * 40
          if (b.x < -xMax) ax -= (b.x + xMax) * 40
          if (b.y > yMax) ay -= (b.y - yMax) * 40
          if (b.y < -yMax) ay -= (b.y + yMax) * 40
          b.vx += ax * dt
          b.vy += ay * dt
          // rolling friction: fast flicks glide, then settle
          const damp = Math.exp(-dt * 1.9)
          b.vx *= damp
          b.vy *= damp
        }
        b.x += b.vx * dt
        b.y += b.vy * dt
      }

      // touching beads attract a little, then merge (area conserved)
      const all = ptr.active ? [cursor, ...beads] : beads
      for (let i = 0; i < all.length; i++) {
        const a = all[i]
        if (a.into || a.tr <= 0) continue
        for (let j = i + 1; j < all.length; j++) {
          const b = all[j]
          if (b.into || b.tr <= 0) continue
          if (a.kind !== "bead" && b.kind !== "bead") continue // pool/cursor never swallow each other
          if (a.lock > simT || b.lock > simT) continue
          if ((a === cursor || b === cursor) && simT < ptr.noAbsorbUntil) continue
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = Math.hypot(dx, dy) + 1e-6
          const gap = d - (a.r + b.r)
          if (gap < -0.15 * Math.min(a.r, b.r)) {
            // merge: cursor / pool always win, otherwise the bigger bead
            let recv = a
            let give = b
            if (b.kind !== "bead" || (a.kind === "bead" && b.tr > a.tr)) {
              recv = b
              give = a
            }
            const area = give.tr * give.tr
            if (recv === cursor) ptr.absorbed += area
            else recv.tr = Math.sqrt(recv.tr * recv.tr + area)
            // momentum carries into the receiver, scaled by area
            if (recv.kind === "bead") {
              const w = area / (recv.tr * recv.tr)
              recv.vx += (give.vx - recv.vx) * w
              recv.vy += (give.vy - recv.vy) * w
            }
            give.into = recv
            give.tr = 0
            if (recv.kind !== "cursor") addRipple(give.x, give.y, Math.min(0.35, area / (0.0012 * S * S)))
          } else if (gap < 0.035 * S && (a.kind === "bead" || b.kind === "bead")) {
            // surface tension: close beads roll into each other
            const f = 0.35 * (1 - gap / (0.035 * S))
            const ma = a.kind === "bead" ? 1 : 0
            const mb = b.kind === "bead" ? 1 : 0
            a.vx += (dx / d) * f * ma * dt
            a.vy += (dy / d) * f * ma * dt
            b.vx -= (dx / d) * f * mb * dt
            b.vy -= (dy / d) * f * mb * dt
          }
        }
      }

      // radii ease toward targets; melting beads slide into their receiver
      for (let i = beads.length - 1; i >= 0; i--) {
        const b = beads[i]
        if (b.into) {
          const k = Math.min(1, dt * 14)
          b.x += (b.into.x - b.x) * k
          b.y += (b.into.y - b.y) * k
          b.r += (0 - b.r) * k
          if (b.r < 0.002) beads.splice(i, 1)
          continue
        }
        b.r += (b.tr - b.r) * Math.min(1, dt * 10)
      }
      cursor.r += (cursor.tr - cursor.r) * Math.min(1, dt * 10)

      // left alone, the pool sheds an occasional bead so the scene stays alive
      shedTimer -= dt
      const free = beads.filter((b) => b.kind === "bead" && !b.into).length
      const minFree = aspect < 1 ? 4 : 6
      if (idle && free < minFree && shedTimer <= 0 && freeSlots() > 0) {
        const pools = beads.filter((b) => b.kind === "pool")
        const src = pools.reduce((m, b) => (b.tr > m.tr ? b : m), pools[0])
        const r = (0.014 + Math.random() * 0.018) * S
        if (src.tr * src.tr - r * r > (0.09 * S) ** 2) {
          const a = Math.random() * Math.PI * 2
          const nb = mk("bead", src.x + Math.cos(a) * (src.r - r), src.y + Math.sin(a) * (src.r - r), r * 0.5)
          nb.tr = r
          nb.vx = Math.cos(a) * 0.16 * S
          nb.vy = Math.sin(a) * 0.16 * S
          src.tr = Math.sqrt(src.tr * src.tr - r * r)
          beads.push(nb)
        }
        shedTimer = 2.2 + Math.random() * 2
      }

      for (const rp of ripples) {
        if (rp.amp <= 0) continue
        rp.age += dt
        if (rp.age > 2) rp.amp = 0
      }
      const lx = ptr.active ? cursor.x : Math.sin(t * 0.12) * 0.25
      const ly = ptr.active ? cursor.y : Math.cos(t * 0.09) * 0.15
      light.x += (lx - light.x) * dt * 2
      light.y += (ly - light.y) * dt * 2
    }

    // ---------- render ----------
    const bData = new Float32Array(MAX * 4)
    const rData = new Float32Array(RIPPLES * 4)
    let raf = 0
    let prev = performance.now()
    let acc = 0
    const start = prev
    let frameAvg = 1 / 60
    let lastAdjust = prev

    const tick = (now: number) => {
      raf = 0
      if (!visible || document.hidden) return
      const frame = Math.min(0.1, (now - prev) / 1000)
      prev = now
      acc += Math.min(frame, 0.05)
      let n = 0
      while (acc >= STEP && n < 8) {
        step(STEP)
        acc -= STEP
        n++
      }

      frameAvg += (frame - frameAvg) * 0.05
      if (now - lastAdjust > 1200) {
        if (frameAvg > 1 / 45 && res > 0.6) {
          res = Math.max(0.6, res * 0.85)
          applySize()
        } else if (frameAvg < 1 / 57 && res < topScale) {
          res = Math.min(topScale, res * 1.08)
          applySize()
        }
        lastAdjust = now
      }

      bData.fill(0)
      let j = 0
      const put = (b: Bead) => {
        if (j >= MAX || b.r < 0.0015) return
        bData[j * 4] = b.x
        bData[j * 4 + 1] = b.y
        bData[j * 4 + 2] = b.r
        j++
      }
      put(cursor)
      for (const b of beads) put(b)
      for (let i = 0; i < RIPPLES; i++) {
        const rp = ripples[i]
        rData[i * 4] = rp.x
        rData[i * 4 + 1] = rp.y
        rData[i * 4 + 2] = rp.age
        rData[i * 4 + 3] = rp.amp
      }

      gl.uniform2f(uRes, W, H)
      gl.uniform1f(uTime, (now - start) / 1000)
      gl.uniform2f(uLight, light.x, light.y)
      gl.uniform1f(uScale, S)
      gl.uniform4fv(uB, bData)
      gl.uniform4fv(uRp, rData)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    const onVis = () => {
      if (!document.hidden && !raf) {
        prev = performance.now()
        raf = requestAnimationFrame(tick)
      }
    }
    document.addEventListener("visibilitychange", onVis)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
      window.removeEventListener("pointercancel", onLeave)
      document.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("blur", onLeave)
      document.removeEventListener("visibilitychange", onVis)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
