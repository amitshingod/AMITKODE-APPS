export interface SpringState {
  value: number;
  target: number;
  velocity: number;
  stiffness: number;
  damping: number;
}

export function makeSpring(value: number, stiffness: number, damping: number): SpringState {
  return { value, target: value, velocity: 0, stiffness, damping };
}

export function stepSpring(s: SpringState, dt: number): number {
  const force = (s.target - s.value) * s.stiffness;
  const drag = s.velocity * s.damping;
  s.velocity += (force - drag) * dt;
  s.value += s.velocity * dt;
  return s.value;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function easeInOutSine(t: number): number {
  const c = clamp(t, 0, 1);
  return -(Math.cos(Math.PI * c) - 1) * 0.5;
}

export function lerpColor(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  const k = clamp(t, 0, 1);
  return [
    Math.round(c1[0] + (c2[0] - c1[0]) * k),
    Math.round(c1[1] + (c2[1] - c1[1]) * k),
    Math.round(c1[2] + (c2[2] - c1[2]) * k),
  ];
}

export const QUAD_VERTEX_SHADER = `
  attribute vec2 a_pos;
  void main() {
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

export function createShaderProgram(
  canvas: HTMLCanvasElement,
  fragmentSource: string,
  options?: { alpha?: boolean }
): { gl: WebGLRenderingContext; program: WebGLProgram; dispose: () => void } | null {
  try {
    const gl = canvas.getContext("webgl", {
      alpha: options?.alpha ?? true,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: "high-performance",
    });
    if (!gl) return null;

    const compile = (type: number, source: string) => {
      const sh = gl.createShader(type);
      if (!sh) throw new Error("Shader alloc failed");
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const msg = gl.getShaderInfoLog(sh) || "Shader compile error";
        gl.deleteShader(sh);
        throw new Error(msg);
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, QUAD_VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, fragmentSource);
    const program = gl.createProgram();
    if (!program) throw new Error("Program alloc failed");
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program) || "Program link error");
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );
    const aPos = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const dispose = () => {
      try {
        gl.deleteBuffer(buf);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      } catch {
        // safe cleanup
      }
    };

    return { gl, program, dispose };
  } catch {
    return null;
  }
}
