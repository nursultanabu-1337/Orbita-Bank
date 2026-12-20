const reviewGrid = document.querySelector(".review-grid");
const reviewForm = document.querySelector("#review-form");
const reviewSort = document.querySelector("#review-sort");
const reviewStatus = document.querySelector("#review-status");
const nickname = document.querySelector("#nickname");
const reviewBody = document.querySelector("#review-body");
const reviewKey = "orbita-reviews-v1";

// Два исходных учебных отзыва остаются видны и без JavaScript.
const examples = Array.from(reviewGrid.children, (figure, index) => ({
  name: figure.querySelector("strong").textContent,
  service: figure.querySelector("small").textContent,
  body: figure.querySelector("blockquote").textContent,
  rating: index === 0 ? 5 : 4
}));
const reviewTemplate = reviewGrid.firstElementChild.cloneNode(true);

function readReviews() {
  try {
    const saved = JSON.parse(localStorage.getItem(reviewKey) || "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(item => item && typeof item.name === "string" &&
      typeof item.body === "string" && Number.isInteger(item.rating) &&
      item.rating >= 1 && item.rating <= 5);
  } catch {
    return [];
  }
}

function renderReviews() {
  const reviews = [...readReviews(), ...examples];
  if (reviewSort.value === "high") reviews.sort((a, b) => b.rating - a.rating);
  if (reviewSort.value === "low") reviews.sort((a, b) => a.rating - b.rating);
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  const mean = (total / reviews.length).toLocaleString("ru-RU", { maximumFractionDigits: 1 });
  document.querySelector("#average").textContent = "Средняя оценка " + mean + " из 5 · Отзывов " + reviews.length;
  reviewGrid.replaceChildren();
  for (const review of reviews) {
    const figure = reviewTemplate.cloneNode(true);
    figure.querySelector("strong").textContent = review.name;
    figure.querySelector("small").textContent = (review.service || "Ваш отзыв") + " · " + review.rating + " из 5";
    figure.querySelector("blockquote").textContent = review.body;
    reviewGrid.append(figure);
  }
}

reviewForm.addEventListener("submit", event => {
  event.preventDefault();
  const review = {
    name: nickname.value.trim(),
    body: reviewBody.value.trim(),
    rating: Number(document.querySelector("#stars").value)
  };
  if (!review.name || !review.body) {
    reviewStatus.textContent = "Заполните имя и текст отзыва.";
    if (!review.name) nickname.focus();
    else reviewBody.focus();
    return;
  }
  try {
    localStorage.setItem(reviewKey, JSON.stringify([review, ...readReviews()]));
  } catch {
    reviewStatus.textContent = "Не удалось сохранить отзыв. Проверьте доступ к хранилищу браузера.";
    return;
  }
  reviewForm.reset();
  reviewSort.value = "recent";
  renderReviews();
  document.querySelector(".review-editor").open = false;
  document.querySelector(".review-editor summary").focus();
  reviewStatus.textContent = "Отзыв сохранён в этом браузере. В среднюю оценку входят два учебных примера.";
});

reviewSort.addEventListener("change", renderReviews);
renderReviews();
