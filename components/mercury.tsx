"use client"

import { useEffect, useRef } from "react"

/**
 * Interactive liquid-mercury field rendered with a raw WebGL fragment shader.
 *  - Blobs are metaballs; the field is shaded as a chrome surface reflecting
 *    a procedural navy "studio" environment.
 *  - The cursor is its own droplet that nearby beads are drawn toward.
 *  - Click / tap to splash: beads scatter and tiny droplets fly off, then re-merge.
 *  - Physics runs on a fixed 120 Hz step so motion is identical at any frame rate,
 *    and render resolution adapts to keep the frame rate up.
 */

const STEP = 1 / 120

const MAX = 28

const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform vec4 u_b[${MAX}];
uniform vec2 u_light;

const float T = 1.0;

// Procedural environment: a navy studio with soft lights (y = up, z = toward viewer).
vec3 env(vec3 r) {
  float y = r.y;
  vec3 floorC = vec3(0.006, 0.014, 0.045);
  vec3 horizon = vec3(0.42, 0.56, 0.92);
  vec3 sky = vec3(0.26, 0.38, 0.72);
  vec3 zenith = vec3(0.12, 0.20, 0.46);
  vec3 c = mix(floorC, horizon, smoothstep(-0.35, 0.0, y));
  c = mix(c, sky, smoothstep(0.0, 0.35, y));
  c = mix(c, zenith, smoothstep(0.5, 1.0, y));
  // broad diagonal sheen across the sky so flat tops are never uniform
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

  // subtle bands in the sky for that liquid-metal ripple look
  c += vec3(0.08, 0.12, 0.25) * smoothstep(0.02, 0.0, abs(y - 0.33 - r.x * 0.08)) ;
  return c;
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - 0.5 * u_res) / u_res.y;
  float px = 1.0 / u_res.y;

  // Drops are grouped (a drop plus the lobes fused onto it). Inside a group the
  // field is a soft sum, so lobes melt together into one smooth, rounded outline;
  // between groups it is squared, so separate drops stay crisp and only merge
  // when they really touch.
  float f = 0.0;
  vec2 g = vec2(0.0);
  float fg = 0.0;
  vec2 gg = vec2(0.0);
  float cur = -1.0;
  for (int i = 0; i < ${MAX}; i++) {
    vec4 b = u_b[i];
    if (b.z <= 0.0) continue;
    if (b.w != cur) {
      f += fg * fg;
      g += 2.0 * fg * gg;
      fg = 0.0;
      gg = vec2(0.0);
      cur = b.w;
    }
    vec2 d = p - b.xy;
    float r2 = b.z * b.z;
    float den = dot(d, d) + 0.1 * r2;
    float v = r2 / den;
    fg += v;
    gg += -2.0 * v / den * d;
  }
  f += fg * fg;
  g += 2.0 * fg * gg;

  // ---------- background ----------
  vec2 uv = frag / u_res;
  vec3 bg = mix(vec3(0.012, 0.025, 0.070), vec3(0.030, 0.060, 0.150), uv.y);
  bg += vec3(0.05, 0.09, 0.22) * smoothstep(0.9, 0.0, length(p - vec2(0.35, 0.15)));
  // soft reflective glow pooled around the mercury
  bg += vec3(0.10, 0.18, 0.42) * smoothstep(0.15, 0.95, sqrt(f)) * 0.35;
  // vignette
  bg *= mix(1.0, 0.55, smoothstep(0.4, 1.25, length(p * vec2(0.85, 1.0))));

  // ---------- mercury surface ----------
  float k = 0.7;
  float e = max(f - T, 0.0);
  float ex = exp(-e * k);
  float h = 1.0 - ex;                  // height 0..1
  vec2 dh = k * ex * g;                // gradient of height
  vec3 n = normalize(vec3(-dh * 0.014, 1.0));

  vec3 viewDir = vec3(0.0, 0.0, -1.0);
  vec3 r = reflect(viewDir, n);
  // map screen-space to an env direction: tilt so flat tops show the dark room
  // treat the camera as looking down on a puddle: flat tops mirror the sky,
  // upper rims catch the softbox, lower rims fall into the dark floor.
  vec3 rd = normalize(vec3(r.x, r.z * 0.62 + r.y * 0.85, 0.0) + vec3(0.0, 0.0, 1e-3));
  vec3 refl = env(rd);

  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0);
  vec3 tint = vec3(0.74, 0.82, 1.0);
  vec3 col = refl * mix(tint, vec3(1.0), fres * 0.6);

  // crisp specular glints from the key light
  vec3 L = normalize(vec3(u_light * 0.6 + vec2(-0.2, 0.55), 0.75));
  vec3 H = normalize(L - viewDir);
  float spec = pow(max(dot(n, H), 0.0), 140.0);
  col += vec3(0.9, 0.95, 1.0) * spec * 1.4;
  float spec2 = pow(max(dot(n, normalize(vec3(0.6, -0.3, 0.75) - viewDir)), 0.0), 60.0);
  col += vec3(0.30, 0.45, 0.95) * spec2 * 0.5;

  // lightly metallic: pull the reflection toward a cool steel-blue and add a
  // broad satin sheen so it reads as polished metal rather than glass
  float lum = dot(col, vec3(0.3, 0.5, 0.2));
  col = mix(col, lum * vec3(0.80, 0.90, 1.10), 0.35);
  float sheen = pow(max(dot(n, H), 0.0), 14.0);
  col += vec3(0.55, 0.65, 0.85) * sheen * 0.22;
  col += vec3(0.45, 0.55, 0.85) * fres * 0.18;

  // inner shading so the rim reads as rounded
  col *= mix(0.85, 1.0, smoothstep(0.0, 0.6, h));

  // anti-aliased edge
  float w = length(g) * px * 1.25 + 1e-4;
  float a = smoothstep(T - w, T + w, f);

  vec3 outc = mix(bg, col, a);

  // contact shadow-ish darkening just outside the edge
  outc *= 1.0 - (1.0 - a) * smoothstep(0.55, 0.98, f) * 0.35;

  // film grain
  outc += (hash(frag + fract(u_time) * 100.0) - 0.5) * 0.018;

  gl_FragColor = vec4(outc, 1.0);
}
`

type Blob = {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  baseR: number
  ax: number
  ay: number
  phase: number
  life: number // <0 = permanent, else seconds remaining (splash droplets)
  /** lobes ride on a parent drop at a slowly turning offset, so shapes are
   *  smooth but asymmetric and gently morph over time */
  parent?: Blob
  dist?: number
  ang?: number
  spin?: number
}

export default function Mercury({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false, alpha: false })
    if (!gl) {
      canvas.style.background =
        "radial-gradient(60% 60% at 65% 45%, #2a4d9a 0%, #0b1a3d 45%, #040a1a 100%)"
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
    const uLight = gl.getUniformLocation(prog, "u_light")

    let W = 0
    let H = 0
    let aspect = 1
    const topRes = Math.min(window.devicePixelRatio || 1, 1.5)
    let res = topRes
    let cssW = 1
    let cssH = 1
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

    // ---------- blobs ----------
    // Coordinates are in shader space: y in [-0.5, 0.5], x in [-aspect/2, aspect/2].
    const blobs: Blob[] = []
    const mk = (ax: number, ay: number, r: number): Blob => ({
      x: ax, y: ay, vx: 0, vy: 0, r, baseR: r, ax, ay, phase: Math.random() * Math.PI * 2, life: -1,
    })
    const layout = () => {
      blobs.length = 0
      const s = aspect < 1 ? 0.55 : Math.min(1, aspect / 1.6) // spread on narrow screens
      const portrait = aspect < 1
      const cx = portrait ? 0.08 * aspect : 0.22 * aspect
      const cy = portrait ? 0.2 : 0.02
      const k = portrait ? 0.62 : 1 // radius scale
      const lobe = (parent: Blob, r: number, dist: number, ang: number, spin: number) => {
        const b = mk(parent.ax + Math.cos(ang) * dist, parent.ay + Math.sin(ang) * dist, r)
        b.parent = parent
        b.dist = dist
        b.ang = ang
        b.spin = spin
        blobs.push(b)
      }

      // main pool: one big drop with three overlapping lobes of different sizes,
      // close enough that the outline stays smooth but never symmetrical
      const pool = mk(cx, cy, 0.1 * k)
      blobs.push(pool)
      const a0 = Math.random() * Math.PI * 2
      lobe(pool, 0.072 * k, 0.088 * k, a0, 0.05)
      lobe(pool, 0.06 * k, 0.082 * k, a0 + 2.3, -0.04)
      lobe(pool, 0.05 * k, 0.08 * k, a0 + 4.1, 0.06)

      // satellite drops: each is a pair of overlapping drops, so they read as
      // little asymmetric puddles rather than perfect dots
      const beads = aspect > 1 ? 6 : 4
      for (let i = 0; i < beads; i++) {
        const a = (i / beads) * Math.PI * 2 + Math.random() * 0.4
        const dist = 0.28 + Math.random() * 0.18
        const r = portrait ? 0.02 + Math.random() * 0.016 : 0.026 + Math.random() * 0.024
        const root = portrait
          ? mk(Math.cos(a) * aspect * (0.3 + Math.random() * 0.12), cy + Math.sin(a) * (0.17 + Math.random() * 0.06), r)
          : mk(cx + Math.cos(a) * dist * 1.25 * s, cy + Math.sin(a) * dist * 0.85, r)
        // keep satellites clear of the main pool so they never fuse into a crease
        const ddx = root.ax - pool.ax
        const ddy = root.ay - pool.ay
        const dd = Math.hypot(ddx, ddy) + 1e-4
        const minD = pool.r * 2.1 + r * 1.6
        if (dd < minD) {
          root.ax = root.x = pool.ax + (ddx / dd) * minD
          root.ay = root.y = pool.ay + (ddy / dd) * minD
        }
        blobs.push(root)
        lobe(root, r * (0.55 + Math.random() * 0.15), r * (0.5 + Math.random() * 0.2), Math.random() * Math.PI * 2, (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.1))
      }
    }
    layout()

    const cursor = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, r: 0, active: false, last: 0 }
    const light = { x: 0, y: 0 }

    const toShader = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect()
      const nx = (clientX - rect.left) / rect.height - (0.5 * rect.width) / rect.height
      const ny = 0.5 - (clientY - rect.top) / rect.height
      return { x: nx, y: ny }
    }

    const onMove = (e: PointerEvent) => {
      const p = toShader(e.clientX, e.clientY)
      const rect = canvas.getBoundingClientRect()
      const inside = e.clientY >= rect.top && e.clientY <= rect.bottom
      cursor.tx = p.x
      cursor.ty = p.y
      if (!cursor.active && inside) {
        cursor.x = p.x
        cursor.y = p.y
        cursor.vx = cursor.vy = 0
      }
      cursor.active = inside
      cursor.last = performance.now()
    }
    const onLeave = () => {
      cursor.active = false
    }

    const splash = (cx: number, cy: number) => {
      for (const b of blobs) {
        const dx = b.x - cx
        const dy = b.y - cy
        const d = Math.hypot(dx, dy) + 0.02
        const f = 0.9 * Math.exp(-d * 4)
        b.vx += (dx / d) * f
        b.vy += (dy / d) * f
      }
      // spawn droplets
      const free = MAX - 1 - blobs.length
      const n = Math.min(free, 7)
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2
        const sp = 0.6 + Math.random() * 0.9
        const r = 0.008 + Math.random() * 0.016
        blobs.push({
          x: cx, y: cy,
          vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          r, baseR: r, ax: cx, ay: cy, phase: 0,
          life: 1.6 + Math.random() * 1.2,
        })
      }
      cursor.r = 0.01
    }
    const onDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      if (e.clientY < rect.top || e.clientY > rect.bottom) return
      const t = e.target as HTMLElement | null
      if (t && t.closest("a,button,[data-no-splash]")) return
      const p = toShader(e.clientX, e.clientY)
      splash(p.x, p.y)
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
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

    const data = new Float32Array(MAX * 4)
    let raf = 0
    let prev = performance.now()
    const start = prev
    let simT = 0
    let acc = 0
    let frameAvg = 1 / 60
    let lastAdjust = prev

    const step = (dt: number) => {
      simT += dt
      const t = simT
      const speed = reduced ? 0.25 : 1

      // idle cursor fades out on touch devices
      if (performance.now() - cursor.last > 2500) cursor.active = false

      // cursor droplet: critically damped spring, so it glides without lag or overshoot
      const kC = 140
      const cC = 2 * Math.sqrt(kC)
      cursor.vx += ((cursor.tx - cursor.x) * kC - cursor.vx * cC) * dt
      cursor.vy += ((cursor.ty - cursor.y) * kC - cursor.vy * cC) * dt
      cursor.x += cursor.vx * dt
      cursor.y += cursor.vy * dt
      const targetR = cursor.active ? (aspect < 1 ? 0.035 : 0.05) : 0
      cursor.r += (targetR - cursor.r) * Math.min(1, dt * 5)

      light.x += ((cursor.active ? cursor.x : 0) - light.x) * dt * 2
      light.y += ((cursor.active ? cursor.y : 0) - light.y) * dt * 2

      for (let i = blobs.length - 1; i >= 0; i--) {
        const b = blobs[i]
        if (b.life >= 0) {
          b.life -= dt
          if (b.life <= 0) {
            blobs.splice(i, 1)
            continue
          }
          // droplets arc back toward the cursor or the main pool...
          const tx = cursor.active ? cursor.x : blobs[0].x
          const ty = cursor.active ? cursor.y : blobs[0].y
          b.vx += (tx - b.x) * dt * 1.6
          b.vy += (ty - b.y) * dt * 1.6
          // ...and melt in once they reach it, rather than just vanishing
          const home = Math.hypot(tx - b.x, ty - b.y)
          const reachR = cursor.active ? cursor.r : blobs[0].r
          if (home < reachR * 0.8) b.life = Math.min(b.life, 0.25)
          b.r = b.baseR * Math.min(1, b.life * 4)
        } else if (b.parent) {
          // lobe: held to its parent at a slowly turning, breathing offset
          const ang = b.ang! + t * b.spin! * speed
          const dd = b.dist! * (1 + Math.sin(t * 0.4 * speed + b.phase) * 0.12)
          const tx = b.parent.x + Math.cos(ang) * dd
          const ty = b.parent.y + Math.sin(ang) * dd
          b.vx += (tx - b.x) * dt * 18
          b.vy += (ty - b.y) * dt * 18
          b.r = b.baseR * (1 + Math.sin(t * 0.7 * speed + b.phase) * 0.05)
        } else {
          // drift around its anchor; the big pool barely moves, drops wander more
          const wob = b.baseR > 0.06 ? 0.012 : 0.035
          const tx = b.ax + Math.sin(t * 0.35 * speed + b.phase) * wob + Math.sin(t * 0.17 * speed + b.phase * 2.1) * wob
          const ty = b.ay + Math.cos(t * 0.29 * speed + b.phase * 1.3) * wob
          b.vx += (tx - b.x) * dt * 3.2
          b.vy += (ty - b.y) * dt * 3.2
          // breathing radius
          b.r = b.baseR * (1 + Math.sin(t * 0.8 * speed + b.phase) * 0.06)
        }
        // attraction to cursor — beads stretch toward it like real mercury
        if (cursor.active && cursor.r > 0.01 && !b.parent) {
          const dx = cursor.x - b.x
          const dy = cursor.y - b.y
          const d = Math.hypot(dx, dy) + 1e-4
          const reach = 0.32
          if (d < reach) {
            const f = (1 - d / reach) ** 2 * 2.6
            b.vx += (dx / d) * f * dt
            b.vy += (dy / d) * f * dt
          }
        }
        const damp = Math.exp(-dt * 4.2)
        b.vx *= damp
        b.vy *= damp
        b.x += b.vx * dt
        b.y += b.vy * dt
      }
    }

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

      // keep the frame rate up on slower devices by rendering fewer pixels
      frameAvg += (frame - frameAvg) * 0.05
      if (now - lastAdjust > 1200) {
        if (frameAvg > 1 / 45 && res > 0.6) {
          res = Math.max(0.6, res * 0.85)
          applySize()
        } else if (frameAvg < 1 / 57 && res < topRes) {
          res = Math.min(topRes, res * 1.08)
          applySize()
        }
        lastAdjust = now
      }

      data.fill(0)
      let j = 0
      let group = 0
      for (const b of blobs) {
        if (j >= MAX - 1) break
        if (!b.parent) group++
        data[j * 4] = b.x
        data[j * 4 + 1] = b.y
        data[j * 4 + 2] = b.r
        data[j * 4 + 3] = group
        j++
      }
      data[j * 4] = cursor.x
      data[j * 4 + 1] = cursor.y
      data[j * 4 + 2] = cursor.r
      data[j * 4 + 3] = group + 1

      gl.uniform2f(uRes, W, H)
      gl.uniform1f(uTime, (now - start) / 1000)
      gl.uniform2f(uLight, light.x, light.y)
      gl.uniform4fv(uB, data)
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
      document.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("blur", onLeave)
      document.removeEventListener("visibilitychange", onVis)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  return <canvas ref={ref} className={className} aria-hidden="true" />
}
