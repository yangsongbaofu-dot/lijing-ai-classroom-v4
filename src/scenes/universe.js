import * as THREE from 'three';

const points = {
  task: {
    title: '任务要求', kind: '输入', tone: 'blue', xyz: [-6.25, 0.3, 1.2],
    description: '把实际要完成的交付物和手头已确认的条件列清楚，模型才有依据起草。',
    example: '共享修理日招募稿。周六 14:00–15:30，面向 40 名居民，只接衣物与小型非电器。',
    check: '已知事实写进输入，场地一栏明确写「待确认」。',
    flat: [15, 56], label: 'bottom',
  },
  model: {
    title: '语言模型', kind: '生成与整理', tone: 'mint', xyz: [-0.6, 1.28, 0.2],
    description: '读懂文字要求并生成下一段内容。能起草、摘要和整理，但输出仍需核查。',
    example: '把活动事实改写为居民微信群招募短帖。',
    check: '逐项回看原始事实。流畅的文案也可能把未知信息写成事实。',
    flat: [45, 49], label: 'bottom',
  },
  source: {
    title: '公开来源', kind: '检索工具', tone: 'blue', xyz: [3.65, 0.45, -3.35],
    description: '通过搜索找到可以打开、可以追溯的外部线索。',
    example: '查询街道公开通知，记录活动室公告的链接、日期和适用时段。',
    check: '公告只证明页面所写的内容。空闲和可借用要请场地负责人确认。',
    flat: [73, 15], label: 'top',
  },
  sheet: {
    title: '结构化表格', kind: '整理工具', tone: 'blue', xyz: [2.75, 0.08, 4.1],
    description: '把同类信息固定到各列，再用筛选和公式查空岗、时间冲突。',
    example: '用「时段｜岗位｜志愿者代号｜检查结果」登记 4 名志愿者。',
    check: '每个岗位都有负责人，同一个人同一时段只有一个岗位。',
    flat: [69, 83], label: 'bottom',
  },
  person: {
    title: '人工确认', kind: '责任与发布', tone: 'amber', xyz: [6.95, 0.22, 0.8],
    description: '由有权限的人核实真实状态，决定草稿能否发布。',
    example: '活动负责人向场地管理方确认并记录日期，再补齐群公告。',
    check: '能指出确认人、确认时间和待解决事项，才进入发布环节。',
    flat: [89, 53], label: 'bottom',
  },
};

const tasks = {
  draft: {
    name: '起草招募', path: ['task', 'model', 'person'],
    heading: '先让模型写一份草稿。',
    reason: '时间、人数和活动范围已经给定，语言模型能把这些事实改写成居民容易读懂的文字。',
    example: '请为共享修理日写一则微信群招募帖。场地用「待确认」，只接衣物与小型非电器。',
    mistake: '草稿自行填上场地，或把衣物修补写成电器维修。',
    check: '回对时间、名额、接收范围和场地状态，发布前由负责人确认。',
  },
  verify: {
    name: '核实场地', path: ['task', 'model', 'source', 'person'],
    heading: '查到的是线索，确认才是结论。',
    reason: '场地状态属于会变化的外部事实。模型可以拟搜索词，检索工具提供出处，管理方确认当日是否可借。',
    example: '找街道活动室的公开公告，记录链接和日期，请管理方确认周六 14:00–15:30 的场地。',
    mistake: '把过往活动公告当成这次场地已预约的凭证。',
    check: '有明确的负责人答复和确认时间。证据缺失时保留「待确认」。',
  },
  roster: {
    name: '整理排班', path: ['task', 'model', 'sheet', 'person'],
    heading: '把排班放进可检查的表。',
    reason: '人、时段、岗位需要逐行比较。用模型提出安排，再用表格检出缺岗和重叠。',
    example: '让 4 名志愿者使用代号，依次填写时段、岗位和负责人。',
    mistake: '只有一段顺畅的排班说明，没发现某人同时在签到和修理台值守。',
    check: '所有时段有人负责，时间不重叠，表里没有个人联系方式。',
  },
};

const edges = [
  ['task', 'model'],
  ['model', 'source'],
  ['model', 'sheet'],
  ['model', 'person'],
  ['source', 'person'],
  ['sheet', 'person'],
];

const colors = {
  mint: { light: 0x9ef2d5, shade: 0x2a8e82 },
  blue: { light: 0xadd6ef, shade: 0x3f7089 },
  amber: { light: 0xffcb89, shade: 0xb67f45 },
};

function routeIncludes(task, from, to) {
  const index = task.path.indexOf(from);
  return index >= 0 && task.path[index + 1] === to;
}

function writeDetails(pane, task, selected) {
  if (selected) {
    const item = points[selected];
    pane.innerHTML = `
      <p class="universe__eyebrow" data-tone="${item.tone}">${item.kind}</p>
      <h3>${item.title}</h3>
      <p class="universe__summary">${item.description}</p>
      <dl class="universe__details">
        <div><dt>活动里怎么用</dt><dd>${item.example}</dd></div>
        <div><dt>怎样检查</dt><dd>${item.check}</dd></div>
      </dl>
      <button class="universe__return" type="button" data-atlas-return><span aria-hidden="true">↶</span> 返回推荐路径</button>
    `;
    return;
  }

  const path = task.path.map(key => `<li data-tone="${points[key].tone}">${points[key].title}</li>`).join('');
  pane.innerHTML = `
    <p class="universe__eyebrow">推荐路径</p>
    <h3>${task.heading}</h3>
    <p class="universe__summary">${task.reason}</p>
    <ol class="universe__route" aria-label="推荐工具使用顺序">${path}</ol>
    <dl class="universe__details">
      <div><dt>活动里怎么用</dt><dd>${task.example}</dd></div>
      <div><dt>常见错误</dt><dd>${task.mistake}</dd></div>
      <div><dt>怎样算合格</dt><dd>${task.check}</dd></div>
    </dl>
  `;
}

function lineBetween(a, b, material) {
  return new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), material);
}

function ring(radius, color, options = {}) {
  const { start = 0, length = Math.PI * 2, y = 0, opacity = 1 } = options;
  const vertices = [];
  const steps = Math.ceil(length * 20);
  for (let i = 0; i <= steps; i += 1) {
    const angle = start + i / steps * length;
    vertices.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(vertices);
  return new THREE.Line(geometry, new THREE.LineBasicMaterial({
    color, opacity, transparent: opacity < 1,
  }));
}

function addGround(scene) {
  const ground = new THREE.Group();
  const grid = new THREE.GridHelper(19, 26, 0x3d646b, 0x28464e);
  grid.scale.z = 0.53;
  grid.position.y = -1.47;
  grid.material.transparent = true;
  grid.material.opacity = 0.38;
  ground.add(grid);

  const rings = [[2.55, 0x386b6c], [4.45, 0x315a62], [6.6, 0x31535e], [8.6, 0x486972]];
  for (const [radius, color] of rings) {
    const guide = ring(radius, color, { y: -1.42, opacity: 0.74 });
    guide.scale.z = 0.59;
    ground.add(guide);
  }

  const tickMaterial = new THREE.LineBasicMaterial({ color: 0x4d7078 });
  const longTick = new THREE.LineBasicMaterial({ color: 0x72969b });
  for (let tick = 0; tick < 64; tick += 1) {
    const angle = tick * Math.PI / 32;
    const long = tick % 8 === 0;
    const inner = long ? 8.25 : 8.43;
    const outer = long ? 8.85 : 8.66;
    const start = new THREE.Vector3(Math.cos(angle) * inner, -1.41, Math.sin(angle) * inner * 0.59);
    const end = new THREE.Vector3(Math.cos(angle) * outer, -1.41, Math.sin(angle) * outer * 0.59);
    ground.add(lineBetween(start, end, long ? longTick : tickMaterial));
  }
  scene.add(ground);
}

function createNode(key, data) {
  const group = new THREE.Group();
  const art = new THREE.Group();
  const palette = colors[data.tone];
  const body = new THREE.MeshStandardMaterial({
    color: palette.shade, metalness: 0.36, roughness: 0.36, emissive: palette.shade, emissiveIntensity: 0.2,
  });
  const bright = new THREE.MeshStandardMaterial({
    color: palette.light, metalness: 0.28, roughness: 0.32, emissive: palette.light, emissiveIntensity: 0.15,
  });
  const outline = new THREE.LineBasicMaterial({ color: palette.light, transparent: true, opacity: 0.76 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x233e49, metalness: 0.5, roughness: 0.54 });
  group.position.set(...data.xyz);
  group.add(art);

  const mesh = (geometry, material = body, x = 0, y = 0, z = 0, wire = false) => {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    if (wire) object.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 22), outline));
    art.add(object);
    return object;
  };

  const footRadius = key === 'model' ? 1.93 : 0.81;
  const floor = -1.36 - group.position.y;
  mesh(new THREE.CylinderGeometry(footRadius, footRadius * 1.04, 0.07, 48), baseMat, 0, floor, 0);
  const halo = ring(footRadius * 1.12, palette.light, { y: floor + 0.04, opacity: 0.44 });
  group.add(halo);
  group.add(lineBetween(
    new THREE.Vector3(0, floor + 0.08, 0),
    new THREE.Vector3(0, -0.45, 0),
    new THREE.LineBasicMaterial({ color: palette.light, transparent: true, opacity: 0.34 }),
  ));
  for (const child of [...art.children]) {
    if (child.position.y <= floor + 0.02) group.attach(child);
  }

  if (key === 'model') {
    mesh(new THREE.IcosahedronGeometry(1.27, 0), body, 0, 0, 0, true);
    mesh(new THREE.IcosahedronGeometry(0.65, 0), bright, 0, 0, 0, true);
    const cage = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.55, 0)), outline);
    cage.rotation.set(0.17, 0.32, 0.23);
    art.add(cage);
    for (const [radius, angle, color] of [[1.82, -0.28, 0xa5e3c9], [1.99, 0.57, 0x729bab]]) {
      const orbit = ring(radius, color, { start: 0.28, length: Math.PI * 1.69, opacity: 0.85 });
      orbit.rotation.z = angle;
      art.add(orbit);
    }
    art.rotateY(0.32);
  } else if (key === 'task') {
    const document = new THREE.Group();
    document.rotation.set(-0.15, -0.35, -0.08);
    art.add(document);
    const shapes = [
      [1.02, 1.16, 0.18, 0, 0.01, -0.1, body],
      [0.93, 1.13, 0.1, 0.15, 0.08, -0.27, body],
      [0.51, 0.052, 0.023, -0.11, 0.29, 0.004, bright],
      [0.64, 0.045, 0.023, -0.05, 0.08, 0.004, bright],
      [0.42, 0.045, 0.023, -0.16, -0.11, 0.004, bright],
    ];
    for (const [w, h, depth, x, y, z, material] of shapes) {
      const shape = mesh(new THREE.BoxGeometry(w, h, depth), material, x, y, z, depth > 0.09);
      document.add(shape);
    }
  } else if (key === 'source') {
    mesh(new THREE.IcosahedronGeometry(0.58, 1), body);
    const latitude = ring(0.66, palette.light, { opacity: 0.9 });
    art.add(latitude);
    for (const angle of [0.4, 1.65, 2.65]) {
      const meridian = ring(0.665, palette.light, { opacity: 0.79 });
      meridian.rotation.set(Math.PI / 2, angle, 0, 'YXZ');
      art.add(meridian);
    }
    art.rotation.z = 0.31;
  } else if (key === 'sheet') {
    mesh(new THREE.BoxGeometry(1.37, 0.14, 1.1), body, 0, 0, 0, true);
    for (let row = 0; row < 3; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        const height = 0.1 + ((col + row * 2) % 4) * 0.095;
        mesh(new THREE.BoxGeometry(0.29, height, 0.24), col === 0 ? bright : body,
          (col - 1) * 0.38, height / 2 + 0.06, (row - 1) * 0.32, true);
      }
    }
    art.rotation.set(0.17, -0.32, 0.12);
  } else {
    const seal = mesh(new THREE.CylinderGeometry(0.61, 0.61, 0.29, 8), body, 0, 0.03, 0, true);
    seal.rotation.x = Math.PI / 2;
    const check = [
      new THREE.Vector3(-0.28, 0, 0.17),
      new THREE.Vector3(-0.07, -0.19, 0.17),
      new THREE.Vector3(0.3, 0.24, 0.17),
    ];
    const path = new THREE.CurvePath();
    for (let i = 1; i < check.length; i += 1) path.add(new THREE.LineCurve3(check[i - 1], check[i]));
    mesh(new THREE.TubeGeometry(path, 14, 0.046, 6, false), bright);
    art.rotation.set(-0.12, 0.1, 0.09);
  }

  art.traverse(object => { object.userData.atlasNode = key; });
  return { group, art, halo, body, bright, outline };
}

function createRoute(from, to) {
  const start = new THREE.Vector3(...points[from].xyz);
  const end = new THREE.Vector3(...points[to].xyz);
  const arc = (from === 'model' && to === 'person') ? -1.9 : 0.75;
  const mid = start.clone().lerp(end, 0.5);
  mid.y += arc;
  if (from === 'model' && to === 'source') mid.z -= 0.33;
  const path = new THREE.QuadraticBezierCurve3(start, mid, end);
  const geometry = new THREE.BufferGeometry().setFromPoints(path.getPoints(80));
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({
    color: 0x507486, transparent: true, opacity: 0.34,
  }));
  const ribbon = new THREE.Mesh(
    new THREE.TubeGeometry(path, 48, 0.022, 5, false),
    new THREE.MeshBasicMaterial({ color: 0x9eeccf, transparent: true, opacity: 0.74 }),
  );
  const signal = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 10, 7),
    new THREE.MeshBasicMaterial({ color: to === 'person' ? 0xffcf8d : 0xd2ffeb }),
  );
  ribbon.visible = false;
  signal.visible = false;
  return { from, to, path, line, ribbon, signal, active: false, changedAt: 0 };
}

function mountMap(stage, labels, selectNode, fallback, reduced) {
  const viewport = stage.querySelector('.universe__viewport');
  const canvas = stage.querySelector('canvas');
  let renderer;
  try {
    const context = canvas.getContext('webgl2', { antialias: true, alpha: true });
    if (!context) return null;
    renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, alpha: true });
  } catch {
    return null;
  }

  renderer.setClearColor(0x132934, 0);
  renderer.setPixelRatio(Math.min(1.75, window.devicePixelRatio || 1));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-9, 9, 4.5, -4.5, 0.1, 80);
  const cameraTarget = new THREE.Vector3(0.2, -0.06, 0);
  const defaultView = { yaw: 0.085, pitch: 0.46, zoom: 1 };
  const wanted = { ...defaultView };
  const current = { ...defaultView };
  const tint = new THREE.HemisphereLight(0xbfddeb, 0x284553, 2.24);
  const key = new THREE.DirectionalLight(0xe1fff6, 2.65);
  const fill = new THREE.DirectionalLight(0xa4c9ff, 1.1);
  key.position.set(-4, 8, 6);
  fill.position.set(7, 3, -5);
  scene.add(tint, key, fill);
  addGround(scene);

  const nodes = Object.fromEntries(Object.entries(points).map(([id, data]) => {
    const node = createNode(id, data);
    scene.add(node.group);
    return [id, node];
  }));
  const routes = edges.map(([from, to]) => {
    const route = createRoute(from, to);
    scene.add(route.line, route.ribbon, route.signal);
    return route;
  });

  let width = 0;
  let height = 0;
  let task;
  let frameId;
  let idle = true;
  const vector = new THREE.Vector3();
  const pointer = new THREE.Vector2();
  const ray = new THREE.Raycaster();
  let capture;

  function resize() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!width || !height) return;
    const halfWidth = 9.6;
    const halfHeight = Math.max(3.85, halfWidth * height / width);
    camera.left = -halfHeight * width / height;
    camera.right = halfHeight * width / height;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    renderer.setSize(width, height, false);
    if (reduced.matches || idle) render(performance.now());
  }

  function updateCamera() {
    const ratio = reduced.matches ? 1 : 0.145;
    current.yaw += (wanted.yaw - current.yaw) * ratio;
    current.pitch += (wanted.pitch - current.pitch) * ratio;
    current.zoom += (wanted.zoom - current.zoom) * ratio;
    camera.position.set(
      25 * Math.sin(current.yaw) * Math.cos(current.pitch),
      25 * Math.sin(current.pitch),
      25 * Math.cos(current.yaw) * Math.cos(current.pitch),
    ).add(cameraTarget);
    camera.lookAt(cameraTarget);
    camera.zoom = current.zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    canvas.dataset.atlasCamera = [current.yaw, current.pitch, current.zoom].map(number => number.toFixed(3)).join('/');
  }

  function placeLabels() {
    for (const [id, label] of labels) {
      const data = points[id];
      vector.copy(nodes[id].group.position);
      vector.y += data.label === 'top' ? 0.9 : (id === 'model' ? -1.49 : -0.75);
      vector.project(camera);
      const x = Math.max(47, Math.min(width - 47, (vector.x + 1) * width / 2));
      const y = Math.max(30, Math.min(height - 37, (1 - vector.y) * height / 2));
      label.style.setProperty('--atlas-x', `${x}px`);
      label.style.setProperty('--atlas-y', `${y}px`);
    }
  }

  function render(now) {
    if (!width || !height) return;
    updateCamera();
    for (const route of routes) {
      if (!route.active) continue;
      const elapsed = now - route.changedAt;
      const travelDuration = 540;
      const routeDuration = travelDuration * (task.path.length - 1);
      const delay = task.path.indexOf(route.from) * travelDuration;
      const entry = Math.max(0, Math.min(1, (elapsed - delay) / travelDuration));
      route.ribbon.material.opacity = reduced.matches ? 0.78 : entry * 0.84;
      const progress = ((elapsed % (routeDuration + 2950)) - delay) / travelDuration;
      route.signal.visible = !reduced.matches && progress >= 0 && progress < 1;
      if (route.signal.visible) route.path.getPointAt(progress, route.signal.position);
    }
    const core = nodes.model.art;
    core.rotation.y = reduced.matches ? 0.32 : 0.32 + Math.sin(now / 3600) * 0.18;
    renderer.render(scene, camera);
    placeLabels();
  }

  function animate(now) {
    if (!idle && !reduced.matches) render(now);
    frameId = requestAnimationFrame(animate);
  }

  function navigate() {
    if (reduced.matches || idle) render(performance.now());
  }

  function zoom(direction) {
    wanted.zoom = Math.min(1.56, Math.max(0.73, wanted.zoom * direction));
    navigate();
  }

  function reset() {
    Object.assign(wanted, defaultView);
    navigate();
  }

  function move(dx, dy) {
    wanted.yaw = THREE.MathUtils.clamp(wanted.yaw - dx * 0.006, -0.72, 0.72);
    wanted.pitch = THREE.MathUtils.clamp(wanted.pitch + dy * 0.005, 0.18, 1.03);
    navigate();
  }

  function update(activeTask, selection) {
    const changed = task !== activeTask;
    task = activeTask;
    for (const route of routes) {
      route.active = routeIncludes(task, route.from, route.to);
      route.ribbon.visible = route.active;
      route.line.material.opacity = route.active ? 0.58 : 0.32;
      route.signal.visible = false;
      if (changed) route.changedAt = performance.now();
    }
    for (const [id, node] of Object.entries(nodes)) {
      const active = task.path.includes(id);
      node.art.scale.setScalar(id === selection ? 1.19 : 1);
      node.body.emissiveIntensity = active ? 0.22 : 0.04;
      node.bright.emissiveIntensity = active ? 0.2 : 0.08;
      node.outline.opacity = active ? 0.84 : 0.44;
      node.halo.material.opacity = id === selection ? 0.89 : active ? 0.66 : 0.31;
    }
    if (reduced.matches || idle) render(performance.now());
  }

  function startPointer(event) {
    if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return;
    capture = { x: event.clientX, y: event.clientY, moved: false, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
  }

  function movePointer(event) {
    if (capture?.id !== event.pointerId) return;
    const dx = event.clientX - capture.x;
    const dy = event.clientY - capture.y;
    if (!capture.moved && Math.hypot(dx, dy) < 5) return;
    capture.moved = true;
    capture.x = event.clientX;
    capture.y = event.clientY;
    move(dx, dy);
  }

  function endPointer(event) {
    if (capture?.id !== event.pointerId) return;
    const targetPointer = capture;
    capture = undefined;
    if (event.type !== 'pointerup' || targetPointer.moved) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const [hit] = ray.intersectObjects(Object.values(nodes).map(node => node.art), true);
    const nodeId = hit?.object.userData.atlasNode;
    if (nodeId) selectNode(nodeId);
  }

  function keyControl(event) {
    const direction = { ArrowLeft: [-22, 0], ArrowRight: [22, 0], ArrowUp: [0, 20], ArrowDown: [0, -20] }[event.key];
    if (direction) move(...direction);
    else if (event.key === '+' || event.key === '=') zoom(1.12);
    else if (event.key === '-') zoom(1 / 1.12);
    else if (event.key === 'Home') reset();
    else return;
    event.stopPropagation();
    event.preventDefault();
  }

  const listeners = new AbortController();
  const signal = listeners.signal;
  canvas.addEventListener('pointerdown', startPointer, { signal });
  canvas.addEventListener('pointermove', movePointer, { signal });
  canvas.addEventListener('pointerup', endPointer, { signal });
  canvas.addEventListener('pointercancel', endPointer, { signal });
  canvas.addEventListener('keydown', keyControl, { signal });
  canvas.addEventListener('webglcontextlost', fallback, { signal, once: true });
  reduced.addEventListener('change', navigate, { signal });

  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(viewport);
  const intersection = new IntersectionObserver(entries => { idle = !entries[0].isIntersecting; });
  intersection.observe(stage);
  frameId = requestAnimationFrame(animate);

  return {
    update, reset, zoom,
    dispose() {
      cancelAnimationFrame(frameId);
      listeners.abort();
      sizeObserver.disconnect();
      intersection.disconnect();
      const disposed = new Set();
      scene.traverse(object => {
        for (const resource of [object.geometry, object.material]) {
          if (!resource || disposed.has(resource)) continue;
          resource.dispose();
          disposed.add(resource);
        }
      });
      renderer.dispose();
    },
  };
}

export function mountUniverse(root) {
  const element = document.createElement('section');
  element.className = 'universe';
  element.setAttribute('aria-label', 'AI 数字宇宙交互图谱');
  const taskControls = Object.entries(tasks)
    .map(([id, data]) => `<button type="button" data-atlas-task="${id}">${data.name}</button>`).join('');
  const labelsMarkup = Object.entries(points).map(([id, data]) => `
    <button type="button" class="universe__node" data-atlas-node="${id}" data-tone="${data.tone}"
      data-align="${data.label}" style="--flat-x:${data.flat[0]}%;--flat-y:${data.flat[1]}%">
      <span class="universe__node-dot" aria-hidden="true"></span>${data.title}
    </button>`).join('');
  const flatEdges = edges.map(([from, to]) => {
    const [x1, y1] = points[from].flat;
    const [x2, y2] = points[to].flat;
    const arc = from === 'model' && to === 'person' ? 16 : 0;
    return `<path data-atlas-edge="${from}:${to}" d="M${x1} ${y1} Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + arc} ${x2} ${y2}"/>`;
  }).join('');

  element.innerHTML = `
    <div class="universe__taskbar">
      <p>选择你要完成的事</p>
      <div class="universe__tasks" role="group" aria-label="共享修理日任务">${taskControls}</div>
    </div>
    <div class="universe__layout">
      <div class="universe__stage" data-atlas-mode="2d">
        <div class="universe__stage-header">
          <span>工具关系图</span><span class="universe__mode">平面视图</span>
        </div>
        <div class="universe__viewport">
          <canvas tabindex="0" aria-label="三维工具关系图，可用方向键旋转、加减键缩放、Home 键复位"></canvas>
          <svg class="universe__flat" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${flatEdges}</svg>
          <div class="universe__labels">${labelsMarkup}</div>
        </div>
        <div class="universe__controls">
          <p class="universe__hint" aria-hidden="true">拖拽看空间关系 · 点击节点看职责</p>
          <div class="universe__camera-actions" role="group" aria-label="视角控制">
            <button type="button" data-atlas-action="out" aria-label="缩小" title="缩小">−</button>
            <button type="button" data-atlas-action="in" aria-label="放大" title="放大">+</button>
            <button type="button" data-atlas-action="reset">重置视角</button>
          </div>
        </div>
      </div>
      <div class="universe__panel" aria-live="polite" aria-atomic="true"></div>
    </div>`;

  root.append(element);
  const stage = element.querySelector('.universe__stage');
  const pane = element.querySelector('.universe__panel');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const labels = [...element.querySelectorAll('[data-atlas-node]')].map(label => [label.dataset.atlasNode, label]);
  const buttons = [...element.querySelectorAll('[data-atlas-task]')];
  const flat = [...element.querySelectorAll('[data-atlas-edge]')];
  let taskId = 'draft';
  let selected;
  let map;

  function redraw() {
    const active = tasks[taskId];
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.atlasTask === taskId));
    for (const [id, label] of labels) {
      label.dataset.active = String(active.path.includes(id));
      label.setAttribute('aria-pressed', String(id === selected));
    }
    for (const edge of flat) edge.dataset.active = String(routeIncludes(active, ...edge.dataset.atlasEdge.split(':')));
    writeDetails(pane, active, selected);
    map?.update(active, selected);
  }

  function chooseNode(id) {
    selected = selected === id ? undefined : id;
    redraw();
  }

  function fallback() {
    map?.dispose();
    map = undefined;
    for (const [, label] of labels) {
      label.style.removeProperty('--atlas-x');
      label.style.removeProperty('--atlas-y');
    }
    stage.dataset.atlasMode = '2d';
    stage.querySelector('.universe__mode').textContent = '平面视图';
    stage.querySelector('.universe__hint').textContent = '点击节点看职责';
  }

  const events = new AbortController();
  element.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const { atlasTask, atlasNode, atlasAction } = button.dataset;
    if (atlasTask) {
      taskId = atlasTask;
      selected = undefined;
      redraw();
    } else if (atlasNode) chooseNode(atlasNode);
    else if (atlasAction === 'reset') map?.reset();
    else if (atlasAction === 'out') map?.zoom(1 / 1.12);
    else if (atlasAction === 'in') map?.zoom(1.12);
    else if (button.hasAttribute('data-atlas-return')) {
      selected = undefined;
      redraw();
      buttons.find(control => control.dataset.atlasTask === taskId)?.focus();
    }
  }, { signal: events.signal });

  map = mountMap(stage, labels, chooseNode, fallback, reduce);
  if (map) {
    stage.dataset.atlasMode = 'webgl';
    stage.querySelector('.universe__mode').textContent = '3D · WebGL';
  } else fallback();
  redraw();

  return () => {
    events.abort();
    map?.dispose();
    element.remove();
  };
}
