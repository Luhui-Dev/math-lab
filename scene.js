import {
  CanvasTexture, Color, DoubleSide, Mesh, MeshStandardMaterial,
  OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, SphereGeometry,
  HemisphereLight, DirectionalLight, SRGBColorSpace, WebGLRenderer,
} from "three";

// Fixed print layer in the same 1200 × 400 coordinate system as the camera.
function print(arc) {
  const paper = document.createElement("canvas");
  paper.width = 2400;
  paper.height = 800;
  const ctx = paper.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = "#ffeaca";
  ctx.fillRect(0, 0, 1200, 400);
  function circle(x, y, r, color) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    if (color) {
      ctx.fillStyle = color;
      ctx.fill();
    } else ctx.stroke();
  }
  function line(x, y, u, v) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.stroke();
  }
  ctx.strokeStyle = "#25355088";
  ctx.lineWidth = .7;
  const cx = arc ? 875 : 1010, cy = arc ? 203 : 134;
  ctx.setLineDash([1, 3]);
  circle(cx, cy, 154);
  circle(cx, cy, 184);
  circle(789, 361, 248);
  circle(789, 361, 212);
  ctx.setLineDash([]);
  for (let i = 0; i < 120; i++) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(i * Math.PI / 60);
    line(136, 0, i % 10 ? 139 : 146, 0);
    ctx.restore();
  }
  for (const [x,y] of [[22,22],[1178,22],[22,378],[1178,378],[596,157],[789,113]]) {
    line(x - 9, y, x + 9, y);
    line(x, y - 9, x, y + 9);
  }
  if (!arc) circle(cx, cy, 106, "#f43513");
  circle(789, 113, 3, "#183baa");
  circle(596, 157, 2, "#f43513");
  const pixels = ctx.getImageData(0, 0, 2400, 800);
  let seed = 47;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    const noise = seed / 2147483648 * 10 - (seed % 113 === 0 ? 29 : 0);
    for (let c = 0; c < 3; c++) pixels.data[i+c] += noise;
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new CanvasTexture(paper);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const vertexShader = `
  uniform float time, arc;
  varying vec2 grid;
  varying float weight;
  void main() {
    float u = uv.x, v = uv.y;
    float z = (v - .5) * 520.;
    float x, y;
    if (arc < .5) {
      x = u * 1560. - 150. - z * .33;
      float a = x - 843. + z * .41 - 46. * sin(time);
      float b = z + 126. - 34. * cos(time);
      float peak = 198. * exp(-a*a/20400. - b*b/22800.);
      float swell = 50. * sin(x*.015 + z*.012 - time) + 27. * cos(x*.009 - z*.018 + time*.7);
      float coast = smoothstep(100., 780., x);
      y = -46. + coast * (127. + peak + swell) - z * .32 - 102. * smoothstep(145., 260., z);
      grid = vec2(u * 108., v * 72.);
      weight = smoothstep(160., 610., x) * smoothstep(0., .11, v);
    } else {
      float t = 2. * u - 1.;
      x = 875. + t * 540. + z * .29;
      y = 99. + t*t*730. - z*.44 + z*z*.00075;
      grid = vec2(u * 66., v * 62.);
      weight = .92;
    }
    gl_Position = projectionMatrix * modelViewMatrix * vec4(x - 600., y - 200., z, 1.);
  }
`;
const fragmentShader = `
  uniform float arc, scale;
  varying vec2 grid;
  varying float weight;
  void main() {
    vec2 d = abs(fract(grid - .5) - .5) / max(fwidth(grid), vec2(.0001));
    vec2 ink = 1. - smoothstep(vec2(.0), vec2(1.03, 1.38) * scale, d);
    float line = max(ink.x * .66, ink.y);
    vec3 color = mix(vec3(.045,.17,.68), vec3(.93,.19,.046), arc);
    gl_FragColor = vec4(color, weight * (.035 + line * .65));
  }
`;

export function createScene(canvas, initial) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "low-power" });
  const camera = new OrthographicCamera(-600, 600, 200, -200, 1, 2400);
  camera.position.z = 1200;
  const scene = new Scene();
  const uniforms = { time: {value: 0}, arc: {value: initial}, scale: {value: 1} };
  const material = new ShaderMaterial({
    vertexShader, fragmentShader, uniforms,
    transparent: true, depthWrite: false, side: DoubleSide,
  });
  material.forceSinglePass = true;
  const sheet = new Mesh(new PlaneGeometry(1, 1, 280, 128), material);
  sheet.frustumCulled = false;
  const bead = new Mesh(new SphereGeometry(51, 64, 48),
    new MeshStandardMaterial({color: new Color("#173daf"), roughness: .55}));
  const key = new DirectionalLight(0xfff6dc, 3.1);
  key.position.set(-3, 5, 2);
  scene.add(sheet, bead, key, new HemisphereLight(0xfffbfa, 0x495acf, 1.15));
  const backgrounds = [];
  let targetX = 0, targetY = 0;
  function select(n) {
    scene.background = backgrounds[n] ??= print(n);
    uniforms.arc.value = n;
    bead.visible = !!n;
    uniforms.time.value = 0;
  }
  select(initial);
  return {
    select,
    aim(x, y) { targetX = x; targetY = y; },
    draw(dt) {
      const width = Math.min(2600, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2)));
      if (canvas.width !== width) {
        renderer.setSize(width, Math.round(width / 3), false);
        uniforms.scale.value = Math.max(.72, width / 1200);
      }
      const time = uniforms.time.value += dt * .43;
      sheet.rotation.y += (targetX * .31 - sheet.rotation.y) * dt * 4;
      sheet.rotation.x += (targetY * .22 - sheet.rotation.x) * dt * 4;
      // Follow the central parabola, offset along its normal by the ball radius.
      const t = .51 * Math.sin(time - .68);
      const slope = 1460 * t / 540;
      const dy = 51 / Math.hypot(1, slope);
      bead.position.set(275 + t*540 - dy*slope, -101 + t*t*730.+ dy, 0);
      bead.position.applyEuler(sheet.rotation);
      renderer.render(scene, camera);
    },
    dispose() {
      for (const obj of [sheet, bead]) {
        obj.geometry.dispose();
        obj.material.dispose();
      }
      backgrounds.forEach(texture => texture.dispose());
      renderer.dispose();
    },
  };
}
