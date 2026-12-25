"use client";

import React, { useEffect, useRef, useState } from "react";
import { createShaderProgram, makeSpring, stepSpring } from "./webgl";
import { cn } from "@/lib/utils";

export interface LiquidTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  color?: [number, number, number]; // RGB 0..255
}

interface LiquidTabsProps {
  items: LiquidTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
  compact?: boolean;
  /** Set true to enable the full WebGL volumetric SDF shader (best for primary dock). */
  webgl?: boolean;
}

const DEFAULT_COLORS: [number, number, number][] = [
  [56, 189, 248], // Sky Blue
  [46, 229, 157], // Emerald Mint
  [255, 92, 138], // Coral Pink
  [251, 191, 36], // Warm Amber
  [168, 110, 255], // Soft Violet
];

const FRAGMENT = `
precision highp float;
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_headX;
uniform float u_tailX;
uniform float u_pillW;
uniform float u_pillH;
uniform float u_blobW;
uniform float u_k;
uniform float u_squash;
uniform vec2 u_mouse;
uniform float u_hover;
uniform vec3 u_tint;
uniform float u_tintStrength;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

float sdCapsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.0001), 0.0, 1.0);
  return length(pa - ba * h) - r;
}

float smin(float a, float b, float k) {
  if (k <= 0.001) return min(a, b);
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float mapBlob(vec2 p) {
  float sep = abs(u_headX - u_tailX);
  float stretch = clamp(sep / 115.0, 0.0, 1.0);
  float baseH = u_pillH * 0.5 - 6.0;
  float baseW = u_blobW;
  float headH = clamp(baseH - stretch * 3.8 - u_squash * 3.2, 16.0, baseH + 3.0);
  float headW = clamp(baseW - stretch * 4.5 + u_squash * 5.0, 24.0, baseW + 8.0);
  float headR = min(26.0, min(headH, headW));
  float tailH = clamp(headH * (1.0 - stretch * 0.18), 14.0, baseH + 2.0);
  float tailW = clamp(headW * (1.0 - stretch * 0.26), 18.0, baseW + 6.0);
  float tailR = min(headR, min(tailH, tailW));
  float dHead = sdRoundBox(p - vec2(u_headX, 0.0), vec2(headW, headH), headR);
  float dTail = sdRoundBox(p - vec2(u_tailX, 0.0), vec2(tailW, tailH), tailR);
  float d = smin(dHead, dTail, u_k);
  float bridgeFade = smoothstep(18.0, 62.0, sep) * (1.0 - smoothstep(155.0, 260.0, sep));
  if (bridgeFade > 0.001) {
    float midX = 0.5 * (u_headX + u_tailX);
    float bW = sep * 0.30 * bridgeFade;
    float bH = max(5.5, (11.5 - stretch * 4.0) * bridgeFade);
    float dBridge = sdRoundBox(p - vec2(midX, 0.0), vec2(bW, bH), bH);
    d = smin(d, dBridge, 16.0 + u_k * 0.45);
  }
  return d;
}

float mapPill(vec2 p) {
  float r = u_pillH * 0.5;
  float span = max(0.0, u_pillW * 0.5 - r);
  return sdCapsule(p, vec2(-span, 0.0), vec2(span, 0.0), r);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_dpr;
  p.y = -p.y;
  float dPill = mapPill(p);
  float dBlob = mapBlob(p);

  float aa = max(1.0 / u_dpr, 0.72);
  float blobCenterX = 0.65 * u_headX + 0.35 * u_tailX;
  float blobProx = exp(-length(p - vec2(blobCenterX, 0.0)) * 0.013);
  float outerGlow = exp(-max(dPill, 0.0) * 0.075) * (0.20 + 0.22 * blobProx);
  vec3 glowTint = mix(vec3(0.95, 0.98, 1.0), u_tint, u_tintStrength * 0.55 * blobProx);

  float pillMask = smoothstep(aa, -aa, dPill);
  vec3 col = glowTint * outerGlow;
  float alpha = clamp(outerGlow * 1.15, 0.0, 0.55);

  if (pillMask > 0.001) {
    float eps = 1.25;
    vec2 gradP = normalize(vec2(
      mapPill(p + vec2(eps, 0.0)) - dPill,
      mapPill(p + vec2(0.0, eps)) - dPill
    ) + vec2(0.0001));

    float vGrad = smoothstep(-u_pillH * 0.52, u_pillH * 0.52, -p.y);
    vec3 glass = mix(vec3(0.032, 0.035, 0.042), vec3(0.09, 0.098, 0.112), vGrad);
    float innerShadow = smoothstep(-14.0, 0.0, dPill);
    glass *= (1.0 - innerShadow * 0.42);

    float caustic = exp(-max(dBlob, 0.0) * 0.055) * 0.11;
    glass += mix(vec3(0.92, 0.96, 1.0), u_tint, u_tintStrength * 0.62) * caustic;

    float hoverSheen = exp(-length(p - u_mouse) * 0.016) * u_hover;
    glass += vec3(0.06, 0.068, 0.08) * hoverSheen;

    float pEdge = smoothstep(-2.1, -0.25, dPill) * smoothstep(0.6, -0.45, dPill);
    float pTopRim = pow(max(-gradP.y * 0.62 + 0.38, 0.0001), 1.65);
    float pBotRim = pow(max(gradP.y * 0.65 + 0.15, 0.0001), 2.8) * 0.18;
    glass += vec3(0.96, 0.97, 1.0) * pEdge * (0.14 + 0.42 * pTopRim + pBotRim);

    float blobMask = smoothstep(aa, -aa, dBlob);
    if (blobMask > 0.001) {
      float bShadow = smoothstep(6.0, -2.0, dBlob) * (1.0 - blobMask);
      glass *= (1.0 - bShadow * 0.24);
      vec2 gradB = normalize(vec2(
        mapBlob(p + vec2(eps, 0.0)) - dBlob,
        mapBlob(p + vec2(0.0, eps)) - dBlob
      ) + vec2(0.0001));
      float domeFactor = smoothstep(-26.0, 0.0, dBlob);
      vec3 normal = normalize(vec3(gradB * domeFactor * 0.85, 0.58));
      vec3 lightDir = normalize(vec3(-0.22, -0.78, 0.62));
      vec3 viewDir = vec3(0.0, 0.0, 1.0);
      vec3 halfVec = normalize(lightDir + viewDir);
      float diff = max(dot(normal, lightDir), 0.0);
      float spec = pow(max(dot(normal, halfVec), 0.0001), 26.0);
      float fresnel = pow(max(1.0 - max(dot(normal, viewDir), 0.0), 0.0001), 3.0);

      float bVert = smoothstep(-30.0, 30.0, -p.y);
      vec3 blobCol = mix(vec3(0.115, 0.122, 0.138), vec3(0.22, 0.235, 0.258), bVert);
      float coreDepth = smoothstep(0.0, -18.0, dBlob);
      blobCol *= (0.86 + 0.16 * coreDepth);
      blobCol += vec3(0.068) * diff + vec3(0.22) * spec;
      blobCol += u_tint * (0.06 + 0.08 * (1.0 - coreDepth)) * u_tintStrength;

      float bEdge = smoothstep(-2.3, -0.25, dBlob) * smoothstep(0.6, -0.45, dBlob);
      float bTopRim = pow(max(-gradB.y * 0.68 + 0.32, 0.0001), 1.45);
      vec3 chromaTint = vec3(1.0 + gradB.x * 0.08, 1.0, 1.0 - gradB.x * 0.08);
      vec3 rimTint = mix(chromaTint, u_tint, u_tintStrength * 0.36);
      blobCol += rimTint * bEdge * (0.16 + 0.56 * bTopRim);
      blobCol += vec3(0.92, 0.96, 1.0) * fresnel * 0.11;

      glass = mix(glass, blobCol, blobMask);
    }

    glass += vec3((hash12(gl_FragCoord.xy) - 0.5) * 0.011);
    col = mix(col, glass, pillMask);
    alpha = mix(alpha, 0.96, pillMask);
  }

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(alpha, 0.0, 1.0));
}
`;

export function LiquidTabs({
  items,
  activeId,
  onChange,
  className,
  compact = false,
  webgl = true,
}: LiquidTabsProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [glOk, setGlOk] = useState(webgl);
  const activeIndex = Math.max(
    0,
    items.findIndex((i) => i.id === activeId)
  );
  const count = items.length;

  const stateRef = useRef({
    head: makeSpring(0, 265, 20),
    tail: makeSpring(0, 132, 15),
    k: makeSpring(20, 170, 17),
    squash: makeSpring(0, 290, 14),
    hover: makeSpring(0, 180, 22),
    pointerX: 0,
    pointerY: 0,
    activeIndex,
    dragging: false,
    pillW: 380,
    pillH: compact ? 52 : 64,
    lastClientX: 0,
    lastMoveTime: 0,
    dragVel: 0,
    startClientX: 0,
  });

  const getTabCenter = (idx: number, pillW: number) => {
    const innerW = pillW - 12;
    const slotW = innerW / Math.max(1, count);
    return -innerW / 2 + slotW * (idx + 0.5);
  };

  useEffect(() => {
    const st = stateRef.current;
    st.activeIndex = activeIndex;
    const targetX = getTabCenter(activeIndex, st.pillW);
    const dist = Math.abs(targetX - st.head.value);
    const dir = targetX >= st.head.value ? 1 : -1;
    st.head.target = targetX;
    st.tail.target = targetX;
    if (dist > 4) {
      const boost = Math.min(dist / 92, 2.2);
      st.head.velocity += dir * 95 * boost;
      st.squash.velocity += 5.0 * Math.min(boost, 1.5);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, count]);

  useEffect(() => {
    if (!webgl || !canvasRef.current || !navRef.current) {
      setGlOk(false);
      return;
    }
    const canvas = canvasRef.current;
    const nav = navRef.current;
    const ctx = createShaderProgram(canvas, FRAGMENT, { alpha: true });
    if (!ctx) {
      setGlOk(false);
      return;
    }
    setGlOk(true);
    const { gl, program, dispose } = ctx;

    const u = {
      res: gl.getUniformLocation(program, "u_res"),
      dpr: gl.getUniformLocation(program, "u_dpr"),
      headX: gl.getUniformLocation(program, "u_headX"),
      tailX: gl.getUniformLocation(program, "u_tailX"),
      pillW: gl.getUniformLocation(program, "u_pillW"),
      pillH: gl.getUniformLocation(program, "u_pillH"),
      blobW: gl.getUniformLocation(program, "u_blobW"),
      k: gl.getUniformLocation(program, "u_k"),
      squash: gl.getUniformLocation(program, "u_squash"),
      mouse: gl.getUniformLocation(program, "u_mouse"),
      hover: gl.getUniformLocation(program, "u_hover"),
      tint: gl.getUniformLocation(program, "u_tint"),
      tintStrength: gl.getUniformLocation(program, "u_tintStrength"),
    };

    const padX = 28;
    const padY = 24;
    let dpr = 1;
    const resize = () => {
      const rect = nav.getBoundingClientRect();
      const pw = Math.max(200, rect.width);
      const ph = Math.max(44, rect.height);
      stateRef.current.pillW = pw;
      stateRef.current.pillH = ph;
      const cw = pw + padX * 2;
      const ch = ph + padY * 2;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const tx = getTabCenter(stateRef.current.activeIndex, pw);
      if (Math.abs(stateRef.current.head.target) < 0.01 && stateRef.current.activeIndex !== 0) {
        stateRef.current.head.value = tx;
        stateRef.current.tail.value = tx;
      }
      stateRef.current.head.target = tx;
      stateRef.current.tail.target = tx;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(nav);

    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      const st = stateRef.current;

      const hx = stepSpring(st.head, dt);
      const tx = stepSpring(st.tail, dt);
      const sep = Math.abs(hx - tx);
      st.k.target = 18 + Math.min(sep * 0.14, 22);
      const k = stepSpring(st.k, dt);
      const squash = stepSpring(st.squash, dt);
      const hover = stepSpring(st.hover, dt);

      const tabCol =
        items[st.activeIndex]?.color ?? DEFAULT_COLORS[st.activeIndex % DEFAULT_COLORS.length];

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform1f(u.headX, hx);
      gl.uniform1f(u.tailX, tx);
      gl.uniform1f(u.pillW, st.pillW);
      gl.uniform1f(u.pillH, st.pillH);
      gl.uniform1f(u.blobW, Math.max(26, (st.pillW - 12) / Math.max(1, count) / 2 - 2));
      gl.uniform1f(u.k, k);
      gl.uniform1f(u.squash, squash);
      gl.uniform2f(u.mouse, st.pointerX, st.pointerY);
      gl.uniform1f(u.hover, hover);
      gl.uniform3f(u.tint, tabCol[0] / 255, tabCol[1] / 255, tabCol[2] / 255);
      gl.uniform1f(u.tintStrength, 0.85);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webgl, count]);

  const activeColor = items[activeIndex]?.color ?? DEFAULT_COLORS[activeIndex % DEFAULT_COLORS.length];
  const activeHex = `rgb(${activeColor[0]}, ${activeColor[1]}, ${activeColor[2]})`;

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = navRef.current?.getBoundingClientRect();
    if (!rect) return;
    stateRef.current.pointerX = e.clientX - rect.left - rect.width / 2;
    stateRef.current.pointerY = e.clientY - rect.top - rect.height / 2;
    stateRef.current.hover.target = 1;
  };

  return (
    <div className={cn("relative inline-flex items-center justify-center", className)}>
      {webgl && glOk && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          aria-hidden="true"
        />
      )}
      <nav
        ref={navRef}
        role="tablist"
        onPointerMove={handlePointerMove}
        onPointerLeave={() => {
          stateRef.current.hover.target = 0;
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
            e.preventDefault();
            const next = (activeIndex + 1) % count;
            onChange(items[next].id);
          } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            const prev = (activeIndex - 1 + count) % count;
            onChange(items[prev].id);
          }
        }}
        className={cn(
          "relative z-10 grid items-center rounded-full p-1.5",
          compact ? "h-[52px]" : "h-[64px]",
          !glOk &&
            "border border-white/15 bg-[#0b0c10]/85 shadow-glass backdrop-blur-2xl"
        )}
        style={{
          gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`,
          width: "100%",
        }}
      >
        {!glOk && (
          <div
            className="pointer-events-none absolute bottom-1.5 top-1.5 rounded-full border border-white/15 bg-white/10 transition-all duration-300"
            style={{
              width: `calc((100% - 12px) / ${count})`,
              left: `calc(6px + ${activeIndex} * (100% - 12px) / ${count})`,
              transitionTimingFunction: "cubic-bezier(0.22, 1.32, 0.36, 1)",
              boxShadow: `0 0 18px rgba(${activeColor[0]},${activeColor[1]},${activeColor[2]},0.25)`,
            }}
          />
        )}
        {items.map((item, idx) => {
          const isActive = idx === activeIndex;
          const col = item.color ?? DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
          const colStr = `rgb(${col[0]}, ${col[1]}, ${col[2]})`;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onChange(item.id)}
              className="relative z-10 flex h-full flex-col items-center justify-center gap-0.5 rounded-full px-2 text-[10.5px] font-medium outline-none transition-transform duration-200 active:scale-95 focus-visible:ring-1 focus-visible:ring-white/40"
              style={{
                color: isActive ? colStr : "rgba(255,255,255,0.48)",
                filter: isActive ? `drop-shadow(0 0 8px rgba(${col[0]},${col[1]},${col[2]},0.45))` : "none",
              }}
            >
              <span
                className={cn(
                  "flex items-center justify-center transition-transform duration-300",
                  isActive ? "scale-110" : "scale-100"
                )}
                style={{ transitionTimingFunction: "cubic-bezier(0.22, 1.4, 0.36, 1)" }}
              >
                {item.icon}
              </span>
              <span
                className="truncate leading-tight tracking-[0.01em]"
                style={{ color: isActive ? activeHex : "rgba(255,255,255,0.48)" }}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
