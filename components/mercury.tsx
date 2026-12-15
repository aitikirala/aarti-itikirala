"use client"

import { useEffect, useRef } from "react"

/**
 * Interactive liquid-mercury field rendered with a raw WebGL fragment shader.
 *
 *  - Beads are anisotropic metaballs (they stretch along their velocity) with a
 *    sharp 1/d⁴ kernel, so they bead up, neck and snap together like mercury.
 *  - Normals are reconstructed so a lone bead is a true sphere and merged pools
 *    flatten out on top; the surface mirrors a procedural navy studio.
 *  - Physics runs at a fixed 120 Hz step: beads cohere, wobble when hit, and
 *    are drawn toward a goopy cursor droplet that trails a tail.
 *  - Press and hold to gather the mercury in; release to splash it out with a
 *    ripple ring. Droplets flung out "plip" back in and jiggle what they hit.
 */

const MAX = 32
const RIPPLES = 4

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec4 u_b[${MAX}];   // x, y, radius, unused
uniform vec4 u_s[${MAX}];   // stretch dir x, dir y, along-scale, across-scale
uniform vec4 u_rp[${RIPPLES}]; // x, y, age, amplitude
uniform vec2 u_light;
uniform float u_scale; // overall mercury size (smaller on phones)

// Procedural environment: a navy studio with soft lights (y = up).
vec3 env(vec3 r) {
  float y = r.y;
  vec3 floorC = vec3(0.006, 0.014, 0.045);
  vec3 horizon = vec3(0.42, 0.56, 0.92);
  vec3 sky = vec3(0.26, 0.38, 0.72);
  vec3 zenith = vec3(0.12, 0.20, 0.46);
  vec3 c = mix(floorC, horizon, smoothstep(-0.35, 0.0, y));
  c = mix(c, sky, smoothstep(0.0, 0.35, y));
  c = mix(c, zenith, smoothstep(0.5, 1.0, y));
  c *= 0.75 + 0.5 * smoothstep(-0.9, 0.9, r.x * 0.9 + y * 0.4);

  // thin bright horizon line
  c += vec3(0.7, 0.82, 1.0) * exp(-abs(y - 0.01) * 38.0) * 0.8;

  // big overhead softbox — drifts with the cursor so reflections slide around
  vec2 sb = vec2(r.x - (u_light.x * 0.35 - 0.12), y - (0.62 + u_light.y * 0.12));
  float box = smoothstep(0.30, 0.04, max(abs(sb.x) * 0.7, abs(sb.y) * 1.7));
  c += vec3(0.88, 0.94, 1.0) * box * 1.5;

  // vertical strip lights on both sides
  float stripR = smoothstep(0.05, 0.0, abs(r.x - 0.72)) * smoothstep(-0.2, 0.4, y);
  float stripL = smoothstep(0.035, 0.0, abs(r.x + 0.62)) * smoothstep(-0.1, 0.5, y);
  c += vec3(0.50, 0.66, 1.0) * stripR * 1.1 + vec3(0.35, 0.48, 0.95) * stripL * 0.7;

  c += vec3(0.08, 0.12, 0.25) * smoothstep(0.02, 0.0, abs(y - 0.33 - r.x * 0.08));
  return c;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - 0.5 * u_res) / u_res.y;
  float px = 1.0 / u_res.y;

  // ---------- field: sum of (r²/|M d|²)² with M stretching along velocity ----------
  float f = 0.0;
  vec2 g = vec2(0.0);
  for (int i = 0; i < ${MAX}; i++) {
    vec4 b = u_b[i];
    if (b.z <= 0.0) continue;
    vec4 s = u_s[i];
    vec2 d = p - b.xy;
    float al = dot(d, s.xy);
    vec2 perp = d - s.xy * al;
    // M d  (M = ca·dirdirᵀ + cp·(I - dirdirᵀ))
    vec2 md = s.xy * al * s.z + perp * s.w;
    float r2 = b.z * b.z;
    // softened core keeps each bead's contribution bounded, so beads sitting
    // inside a pool smooth out instead of poking dimples through its surface
    float den = dot(md, md) + 0.14 * r2;
    float v = r2 / den;
    float k = v * v;
    f += k;
    // ∇|Md|² = 2 MᵀM d
    vec2 mtmd = s.xy * al * s.z * s.z + perp * s.w * s.w;
    g += -4.0 * k / den * mtmd;
  }

  // ---------- ripples ----------
  float ringBg = 0.0;
  vec2 rippleN = vec2(0.0);
  for (int i = 0; i < ${RIPPLES}; i++) {
    vec4 rp = u_rp[i];
    if (rp.w <= 0.0) continue;
    vec2 dd = p - rp.xy;
    float dist = length(dd) + 1e-4;
    float front = rp.z * 0.62;
    float env1 = exp(-abs(dist - front) * 26.0) * exp(-rp.z * 1.9) * rp.w;
    float wave = sin((dist - front) * 70.0) * env1;
    rippleN += dd / dist * wave;
    ringBg += env1;
  }

  // ---------- background ----------
  vec2 uv = frag / u_res;
  vec3 bg = mix(vec3(0.012, 0.025, 0.070), vec3(0.030, 0.060, 0.150), uv.y);
  bg += vec3(0.05, 0.09, 0.22) * smoothstep(0.9, 0.0, length(p - vec2(0.35, 0.15)));
  float halo = sqrt(f);
  bg += vec3(0.10, 0.18, 0.42) * smoothstep(0.2, 1.0, halo) * 0.4;
  bg += vec3(0.35, 0.5, 0.95) * ringBg * 0.05;
  bg *= mix(1.0, 0.55, smoothstep(0.4, 1.25, length(p * vec2(0.85, 1.0))));

  // ---------- mercury surface ----------
  // Height field h = 1 - f^(-3/4). A lone bead becomes 1 - (d/r)³: a smooth dome
  // with steep rims; merged pools saturate to a flat, glassy top.
  float gLen = length(g);
  float fs = max(f, 1e-4);
  float h = 1.0 - pow(fs, -0.75);
  vec2 dh = 0.75 * pow(fs, -1.75) * g;
  vec3 n = normalize(vec3(-dh * 0.045 * u_scale + rippleN * 0.6, 1.0));
  float rim = 1.0 - clamp(h, 0.0, 1.0);

  vec3 viewDir = vec3(0.0, 0.0, -1.0);
  vec3 r = reflect(viewDir, n);
  // camera looks down on a puddle: flat tops mirror the sky,
  // upper rims catch the softbox, lower rims fall into the dark floor.
  vec3 rd = normalize(vec3(r.x, r.z * 0.62 + r.y * 0.85, 1e-3));
  vec3 refl = env(rd);

  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0);
  vec3 tint = vec3(0.74, 0.82, 1.0);
  vec3 col = refl * mix(tint, vec3(1.0), fres * 0.6);

  vec3 L = normalize(vec3(u_light * 0.6 + vec2(-0.2, 0.55), 0.75));
  vec3 H = normalize(L - viewDir);
  float spec = pow(max(dot(n, H), 0.0), 160.0);
  col += vec3(0.92, 0.96, 1.0) * spec * 1.5;
  float spec2 = pow(max(dot(n, normalize(vec3(0.6, -0.3, 0.75) - viewDir)), 0.0), 60.0);
  col += vec3(0.30, 0.45, 0.95) * spec2 * 0.5;

  // darken toward the very rim so edges read as rounded
  col *= mix(1.0, 0.75, smoothstep(0.55, 1.0, rim));

  // anti-aliased edge on the iso-line f = 1
  float w = gLen * px * 1.1 + 1e-4;
  float a = smoothstep(1.0 - w, 1.0 + w, f);

  vec3 outc = mix(bg, col, a);
  // contact shadow just outside the edge
  outc *= 1.0 - (1.0 - a) * smoothstep(0.25, 0.98, f) * 0.4;

  outc += (hash(frag + fract(u_time) * 100.0) - 0.5) * 0.016;
  gl_FragColor = vec4(outc, 1.0);
}
`

type Blob = {
  x: number
  y: number
  vx: number
  vy: number
  baseR: number
  r: number
  ax: number
  ay: number
  phase: number
  /** radius wobble spring (relative) */
  w: number
  wv: number
  /** smoothed velocity used for stretch */
  sx: number
  sy: number
  /** <0 = permanent; otherwise seconds left (splash droplets) */
  life: number
  kind: "pool" | "drop" | "cursor"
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
      canvas.style.background = "radial-gradient(60% 60% at 65% 45%, #2a4d9a 0%, #0b1a3d 45%, #040a1a 100%)"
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
    const uS = gl.getUniformLocation(prog, "u_s")
    const uRp = gl.getUniformLocation(prog, "u_rp")
    const uLight = gl.getUniformLocation(prog, "u_light")
    const uScale = gl.getUniformLocation(prog, "u_scale")

    // ---------- sizing with adaptive resolution ----------
    const maxScale = Math.min(window.devicePixelRatio || 1, 2)
    let scale = Math.min(maxScale, 1.5)
    let W = 0
    let H = 0
    let aspect = 1
    let cssW = 1
    let cssH = 1
    const applySize = () => {
      W = Math.max(1, Math.round(cssW * scale))
      H = Math.max(1, Math.round(cssH * scale))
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
    // Shader space: y in [-0.5, 0.5], x in [-aspect/2, aspect/2].
    let blobs: Blob[] = []
    const mk = (x: number, y: number, r: number, kind: Blob["kind"] = "pool", life = -1): Blob => ({
      x, y, vx: 0, vy: 0, baseR: r, r, ax: x, ay: y,
      phase: Math.random() * Math.PI * 2, w: 0, wv: 0, sx: 0, sy: 0, life, kind,
    })

    // cursor: a head plus a short tail that trails it like a drop of goo
    const TAIL = [0.0, 0.62, 0.42, 0.28]
    const cursor = {
      tx: 0, ty: 0, active: false, last: 0, size: 0, down: false, downAt: 0, inside: false,
      nodes: TAIL.map(() => mk(0, 0, 0, "cursor")),
    }

    const layout = () => {
      const keep = blobs.filter((b) => b.kind === "drop")
      blobs = []
      const portrait = aspect < 1
      const s = portrait ? 0.55 : Math.min(1, aspect / 1.6)
      const cx = portrait ? 0.08 * aspect : 0.22 * aspect
      const cy = portrait ? 0.2 : 0.02
      const k = portrait ? 0.62 : 1
      blobs.push(mk(cx, cy, 0.112 * k))
      blobs.push(mk(cx + 0.12 * s, cy + 0.07 * k, 0.085 * k))
      blobs.push(mk(cx - 0.1 * s, cy - 0.06 * k, 0.078 * k))
      blobs.push(mk(cx + 0.05 * s, cy - 0.11 * k, 0.066 * k))
      blobs.push(mk(cx - 0.04 * s, cy + 0.11 * k, 0.06 * k))
      const beads = portrait ? 7 : 12
      for (let i = 0; i < beads; i++) {
        const a = (i / beads) * Math.PI * 2 + Math.random() * 0.4
        if (portrait) {
          blobs.push(
            mk(
              Math.cos(a) * aspect * (0.3 + Math.random() * 0.12),
              cy + Math.sin(a) * (0.17 + Math.random() * 0.06),
              0.014 + Math.random() * 0.02
            )
          )
        } else {
          const dist = 0.27 + Math.random() * 0.2
          blobs.push(mk(cx + Math.cos(a) * dist * 1.25 * s, cy + Math.sin(a) * dist * 0.85, 0.02 + Math.random() * 0.032))
        }
      }
      blobs.push(...keep)
    }
    layout()

    // ripples ring buffer
    const ripples = Array.from({ length: RIPPLES }, () => ({ x: 0, y: 0, age: 0, amp: 0 }))
    let rippleIdx = 0
    const addRipple = (x: number, y: number, amp: number) => {
      ripples[rippleIdx] = { x, y, age: 0, amp }
      rippleIdx = (rippleIdx + 1) % RIPPLES
    }

    const light = { x: 0, y: 0 }

    // ---------- input ----------
    const toShader = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: (clientX - rect.left) / rect.height - (0.5 * rect.width) / rect.height,
        y: 0.5 - (clientY - rect.top) / rect.height,
      }
    }
    const insideRect = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      return e.clientY >= rect.top && e.clientY <= rect.bottom && e.clientX >= rect.left && e.clientX <= rect.right
    }

    const onMove = (e: PointerEvent) => {
      const p = toShader(e.clientX, e.clientY)
      const inside = insideRect(e)
      cursor.tx = p.x
      cursor.ty = p.y
      if (!cursor.active && inside) {
        for (const n of cursor.nodes) {
          n.x = p.x
          n.y = p.y
          n.vx = n.vy = 0
        }
      }
      cursor.active = inside
      cursor.inside = inside
      cursor.last = performance.now()
    }
    const onLeave = () => {
      cursor.active = false
      cursor.down = false
    }

    const splash = (x: number, y: number, power: number) => {
      for (const b of blobs) {
        const dx = b.x - x
        const dy = b.y - y
        const d = Math.hypot(dx, dy) + 0.015
        const f = (0.7 + power * 1.3) * Math.exp(-d * 3.5)
        b.vx += (dx / d) * f
        b.vy += (dy / d) * f
        b.wv += f * 6
      }
      for (const n of cursor.nodes) n.wv -= 10
      const free = MAX - cursor.nodes.length - blobs.length
      const count = Math.min(free, 5 + Math.round(power * 7))
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = (0.55 + Math.random() * 0.8) * (0.8 + power * 0.9)
        const d = mk(x + Math.cos(a) * 0.02, y + Math.sin(a) * 0.02, 0.008 + Math.random() * (0.012 + power * 0.008), "drop", 2.2 + Math.random() * 1.6)
        d.vx = Math.cos(a) * sp
        d.vy = Math.sin(a) * sp
        blobs.push(d)
      }
      addRipple(x, y, 0.5 + power * 0.7)
      cursor.size = Math.min(cursor.size, 0.4)
    }

    const isUi = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null
      return !!t && !!t.closest("a,button,[data-no-splash]")
    }
    const onDown = (e: PointerEvent) => {
      if (!insideRect(e) || isUi(e)) return
      onMove(e)
      cursor.down = true
      cursor.downAt = performance.now()
    }
    const onUp = (e: PointerEvent) => {
      if (!cursor.down) return
      cursor.down = false
      const held = (performance.now() - cursor.downAt) / 1000
      const power = Math.min(1, held / 1.2)
      const head = cursor.nodes[0]
      splash(cursor.active ? head.x : cursor.tx, cursor.active ? head.y : cursor.ty, power)
      if (e.pointerType !== "mouse") cursor.active = false
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointerup", onUp, { passive: true })
    window.addEventListener("pointercancel", onLeave, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    window.addEventListener("blur", onLeave)
    const ro = new ResizeObserver(() => {
      const prevAspect = aspect
      resize()
      if (Math.abs(prevAspect - aspect) > 0.02) layout()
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
    const ghost = { x: 0, y: 0 }

    const step = (dt: number) => {
      simT += dt
      const t = simT * (reduced ? 0.3 : 1)
      const now = performance.now()
      if (cursor.active && !cursor.down && now - cursor.last > 3000) cursor.active = false

      // ghost attractor wanders through the pool while nobody is interacting,
      // so the mercury keeps slowly kneading itself
      const home = blobs[0]
      ghost.x = home.ax + Math.sin(t * 0.23) * 0.16 * Math.min(1, aspect) + Math.sin(t * 0.51) * 0.05
      ghost.y = home.ay + Math.cos(t * 0.31) * 0.12 + Math.sin(t * 0.67) * 0.03

      // --- cursor chain ---
      const targetSize = cursor.active ? (cursor.down ? 1.25 : 1) : 0
      cursor.size += (targetSize - cursor.size) * Math.min(1, dt * 7)
      const headR = (aspect < 1 ? 0.034 : 0.046) * cursor.size
      const nodes = cursor.nodes
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]
        const tx = i === 0 ? cursor.tx : nodes[i - 1].x
        const ty = i === 0 ? cursor.ty : nodes[i - 1].y
        // critically-damped-ish follow; tail nodes are looser so they lag and stretch
        const kS = i === 0 ? 900 : 520 - i * 90
        const kD = i === 0 ? 55 : 30
        n.vx += ((tx - n.x) * kS - n.vx * kD) * dt
        n.vy += ((ty - n.y) * kS - n.vy * kD) * dt
        n.x += n.vx * dt
        n.y += n.vy * dt
        const sp = Math.hypot(n.vx, n.vy)
        // volume-ish conservation: head shrinks a touch when moving fast
        n.baseR = headR * TAIL[i] * (i === 0 ? 1 / (1 + sp * 0.25) : Math.min(1, sp * 0.9 + 0.15))
        if (i === 0) n.baseR = Math.max(n.baseR, headR * 0.7)
      }

      // --- mercury beads ---
      const attractX = cursor.active ? nodes[0].x : ghost.x
      const attractY = cursor.active ? nodes[0].y : ghost.y
      const attractOn = cursor.active ? 1 : 0.22
      const gather = cursor.down && cursor.active
      const reach = gather ? 0.75 : 0.3

      for (let i = blobs.length - 1; i >= 0; i--) {
        const b = blobs[i]
        let ax = 0
        let ay = 0
        if (b.kind === "drop") {
          b.life -= dt
          if (b.life <= 0) {
            blobs.splice(i, 1)
            continue
          }
          // drops arc back toward the pool / cursor
          const tx = cursor.active ? attractX : home.x
          const ty = cursor.active ? attractY : home.y
          ax += (tx - b.x) * 3.2
          ay += (ty - b.y) * 3.2
        } else {
          // gently drifting anchor
          const wob = 0.028
          const tx = b.ax + Math.sin(t * 0.33 + b.phase) * wob + Math.sin(t * 0.17 + b.phase * 2.1) * wob * 0.7
          const ty = b.ay + Math.cos(t * 0.27 + b.phase * 1.3) * wob
          const kA = gather ? 0.6 : 7
          ax += (tx - b.x) * kA
          ay += (ty - b.y) * kA
        }

        // pull toward cursor / ghost — stronger the closer, so beads "snap" on
        const dx = attractX - b.x
        const dy = attractY - b.y
        const d = Math.hypot(dx, dy) + 1e-4
        if (d < reach) {
          const fall = 1 - d / reach
          const s = (gather ? 26 : 9) * fall * fall * attractOn * (b.kind === "drop" ? 1.6 : 1)
          ax += (dx / d) * s
          ay += (dy / d) * s
          // when touching the cursor droplet, beads get dragged along with it
          if (cursor.active && d < headR * 2.4 + b.r) {
            ax += (nodes[0].vx - b.vx) * 6
            ay += (nodes[0].vy - b.vy) * 6
          }
        }

        b.vx += ax * dt
        b.vy += ay * dt
      }

      // cohesion between beads: attract when near, push apart when overlapping
      for (let i = 0; i < blobs.length; i++) {
        const a = blobs[i]
        for (let j = i + 1; j < blobs.length; j++) {
          const b = blobs[j]
          const dx = b.x - a.x
          const dy = b.y - a.y
          const d = Math.hypot(dx, dy) + 1e-5
          const R = a.r + b.r
          if (d > R * 1.6) continue
          const nx = dx / d
          const ny = dy / d
          let f = 0
          if (d < R * 0.75) f = -(1 - d / (R * 0.75)) * 22 // pressure
          else f = (1 - d / (R * 1.6)) * 6 // surface tension
          const ma = a.r * a.r
          const mb = b.r * b.r
          const inv = 1 / (ma + mb)
          a.vx += nx * f * mb * inv * dt
          a.vy += ny * f * mb * inv * dt
          b.vx -= nx * f * ma * inv * dt
          b.vy -= ny * f * ma * inv * dt

          // a drop that reaches a bigger bead is absorbed with a little jiggle
          if (d < Math.max(a.r, b.r) * 0.9) {
            const drop = a.kind === "drop" && a.r < b.r ? a : b.kind === "drop" && b.r < a.r ? b : null
            if (drop && drop.life > 0.15) {
              const other = drop === a ? b : a
              other.wv += 3 + Math.hypot(drop.vx - other.vx, drop.vy - other.vy) * 6
              other.vx += (drop.vx - other.vx) * 0.08
              other.vy += (drop.vy - other.vy) * 0.08
              drop.life = Math.min(drop.life, 0.15)
            }
          }
        }
      }

      // integrate
      const damp = Math.exp(-dt * 3.6)
      for (const b of blobs) {
        b.vx *= damp
        b.vy *= damp
        b.x += b.vx * dt
        b.y += b.vy * dt
        // radius jiggle: underdamped spring
        b.wv += (-260 * b.w - 9 * b.wv) * dt
        b.w += b.wv * dt
        b.w = Math.max(-0.35, Math.min(0.35, b.w))
        const fade = b.kind === "drop" ? Math.min(1, b.life / 0.15, (3.8 - b.life) * 8) : 1
        const breathe = b.kind === "pool" ? 1 + Math.sin(t * 0.8 + b.phase) * 0.04 : 1
        b.r = b.baseR * breathe * (1 + b.w) * Math.max(0, fade)
      }
      for (const n of nodes) {
        n.wv += (-260 * n.w - 9 * n.wv) * dt
        n.w += n.wv * dt
        n.w = Math.max(-0.35, Math.min(0.35, n.w))
        n.r = n.baseR * (1 + n.w)
      }

      for (const rp of ripples) if (rp.amp > 0) {
        rp.age += dt
        if (rp.age > 2.5) rp.amp = 0
      }

      light.x += ((cursor.active ? nodes[0].x : ghost.x * 0.4) - light.x) * dt * 2.5
      light.y += ((cursor.active ? nodes[0].y : ghost.y * 0.4) - light.y) * dt * 2.5
    }

    // ---------- render ----------
    const bData = new Float32Array(MAX * 4)
    const sData = new Float32Array(MAX * 4)
    const rData = new Float32Array(RIPPLES * 4)

    const pack = (b: Blob, j: number, smooth: number) => {
      // smoothed velocity → stretch along motion, squeeze across (area preserving)
      b.sx += (b.vx - b.sx) * smooth
      b.sy += (b.vy - b.sy) * smooth
      const sp = Math.hypot(b.sx, b.sy)
      const st = Math.min(0.9, sp * (b.kind === "cursor" ? 0.55 : 0.8))
      const dx = sp > 1e-4 ? b.sx / sp : 1
      const dy = sp > 1e-4 ? b.sy / sp : 0
      bData[j * 4] = b.x
      bData[j * 4 + 1] = b.y
      bData[j * 4 + 2] = b.r
      sData[j * 4] = dx
      sData[j * 4 + 1] = dy
      sData[j * 4 + 2] = 1 / (1 + st) // along
      sData[j * 4 + 3] = Math.sqrt(1 + st) // across
    }

    let raf = 0
    let prev = performance.now()
    let acc = 0
    const start = prev
    // adaptive quality
    let frameAvg = 1 / 60
    let lastAdjust = prev

    const tick = (now: number) => {
      raf = 0
      if (!visible || document.hidden) return
      const frame = Math.min(0.1, (now - prev) / 1000)
      prev = now
      acc += Math.min(frame, 0.05)
      let steps = 0
      while (acc >= STEP && steps < 8) {
        step(STEP)
        acc -= STEP
        steps++
      }

      frameAvg += (frame - frameAvg) * 0.05
      if (now - lastAdjust > 1200) {
        if (frameAvg > 1 / 45 && scale > 0.6) {
          scale = Math.max(0.6, scale * 0.85)
          applySize()
        } else if (frameAvg < 1 / 57 && scale < Math.min(maxScale, 1.5)) {
          scale = Math.min(Math.min(maxScale, 1.5), scale * 1.08)
          applySize()
        }
        lastAdjust = now
      }

      bData.fill(0)
      sData.fill(0)
      const smooth = Math.min(1, frame * 14)
      let j = 0
      for (const n of cursor.nodes) {
        if (n.r > 0.002) pack(n, j++, smooth)
      }
      for (const b of blobs) {
        if (j >= MAX) break
        if (b.r > 0.001) pack(b, j++, smooth)
      }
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
      gl.uniform1f(uScale, aspect < 1 ? 0.62 : 1)
      gl.uniform4fv(uB, bData)
      gl.uniform4fv(uS, sData)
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
