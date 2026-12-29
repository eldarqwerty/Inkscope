// The stack of contracts on the home page, drawn with WebGL under the real HTML text.
// Loaded on its own after the text (see HeroDoc.jsx). The model and its light are made in
// Blender by scripts/hero-3d/stack.py, so here every point already has its final colour.
import { Camera, Geometry, Mesh, Plane, Program, Renderer, Texture, Transform, Vec3 } from 'ogl';
import gsap from 'gsap';
import modelUrl from '../assets/hero/stack.glb?url';
import shadowUrl from '../assets/hero/shadow.webp?url';

const paperVertex = `
attribute vec3 position; attribute vec4 color;
uniform mat4 modelViewMatrix, projectionMatrix;
varying vec3 vPos; varying vec3 vLight;
void main() { vPos = position; vLight = color.rgb; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const shadowVertex = `
attribute vec3 position; attribute vec2 uv;
uniform mat4 modelViewMatrix, projectionMatrix;
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

// The light is stored linear, the screen wants sRGB. The noise is the grain of the paper.
const paperFragment = `
precision highp float;
uniform float uAlpha, uShade;
varying vec3 vPos; varying vec3 vLight;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  vec3 c = pow(vLight * uShade, vec3(1.0 / 2.2));
  c += (noise(vPos.xy * 150.0) + noise(vPos.xy * 43.0) - 1.0) * 0.007;
  gl_FragColor = vec4(clamp(c, 0.0, 1.0) * uAlpha, uAlpha);
}`;

const shadowFragment = `
precision highp float;
uniform sampler2D tMap; uniform float uAlpha; varying vec2 vUv;
void main() {
  vec2 d = min(vUv, 1.0 - vUv);
  float a = max(texture2D(tMap, vUv).a - 0.04, 0.0) * smoothstep(0.0, 0.14, min(d.x, d.y)) * uAlpha;
  gl_FragColor = vec4(vec3(0.07, 0.065, 0.06) * a, a);
}`;

const FOV = 12.1;
const rad = Math.PI / 180;

/** Reads what stack.py writes: named meshes with 16-bit positions and colours. */
function readModel(buffer) {
  const view = new DataView(buffer);
  const length = view.getUint32(12, true);
  const doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length)));
  const start = 28 + length;
  const arrays = { 5122: Int16Array, 5123: Uint16Array };
  const read = index => {
    const a = doc.accessors[index];
    const v = doc.bufferViews[a.bufferView];
    const Type = arrays[a.componentType];
    return { data: new Type(buffer, start + v.byteOffset, v.byteLength / 2), type: a.componentType, normalized: !!a.normalized, stride: v.byteStride || 0, count: a.count };
  };
  const parts = Object.fromEntries(doc.nodes.map(node => {
    const { attributes, indices } = doc.meshes[node.mesh].primitives[0];
    return [node.name, { position: read(attributes.POSITION), color: read(attributes.COLOR_0), index: read(indices), scale: node.scale[0] }];
  }));
  return { parts, ...doc.extras };
}

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
}

/** The CSS matrix that puts a flat w by h box onto four points of the screen. */
function matrix3d(w, h, [tl, tr, br, bl]) {
  const dx1 = tr[0] - br[0], dx2 = bl[0] - br[0], dx3 = tl[0] - tr[0] + br[0] - bl[0];
  const dy1 = tr[1] - br[1], dy2 = bl[1] - br[1], dy3 = tl[1] - tr[1] + br[1] - bl[1];
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const k = (dx1 * dy3 - dx3 * dy1) / det;
  const m = [
    (tr[0] - tl[0] + g * tr[0]) / w, (tr[1] - tl[1] + g * tr[1]) / w, 0, g / w,
    (bl[0] - tl[0] + k * bl[0]) / h, (bl[1] - tl[1] + k * bl[1]) / h, 0, k / h,
    0, 0, 1, 0, tl[0], tl[1], 0, 1,
  ];
  return `matrix3d(${m.map(n => +n.toFixed(8)).join()})`;
}

/** stack: the element with the sheets. onFail: called when this device can not keep up. */
export async function createStack(stack, onFail) {
  const [model, image] = await Promise.all([
    fetch(modelUrl).then(r => { if (!r.ok) throw new Error('model ' + r.status); return r.arrayBuffer(); }).then(readModel),
    loadImage(shadowUrl),
  ]);
  const [W, H, top] = model.sheet;

  const renderer = new Renderer({ alpha: true, antialias: true, premultipliedAlpha: true, dpr: Math.min(window.devicePixelRatio || 1, 2) });
  const { gl } = renderer;
  const canvas = gl.canvas;
  canvas.className = 'hd-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  gl.clearColor(0, 0, 0, 0);

  const scene = new Transform();
  const turn = new Transform();     // the whole stack
  const size = new Transform();     // stretched to the height the text needs
  turn.setParent(scene);
  size.setParent(turn);

  const blend = program => { program.setBlendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); return program; };
  const shadow = new Mesh(gl, {
    geometry: new Plane(gl, { width: model.shadow, height: model.shadow }),
    program: blend(new Program(gl, {
      vertex: shadowVertex, fragment: shadowFragment, transparent: true, depthWrite: false,
      uniforms: { tMap: { value: new Texture(gl, { image, generateMipmaps: false, minFilter: gl.LINEAR }) }, uAlpha: { value: 1 } },
    })),
  });
  shadow.position.z = -0.004;
  shadow.renderOrder = -1;
  shadow.setParent(size);

  const sheets = {};
  for (const [name, part] of Object.entries(model.parts)) {
    const mesh = new Mesh(gl, {
      geometry: new Geometry(gl, {
        position: { size: 3, ...part.position },
        color: { size: 4, ...part.color },
        index: { data: part.index.data },
      }),
      program: blend(new Program(gl, { vertex: paperVertex, fragment: paperFragment, transparent: true, cullFace: false, uniforms: { uAlpha: { value: 1 }, uShade: { value: 1 } } })),
      frustumCulled: false,
      renderOrder: name === 'top' ? 2 : 1,
    });
    mesh.scale.set(part.scale);
    mesh.setParent(size);
    sheets[name] = mesh;
  }

  // From the front left, like a person at a desk. The same camera as in stack.py.
  const camera = new Camera(gl, { fov: FOV, near: 8, far: 24 });
  const [tilt, around, roll, far] = [25 * rad, -17 * rad, 5 * rad, 14.9];
  const target = new Vec3(0.04, -0.06, 0.1);
  const back = new Vec3(Math.sin(tilt) * Math.sin(around), -Math.sin(tilt) * Math.cos(around), Math.cos(tilt));
  const right = new Vec3(0, 1, 0).cross(back).normalize();
  const up = new Vec3().copy(back).cross(right);
  camera.position.copy(back).scale(far).add(target);
  camera.up.copy(up).scale(Math.cos(roll)).add(right.scale(Math.sin(roll)));
  camera.lookAt(target);

  const pose = { away: 0, fly: 0 };
  let box = null;

  function place() {
    const { away, fly } = pose;
    turn.rotation.set(0.1 * away, -0.05 * away, -0.17 * away);
    turn.position.z = 0.16 * away;
    shadow.position.z = -0.004 - 0.16 * away;
    shadow.program.uniforms.uAlpha.value = 1 - 0.3 * away;
    const sheet = sheets.top;
    sheet.position.set(0.5 * fly, 0.16 * fly, 0.7 * fly);
    sheet.rotation.set(-0.12 * fly, 0.1 * fly, -0.2 * fly);
    sheet.program.uniforms.uAlpha.value = Math.min(1, (1 - fly) * 2.6);
    sheets.under.program.uniforms.uShade.value = 1 - 0.07 * (1 - fly);
    scene.updateMatrixWorld();
  }

  /** A point of the top sheet, in canvas pixels. y goes down from the upper edge, in sheet widths. */
  function onScreen(x, y) {
    const s = sheets.top.scale.x;
    const p = new Vec3(x / s, (H / 2 - y / size.scale.y) / s, top / s);
    p.applyMatrix4(sheets.top.worldMatrix).applyMatrix4(camera.projectionViewMatrix);
    return [(p.x + 1) / 2 * box.width, (1 - p.y) / 2 * box.height];
  }

  const bounds = points => {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  };

  /** Sets the size so that the resting sheet fills the place the flat one had. */
  function fit() {
    const paper = stack.querySelector('.hd-sheet[aria-hidden=false] .hd-paper');
    const [w, h] = [stack.clientWidth, stack.clientHeight];
    if (!paper || !w || !h) return;
    const side = Math.round(w * 0.24), above = 56, below = 90;
    box = { width: w + side * 2, height: h + above + below, side, above, paper: { x: paper.offsetLeft, y: paper.offsetTop, w: paper.offsetWidth, h: paper.offsetHeight } };
    renderer.setSize(box.width, box.height);
    canvas.style.left = -side + 'px';
    canvas.style.top = -above + 'px';

    const now = { ...pose };
    Object.assign(pose, { away: 0, fly: 0 });
    camera.perspective({ aspect: box.width / box.height });
    camera.updateMatrixWorld();
    const goal = { x: side - w * 0.012, y: above, w: w * 0.995, h: h - 58 };
    let rect;
    for (let i = 0; i < 8; i++) {
      place();
      const tall = H * size.scale.y;
      rect = bounds([onScreen(-W / 2, 0), onScreen(W / 2, 0), onScreen(W / 2, tall), onScreen(-W / 2, tall)]);
      if (i < 7) size.scale.y *= (goal.h / goal.w) / (rect.h / rect.w);
    }
    // Move and scale the finished picture, the perspective stays the same.
    const k = goal.w / rect.w;
    const tx = (2 * (goal.x - rect.x * k) + box.width * (k - 1)) / box.width;
    const ty = -(2 * (goal.y - rect.y * k) + box.height * (k - 1)) / box.height;
    const m = camera.projectionMatrix;
    for (let c = 0; c < 4; c++) {
      m[c * 4] = m[c * 4] * k + tx * m[c * 4 + 3];
      m[c * 4 + 1] = m[c * 4 + 1] * k + ty * m[c * 4 + 3];
    }
    camera.updateMatrixWorld();
    Object.assign(pose, now);
    draw();
  }

  function draw() {
    if (!box) return;
    place();
    renderer.render({ scene, camera });
    const { paper, side, above } = box;
    const high = paper.h * W / paper.w;
    const corners = [[-W / 2, 0], [W / 2, 0], [W / 2, high], [-W / 2, high]].map(([x, y]) => {
      const p = onScreen(x, y);
      return [p[0] - side - paper.x, p[1] - above - paper.y];
    });
    stack.style.setProperty('--hd-lay', matrix3d(paper.w, paper.h, corners));
  }

  let motion = null;
  let stopped = false;
  const observer = new ResizeObserver(fit);
  function fail() {
    if (!stopped) onFail();
  }
  canvas.addEventListener('webglcontextlost', fail);

  /** Too slow to be calm: say so while the first motion is still running. */
  function watchSpeed() {
    const gaps = [];
    let last = 0;
    const tick = now => {
      if (stopped || document.hidden) return;
      if (last) gaps.push(now - last);
      last = now;
      if (gaps.length < 14) return void requestAnimationFrame(tick);
      if (gaps.sort((a, b) => a - b)[7] > 70) fail();
    };
    requestAnimationFrame(tick);
  }

  return {
    start() {
      stack.prepend(canvas);
      pose.away = 1;
      fit();
      observer.observe(stack);
      motion = gsap.to(pose, { away: 0, duration: 1.5, ease: 'power3.out', onUpdate: draw });
      watchSpeed();
    },
    /** A new contract is laid on top. */
    change() {
      motion?.kill();
      pose.away = 0;
      pose.fly = 1;
      draw();
      motion = gsap.to(pose, { fly: 0, duration: 0.7, ease: 'power3.out', onUpdate: draw });
    },
    destroy() {
      stopped = true;
      motion?.kill();
      observer.disconnect();
      canvas.remove();
      stack.style.removeProperty('--hd-lay');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
