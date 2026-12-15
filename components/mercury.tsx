"use client"

import { useEffect, useRef } from "react"

/**
 * A still lake of blue liquid mercury.
 *
 *  - A real 2D wave simulation (fixed 60 Hz step) runs on a coarse grid on the
 *    CPU and is uploaded as a half-float height texture each frame.
 *  - The shader turns that height field into normals and shades the surface as
 *    polished navy chrome, reflecting a soft night sky with a few light strips;
 *    the reflections bend naturally as ripples pass through them.
 *  - Moving the cursor drags a smooth wake through the surface, clicking drops
 *    a bead into it, and when left alone, slow swells and the odd drip keep it
 *    gently alive.
 */

const VERT = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D u_h;
uniform vec2 u_texel;   // 1 / grid size
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_light;   // soft key light position (follows the cursor)
uniform float u_aspect;
out vec4 outColor;

// Night sky over the lake: x = across, e = elevation above the horizon.
// Kept dark with a few crisp lights, so the surface reads as polished metal.
vec3 sky(float x, float e) {
  float eu = max(e, 0.0);
  vec3 horizon = vec3(0.34, 0.46, 0.88);
  vec3 mid = vec3(0.06, 0.12, 0.34);
  vec3 zenith = vec3(0.012, 0.028, 0.09);
  vec3 c = mix(horizon, mid, smoothstep(0.0, 0.16, eu));
  c = mix(c, zenith, smoothstep(0.16, 0.65, eu));
  c += vec3(0.40, 0.55, 1.0) * exp(-eu * 30.0) * 0.45;

  // tall light strips — the long wavy streaks that make liquid metal read as metal
  float s1 = exp(-pow((x + 0.55) * 11.0, 2.0));
  float s2 = exp(-pow((x - 0.62) * 13.0, 2.0));
  float s3 = exp(-pow((x - 0.05) * 18.0, 2.0));
  float fall = smoothstep(0.6, 0.02, eu);
  c += vec3(0.55, 0.68, 1.0) * (s1 * 0.75 + s2 * 0.9 + s3 * 0.4) * fall;

  // soft moon-like key light that drifts with the cursor
  vec2 d = vec2(x - u_light.x, (e - 0.12 - u_light.y) * 1.8);
  c += vec3(0.72, 0.82, 1.0) * exp(-dot(d, d) * 55.0) * 0.85;

  // below the horizon: the far, dark shore — blended, never a hard cut
  vec3 shore = vec3(0.012, 0.022, 0.06);
  return mix(shore, c, smoothstep(-0.07, 0.015, e));
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

float H(vec2 uv) { return texture(u_h, uv).r; }

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 uv = frag / u_res;
  vec2 p = (frag - 0.5 * u_res) / u_res.y;

  // --- simulated ripples: central differences on the filtered height field ---
  vec2 tx = vec2(u_texel.x, 0.0);
  vec2 ty = vec2(0.0, u_texel.y);
  vec2 grad = vec2(H(uv + tx) - H(uv - tx), H(uv + ty) - H(uv - ty));
  // a wider stencil blended in keeps fine ripples smooth, never jaggy
  grad = mix(grad, 0.5 * vec2(H(uv + 2.0 * tx) - H(uv - 2.0 * tx), H(uv + 2.0 * ty) - H(uv - 2.0 * ty)), 0.4);

  // --- slow ambient swells (analytic) ---
  float t = u_time;
  vec2 amb = vec2(0.0);
  vec2 dirs[3];
  dirs[0] = normalize(vec2(1.0, 0.35));
  dirs[1] = normalize(vec2(-0.6, 1.0));
  dirs[2] = normalize(vec2(0.2, -1.0));
  float freq[3];
  freq[0] = 5.0; freq[1] = 7.5; freq[2] = 11.0;
  float spd[3];
  spd[0] = 0.35; spd[1] = 0.45; spd[2] = 0.6;
  float amp[3];
  amp[0] = 0.014; amp[1] = 0.009; amp[2] = 0.005;
  for (int i = 0; i < 3; i++) {
    float ph = dot(dirs[i], p) * freq[i] - t * spd[i];
    amb += dirs[i] * cos(ph) * amp[i] * freq[i];
  }

  vec2 slope = grad * 1.15 + amb;
  vec3 n = normalize(vec3(-slope, 1.0));

  // --- reflection: looking out over a lake ---
  // farther away (top of screen) shows sky near the horizon,
  // up close (bottom) shows higher up the sky
  float baseE = mix(0.55, 0.07, smoothstep(0.0, 1.0, uv.y));
  float e = baseE + n.y * 0.6;
  float x = (uv.x - 0.5) * u_aspect * 0.9 + n.x * 0.6;
  vec3 col = sky(x, e);

  // mercury tint: deep navy chrome, silvering at grazing angles
  float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 3.0);
  col *= mix(vec3(0.62, 0.74, 1.0), vec3(1.0), clamp(fres * 4.0, 0.0, 1.0));

  // crisp highlight off the key light on ripple crests
  vec3 L = normalize(vec3(u_light.x * 0.5, 0.55 + u_light.y * 0.4, 0.8));
  vec3 Hh = normalize(L + vec3(0.0, 0.0, 1.0));
  col += vec3(0.85, 0.92, 1.0) * pow(max(dot(n, Hh), 0.0), 260.0) * 0.9;

  // depth & vignette
  col *= mix(1.0, 0.45, smoothstep(0.35, 1.25, length(p * vec2(0.8, 1.05))));
  col += (hash(frag + fract(t) * 91.0) - 0.5) * 0.012;
  outColor = vec4(col, 1.0);
}
`

const STEP = 1 / 60

export default function Mercury({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" })
    if (!gl) {
      canvas.style.background = "linear-gradient(180deg, #5a74c4 0%, #1a2f6b 35%, #07122e 75%, #040a1a 100%)"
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

    const uH = gl.getUniformLocation(prog, "u_h")
    const uTexel = gl.getUniformLocation(prog, "u_texel")
    const uRes = gl.getUniformLocation(prog, "u_res")
    const uTime = gl.getUniformLocation(prog, "u_time")
    const uLight = gl.getUniformLocation(prog, "u_light")
    const uAspect = gl.getUniformLocation(prog, "u_aspect")

    const tex = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.uniform1i(uH, 0)

    // ---------- canvas size (adaptive) ----------
    const topRes = Math.min(window.devicePixelRatio || 1, 1.5)
    let res = topRes
    let cssW = 1
    let cssH = 1
    let W = 1
    let Hpx = 1
    const applySize = () => {
      W = Math.max(1, Math.round(cssW * res))
      Hpx = Math.max(1, Math.round(cssH * res))
      canvas.width = W
      canvas.height = Hpx
      gl.viewport(0, 0, W, Hpx)
    }

    // ---------- wave grid ----------
    let cols = 2
    let rows = 2
    let cur = new Float32Array(4) // height now
    let old = new Float32Array(4) // height one step ago
    let damp = new Float32Array(4) // per-cell damping (stronger at the edges)

    const buildGrid = () => {
      const cell = cssW < 700 ? 4.5 : 5.5 // css px per cell
      cols = Math.max(32, Math.round(cssW / cell))
      rows = Math.max(32, Math.round(cssH / cell))
      cur = new Float32Array(cols * rows)
      old = new Float32Array(cols * rows)
      damp = new Float32Array(cols * rows)
      const edge = 10
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const dEdge = Math.min(x, y, cols - 1 - x, rows - 1 - y)
          // absorb waves near the border so they fade out instead of bouncing back
          damp[y * cols + x] = 0.991 - 0.06 * Math.max(0, 1 - dEdge / edge) ** 2
        }
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, cols, rows, 0, gl.RED, gl.FLOAT, cur)
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const changed = Math.abs(rect.width - cssW) > 1 || Math.abs(rect.height - cssH) > 1
      cssW = Math.max(1, rect.width)
      cssH = Math.max(1, rect.height)
      applySize()
      if (changed) buildGrid()
    }
    resize()

    /** Push the surface down with a smooth bump (radius in cells). */
    const disturb = (gx: number, gy: number, radius: number, amount: number) => {
      const r = Math.ceil(radius * 2)
      const x0 = Math.max(1, Math.floor(gx - r))
      const x1 = Math.min(cols - 2, Math.ceil(gx + r))
      const y0 = Math.max(1, Math.floor(gy - r))
      const y1 = Math.min(rows - 2, Math.ceil(gy + r))
      const inv = 1 / (radius * radius)
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const dx = x - gx
          const dy = y - gy
          cur[y * cols + x] -= amount * Math.exp(-(dx * dx + dy * dy) * inv)
        }
      }
    }

    const simulate = () => {
      const c = cols
      for (let y = 1; y < rows - 1; y++) {
        let i = y * c + 1
        for (let x = 1; x < c - 1; x++, i++) {
          const v = (cur[i - 1] + cur[i + 1] + cur[i - c] + cur[i + c]) * 0.5 - old[i]
          old[i] = v * damp[i]
        }
      }
      const tmp = cur
      cur = old
      old = tmp
    }

    // ---------- input ----------
    const pointer = { x: 0, y: 0, px: 0, py: 0, active: false, last: 0 }
    const light = { x: 0, y: 0 }
    let simT = 0
    let lastInteract = -10

    // grid coords: x left→right, y bottom→top (texture row 0 is the bottom)
    const toGrid = (cx: number, cy: number) => {
      const rect = canvas.getBoundingClientRect()
      return {
        x: ((cx - rect.left) / rect.width) * (cols - 1),
        y: (1 - (cy - rect.top) / rect.height) * (rows - 1),
        inside: cx >= rect.left && cx <= rect.right && cy >= rect.top && cy <= rect.bottom,
      }
    }
    const onMove = (e: PointerEvent) => {
      const g = toGrid(e.clientX, e.clientY)
      if (!g.inside) {
        pointer.active = false
        return
      }
      if (!pointer.active) {
        pointer.px = g.x
        pointer.py = g.y
      }
      pointer.x = g.x
      pointer.y = g.y
      pointer.active = true
      pointer.last = performance.now()
      lastInteract = simT
    }
    const onLeave = () => {
      pointer.active = false
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement | null
      if (t && t.closest("a,button,[data-no-splash]")) return
      const g = toGrid(e.clientX, e.clientY)
      if (!g.inside) return
      // a bead dropped into the pool
      disturb(g.x, g.y, 2.6, 3.2)
      lastInteract = simT
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("pointercancel", onLeave, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    window.addEventListener("blur", onLeave)
    const ro = new ResizeObserver(resize)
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

    // ---------- loop ----------
    let nextDrip = 1.2
    let raf = 0
    let prev = performance.now()
    const start = prev
    let acc = 0
    let frameAvg = 1 / 60
    let lastAdjust = prev

    const step = () => {
      simT += STEP
      if (pointer.active && performance.now() - pointer.last > 2500) pointer.active = false

      // cursor wake: a smooth trail of small pushes along the path moved this step
      if (pointer.active) {
        const dx = pointer.x - pointer.px
        const dy = pointer.y - pointer.py
        const dist = Math.hypot(dx, dy)
        if (dist > 0.05) {
          const n = Math.min(12, Math.ceil(dist / 0.8))
          const strength = Math.min(0.55, dist * 0.09) / n
          for (let k = 1; k <= n; k++) {
            disturb(pointer.px + (dx * k) / n, pointer.py + (dy * k) / n, 2.1, strength)
          }
        }
        pointer.px = pointer.x
        pointer.py = pointer.y
      }

      // left alone, the odd drip falls into the pool
      if (!reduced && simT - lastInteract > 3 && simT > nextDrip) {
        disturb(cols * (0.35 + Math.random() * 0.55), rows * (0.15 + Math.random() * 0.7), 2.2, 1.1 + Math.random() * 0.8)
        nextDrip = simT + 2.2 + Math.random() * 2.8
      }

      simulate()

      const lx = pointer.active ? (pointer.x / cols - 0.5) * 0.9 : Math.sin(simT * 0.07) * 0.25
      const ly = pointer.active ? (pointer.y / rows - 0.5) * 0.12 : 0
      light.x += (lx - light.x) * STEP * 1.5
      light.y += (ly - light.y) * STEP * 1.5
    }

    const tick = (now: number) => {
      raf = 0
      if (!visible || document.hidden) return
      const frame = Math.min(0.1, (now - prev) / 1000)
      prev = now
      acc += Math.min(frame, 0.05)
      let n = 0
      while (acc >= STEP && n < 4) {
        step()
        acc -= STEP
        n++
      }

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

      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, cols, rows, gl.RED, gl.FLOAT, cur)
      gl.uniform2f(uTexel, 1 / cols, 1 / rows)
      gl.uniform2f(uRes, W, Hpx)
      gl.uniform1f(uTime, ((now - start) / 1000) * (reduced ? 0.3 : 1))
      gl.uniform2f(uLight, light.x, light.y)
      gl.uniform1f(uAspect, cssW / cssH)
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
