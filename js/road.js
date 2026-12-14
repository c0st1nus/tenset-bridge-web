// Дороги и железная дорога на всю высоту страницы, по ним едет транспорт.
// Транспорт движется сам и разгоняется, когда пользователь прокручивает страницу.

const SVG_NS = "http://www.w3.org/2000/svg";
const BASE_SPEED = 40;   // px/с без прокрутки
const MAX_BOOST = 900;   // дополнительная скорость при быстрой прокрутке, px/с
const BOOST_PER_PX = 6;  // сколько скорости добавляет каждый пиксель прокрутки
const BOOST_DECAY = 2.2; // как быстро спадает дополнительная скорость, 1/с

function el(tag, attrs = {}, parent) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (parent) parent.appendChild(node);
  return node;
}

// Путь-синусоида по всей высоте страницы.
function wavePath(width, height, phase, amp, period) {
  let d = "";
  for (let y = -40; y <= height + 40; y += 14) {
    const x = width / 2 + amp * Math.sin((y / period) * 2 * Math.PI + phase);
    d += (y === -40 ? "M" : "L") + x.toFixed(1) + " " + y;
  }
  return d;
}

function buildTruck(parent) {
  const g = el("g", { class: "vehicle truck" }, parent);
  const s = el("g", { transform: "scale(1.5)" }, g);
  el("rect", { x: -14, y: -9, width: 20, height: 13, rx: 2, class: "cargo" }, s);
  el("rect", { x: 7, y: -6, width: 9, height: 10, rx: 2, class: "cab" }, s);
  el("rect", { x: 10, y: -4.5, width: 4, height: 3, rx: 0.5, class: "glass" }, s);
  el("circle", { cx: -8, cy: 4.5, r: 3, class: "wheel" }, s);
  el("circle", { cx: 11, cy: 4.5, r: 3, class: "wheel" }, s);
  return g;
}

function buildTrain(parent) {
  const g = el("g", { class: "vehicle train" }, parent);
  const s = el("g", { transform: "scale(1.4)" }, g);
  el("rect", { x: -18, y: -8, width: 36, height: 13, rx: 3, class: "body" }, s);
  el("rect", { x: -8, y: -13, width: 7, height: 6, rx: 1, class: "stack" }, s);
  for (const cx of [-12, -2, 8, 16]) {
    el("circle", { cx, cy: 7.5, r: 2.6, class: "wheel" }, s);
  }
  // Дым из трубы: три облачка, поднимаются и гаснут по очереди.
  for (const delay of [0, 0.6, 1.2]) {
    el("circle", { cx: -6, cy: -14, r: 2.2, class: "puff", style: `animation-delay:${delay}s` }, s);
  }
  return g;
}

function place(vehicle) {
  const { path, len, s } = vehicle;
  const a = path.getPointAtLength(s);
  const b = path.getPointAtLength(Math.min(s + 2, len));
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  vehicle.node.setAttribute("transform", `translate(${a.x.toFixed(1)} ${a.y.toFixed(1)}) rotate(${angle.toFixed(1)})`);
}

export function initRoad() {
  const layer = document.getElementById("road-layer");
  if (!layer) return;

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let vehicles = [];
  let lastScrollY = window.scrollY;
  let boost = 0;

  function build() {
    const width = document.documentElement.clientWidth;
    const height = Math.max(document.documentElement.scrollHeight, window.innerHeight);
    layer.innerHTML = "";

    const svg = el("svg", {
      width,
      height,
      viewBox: `0 0 ${width} ${height}`,
      "aria-hidden": "true",
      focusable: "false",
    }, layer);

    const roadD = wavePath(width, height, 0, width * 0.28, 760);
    const railD = wavePath(width, height, 0.35, width * 0.36, 900);

    // Асфальт и разметка.
    const road = el("path", { d: roadD, class: "asphalt" }, svg);
    el("path", { d: roadD, class: "centerline" }, svg);
    // Железная дорога: шпалы и два рельса.
    el("path", { d: railD, class: "sleepers" }, svg);
    el("path", { d: railD, class: "rail" }, svg);

    vehicles = [];
    const roadLen = road.getTotalLength();
    const railLen = svg.querySelector(".rail").getTotalLength();

    const vehicleLayer = el("g", {}, svg);
    for (const frac of [0.02, 0.36, 0.7]) {
      const node = buildTruck(vehicleLayer);
      vehicles.push({ node, path: road, len: roadLen, s: frac * roadLen, base: BASE_SPEED * (0.9 + frac), speed: BASE_SPEED, share: 1 });
    }
    for (const frac of [0.15, 0.6]) {
      const node = buildTrain(vehicleLayer);
      vehicles.push({ node, path: svg.querySelector(".rail"), len: railLen, s: frac * railLen, base: BASE_SPEED * 1.4, speed: BASE_SPEED * 1.4, share: 1.2 });
    }
    vehicles.forEach(place);
  }

  function onScroll() {
    const delta = Math.abs(window.scrollY - lastScrollY);
    lastScrollY = window.scrollY;
    boost = Math.min(boost + delta * BOOST_PER_PX, MAX_BOOST);
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    boost *= Math.exp(-dt * BOOST_DECAY);

    for (const v of vehicles) {
      const target = v.base + boost * v.share;
      // Разгон и торможение плавные, без рывков.
      v.speed += (target - v.speed) * Math.min(1, dt * 3);
      v.s = (v.s + v.speed * dt) % v.len;
      place(v);
    }
    requestAnimationFrame(frame);
  }

  build();

  if (reduceMotion) return; // транспорт стоит на месте, движения нет

  window.addEventListener("scroll", onScroll, { passive: true });
  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 200);
  });
  requestAnimationFrame(frame);
}
