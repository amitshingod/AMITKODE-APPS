"use client";

import React, { useEffect, useRef, useState } from "react";
import { createShaderProgram, makeSpring, stepSpring } from "./webgl";
import { cn } from "@/lib/utils";

interface OTPFusionProps {
  length?: 4 | 6;
  value: string;
  onChange: (val: string) => void;
  onComplete?: (val: string) => void;
  verified?: boolean;
  error?: boolean;
  disabled?: boolean;
  className?: string;
}

const FRAGMENT = `
precision highp float;
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_x[6];
uniform int u_count;
uniform float u_halfW;
uniform float u_halfH;
uniform float u_radius;
uniform float u_k;
uniform float u_glow[6];
uniform float u_capsuleBlend;
uniform float u_capHalfSpan;
uniform float u_capSquash;
uniform float u_verified;
uniform float u_sweep;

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

float mapScene(vec2 p) {
  float dTiles = 1e5;
  for (int i = 0; i < 6; i++) {
    if (i >= u_count) break;
    float d = sdRoundBox(p - vec2(u_x[i], 0.0), vec2(u_halfW, u_halfH), u_radius);
    dTiles = (i == 0) ? d : smin(dTiles, d, u_k);
  }
  float sq = clamp(u_capSquash, -1.0, 1.0) * 0.06;
  vec2 cp = vec2(p.x / (1.0 + sq), p.y / (1.0 - sq));
  float dCap = sdCapsule(cp, vec2(-u_capHalfSpan, 0.0), vec2(u_capHalfSpan, 0.0), 32.0) * (1.0 - abs(sq) * 0.25);
  return mix(dTiles, dCap, u_capsuleBlend);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_dpr;
  p.y = -p.y;
  float d = mapScene(p);
  vec3 emerald = vec3(0.180, 0.898, 0.616);

  float outerHalo = exp(-max(d, 0.0) * 0.052) * (0.14 + 0.16 * u_verified);
  vec3 ambientTint = mix(vec3(1.0), emerald, u_verified * 0.72);
  vec3 col = ambientTint * outerHalo;
  float alpha = clamp(outerHalo * 1.4, 0.0, 0.55);

  float activeGlow = 0.0;
  float activeRim = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= u_count) break;
    float di = sdRoundBox(p - vec2(u_x[i], 0.0), vec2(u_halfW, u_halfH), u_radius);
    activeGlow += u_glow[i] * exp(-max(di, 0.0) * 0.07) * 0.16;
    activeRim += u_glow[i] * smoothstep(2.0, -3.5, di);
  }
  col += vec3(0.95, 0.98, 1.0) * activeGlow * (1.0 - u_capsuleBlend * 0.85);

  float aa = max(1.0 / u_dpr, 0.72);
  float mask = smoothstep(aa, -aa, d);

  if (mask > 0.001) {
    float eps = 1.3;
    vec2 grad = normalize(vec2(
      mapScene(p + vec2(eps, 0.0)) - d,
      mapScene(p + vec2(0.0, eps)) - d
    ) + vec2(0.0001));
    float dome = smoothstep(-28.0, 0.0, d);
    vec3 normal = normalize(vec3(grad * dome * 0.9, 0.54));
    vec3 lightDir = normalize(vec3(-0.18, -0.78, 0.60));
    vec3 halfVec = normalize(lightDir + vec3(0.0, 0.0, 1.0));
    float spec = pow(max(dot(normal, halfVec), 0.0001), 24.0);
    float diff = max(dot(normal, lightDir), 0.0);

    float vGrad = smoothstep(-40.0, 40.0, -p.y);
    vec3 baseLow = mix(vec3(0.048, 0.052, 0.060), vec3(0.032, 0.095, 0.072), u_verified * 0.72);
    vec3 baseHigh = mix(vec3(0.118, 0.125, 0.140), vec3(0.072, 0.18, 0.135), u_verified * 0.72);
    vec3 glass = mix(baseLow, baseHigh, vGrad);
    glass += vec3(0.052) * diff + vec3(0.18) * spec;
    glass += vec3(0.045, 0.05, 0.058) * clamp(activeRim, 0.0, 1.0) * (1.0 - u_capsuleBlend);

    float edge = smoothstep(-2.4, -0.25, d) * smoothstep(0.65, -0.45, d);
    float topRim = pow(max(-grad.y * 0.68 + 0.32, 0.0001), 1.45);
    vec3 rimCol = mix(vec3(1.0 + grad.x * 0.07, 1.0, 1.0 - grad.x * 0.07), emerald, u_verified * 0.78);
    glass += rimCol * edge * (0.16 + 0.56 * topRim + 0.22 * clamp(activeRim, 0.0, 1.0));

    if (u_verified > 0.01 && u_sweep > 0.0 && u_sweep < 1.0) {
      float sweepX = mix(-220.0, 220.0, u_sweep);
      float diag = p.x + p.y * 0.55 - sweepX;
      float band = exp(-(diag * diag) / 1150.0);
      glass += mix(emerald, vec3(0.88, 1.0, 0.95), 0.35) * band * 0.36 * u_verified;
    }
    glass += vec3((hash12(gl_FragCoord.xy) - 0.5) * 0.011);
    col = mix(col, glass, mask);
    alpha = mix(alpha, 0.98, mask);
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(alpha, 0.0, 1.0));
}
`;

export function OTPFusion({
  length = 6,
  value,
  onChange,
  onComplete,
  verified = false,
  error = false,
  disabled = false,
  className,
}: OTPFusionProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [glOk, setGlOk] = useState(true);
  const [focused, setFocused] = useState(false);

  const pitch = length === 6 ? 56 : 74;
  const halfW = length === 6 ? 23 : 30;
  const halfH = length === 6 ? 32 : 36;
  const stageW = length === 6 ? 400 : 380;
  const stageH = 140;

  const basePositions = Array.from({ length }, (_, i) => (i - (length - 1) / 2) * pitch);
  const mergedPositions = Array.from({ length }, (_, i) => (i - (length - 1) / 2) * (pitch * 0.68));

  const stateRef = useRef({
    verified,
    value,
    focused,
    x: Array.from({ length: 6 }, (_, i) => makeSpring(basePositions[i] ?? 0, 210, 19)),
    glow: Array.from({ length: 6 }, (_, i) => makeSpring(i === 0 ? 0.6 : 0, 170, 19)),
    k: makeSpring(0, 165, 18),
    capBlend: makeSpring(0, 175, 20),
    capSquash: makeSpring(0, 290, 14),
    ver: makeSpring(0, 200, 21),
    sweep: 0,
  });

  useEffect(() => {
    const st = stateRef.current;
    st.verified = verified;
    st.value = value;
    st.focused = focused;

    for (let i = 0; i < 6; i++) {
      const idx = Math.min(i, length - 1);
      st.x[i].target = verified ? mergedPositions[idx] : basePositions[idx];
      st.glow[i].target =
        !verified && focused && i === Math.min(value.length, length - 1) ? 1 : 0;
    }
    if (verified) {
      st.k.target = 34;
      st.capBlend.target = 1;
      st.ver.target = 1;
      st.capSquash.velocity += 5.5;
      st.sweep = 0.01;
    } else {
      st.k.target = 0;
      st.capBlend.target = 0;
      st.ver.target = 0;
      st.sweep = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [verified, value, focused, length]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = createShaderProgram(canvas, FRAGMENT, { alpha: true });
    if (!ctx) {
      setGlOk(false);
      return;
    }
    const { gl, program, dispose } = ctx;
    const u = {
      res: gl.getUniformLocation(program, "u_res"),
      dpr: gl.getUniformLocation(program, "u_dpr"),
      x: gl.getUniformLocation(program, "u_x"),
      count: gl.getUniformLocation(program, "u_count"),
      halfW: gl.getUniformLocation(program, "u_halfW"),
      halfH: gl.getUniformLocation(program, "u_halfH"),
      radius: gl.getUniformLocation(program, "u_radius"),
      k: gl.getUniformLocation(program, "u_k"),
      glow: gl.getUniformLocation(program, "u_glow"),
      capsuleBlend: gl.getUniformLocation(program, "u_capsuleBlend"),
      capHalfSpan: gl.getUniformLocation(program, "u_capHalfSpan"),
      capSquash: gl.getUniformLocation(program, "u_capSquash"),
      verified: gl.getUniformLocation(program, "u_verified"),
      sweep: gl.getUniformLocation(program, "u_sweep"),
    };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(stageW * dpr);
    canvas.height = Math.round(stageH * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    let raf = 0;
    let last = performance.now();
    const xArr = new Float32Array(6);
    const gArr = new Float32Array(6);

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      const st = stateRef.current;
      for (let i = 0; i < 6; i++) {
        xArr[i] = stepSpring(st.x[i], dt);
        gArr[i] = stepSpring(st.glow[i], dt);
      }
      const k = stepSpring(st.k, dt);
      const cap = stepSpring(st.capBlend, dt);
      const sq = stepSpring(st.capSquash, dt);
      const ver = stepSpring(st.ver, dt);
      if (st.verified && st.sweep > 0 && st.sweep < 1) {
        st.sweep = Math.min(1, st.sweep + dt * 1.15);
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform1fv(u.x, xArr);
      gl.uniform1i(u.count, length);
      gl.uniform1f(u.halfW, halfW);
      gl.uniform1f(u.halfH, halfH);
      gl.uniform1f(u.radius, 15);
      gl.uniform1f(u.k, k);
      gl.uniform1fv(u.glow, gArr);
      gl.uniform1f(u.capsuleBlend, cap);
      gl.uniform1f(u.capHalfSpan, 92);
      gl.uniform1f(u.capSquash, sq);
      gl.uniform1f(u.verified, ver);
      gl.uniform1f(u.sweep, st.sweep);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = e.target.value.replace(/\D/g, "").slice(0, length);
    onChange(clean);
    if (clean.length === length) {
      onComplete?.(clean);
    }
  };

  return (
    <div
      className={cn(
        "relative mx-auto flex items-center justify-center cursor-text select-none overflow-hidden max-w-full",
        error && "animate-[shake_0.35s_ease-in-out]",
        className
      )}
      style={{ width: stageW, height: stageH }}
      onClick={() => inputRef.current?.focus()}
    >
      {glOk && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        />
      )}

      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        maxLength={length}
        value={value}
        disabled={disabled || verified}
        onChange={handleChange}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        aria-label={`Enter ${length}-digit verification code`}
        className="absolute inset-0 z-20 h-full w-full opacity-0 cursor-text"
      />

      {/* Odometer digits overlay */}
      <div
        className={cn(
          "pointer-events-none relative z-10 flex h-full w-full items-center justify-center transition-all duration-300",
          verified ? "scale-90 opacity-0" : "scale-100 opacity-100"
        )}
      >
        {basePositions.map((bx, i) => {
          const ch = value[i] ?? "";
          const drumIdx = ch ? Number(ch) + 1 : 0;
          const active = focused && i === Math.min(value.length, length - 1);
          return (
            <div
              key={i}
              className={cn(
                "absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center overflow-hidden rounded-[15px]",
                !glOk && "border bg-white/[0.06]",
                !glOk && (active ? "border-mint/70 shadow-mint" : "border-white/15")
              )}
              style={{
                width: halfW * 2,
                height: halfH * 2,
                marginLeft: bx,
              }}
            >
              <div
                className="relative h-[48px] w-full overflow-hidden"
                style={{
                  WebkitMaskImage:
                    "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)",
                  maskImage:
                    "linear-gradient(to bottom, transparent 0%, #000 22%, #000 78%, transparent 100%)",
                }}
              >
                <div
                  className="absolute left-0 right-0 top-0 flex flex-col items-center font-semibold tabular-nums text-white transition-transform duration-300"
                  style={{
                    fontSize: length === 6 ? 24 : 28,
                    transform: `translateY(${-drumIdx * 48}px)`,
                    transitionTimingFunction: "cubic-bezier(0.22, 1.35, 0.36, 1)",
                  }}
                >
                  <div className="flex h-[48px] w-full items-center justify-center">
                    {active ? (
                      <span className="h-5 w-[2px] animate-pulse rounded-full bg-mint" />
                    ) : null}
                  </div>
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <div key={n} className="flex h-[48px] w-full items-center justify-center">
                      {n}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Verified capsule overlay */}
      <div
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 transition-all duration-500",
          verified ? "scale-100 opacity-100" : "scale-75 opacity-0"
        )}
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6">
          <circle
            cx="12"
            cy="12"
            r="10.5"
            pathLength="1"
            fill="none"
            stroke="#2EE59D"
            strokeWidth="2.2"
            style={{
              strokeDasharray: 1,
              strokeDashoffset: verified ? 0 : 1,
              transition: "stroke-dashoffset 0.55s cubic-bezier(0.22,1,0.36,1)",
              filter: "drop-shadow(0 0 8px rgba(46,229,157,0.5))",
            }}
          />
          <path
            d="M7.5 12.4l3.1 3.1 6-6.2"
            pathLength="1"
            fill="none"
            stroke="#2EE59D"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              strokeDasharray: 1,
              strokeDashoffset: verified ? 0 : 1,
              transition: "stroke-dashoffset 0.45s cubic-bezier(0.22,1,0.36,1) 0.2s",
              filter: "drop-shadow(0 0 8px rgba(46,229,157,0.6))",
            }}
          />
        </svg>
        <span className="text-lg font-semibold tracking-tight text-mint [text-shadow:0_0_18px_rgba(46,229,157,0.45)]">
          Verified
        </span>
      </div>
    </div>
  );
}
