"use client";

import React, { useEffect, useRef, useState } from "react";
import { createShaderProgram, easeInOutSine, makeSpring, stepSpring } from "./webgl";
import { cn } from "@/lib/utils";

interface FaceIDUnlockProps {
  onUnlocked?: () => void;
  label?: string;
  autoPlay?: boolean;
  className?: string;
}

const FRAGMENT = `
precision highp float;
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_halfW;
uniform float u_halfH;
uniform float u_radius;
uniform float u_lobeX;
uniform float u_lobeR;
uniform float u_k;
uniform float u_capBlend;
uniform float u_squash;
uniform float u_scanY;
uniform float u_scanAlpha;
uniform float u_verified;
uniform float u_sweep;

float sdRoundBox(vec2 p, vec2 b, float r) {
  float rr = min(r, min(b.x, b.y));
  vec2 q = abs(p) - b + rr;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - rr;
}

float sdCapsule(vec2 p, vec2 a, vec2 b, float r) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float baba = dot(ba, ba);
  float h = (baba > 0.0001) ? clamp(dot(pa, ba) / baba, 0.0, 1.0) : 0.0;
  return length(pa - ba * h) - r;
}

float smin(float a, float b, float k) {
  if (k <= 0.001) return min(a, b);
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}

float mapScene(vec2 p) {
  float sq = clamp(u_squash, -1.0, 1.0) * 0.065;
  vec2 sp = vec2(p.x / (1.0 + sq), p.y / (1.0 - sq));
  float dBox = sdRoundBox(sp, vec2(u_halfW, u_halfH), u_radius);
  float dLobeL = sdCapsule(sp, vec2(-u_lobeX * 0.42, 0.0), vec2(-u_lobeX, 0.0), u_lobeR);
  float dLobeR = sdCapsule(sp, vec2(u_lobeX * 0.42, 0.0), vec2(u_lobeX, 0.0), u_lobeR);
  float dMelt = smin(dBox, smin(dLobeL, dLobeR, max(u_k * 0.75, 0.0)), u_k);
  float dCap = sdCapsule(sp, vec2(-86.0, 0.0), vec2(86.0, 0.0), 34.0);
  return mix(dMelt, dCap, clamp(u_capBlend, 0.0, 1.0)) * (1.0 - abs(sq) * 0.25);
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * u_res) / u_dpr;
  p.y = -p.y;
  float d = mapScene(p);
  vec3 emerald = vec3(0.180, 0.898, 0.616);

  float outerHalo = exp(-max(d, 0.0) * 0.048) * 0.14;
  vec3 col = mix(vec3(1.0), emerald, u_verified * 0.7) * outerHalo;
  float scanDy = p.y - u_scanY;
  col += emerald * exp(-max(d, 0.0) * 0.062) * exp(-(scanDy * scanDy) / 360.0) * 0.28 * u_scanAlpha;
  float alpha = clamp(outerHalo * 1.4 + u_scanAlpha * 0.16, 0.0, 0.6);

  float aa = max(1.0 / u_dpr, 0.72);
  float mask = smoothstep(aa, -aa, d);
  if (mask > 0.001) {
    float eps = 1.3;
    vec2 grad = normalize(vec2(
      mapScene(p + vec2(eps, 0.0)) - d,
      mapScene(p + vec2(0.0, eps)) - d
    ) + vec2(0.0001));
    float vGrad = smoothstep(-58.0, 58.0, -p.y);
    vec3 glass = mix(
      mix(vec3(0.048, 0.052, 0.060), vec3(0.030, 0.088, 0.068), u_verified * 0.72),
      mix(vec3(0.118, 0.126, 0.142), vec3(0.068, 0.175, 0.13), u_verified * 0.72),
      vGrad
    );
    if (u_scanAlpha > 0.001) {
      float core = exp(-(scanDy * scanDy) / 3.4) * 0.9;
      float bloom = exp(-abs(scanDy) * 0.125) * 0.28;
      float trail = smoothstep(2.0, -3.5, scanDy) * exp(min(scanDy, 0.0) * 0.055) * 0.26;
      float taper = smoothstep(60.0, 26.0, abs(p.x));
      glass += mix(emerald, vec3(0.86, 1.0, 0.94), core * 0.5) * (core * taper + bloom + trail) * u_scanAlpha;
    }
    float edge = smoothstep(-2.4, -0.25, d) * smoothstep(0.65, -0.45, d);
    float topRim = pow(max(-grad.y * 0.68 + 0.32, 0.0001), 1.45);
    float rimFlash = exp(-(scanDy * scanDy) / 145.0) * u_scanAlpha;
    vec3 rimCol = mix(vec3(1.0), emerald, clamp(u_verified * 0.78 + rimFlash * 0.85, 0.0, 0.95));
    glass += rimCol * edge * (0.18 + 0.56 * topRim + 0.45 * rimFlash);

    if (u_verified > 0.01 && u_sweep > 0.0 && u_sweep < 1.0) {
      float sweepX = mix(-190.0, 190.0, u_sweep);
      float diag = p.x + p.y * 0.55 - sweepX;
      glass += mix(emerald, vec3(0.88, 1.0, 0.95), 0.35) * exp(-(diag * diag) / 1080.0) * 0.34 * u_verified;
    }
    col = mix(col, glass, mask);
    alpha = mix(alpha, 0.98, mask);
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), clamp(alpha, 0.0, 1.0));
}
`;

export function FaceIDUnlock({
  onUnlocked,
  label = "Unlocked",
  autoPlay = true,
  className,
}: FaceIDUnlockProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"scanning" | "unlocked">("scanning");
  const [glOk, setGlOk] = useState(true);
  const onUnlockedRef = useRef(onUnlocked);
  onUnlockedRef.current = onUnlocked;

  useEffect(() => {
    if (!autoPlay) return;
    const canvas = canvasRef.current;
    const ctx = canvas ? createShaderProgram(canvas, FRAGMENT, { alpha: true }) : null;
    if (!ctx || !canvas) {
      setGlOk(false);
      const t = setTimeout(() => {
        setPhase("unlocked");
        setTimeout(() => onUnlockedRef.current?.(), 850);
      }, 1500);
      return () => clearTimeout(t);
    }

    const { gl, program, dispose } = ctx;
    const u = {
      res: gl.getUniformLocation(program, "u_res"),
      dpr: gl.getUniformLocation(program, "u_dpr"),
      halfW: gl.getUniformLocation(program, "u_halfW"),
      halfH: gl.getUniformLocation(program, "u_halfH"),
      radius: gl.getUniformLocation(program, "u_radius"),
      lobeX: gl.getUniformLocation(program, "u_lobeX"),
      lobeR: gl.getUniformLocation(program, "u_lobeR"),
      k: gl.getUniformLocation(program, "u_k"),
      capBlend: gl.getUniformLocation(program, "u_capBlend"),
      squash: gl.getUniformLocation(program, "u_squash"),
      scanY: gl.getUniformLocation(program, "u_scanY"),
      scanAlpha: gl.getUniformLocation(program, "u_scanAlpha"),
      verified: gl.getUniformLocation(program, "u_verified"),
      sweep: gl.getUniformLocation(program, "u_sweep"),
    };

    const W = 340;
    const H = 190;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    const halfW = makeSpring(56, 200, 19);
    const halfH = makeSpring(56, 200, 19);
    const rad = makeSpring(28, 190, 19);
    const lobeX = makeSpring(0, 190, 19);
    const lobeR = makeSpring(12, 190, 19);
    const k = makeSpring(0, 165, 18);
    const cap = makeSpring(0, 175, 20);
    const sq = makeSpring(0, 290, 14);
    const ver = makeSpring(0, 180, 20);

    let elapsed = 0;
    let morphed = false;
    let fired = false;
    let sweep = 0;
    let raf = 0;
    let last = performance.now();

    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.032);
      last = now;
      elapsed += dt;

      let scanY = -50;
      let scanAlpha = 0;
      if (elapsed < 1.5) {
        const pass = (elapsed % 0.75) / 0.75;
        scanY = -48 + easeInOutSine(pass) * 96;
        scanAlpha = Math.sin(pass * Math.PI);
      } else if (!morphed) {
        morphed = true;
        halfW.target = 64;
        halfH.target = 34;
        rad.target = 32;
        lobeX.target = 86;
        lobeR.target = 34;
        k.target = 34;
        cap.target = 1;
        ver.target = 1;
        sq.velocity += 5.8;
        sweep = 0.01;
        setPhase("unlocked");
      }

      if (morphed && sweep > 0 && sweep < 1) {
        sweep = Math.min(1, sweep + dt * 1.2);
      }
      if (morphed && elapsed > 2.65 && !fired) {
        fired = true;
        onUnlockedRef.current?.();
      }

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform1f(u.halfW, stepSpring(halfW, dt));
      gl.uniform1f(u.halfH, stepSpring(halfH, dt));
      gl.uniform1f(u.radius, stepSpring(rad, dt));
      gl.uniform1f(u.lobeX, stepSpring(lobeX, dt));
      gl.uniform1f(u.lobeR, stepSpring(lobeR, dt));
      gl.uniform1f(u.k, stepSpring(k, dt));
      gl.uniform1f(u.capBlend, stepSpring(cap, dt));
      gl.uniform1f(u.squash, stepSpring(sq, dt));
      gl.uniform1f(u.scanY, scanY);
      gl.uniform1f(u.scanAlpha, scanAlpha);
      gl.uniform1f(u.verified, stepSpring(ver, dt));
      gl.uniform1f(u.sweep, sweep);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      dispose();
    };
  }, [autoPlay]);

  return (
    <div
      className={cn(
        "relative mx-auto flex h-[190px] w-[340px] max-w-full items-center justify-center",
        className
      )}
    >
      {glOk && (
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        />
      )}
      {!glOk && (
        <div
          className={cn(
            "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border transition-all duration-500",
            phase === "unlocked"
              ? "h-[68px] w-[240px] rounded-full border-mint/60 bg-mint/10"
              : "h-[112px] w-[112px] rounded-[28px] border-white/20 bg-white/[0.06]"
          )}
        />
      )}

      {/* Corner brackets + minimal geometric face */}
      <div
        className={cn(
          "pointer-events-none relative z-10 h-[112px] w-[112px] transition-all duration-300",
          phase === "unlocked" ? "scale-75 opacity-0" : "scale-100 opacity-100"
        )}
      >
        <svg viewBox="0 0 112 112" className="h-full w-full">
          <g
            fill="none"
            stroke="rgba(46,229,157,0.85)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 31V25a6 6 0 0 1 6-6h6" />
            <path d="M81 19h6a6 6 0 0 1 6 6v6" />
            <path d="M93 81v6a6 6 0 0 1-6 6h-6" />
            <path d="M31 93h-6a6 6 0 0 1-6-6v-6" />
          </g>
          <circle cx="42.5" cy="48.5" r="2.7" fill="rgba(255,255,255,0.92)" />
          <circle cx="69.5" cy="48.5" r="2.7" fill="rgba(255,255,255,0.92)" />
          <path
            d="M56 50.2v7.6"
            fill="none"
            stroke="rgba(255,255,255,0.92)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M46.2 64.5c2.6 3.7 6.2 5.2 9.8 5.2s7.2-1.5 9.8-5.2"
            fill="none"
            stroke="rgba(255,255,255,0.92)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Unlocked emerald check + text */}
      <div
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 z-10 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 transition-all duration-500",
          phase === "unlocked" ? "scale-100 opacity-100" : "scale-75 opacity-0"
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
              strokeDashoffset: phase === "unlocked" ? 0 : 1,
              transition: "stroke-dashoffset 0.5s cubic-bezier(0.22,1,0.36,1)",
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
              strokeDashoffset: phase === "unlocked" ? 0 : 1,
              transition: "stroke-dashoffset 0.45s cubic-bezier(0.22,1,0.36,1) 0.15s",
            }}
          />
        </svg>
        <span className="text-lg font-semibold tracking-tight text-mint [text-shadow:0_0_18px_rgba(46,229,157,0.45)]">
          {label}
        </span>
      </div>
    </div>
  );
}
