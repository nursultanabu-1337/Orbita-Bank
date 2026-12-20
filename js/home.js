// Соседние баннеры стоят по обе стороны от текущего.
const offers = document.querySelector("#offers");
const viewport = offers.querySelector(".slides");
const track = offers.querySelector(".slide-track");
const slides = offers.querySelectorAll(".slide");
const dots = offers.querySelectorAll(".dots span");
let current = 0;
let timer;
let pointer = null;
let startX = 0;
let offset = 0;
let dragged = false;
let moving = false;
let step = 0;

function positionSlides() {
  const next = (current + 1) % slides.length;
  const previous = (current + slides.length - 1) % slides.length;
  slides.forEach((slide, index) => {
    slide.classList.toggle("ahead", index === next);
    slide.classList.toggle("current", index === current);
    slide.classList.toggle("behind", index === previous);
    slide.inert = index !== current;
    dots[index].classList.toggle("active", index === current);
  });
  track.style.transform = "translateX(-100%)";
}

function restartTimer() {
  clearInterval(timer);
  timer = setInterval(() => move(1), 5000);
}

// При движении ленты вправо следующий баннер въезжает слева.
function move(direction) {
  if (moving || pointer !== null) return;
  // Фиксируем текущее положение перед плавным завершением быстрого жеста.
  track.getBoundingClientRect();
  step = direction;
  moving = true;
  track.classList.add("moving");
  track.style.transform = "translateX(" + (-100 + direction * 100) + "%)";
}

track.addEventListener("transitionend", (event) => {
  if (event.target !== track || event.propertyName !== "transform") return;
  if (slides[current].contains(document.activeElement)) offers.focus({ preventScroll: true });
  current = (current + step + slides.length) % slides.length;
  moving = false;
  track.classList.remove("moving");
  positionSlides();
});

// Одни и те же координаты работают для мыши и касания.
viewport.addEventListener("pointerdown", (event) => {
  if (moving || !event.isPrimary || event.button !== 0) return;
  clearInterval(timer);
  pointer = event.pointerId;
  startX = event.clientX;
  offset = 0;
  dragged = false;
  event.target.setPointerCapture(pointer);
});

viewport.addEventListener("pointermove", (event) => {
  if (event.pointerId !== pointer) return;
  const distance = event.clientX - startX;
  if (!dragged && Math.abs(distance) < 6) return;
  dragged = true;
  const limit = viewport.clientWidth - 1;
  offset = Math.max(-limit, Math.min(limit, distance));
  track.style.transform = "translateX(calc(-100% + " + offset + "px))";
});

function finishDrag(event) {
  if (event.pointerId !== pointer) return;
  pointer = null;
  if (dragged && offset !== 0) {
    const threshold = Math.min(60, viewport.clientWidth * 0.15);
    const commit = event.type === "pointerup" && Math.abs(offset) >= threshold;
    move(commit ? Math.sign(offset) : 0);
  }
  restartTimer();
}

viewport.addEventListener("pointerup", finishDrag);
viewport.addEventListener("pointercancel", finishDrag);
viewport.addEventListener("lostpointercapture", finishDrag);
viewport.addEventListener("dragstart", (event) => event.preventDefault());
viewport.addEventListener("click", (event) => {
  if (dragged && event.detail > 0) event.preventDefault();
}, true);

offers.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
  event.preventDefault();
  move(event.key === "ArrowRight" ? 1 : -1);
  restartTimer();
});

positionSlides();
restartTimer();
