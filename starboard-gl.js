// Starboard GPU 舞台渲染引擎（WebGL + Canvas 2D 自动回退）。
// 由 .build-client.cjs / .build-desktop.cjs 内联进 boardViewModule；不能有 import/export。
//
// 设计原则：
//   1. 全局只持有一个离屏 WebGL 上下文，渲染完单帧后直接 GPU blit 到各任务卡的可见 <canvas>，
//      永远不会撞上 Chromium/Electron 的 WebGL 上下文上限（16 个）。
//   2. 贝塞尔光束仅在布局/悬停变化时预细分一次，动画每帧只更新 1 个 u_time uniform，
//      彻底消灭 SVG feGaussianBlur + SMIL 的 CPU 逐帧软光栅化卡顿。
//   3. 动效关闭、prefers-reduced-motion 或页面隐藏（document.hidden）时，静态绘制 1 帧后立刻停掉 rAF，
//      空闲 CPU/GPU 占用趋近于 0。
//   4. 若 WebGL 不可用或上下文丢失，自动无缝降级到高 DPI Canvas 2D（无 shadowBlur），视觉一致。

function tessellateBezier(p, segCount) {
  const n = Math.max(12, Math.min(64, segCount || Math.round((p.len || 120) / 5)))
  const pts = new Array(n + 1)
  let total = 0
  let prevX = p.sx
  let prevY = p.sy
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const u = 1 - t
    let x
    let y
    if (p.c1x != null) {
      x = u * u * u * p.sx + 3 * u * u * t * p.c1x + 3 * u * t * t * p.c2x + t * t * t * p.ex
      y = u * u * u * p.sy + 3 * u * u * t * p.c1y + 3 * u * t * t * p.c2y + t * t * t * p.ey
    } else {
      x = u * u * p.sx + 2 * u * t * p.cx + t * t * p.ex
      y = u * u * p.sy + 2 * u * t * p.cy + t * t * p.ey
    }
    if (i > 0) total += Math.hypot(x - prevX, y - prevY)
    pts[i] = { x, y, dist: total }
    prevX = x
    prevY = y
  }
  const len = Math.max(1, total)
  for (let i = 0; i <= n; i++) pts[i].u = pts[i].dist / len
  return { pts, len }
}

function parseTintRgb(tintStr) {
  if (typeof tintStr !== 'string') return [0.486, 0.553, 1.0]
  const parts = tintStr.split(',')
  if (parts.length < 3) return [0.486, 0.553, 1.0]
  const r = Math.max(0, Math.min(255, Number(parts[0]) || 124)) / 255
  const g = Math.max(0, Math.min(255, Number(parts[1]) || 141)) / 255
  const b = Math.max(0, Math.min(255, Number(parts[2]) || 255)) / 255
  return [r, g, b]
}

// ── GLSL 着色器（纯 GLSL ES 1.00，同时兼容 WebGL1 与 WebGL2） ──
const GL_PREC = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'

const BACKDROP_VS = [
  'attribute vec2 a_pos;',
  'varying vec2 v_uv;',
  'void main() {',
  '  v_uv = a_pos * 0.5 + 0.5;',
  '  gl_Position = vec4(a_pos, 0.0, 1.0);',
  '}',
].join('\n')

const BACKDROP_FS = GL_PREC + [
  'varying vec2 v_uv;',
  'uniform vec2 u_res;',
  'uniform float u_time;',
  'uniform float u_dark;',
  'uniform float u_motion;',
  'uniform vec3 u_tint;',
  'float hash21(vec2 p) {',
  '  p = fract(p * vec2(123.34, 456.21));',
  '  p += dot(p, p + 45.32);',
  '  return fract(p.x * p.y);',
  '}',
  'void main() {',
  '  vec2 px = vec2(v_uv.x * u_res.x, (1.0 - v_uv.y) * u_res.y);',
  // 顶部柔和星云辉光（跟随任务主控色）
  '  vec2 nebP = vec2((v_uv.x - 0.5) / 0.72, (1.0 - v_uv.y + 0.14) / 0.62);',
  '  float nebD = dot(nebP, nebP);',
  '  float nebA = exp(-nebD * 2.1) * mix(0.085, 0.16, u_dark);',
  '  vec3 rgb = u_tint * nebA;',
  '  float alpha = nebA;',
  // 轻盈双层星空微尘（暗色清澈闪烁，浅色淡雅星点）
  '  float starAcc = 0.0;',
  '  for (int layer = 0; layer < 2; layer++) {',
  '    float cell = layer == 0 ? 54.0 : 88.0;',
  '    vec2 gid = floor(px / cell);',
  '    vec2 gv = fract(px / cell) - 0.5;',
  '    float h = hash21(gid + float(layer) * 37.1);',
  '    if (h > 0.62) {',
  '      vec2 off = vec2(hash21(gid + 11.7) - 0.5, hash21(gid + 29.3) - 0.5) * 0.66;',
  '      float d = length((gv - off) * cell);',
  '      float radius = layer == 0 ? 0.95 : 0.72;',
  '      float dotMask = smoothstep(radius + 0.55, 0.0, d);',
  '      float tw = u_motion > 0.5 ? (0.64 + 0.36 * sin(u_time * (1.1 + h * 1.9) + h * 62.8)) : 0.82;',
  '      starAcc += dotMask * tw * (layer == 0 ? 0.52 : 0.34);',
  '    }',
  '  }',
  '  vec2 fadeP = vec2((v_uv.x - 0.5) / 0.62, (1.0 - v_uv.y - 0.34) / 0.58);',
  '  float starFade = clamp(1.0 - dot(fadeP, fadeP) * 0.58, 0.18, 1.0);',
  '  float starAlpha = starAcc * starFade * mix(0.20, 0.52, u_dark);',
  '  vec3 starCol = mix(vec3(0.14, 0.21, 0.42), vec3(0.84, 0.90, 1.0), u_dark);',
  '  rgb += starCol * starAlpha;',
  '  alpha = clamp(alpha + starAlpha * (1.0 - alpha), 0.0, 1.0);',
  '  gl_FragColor = vec4(rgb, alpha);',
  '}',
].join('\n')

// 统一 SDF 四边形管线：kind 0=舱体光晕 1=等待声呐波 2=活跃微光环 3=椭圆星轨 4=传送带总线 5=光束箭头
const QUAD_VS = [
  'attribute vec2 a_pos;',
  'attribute vec2 a_local;',
  'attribute vec4 a_color;',
  'attribute vec4 a_param;',
  'uniform vec2 u_res;',
  'varying vec2 v_local;',
  'varying vec4 v_color;',
  'varying vec4 v_param;',
  'void main() {',
  '  vec2 clip = vec2((a_pos.x / u_res.x) * 2.0 - 1.0, 1.0 - (a_pos.y / u_res.y) * 2.0);',
  '  v_local = a_local;',
  '  v_color = a_color;',
  '  v_param = a_param;',
  '  gl_Position = vec4(clip, 0.0, 1.0);',
  '}',
].join('\n')

const QUAD_FS = GL_PREC + [
  'varying vec2 v_local;',
  'varying vec4 v_color;',
  'varying vec4 v_param;',
  'uniform float u_time;',
  'uniform float u_dark;',
  'uniform float u_motion;',
  'float segDist(vec2 p, vec2 a, vec2 b) {',
  '  vec2 pa = p - a, ba = b - a;',
  '  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);',
  '  return length(pa - ba * h);',
  '}',
  'void main() {',
  '  float kind = v_param.x;',
  '  vec3 col = v_color.rgb;',
  '  float baseA = v_color.a;',
  '  float a = 0.0;',
  '  vec3 rgb = col;',
  '  if (kind < 0.5) {',
  // 0: 舱体柔和径向光晕
  '    float r = length(v_local);',
  '    float g1 = exp(-r * r * 4.4);',
  '    float g2 = exp(-r * r * 1.9) * 0.28;',
  '    float pulse = u_motion > 0.5 ? (0.92 + 0.08 * sin(u_time * 2.0 + v_param.z * 6.283)) : 1.0;',
  '    a = (g1 + g2) * baseA * pulse * smoothstep(1.0, 0.65, r);',
  '  } else if (kind < 1.5) {',
  // 1: 等待状态双层声呐涟漪（v_param.y = 起始半径占比, v_param.z = 相位偏移）
  '    float r = length(v_local);',
  '    float r0 = v_param.y;',
  '    float waveSum = 0.0;',
  '    for (int i = 0; i < 2; i++) {',
  '      float ph = u_motion > 0.5 ? fract(u_time * 0.42 + v_param.z + float(i) * 0.5) : (0.28 + float(i) * 0.35);',
  '      float rr = mix(r0, 0.96, ph);',
  '      float ring = exp(-pow((r - rr) * 34.0, 2.0));',
  '      float fade = pow(1.0 - ph, 1.55) * smoothstep(0.0, 0.08, ph);',
  '      waveSum += ring * fade;',
  '    }',
  '    a = clamp(waveSum, 0.0, 1.0) * baseA;',
  '  } else if (kind < 2.5) {',
  // 2: 工作/思考舱体柔和呼吸环
  '    float r = length(v_local);',
  '    float r0 = v_param.y;',
  '    float breathe = u_motion > 0.5 ? (0.55 + 0.45 * sin(u_time * 2.4 + v_param.z * 6.283)) : 0.7;',
  '    float ring = exp(-pow((r - r0) * 26.0, 2.0));',
  '    a = ring * baseA * breathe;',
  '  } else if (kind < 3.5) {',
  // 3: 抗锯齿椭圆虚线星轨（v_local 为像素相对圆心偏移，v_param.y=rx, v_param.z=ry, v_param.w=周长）
  '    vec2 rad = max(vec2(v_param.y, v_param.z), vec2(1.0));',
  '    vec2 q = v_local / rad;',
  '    float k0 = length(q);',
  '    float k1 = length(v_local / (rad * rad));',
  '    float dist = abs(k0 * (k0 - 1.0) / max(k1, 1e-4));',
  '    float stroke = smoothstep(1.35, 0.25, dist);',
  '    float ang = length(v_local) > 1e-4 ? atan(v_local.y * rad.x, v_local.x * rad.y) : 0.0;',
  '    float arcNorm = fract(ang / 6.2831853 + (u_motion > 0.5 ? u_time * 0.008 : 0.0));',
  '    float dashCount = max(12.0, floor(v_param.w / 9.0));',
  '    float cell = fract(arcNorm * dashCount);',
  '    float dash = smoothstep(0.0, 0.09, cell) * smoothstep(0.36, 0.27, cell);',
  '    a = stroke * dash * baseA;',
  '  } else if (kind < 4.5) {',
  // 4: 传送带水平虚线总线（v_local 为像素相对中心偏移，v_param.y=半长）
  '    float dy = abs(v_local.y);',
  '    float dx = abs(v_local.x);',
  '    float line = smoothstep(1.25, 0.2, dy) * smoothstep(v_param.y, v_param.y - 12.0, dx);',
  '    float cell = fract((v_local.x + v_param.y - (u_motion > 0.5 ? u_time * 14.0 : 0.0)) / 9.0);',
  '    float dash = smoothstep(0.0, 0.1, cell) * smoothstep(0.42, 0.32, cell);',
  '    a = line * dash * baseA;',
  '  } else if (kind < 5.5) {',
  // 5: 抗锯齿发光箭头（v_local 为局部像素坐标）
  '    float d1 = segDist(v_local, vec2(-5.4, -4.1), vec2(1.4, 0.0));',
  '    float d2 = segDist(v_local, vec2(-5.4, 4.1), vec2(1.4, 0.0));',
  '    float d = min(d1, d2);',
  '    float core = smoothstep(1.75, 0.65, d);',
  '    float glow = exp(-d * d / 8.5) * mix(0.28, 0.55, u_dark);',
  '    vec3 hi = mix(col, vec3(1.0), core * 0.45);',
  '    rgb = hi;',
  '    a = clamp(core + glow, 0.0, 1.0) * baseA;',
  '  } else {',
  // 6: GPU 舱体状态环 + 主控金环（v_local 为像素偏移，v_param.y=状态码 0..5, v_param.z=主环半径px, v_param.w=是否主控）
  '    float r = length(v_local);',
  '    float rArc = v_param.z;',
  '    float st = v_param.y;',
  '    float ang = r > 1e-4 ? atan(v_local.y, v_local.x) : 0.0;',
  '    float ringMask = smoothstep(1.85, 0.45, abs(r - rArc));',
  '    float arcGlow = exp(-pow(r - rArc, 2.0) / 7.5) * mix(0.14, 0.34, u_dark);',
  '    float pat = 1.0;',
  '    if (st < 0.5) {',
  // working: 旋转流畅弧段（带柔顺拖尾）
  '      float aNorm = fract(ang / 6.2831853 - (u_motion > 0.5 ? u_time * 0.38 : 0.12));',
  '      float seg1 = smoothstep(0.0, 0.05, aNorm) * smoothstep(0.36, 0.28, aNorm);',
  '      float seg2 = smoothstep(0.50, 0.55, aNorm) * smoothstep(0.70, 0.64, aNorm) * 0.52;',
  '      pat = max(seg1, seg2);',
  '    } else if (st < 1.5) {',
  // thinking: 旋转青色虚线段
  '      float aNorm = fract((ang / 6.2831853 - (u_motion > 0.5 ? u_time * 0.26 : 0.0)) * 8.0);',
  '      pat = smoothstep(0.04, 0.14, aNorm) * smoothstep(0.52, 0.42, aNorm);',
  '    } else if (st < 2.5) {',
  // waiting: 琥珀虚线呼吸环
  '      float aNorm = fract((ang / 6.2831853) * 16.0);',
  '      float br = u_motion > 0.5 ? (0.58 + 0.42 * sin(u_time * 2.8)) : 0.85;',
  '      pat = smoothstep(0.05, 0.16, aNorm) * smoothstep(0.52, 0.40, aNorm) * br;',
  '    } else if (st < 3.5) {',
  // failed: 实心红环
  '      pat = 1.0;',
  '    } else if (st < 4.5) {',
  // idle: 轻柔静态虚线环（PR #2）
  '      float aNorm = fract((ang / 6.2831853) * 14.0);',
  '      pat = smoothstep(0.06, 0.18, aNorm) * smoothstep(0.46, 0.34, aNorm) * 0.65;',
  '    } else if (st < 5.5) {',
  // user: 极细点状环
  '      float aNorm = fract((ang / 6.2831853) * 20.0);',
  '      pat = smoothstep(0.06, 0.18, aNorm) * smoothstep(0.36, 0.24, aNorm) * 0.55;',
  '    } else {',
  // approval: 琥珀金双拍呼吸提示环（等待用户确认，非错误红环）
  '      float br = u_motion > 0.5 ? (0.64 + 0.36 * sin(u_time * 3.4)) : 0.92;',
  '      pat = br;',
  '    }',
  '    float arcA = clamp((ringMask + arcGlow) * pat, 0.0, 1.0) * baseA;',
  '    vec3 arcRgb = col * arcA;',
  '    float gA = 0.0;',
  '    vec3 gRgb = vec3(0.0);',
  '    if (v_param.w > 0.5) {',
  '      float rGold = rArc + 3.2;',
  '      float gMask = smoothstep(1.35, 0.32, abs(r - rGold));',
  '      gA = gMask * mix(0.82, 0.92, u_dark) * min(1.0, baseA);',
  '      gRgb = vec3(0.95, 0.79, 0.42) * gA;',
  '    }',
  '    rgb = arcRgb + gRgb * (1.0 - arcA);',
  '    a = clamp(arcA + gA * (1.0 - arcA), 0.0, 1.0);',
  '    if (a < 0.002) discard;',
  '    gl_FragColor = vec4(rgb, a);',
  '    return;',
  '  }',
  '  if (a < 0.002) discard;',
  '  gl_FragColor = vec4(rgb * a, a);',
  '}',
].join('\n')

// 体积发光彗尾光束管线（一次 Draw Call 画出整张舞台全部光束）
const BEAM_VS = [
  'attribute vec2 a_pos;',
  'attribute vec2 a_uv;',
  'attribute vec4 a_meta;',
  'uniform vec2 u_res;',
  'varying vec2 v_uv;',
  'varying vec4 v_meta;',
  'void main() {',
  '  vec2 clip = vec2((a_pos.x / u_res.x) * 2.0 - 1.0, 1.0 - (a_pos.y / u_res.y) * 2.0);',
  '  v_uv = a_uv;',
  '  v_meta = a_meta;',
  '  gl_Position = vec4(clip, 0.0, 1.0);',
  '}',
].join('\n')

const BEAM_FS = GL_PREC + [
  'varying vec2 v_uv;',
  'varying vec4 v_meta;',
  'uniform float u_time;',
  'uniform float u_dark;',
  'uniform float u_motion;',
  'void main() {',
  '  float u = v_uv.x;',
  '  float v = v_uv.y;',
  '  float len = max(v_meta.x, 1.0);',
  '  float isWait = v_meta.y;',
  '  float phase = v_meta.z;',
  '  float focus = v_meta.w;',
  // 两端柔和淡入淡出，避免光晕切边
  '  float endFade = smoothstep(0.0, min(0.10, 10.0 / len), u) * smoothstep(1.0, 1.0 - min(0.06, 6.0 / len), u);',
  // 深浅色双套高对比光束色板
  '  vec3 curStart = mix(vec3(0.19, 0.31, 0.89), vec3(0.30, 0.42, 1.00), u_dark);',
  '  vec3 curEnd   = mix(vec3(0.02, 0.54, 0.80), vec3(0.38, 0.84, 1.00), u_dark);',
  '  vec3 waitCol  = mix(vec3(0.76, 0.45, 0.02), vec3(0.95, 0.72, 0.29), u_dark);',
  '  vec3 baseCol  = mix(mix(curStart, curEnd, u), waitCol, isWait);',
  // 等待关系使用清晰虚线节拍，不仅靠颜色区分
  '  float dashMask = 1.0;',
  '  if (isWait > 0.5) {',
  '    float flow = u_motion > 0.5 ? u_time * 18.0 : 0.0;',
  '    float c = fract((u * len - flow) / 9.5);',
  '    dashMask = smoothstep(0.02, 0.14, c) * smoothstep(0.56, 0.44, c);',
  '  }',
  '  float coreSigma = isWait > 0.5 ? 1.15 : 1.35;',
  '  float haloSigma = isWait > 0.5 ? 4.2 : 5.4;',
  '  float core = exp(-(v * v) / (2.0 * coreSigma * coreSigma));',
  '  float halo = exp(-(v * v) / (2.0 * haloSigma * haloSigma));',
  '  float baseIntensity = (core * mix(0.78, 0.90, u_dark) + halo * mix(0.18, 0.36, u_dark)) * dashMask;',
  '  float uAlpha = mix(0.36, 0.98, u);',
  '  vec3 outRgb = baseCol * baseIntensity * uAlpha;',
  '  float outA = clamp(baseIntensity * uAlpha, 0.0, 1.0);',
  // 流动彗星光团与长彗尾（GPU 实时解析计算，无任何 CPU blur）
  '  if (u_motion > 0.5) {',
  '    float dur = isWait > 0.5 ? 3.2 : 2.0;',
  '    float tailLen = isWait > 0.5 ? 34.0 : 54.0;',
  '    vec3 headCol = isWait > 0.5 ? mix(vec3(0.95, 0.64, 0.10), vec3(1.0, 0.92, 0.72), u_dark) : mix(vec3(0.04, 0.66, 0.94), vec3(0.92, 0.99, 1.0), u_dark);',
  '    float pulses = len > 155.0 ? 2.0 : 1.0;',
  '    for (int k = 0; k < 2; k++) {',
  '      if (float(k) >= pulses) break;',
  '      float hU = -0.14 + fract(u_time / dur + phase + float(k) * 0.5) * 1.28;',
  '      float behind = (hU - u) * len;',
  '      float tail = behind >= 0.0 ? exp(-behind / tailLen) * smoothstep(tailLen * 2.4, 0.0, behind) : exp(behind / 6.5);',
  '      float tailCore = exp(-(v * v) / 3.8);',
  '      float tailHalo = exp(-(v * v) / 22.0);',
  '      float headDist2 = behind * behind + v * v;',
  '      float headDot = exp(-headDist2 / (isWait > 0.5 ? 11.0 : 15.0));',
  '      float headGlow = exp(-headDist2 / 46.0) * mix(0.28, 0.52, u_dark);',
  '      float streak = tail * (tailCore * 0.85 + tailHalo * mix(0.22, 0.42, u_dark));',
  '      float pulseWeight = float(k) > 0.5 ? 0.68 : 1.0;',
  '      vec3 pCol = mix(baseCol, headCol, clamp(headDot * 1.15 + tail * 0.35, 0.0, 1.0));',
  '      float pA = clamp((streak * 0.78 + headDot * 0.95 + headGlow) * pulseWeight, 0.0, 1.0);',
  '      outRgb += pCol * pA;',
  '      outA = clamp(outA + pA * (1.0 - outA * 0.45), 0.0, 1.0);',
  '    }',
  '  }',
  '  float finalGain = endFade * focus;',
  '  float finalA = clamp(outA * finalGain, 0.0, 1.0);',
  '  float maxRgb = mix(finalA, min(1.0, finalA * 1.18), u_dark);',
  '  vec3 finalRgb = min(clamp(outRgb * finalGain, 0.0, 1.0), vec3(maxRgb));',
  '  if (finalA < 0.003) discard;',
  '  gl_FragColor = vec4(finalRgb, finalA);',
  '}',
].join('\n')

function compileShader(gl, type, src) {
  const sh = gl.createShader(type)
  if (!sh) return null
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    gl.deleteShader(sh)
    return null
  }
  return sh
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc)
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    return null
  }
  const prog = gl.createProgram()
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }
  return prog
}

function pushQuad(arr, cx, cy, hw, hh, lxmin, lymin, lxmax, lymax, r, g, b, a, p0, p1, p2, p3, rotRad) {
  const c = rotRad ? Math.cos(rotRad) : 1
  const s = rotRad ? Math.sin(rotRad) : 0
  const x0 = cx + (-hw * c - -hh * s)
  const y0 = cy + (-hw * s + -hh * c)
  const x1 = cx + (hw * c - -hh * s)
  const y1 = cy + (hw * s + -hh * c)
  const x2 = cx + (hw * c - hh * s)
  const y2 = cy + (hw * s + hh * c)
  const x3 = cx + (-hw * c - hh * s)
  const y3 = cy + (-hw * s + hh * c)
  arr.push(
    x0, y0, lxmin, lymin, r, g, b, a, p0, p1, p2, p3,
    x1, y1, lxmax, lymin, r, g, b, a, p0, p1, p2, p3,
    x2, y2, lxmax, lymax, r, g, b, a, p0, p1, p2, p3,
    x0, y0, lxmin, lymin, r, g, b, a, p0, p1, p2, p3,
    x2, y2, lxmax, lymax, r, g, b, a, p0, p1, p2, p3,
    x3, y3, lxmin, lymax, r, g, b, a, p0, p1, p2, p3,
  )
}

function buildStageGeometry(scene, tessCache) {
  const quadData = []
  const beamData = []
  const dark = scene.dark ? 1 : 0
  const cache = tessCache instanceof Map ? tessCache : null
  if (cache && cache.size > 128) cache.clear()

  // 1. 轨道 / 总线参考线
  if (scene.orbit) {
    const o = scene.orbit
    const pad = 6
    const rx = Math.max(2, o.rx)
    const ry = Math.max(2, o.ry)
    const h = Math.pow((rx - ry) / (rx + ry), 2)
    const perim = Math.PI * (rx + ry) * (1 + (3 * h) / (10 + Math.sqrt(Math.max(0.001, 4 - 3 * h))))
    const col = dark ? [0.82, 0.88, 1.0] : [0.16, 0.24, 0.45]
    pushQuad(
      quadData, o.cx, o.cy, rx + pad, ry + pad,
      -(rx + pad), -(ry + pad), rx + pad, ry + pad,
      col[0], col[1], col[2], dark ? 0.17 : 0.20,
      3, rx, ry, perim, 0,
    )
  } else if (scene.corridor != null) {
    const halfLen = Math.max(20, (scene.width - 36) / 2)
    const col = dark ? [0.76, 0.85, 1.0] : [0.16, 0.24, 0.45]
    pushQuad(
      quadData, scene.width / 2, scene.corridor, halfLen, 4,
      -halfLen, -4, halfLen, 4,
      col[0], col[1], col[2], dark ? 0.14 : 0.16,
      4, halfLen, 0, 0, 0,
    )
  }

  // 2. 舱体辉光、等待声呐涟漪、活跃呼吸光环
  const pods = scene.pods || []
  for (let i = 0; i < pods.length; i++) {
    const pod = pods[i]
    const rgb = parseTintRgb(pod.tint)
    const rHalf = pod.pod * 0.5
    const focus = pod.dimmed ? 0.35 : (pod.focused ? 1.38 : 1.0)
    const auraR = rHalf + (pod.focused ? 24 : 18)
    const auraAlpha = (dark ? 0.34 : 0.22) * focus
    pushQuad(
      quadData, pod.x, pod.y, auraR, auraR,
      -1, -1, 1, 1,
      rgb[0], rgb[1], rgb[2], Math.min(0.65, auraAlpha),
      0, 0, (i * 0.19) % 1, 0, 0,
    )
    if (pod.status === 'waiting' || pod.status === 'approval') {
      const rippleR = rHalf + 24
      const wCol = pod.status === 'approval'
        ? (dark ? [1.0, 0.75, 0.24] : [0.85, 0.49, 0.02])
        : (dark ? [0.95, 0.72, 0.29] : [0.80, 0.47, 0.02])
      pushQuad(
        quadData, pod.x, pod.y, rippleR, rippleR,
        -1, -1, 1, 1,
        wCol[0], wCol[1], wCol[2], (dark ? 0.82 : 0.72) * (pod.dimmed ? 0.3 : 1),
        1, (rHalf + 4) / rippleR, (i * 0.27) % 1, 0, 0,
      )
    } else if (pod.status === 'working' || pod.status === 'thinking') {
      const haloR = rHalf + 14
      const hCol = pod.status === 'thinking'
        ? (dark ? [0.38, 0.84, 1.0] : [0.04, 0.56, 0.81])
        : (dark ? [0.55, 0.61, 1.0] : [0.23, 0.34, 0.91])
      pushQuad(
        quadData, pod.x, pod.y, haloR, haloR,
        -1, -1, 1, 1,
        hCol[0], hCol[1], hCol[2], (dark ? 0.34 : 0.24) * (pod.dimmed ? 0.28 : (pod.focused ? 1.45 : 1)),
        2, (rHalf + 5) / haloR, (i * 0.31) % 1, 0, 0,
      )
    }
    // 2b. GPU 舱体状态环 + 主控金环（替代每舱体独立 SVG 动画圆环，零主线程 style recalc）
    const stCode = pod.status === 'working' ? 0
      : pod.status === 'thinking' ? 1
      : pod.status === 'waiting' ? 2
      : pod.status === 'failed' ? 3
      : pod.status === 'idle' ? 4
      : pod.status === 'approval' ? 6 : 5
    const rArc = rHalf + 4.2
    const ringQuadR = rArc + (pod.coord ? 9.5 : 6.5)
    const ringCol = stCode === 0
      ? (dark ? [0.55, 0.61, 1.0] : [0.23, 0.34, 0.91])
      : stCode === 1
        ? (dark ? [0.38, 0.84, 1.0] : [0.04, 0.56, 0.81])
        : (stCode === 2 || stCode === 6)
          ? (dark ? [0.98, 0.74, 0.26] : [0.80, 0.47, 0.02])
          : stCode === 3
            ? (dark ? [1.0, 0.42, 0.45] : [0.85, 0.18, 0.24])
            : (dark ? [0.75, 0.82, 0.94] : [0.16, 0.24, 0.45])
    const ringAlpha = pod.dimmed ? 0.36 : (pod.focused ? 1.0 : 0.92)
    pushQuad(
      quadData, pod.x, pod.y, ringQuadR, ringQuadR,
      -ringQuadR, -ringQuadR, ringQuadR, ringQuadR,
      ringCol[0], ringCol[1], ringCol[2], ringAlpha,
      6, stCode, rArc, pod.coord ? 1 : 0, 0,
    )
  }

  const underCount = quadData.length / 12

  // 3. 光束条带（预细分贝塞尔曲线）+ 终点方向箭头（箭头排在 quadData 后半段，画在光束之上）
  const beams = scene.beams || []
  const halfW = 14
  const tessellated = []
  for (let i = 0; i < beams.length; i++) {
    const b = beams[i]
    const route = b.route
    const cacheKey = route && route.d ? route.d : null
    let tess = cache && cacheKey ? cache.get(cacheKey) : null
    if (!tess) {
      tess = tessellateBezier(route)
      if (cache && cacheKey) cache.set(cacheKey, tess)
    }
    tessellated.push({ b, tess })
    const pts = tess.pts
    const len = tess.len
    const isWait = b.kind === 'wait' ? 1 : 0
    const phase = ((i * 0.37) % 1)
    const focus = b.dimmed ? 0.22 : (b.focused ? 1.32 : 1.0)
    for (let j = 0; j < pts.length - 1; j++) {
      const p0 = pts[j]
      const p1 = pts[j + 1]
      const pPrev = j > 0 ? pts[j - 1] : p0
      const pNext = j + 2 < pts.length ? pts[j + 2] : p1
      let tx0 = p1.x - pPrev.x
      let ty0 = p1.y - pPrev.y
      let l0 = Math.hypot(tx0, ty0) || 1
      let nx0 = -ty0 / l0
      let ny0 = tx0 / l0
      let tx1 = pNext.x - p0.x
      let ty1 = pNext.y - p0.y
      let l1 = Math.hypot(tx1, ty1) || 1
      let nx1 = -ty1 / l1
      let ny1 = tx1 / l1
      const ax = p0.x + nx0 * halfW
      const ay = p0.y + ny0 * halfW
      const bx = p0.x - nx0 * halfW
      const by = p0.y - ny0 * halfW
      const cx = p1.x + nx1 * halfW
      const cy = p1.y + ny1 * halfW
      const dx = p1.x - nx1 * halfW
      const dy = p1.y - ny1 * halfW
      beamData.push(
        ax, ay, p0.u, halfW, len, isWait, phase, focus,
        bx, by, p0.u, -halfW, len, isWait, phase, focus,
        cx, cy, p1.u, halfW, len, isWait, phase, focus,
        bx, by, p0.u, -halfW, len, isWait, phase, focus,
        dx, dy, p1.u, -halfW, len, isWait, phase, focus,
        cx, cy, p1.u, halfW, len, isWait, phase, focus,
      )
    }
    // 终点发光箭头
    const arrowCol = isWait
      ? (dark ? [0.95, 0.72, 0.29] : [0.76, 0.45, 0.02])
      : (dark ? [0.38, 0.84, 1.0] : [0.02, 0.54, 0.80])
    const rad = ((route.angle || 0) * Math.PI) / 180
    pushQuad(
      quadData, route.ex, route.ey, 11, 10,
      -11, -10, 11, 10,
      arrowCol[0], arrowCol[1], arrowCol[2], Math.min(1, 0.96 * focus),
      5, 0, 0, 0, rad,
    )
  }

  const totalQuads = quadData.length / 12
  return {
    quadVerts: new Float32Array(quadData),
    underCount,
    arrowCount: totalQuads - underCount,
    quadCount: totalQuads,
    beamVerts: new Float32Array(beamData),
    beamCount: beamData.length / 8,
    tessellated,
  }
}

// ── Canvas 2D 高 DPI 兜底渲染（无 shadowBlur，同样流畅） ──
function renderSceneCanvas2D(ctx, scene, geom, timeSec) {
  const w = scene.width
  const h = scene.height
  const dark = !!scene.dark
  const motion = !!scene.motion
  ctx.clearRect(0, 0, w, h)

  // 顶部主控星云微晕
  const tint = scene.cardTint || '124,141,255'
  const neb = ctx.createRadialGradient(w * 0.5, -h * 0.12, 4, w * 0.5, h * 0.15, Math.max(w, h) * 0.72)
  neb.addColorStop(0, 'rgba(' + tint + ',' + (dark ? 0.15 : 0.08) + ')')
  neb.addColorStop(1, 'rgba(' + tint + ',0)')
  ctx.fillStyle = neb
  ctx.fillRect(0, 0, w, h)

  // 椭圆轨道 / 传送带总线
  if (scene.orbit) {
    const o = scene.orbit
    ctx.save()
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(24,36,80,0.16)'
    ctx.lineWidth = 1
    ctx.setLineDash([2, 7])
    ctx.lineDashOffset = motion ? -(timeSec * 6) : 0
    ctx.beginPath()
    ctx.ellipse(o.cx, o.cy, Math.max(1, o.rx), Math.max(1, o.ry), 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  } else if (scene.corridor != null) {
    ctx.save()
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.13)' : 'rgba(24,36,80,0.14)'
    ctx.lineWidth = 1
    ctx.setLineDash([3, 6])
    ctx.lineDashOffset = motion ? -(timeSec * 12) : 0
    ctx.beginPath()
    ctx.moveTo(18, scene.corridor)
    ctx.lineTo(w - 18, scene.corridor)
    ctx.stroke()
    ctx.restore()
  }

  // 舱体光晕 & 等待声呐波
  for (let i = 0; i < (scene.pods || []).length; i++) {
    const pod = scene.pods[i]
    const focus = pod.dimmed ? 0.32 : (pod.focused ? 1.3 : 1)
    const auraR = pod.pod * 0.5 + (pod.focused ? 22 : 16)
    const g = ctx.createRadialGradient(pod.x, pod.y, pod.pod * 0.15, pod.x, pod.y, auraR)
    g.addColorStop(0, 'rgba(' + pod.tint + ',' + Math.min(0.55, (dark ? 0.30 : 0.20) * focus) + ')')
    g.addColorStop(0.55, 'rgba(' + pod.tint + ',' + Math.min(0.24, (dark ? 0.10 : 0.06) * focus) + ')')
    g.addColorStop(1, 'rgba(' + pod.tint + ',0)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(pod.x, pod.y, auraR, 0, Math.PI * 2)
    ctx.fill()

    if (pod.status === 'waiting' || pod.status === 'approval') {
      for (let k = 0; k < 2; k++) {
        const ph = motion ? ((timeSec * 0.42 + i * 0.27 + k * 0.5) % 1) : (0.28 + k * 0.35)
        const rr = pod.pod * 0.5 + 4 + ph * 20
        const al = Math.pow(1 - ph, 1.5) * (dark ? 0.55 : 0.48) * (pod.dimmed ? 0.3 : 1)
        ctx.strokeStyle = dark ? 'rgba(242,184,75,' + al.toFixed(3) + ')' : 'rgba(178,107,0,' + al.toFixed(3) + ')'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(pod.x, pod.y, rr, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    // 舱体状态环 + 主控金环（Canvas 2D 降级同步绘制）
    const rArc = pod.pod * 0.5 + 4.2
    ctx.save()
    ctx.globalAlpha = pod.dimmed ? 0.36 : 0.92
    ctx.lineCap = 'round'
    ctx.lineWidth = 2
    if (pod.coord) {
      ctx.strokeStyle = '#f2c96b'
      ctx.lineWidth = 1.3
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc + 3.2, 0, Math.PI * 2)
      ctx.stroke()
      ctx.lineWidth = 2
    }
    const rot = motion ? timeSec * (pod.status === 'thinking' ? 1.6 : 2.3) : 0
    if (pod.status === 'working') {
      ctx.strokeStyle = dark ? '#8b9bff' : '#3a56e8'
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, rot, rot + Math.PI * 0.65)
      ctx.stroke()
    } else if (pod.status === 'thinking') {
      ctx.strokeStyle = dark ? '#62d6ff' : '#0b8fce'
      ctx.setLineDash([7, 10])
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, rot, rot + Math.PI * 2)
      ctx.stroke()
    } else if (pod.status === 'waiting') {
      ctx.strokeStyle = dark ? '#f2b84b' : '#b26b00'
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, 0, Math.PI * 2)
      ctx.stroke()
    } else if (pod.status === 'approval') {
      ctx.strokeStyle = dark ? '#ffb830' : '#c27100'
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, 0, Math.PI * 2)
      ctx.stroke()
    } else if (pod.status === 'failed') {
      ctx.strokeStyle = dark ? '#ff6b72' : '#d92d3d'
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, 0, Math.PI * 2)
      ctx.stroke()
    } else {
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.2)' : 'rgba(24,36,80,0.22)'
      ctx.setLineDash([4, 6])
      ctx.beginPath()
      ctx.arc(pod.x, pod.y, rArc, 0, Math.PI * 2)
      ctx.stroke()
    }
    ctx.restore()
  }

  // 光束 + 彗尾 + 箭头
  for (let i = 0; i < geom.tessellated.length; i++) {
    const item = geom.tessellated[i]
    const b = item.b
    const pts = item.tess.pts
    const len = item.tess.len
    if (pts.length < 2) continue
    const isWait = b.kind === 'wait'
    const focus = b.dimmed ? 0.22 : (b.focused ? 1.25 : 1)
    const r = b.route
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    const tracePath = () => {
      ctx.beginPath()
      ctx.moveTo(pts[0].x, pts[0].y)
      for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y)
    }

    // 柔和宽辉光层
    ctx.globalAlpha = (dark ? 0.24 : 0.16) * focus
    ctx.strokeStyle = isWait ? (dark ? '#f2b84b' : '#c27000') : (dark ? '#62d6ff' : '#2d5be8')
    ctx.lineWidth = isWait ? 6.5 : 8
    if (isWait) {
      ctx.setLineDash([4, 6])
      ctx.lineDashOffset = motion ? -(timeSec * 18) : 0
    }
    tracePath()
    ctx.stroke()

    // 主光束核心层
    const grad = ctx.createLinearGradient(r.sx, r.sy, r.ex, r.ey)
    if (isWait) {
      grad.addColorStop(0, dark ? 'rgba(242,184,75,0.22)' : 'rgba(178,107,0,0.28)')
      grad.addColorStop(1, dark ? 'rgba(242,184,75,0.88)' : 'rgba(178,107,0,0.92)')
    } else {
      grad.addColorStop(0, dark ? 'rgba(77,107,254,0.34)' : 'rgba(45,74,224,0.36)')
      grad.addColorStop(1, dark ? 'rgba(98,214,255,0.96)' : 'rgba(6,132,188,0.96)')
    }
    ctx.globalAlpha = Math.min(1, focus)
    ctx.strokeStyle = grad
    ctx.lineWidth = isWait ? 2.1 : 2.6
    tracePath()
    ctx.stroke()
    ctx.setLineDash([])

    // 流动彗星头点与彗尾
    if (motion) {
      const dur = isWait ? 3.2 : 2.0
      const phase = (i * 0.37) % 1
      const hU = -0.1 + (((timeSec / dur + phase) % 1) * 1.2)
      if (hU >= 0 && hU <= 1) {
        const idx = Math.min(pts.length - 1, Math.max(0, Math.floor(hU * (pts.length - 1))))
        const tailStart = Math.max(0, idx - Math.max(3, Math.round((isWait ? 34 : 52) / Math.max(1, len / pts.length))))
        ctx.strokeStyle = isWait ? (dark ? '#ffd88a' : '#d88200') : (dark ? '#8ce8ff' : '#0891c8')
        ctx.lineWidth = 3.2
        ctx.globalAlpha = Math.min(1, 0.72 * focus)
        ctx.beginPath()
        ctx.moveTo(pts[tailStart].x, pts[tailStart].y)
        for (let j = tailStart + 1; j <= idx; j++) ctx.lineTo(pts[j].x, pts[j].y)
        ctx.stroke()

        const hp = pts[idx]
        const hg = ctx.createRadialGradient(hp.x, hp.y, 0.5, hp.x, hp.y, 8)
        hg.addColorStop(0, isWait ? '#fff3cc' : '#eefcff')
        hg.addColorStop(0.45, isWait ? 'rgba(242,184,75,0.65)' : 'rgba(98,214,255,0.75)')
        hg.addColorStop(1, 'rgba(98,214,255,0)')
        ctx.globalAlpha = Math.min(1, focus)
        ctx.fillStyle = hg
        ctx.beginPath()
        ctx.arc(hp.x, hp.y, 8, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // 箭头
    ctx.translate(r.ex, r.ey)
    ctx.rotate(((r.angle || 0) * Math.PI) / 180)
    ctx.strokeStyle = isWait ? (dark ? '#f2b84b' : '#b86800') : (dark ? '#62d6ff' : '#0684bc')
    ctx.lineWidth = 2
    ctx.globalAlpha = Math.min(1, 0.96 * focus)
    ctx.beginPath()
    ctx.moveTo(-5.2, -3.9)
    ctx.lineTo(1.2, 0)
    ctx.lineTo(-5.2, 3.9)
    ctx.stroke()
    ctx.restore()
  }
}

// ── 全局共享 WebGL 调度器（可见卡直连 WebGL2 零 blit + 超出上限走高水位共享离屏 + 单 rAF 调度） ──
let sharedEngine = null
const MAX_DIRECT_GL = 6

function isCanvasLive(canvas) {
  if (!canvas || canvas.isConnected === false) return false
  if (canvas.clientWidth > 0 && canvas.clientHeight > 0) return true
  if (typeof canvas.getBoundingClientRect === 'function') {
    const r = canvas.getBoundingClientRect()
    return r.width > 0 && r.height > 0
  }
  return false
}

function initGlStateOnCanvas(canvas, onLost, onRestored) {
  try {
    const attrs = {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: false,
      powerPreference: 'default',
    }
    let gl = canvas.getContext('webgl2', attrs)
    let webglVersion = gl ? 'webgl2' : null
    if (!gl) {
      gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs)
      if (gl) webglVersion = 'webgl1'
    }
    if (!gl) return null

    const bgProg = createProgram(gl, BACKDROP_VS, BACKDROP_FS)
    const qProg = createProgram(gl, QUAD_VS, QUAD_FS)
    const bProg = createProgram(gl, BEAM_VS, BEAM_FS)
    if (!bgProg || !qProg || !bProg) return null

    const programs = {
      bg: {
        prog: bgProg,
        aPos: gl.getAttribLocation(bgProg, 'a_pos'),
        uRes: gl.getUniformLocation(bgProg, 'u_res'),
        uTime: gl.getUniformLocation(bgProg, 'u_time'),
        uDark: gl.getUniformLocation(bgProg, 'u_dark'),
        uMotion: gl.getUniformLocation(bgProg, 'u_motion'),
        uTint: gl.getUniformLocation(bgProg, 'u_tint'),
      },
      quad: {
        prog: qProg,
        aPos: gl.getAttribLocation(qProg, 'a_pos'),
        aLocal: gl.getAttribLocation(qProg, 'a_local'),
        aColor: gl.getAttribLocation(qProg, 'a_color'),
        aParam: gl.getAttribLocation(qProg, 'a_param'),
        uRes: gl.getUniformLocation(qProg, 'u_res'),
        uTime: gl.getUniformLocation(qProg, 'u_time'),
        uDark: gl.getUniformLocation(qProg, 'u_dark'),
        uMotion: gl.getUniformLocation(qProg, 'u_motion'),
      },
      beam: {
        prog: bProg,
        aPos: gl.getAttribLocation(bProg, 'a_pos'),
        aUv: gl.getAttribLocation(bProg, 'a_uv'),
        aMeta: gl.getAttribLocation(bProg, 'a_meta'),
        uRes: gl.getUniformLocation(bProg, 'u_res'),
        uTime: gl.getUniformLocation(bProg, 'u_time'),
        uDark: gl.getUniformLocation(bProg, 'u_dark'),
        uMotion: gl.getUniformLocation(bProg, 'u_motion'),
      },
    }
    const bgVbo = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, bgVbo)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW)
    const quadVbo = gl.createBuffer()
    const beamVbo = gl.createBuffer()

    const state = {
      canvas,
      gl,
      webglVersion,
      programs,
      bgVbo,
      quadVbo,
      beamVbo,
      uploadedQuadGeom: null,
      uploadedBeamGeom: null,
      onLostFn: null,
      onRestoredFn: null,
    }
    state.onLostFn = (e) => {
      if (e && typeof e.preventDefault === 'function') e.preventDefault()
      state.uploadedQuadGeom = null
      state.uploadedBeamGeom = null
      if (onLost) onLost(state)
    }
    state.onRestoredFn = () => {
      if (onRestored) onRestored(state)
    }
    canvas.addEventListener('webglcontextlost', state.onLostFn)
    canvas.addEventListener('webglcontextrestored', state.onRestoredFn)
    return state
  } catch (error) {
    return null
  }
}

function disposeGlState(state, loseCtx) {
  if (!state) return
  try {
    if (state.canvas && state.onLostFn) state.canvas.removeEventListener('webglcontextlost', state.onLostFn)
    if (state.canvas && state.onRestoredFn) state.canvas.removeEventListener('webglcontextrestored', state.onRestoredFn)
    const gl = state.gl
    if (gl && !gl.isContextLost()) {
      if (state.bgVbo) gl.deleteBuffer(state.bgVbo)
      if (state.quadVbo) gl.deleteBuffer(state.quadVbo)
      if (state.beamVbo) gl.deleteBuffer(state.beamVbo)
      if (state.programs) {
        if (state.programs.bg) gl.deleteProgram(state.programs.bg.prog)
        if (state.programs.quad) gl.deleteProgram(state.programs.quad.prog)
        if (state.programs.beam) gl.deleteProgram(state.programs.beam.prog)
      }
      if (loseCtx) {
        const ext = gl.getExtension('WEBGL_lose_context')
        if (ext && typeof ext.loseContext === 'function') ext.loseContext()
      }
    }
  } catch (error) { /* 忽略清理异常 */ }
}

function drawSceneOnGlState(state, scene, geom, pw, ph, vpY, timeSec) {
  const gl = state.gl
  const programs = state.programs
  gl.viewport(0, vpY, pw, ph)
  if (vpY > 0 || state.canvas.width !== pw || state.canvas.height !== ph) {
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(0, vpY, pw, ph)
  } else {
    gl.disable(gl.SCISSOR_TEST)
  }
  gl.disable(gl.DEPTH_TEST)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)

  const darkF = scene.dark ? 1 : 0
  const motionF = scene.motion ? 1 : 0
  const tint = parseTintRgb(scene.cardTint)

  // Pass 1: 背景星空与顶部主控星云微光
  const bg = programs.bg
  gl.useProgram(bg.prog)
  gl.uniform2f(bg.uRes, scene.width, scene.height)
  gl.uniform1f(bg.uTime, timeSec)
  gl.uniform1f(bg.uDark, darkF)
  gl.uniform1f(bg.uMotion, motionF)
  gl.uniform3f(bg.uTint, tint[0], tint[1], tint[2])
  gl.bindBuffer(gl.ARRAY_BUFFER, state.bgVbo)
  gl.enableVertexAttribArray(bg.aPos)
  gl.vertexAttribPointer(bg.aPos, 2, gl.FLOAT, false, 0, 0)
  gl.drawArrays(gl.TRIANGLES, 0, 6)
  gl.disableVertexAttribArray(bg.aPos)

  // Pass 2 & 4: 轨道 + 舱体辉光 + 声呐涟漪 + 箭头（零重复上传）
  const drawQuadRange = (startVert, count) => {
    if (count <= 0) return
    const q = programs.quad
    gl.useProgram(q.prog)
    gl.uniform2f(q.uRes, scene.width, scene.height)
    gl.uniform1f(q.uTime, timeSec)
    gl.uniform1f(q.uDark, darkF)
    gl.uniform1f(q.uMotion, motionF)
    gl.bindBuffer(gl.ARRAY_BUFFER, state.quadVbo)
    if (state.uploadedQuadGeom !== geom) {
      gl.bufferData(gl.ARRAY_BUFFER, geom.quadVerts, gl.STATIC_DRAW)
      state.uploadedQuadGeom = geom
    }
    const stride = 12 * 4
    gl.enableVertexAttribArray(q.aPos)
    gl.vertexAttribPointer(q.aPos, 2, gl.FLOAT, false, stride, 0)
    gl.enableVertexAttribArray(q.aLocal)
    gl.vertexAttribPointer(q.aLocal, 2, gl.FLOAT, false, stride, 8)
    gl.enableVertexAttribArray(q.aColor)
    gl.vertexAttribPointer(q.aColor, 4, gl.FLOAT, false, stride, 16)
    gl.enableVertexAttribArray(q.aParam)
    gl.vertexAttribPointer(q.aParam, 4, gl.FLOAT, false, stride, 32)
    gl.drawArrays(gl.TRIANGLES, startVert, count)
    gl.disableVertexAttribArray(q.aPos)
    gl.disableVertexAttribArray(q.aLocal)
    gl.disableVertexAttribArray(q.aColor)
    gl.disableVertexAttribArray(q.aParam)
  }

  drawQuadRange(0, geom.underCount)

  // Pass 3: 体积发光彗尾光束（一次批处理 Draw Call）
  if (geom.beamCount > 0) {
    const b = programs.beam
    gl.useProgram(b.prog)
    gl.uniform2f(b.uRes, scene.width, scene.height)
    gl.uniform1f(b.uTime, timeSec)
    gl.uniform1f(b.uDark, darkF)
    gl.uniform1f(b.uMotion, motionF)
    gl.bindBuffer(gl.ARRAY_BUFFER, state.beamVbo)
    if (state.uploadedBeamGeom !== geom) {
      gl.bufferData(gl.ARRAY_BUFFER, geom.beamVerts, gl.STATIC_DRAW)
      state.uploadedBeamGeom = geom
    }
    const stride = 8 * 4
    gl.enableVertexAttribArray(b.aPos)
    gl.vertexAttribPointer(b.aPos, 2, gl.FLOAT, false, stride, 0)
    gl.enableVertexAttribArray(b.aUv)
    gl.vertexAttribPointer(b.aUv, 2, gl.FLOAT, false, stride, 8)
    gl.enableVertexAttribArray(b.aMeta)
    gl.vertexAttribPointer(b.aMeta, 4, gl.FLOAT, false, stride, 16)
    gl.drawArrays(gl.TRIANGLES, 0, geom.beamCount)
    gl.disableVertexAttribArray(b.aPos)
    gl.disableVertexAttribArray(b.aUv)
    gl.disableVertexAttribArray(b.aMeta)
  }

  drawQuadRange(geom.underCount, geom.arrowCount)
  gl.disable(gl.SCISSOR_TEST)
}

function createSharedStageEngine() {
  const stages = new Set()
  let sharedGl = null
  let glBroken = false
  let directCount = 0
  let rafId = 0
  let hidden = typeof document !== 'undefined' && document.hidden === true
  let startTime = typeof performance !== 'undefined' ? performance.now() : Date.now()
  let lastTick = startTime
  let lastAmbientDraw = 0
  let framesRendered = 0
  const frameTimes = []
  const deltaTimes = []

  function activeWebglVersion() {
    for (const st of stages) {
      if (st.directGl && st.directGl.gl && !st.directGl.gl.isContextLost()) return st.directGl.webglVersion
    }
    if (sharedGl && sharedGl.gl && !sharedGl.gl.isContextLost()) return sharedGl.webglVersion
    return null
  }

  function publishPerf(frameMs, paused) {
    if (typeof window === 'undefined') return
    let totalBeams = 0
    let totalPods = 0
    let visibleStages = 0
    for (const st of stages) {
      if (st.visible && st.scene) {
        visibleStages += 1
        totalBeams += (st.scene.beams || []).length
        totalPods += (st.scene.pods || []).length
      }
    }
    if (frameMs != null) {
      frameTimes.push(frameMs)
      if (frameTimes.length > 30) frameTimes.shift()
    }
    const avgMs = frameTimes.length ? frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length : 0
    const avgDelta = deltaTimes.length ? deltaTimes.reduce((a, b) => a + b, 0) / deltaTimes.length : 16.67
    const ver = activeWebglVersion()
    window.__dsbotBoardPerf = {
      renderer: ver && !glBroken ? 'webgl' : 'canvas2d',
      webglVersion: ver && !glBroken ? ver : null,
      stages: visibleStages,
      beams: totalBeams,
      pods: totalPods,
      fps: paused ? 0 : Math.min(240, Math.round(1000 / Math.max(4, avgDelta))),
      avgFrameMs: Math.round(avgMs * 100) / 100,
      lastFrameMs: frameMs != null ? Math.round(frameMs * 100) / 100 : 0,
      framesRendered,
      paused: !!paused,
    }
  }

  function ensureSharedGl() {
    if (glBroken || typeof document === 'undefined') return null
    if (sharedGl && sharedGl.gl && !sharedGl.gl.isContextLost()) return sharedGl
    const canvas = document.createElement('canvas')
    canvas.width = 256
    canvas.height = 256
    const state = initGlStateOnCanvas(
      canvas,
      () => { sharedGl = null },
      () => { glBroken = false; ensureSharedGl(); requestRedrawAll() },
    )
    if (!state) {
      glBroken = true
      return null
    }
    sharedGl = state
    return sharedGl
  }

  function ensureStageRenderer(stage) {
    if (stage.mode) return stage.mode
    if (!glBroken && directCount < MAX_DIRECT_GL) {
      const direct = initGlStateOnCanvas(
        stage.canvas,
        () => {
          stage.directGl = null
          stage.mode = null
        },
        () => {
          stage.dirty = true
          kick()
        },
      )
      if (direct) {
        stage.directGl = direct
        stage.mode = 'direct-gl'
        directCount += 1
        return stage.mode
      }
      // 首次创建直接 WebGL 失败，标记并走 Canvas2D 降级
      if (directCount === 0 && !sharedGl) glBroken = true
    }
    stage.ctx2d = stage.canvas.getContext('2d', { alpha: true })
    stage.mode = stage.ctx2d ? 'blit-2d' : null
    return stage.mode
  }

  function renderOne(stage, timeSec, visibleStages, totalPods) {
    const scene = stage.scene
    if (!scene || scene.width <= 0 || scene.height <= 0 || !stage.canvas) return
    // 多卡/多 Bot 时把像素密度轻收至 1.5x（清晰度肉眼无损，片段着色器填充率降 44%）
    const maxDpr = (visibleStages > 1 || totalPods >= 10) ? 1.5 : 2
    const dpr = Math.min(maxDpr, (typeof window !== 'undefined' && window.devicePixelRatio) || 1)
    stage.dpr = dpr
    const pw = Math.max(1, Math.round(scene.width * dpr))
    const ph = Math.max(1, Math.round(scene.height * dpr))
    if (stage.canvas.width !== pw || stage.canvas.height !== ph) {
      stage.canvas.width = pw
      stage.canvas.height = ph
    }
    if (!stage.geom) stage.geom = buildStageGeometry(scene, stage.tessCache)

    const mode = ensureStageRenderer(stage)
    if (mode === 'direct-gl' && stage.directGl && !stage.directGl.gl.isContextLost()) {
      // 零 drawImage 拷贝、零帧缓冲重建、零稳态 VBO 重传
      drawSceneOnGlState(stage.directGl, scene, stage.geom, pw, ph, 0, timeSec)
    } else if (stage.ctx2d) {
      const off = ensureSharedGl()
      if (off) {
        // 仅按 64px 桶向上扩容，绝不在多卡间来回缩容重建 GPU 帧缓冲
        const bucketW = Math.ceil(pw / 64) * 64
        const bucketH = Math.ceil(ph / 64) * 64
        if (off.canvas.width < bucketW) off.canvas.width = bucketW
        if (off.canvas.height < bucketH) off.canvas.height = bucketH
        const vpY = off.canvas.height - ph
        drawSceneOnGlState(off, scene, stage.geom, pw, ph, vpY, timeSec)
        stage.ctx2d.save()
        stage.ctx2d.setTransform(1, 0, 0, 1, 0, 0)
        stage.ctx2d.clearRect(0, 0, pw, ph)
        stage.ctx2d.drawImage(off.canvas, 0, 0, pw, ph, 0, 0, pw, ph)
        stage.ctx2d.restore()
      } else {
        stage.ctx2d.save()
        stage.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0)
        renderSceneCanvas2D(stage.ctx2d, scene, stage.geom, timeSec)
        stage.ctx2d.restore()
      }
    }
    stage.dirty = false
  }

  function pruneDisconnected() {
    for (const st of [...stages]) {
      if (!st.canvas || st.canvas.isConnected === false) {
        cleanupStage(st)
      }
    }
  }

  function cleanupStage(stage) {
    if (!stages.has(stage)) return
    if (stage.io) { try { stage.io.disconnect() } catch (e) {} }
    if (stage.ro) { try { stage.ro.disconnect() } catch (e) {} }
    if (stage.directGl) {
      disposeGlState(stage.directGl, true)
      stage.directGl = null
      directCount = Math.max(0, directCount - 1)
    }
    stage.ctx2d = null
    stage.mode = null
    stage.tessCache.clear()
    stages.delete(stage)
  }

  function needsLoop() {
    if (hidden) return false
    for (const st of stages) {
      if (st.visible && st.scene && st.scene.motion && isCanvasLive(st.canvas)) return true
    }
    return false
  }

  function frame(now) {
    rafId = 0
    pruneDisconnected()
    if (hidden || stages.size === 0) {
      publishPerf(null, true)
      return
    }
    let visibleStages = 0
    let totalPods = 0
    let anyDirty = false
    for (const st of stages) {
      if (!st.scene) continue
      const live = isCanvasLive(st.canvas)
      if (!live) {
        st.visible = false
        continue
      }
      if (!st.visible) continue
      visibleStages += 1
      totalPods += (st.scene.pods || []).length
      if (st.dirty) anyDirty = true
    }
    if (visibleStages === 0) {
      publishPerf(null, true)
      return
    }

    // 多卡/多 Bot 稳态环境光效在 120–240Hz 高刷屏上按 60fps 节流（dirty 交互依然 0 延迟首帧即绘），
    // 为宿主 Electron 聊天流式排版留出充足主线程与合成器余量。
    const heavy = visibleStages > 1 || totalPods >= 10
    if (!anyDirty && heavy && lastAmbientDraw > 0 && (now - lastAmbientDraw) < 15.2) {
      if (needsLoop()) rafId = requestAnimationFrame(frame)
      return
    }

    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const dt = Math.max(1, now - lastTick)
    lastTick = now
    lastAmbientDraw = now
    if (dt < 500) {
      deltaTimes.push(dt)
      if (deltaTimes.length > 30) deltaTimes.shift()
    }
    const timeSec = (now - startTime) * 0.001
    let drew = false
    for (const st of stages) {
      if (!st.visible || !st.scene) continue
      if (st.scene.motion || st.dirty) {
        renderOne(st, timeSec, visibleStages, totalPods)
        drew = true
      }
    }
    if (drew) {
      framesRendered += 1
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0
      const loop = needsLoop()
      publishPerf(elapsed, !loop)
    }
    if (needsLoop()) {
      rafId = requestAnimationFrame(frame)
    }
  }

  function kick() {
    if (hidden || stages.size === 0) return
    if (!rafId && typeof requestAnimationFrame === 'function') {
      lastTick = typeof performance !== 'undefined' ? performance.now() : Date.now()
      rafId = requestAnimationFrame(frame)
    }
  }

  function requestRedrawAll() {
    for (const st of stages) st.dirty = true
    kick()
  }

  if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
    document.addEventListener('visibilitychange', () => {
      hidden = document.hidden === true
      if (hidden) {
        if (rafId && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(rafId)
          rafId = 0
        }
        publishPerf(null, true)
      } else {
        requestRedrawAll()
      }
    })
  }

  return {
    register(canvas) {
      const stage = {
        canvas,
        mode: null,
        directGl: null,
        ctx2d: null,
        scene: null,
        geom: null,
        tessCache: new Map(),
        visible: isCanvasLive(canvas),
        dirty: true,
        dpr: 1,
        io: null,
        ro: null,
      }
      const syncVis = (intersecting) => {
        const next = intersecting !== false && isCanvasLive(canvas)
        if (stage.visible !== next) {
          stage.visible = next
          if (next) {
            stage.dirty = true
            kick()
          } else if (!needsLoop() && rafId && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(rafId)
            rafId = 0
            publishPerf(null, true)
          }
        }
      }
      if (typeof IntersectionObserver !== 'undefined' && canvas) {
        try {
          stage.io = new IntersectionObserver((entries) => {
            const entry = entries && entries[0]
            if (!entry) return
            syncVis(entry.isIntersecting)
          })
          stage.io.observe(canvas)
        } catch (error) { /* 忽略不可用环境 */ }
      }
      if (typeof ResizeObserver !== 'undefined' && canvas) {
        try {
          stage.ro = new ResizeObserver(() => syncVis(true))
          stage.ro.observe(canvas)
        } catch (error) { /* 忽略不可用环境 */ }
      }
      stages.add(stage)
      return {
        update(scene) {
          stage.scene = scene
          stage.geom = buildStageGeometry(scene, stage.tessCache)
          stage.dirty = true
          if (isCanvasLive(canvas)) stage.visible = true
          kick()
        },
        destroy() {
          cleanupStage(stage)
          if (stages.size === 0 && rafId && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(rafId)
            rafId = 0
            publishPerf(null, true)
          }
        },
      }
    },
    getMode() {
      const ver = activeWebglVersion()
      return ver && !glBroken ? 'webgl' : 'canvas2d'
    },
  }
}

function getStageEngine() {
  if (!sharedEngine) sharedEngine = createSharedStageEngine()
  return sharedEngine
}
