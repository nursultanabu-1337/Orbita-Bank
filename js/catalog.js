// Строим карточки из массива и ищем по названию или категории.
const searchInput = document.querySelector("#search");
const sortSelect = document.querySelector("#sort");
const cardList = document.querySelector("#cards");
const emptyMessage = document.querySelector("#empty");
const categorySelect = document.querySelector("#card-category");
const feeLimit = document.querySelector("#fee-limit");
const favoritesOnly = document.querySelector("#favorites-only");
const comparison = document.querySelector("#comparison");
const selected = new Set();
const favoritesKey = "orbita-favorite-cards";

function readFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(favoritesKey));
    return new Set(Array.isArray(saved) ? saved.filter(Number.isInteger) : []);
  } catch {
    return new Set();
  }
}

let favorites = readFavorites();

function favoriteButton(product) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "favorite-card";
  button.setAttribute("aria-label", "В избранное «" + product.name + "»");
  function update() {
    const active = favorites.has(product.id);
    button.setAttribute("aria-pressed", String(active));
    button.textContent = active ? "♥" : "♡";
  }
  update();
  button.addEventListener("click", () => {
    if (favorites.has(product.id)) favorites.delete(product.id);
    else favorites.add(product.id);
    localStorage.setItem(favoritesKey, JSON.stringify([...favorites]));
    if (favoritesOnly.checked) renderCards();
    else update();
  });
  return button;
}

function updateComparison() {
  document.querySelector("#compare-bar").hidden = selected.size === 0;
  document.querySelector("#compare-open").disabled = selected.size < 2;
  document.querySelector("#compare-count").textContent = selected.size === 1
    ? "Выберите ещё одну карту" : "Выбрано для сравнения " + selected.size + " из 3";
  for (const box of cardList.querySelectorAll(".card-check input")) {
    box.checked = selected.has(Number(box.value));
    box.disabled = !box.checked && selected.size >= 3;
  }
}

function compareCheckbox(product) {
  const label = document.createElement("label");
  label.className = "card-check";
  const box = document.createElement("input");
  box.type = "checkbox";
  box.value = product.id;
  box.setAttribute("aria-label", "Сравнить «" + product.name + "»");
  box.addEventListener("change", () => {
    if (box.checked) selected.add(product.id);
    else selected.delete(product.id);
    updateComparison();
  });
  label.append(box, "Сравнить");
  return label;
}

document.querySelector("#compare-clear").addEventListener("click", () => {
  selected.clear();
  updateComparison();
});
document.querySelector("#compare-close").addEventListener("click", () => comparison.close());
document.querySelector("#compare-open").addEventListener("click", () => {
  const grid = document.querySelector("#comparison-grid");
  grid.replaceChildren();
  for (const product of products.filter(item => selected.has(item.id))) {
    const article = document.createElement("article");
    const title = document.createElement("h3");
    title.textContent = product.name;
    const category = document.createElement("p");
    category.className = "muted";
    category.textContent = product.category;
    const benefit = document.createElement("p");
    benefit.textContent = product.benefit;
    const price = document.createElement("strong");
    price.textContent = product.fee + " ₸ в месяц";
    article.append(title, category, benefit, price);
    grid.append(article);
  }
  comparison.showModal();
});

function createCard(product) {
  const article = document.createElement("article");
  article.classList.add("product-card");

  const image = document.createElement("img");
  image.src = product.image;
  image.alt = "";
  image.width = 600;
  image.height = 330;

  const body = document.createElement("div");
  body.classList.add("card-body");
  const title = document.createElement("h3");
  title.textContent = product.name;
  const detail = document.createElement("p");
  detail.classList.add("card-detail");
  detail.textContent = product.benefit;
  const fee = document.createElement("p");
  fee.classList.add("card-fee");
  fee.textContent = product.fee + " ₸ в месяц";
  const link = document.createElement("a");
  link.classList.add("card-link");
  link.href = "#application";
  link.dataset.product = product.name;
  link.textContent = "Выбрать карту";
  link.setAttribute("aria-label", "Выбрать карту «" + product.name + "»");

  body.append(title, detail, fee, compareCheckbox(product), link);
  article.append(image, favoriteButton(product), body);
  return article;
}

// Сортируем результаты поиска по цене обслуживания в обоих направлениях.
function sortCards(matches) {
  if (sortSelect.value === "asc") {
    matches.sort((a, b) => a.fee - b.fee);
  } else if (sortSelect.value === "desc") {
    matches.sort((a, b) => b.fee - a.fee);
  }
}

function renderCards() {
  const query = searchInput.value.trim().toLowerCase();
  const matches = products.filter((product) => {
    const words = product.name + " " + product.category + " " + product.benefit;
    return words.toLowerCase().includes(query) &&
      (!categorySelect.value || product.category === categorySelect.value) &&
      (!feeLimit.value || product.fee <= Number(feeLimit.value)) &&
      (!favoritesOnly.checked || favorites.has(product.id));
  });
  sortCards(matches);
  cardList.textContent = "";
  matches.forEach((product) => cardList.append(createCard(product)));
  emptyMessage.classList.toggle("hidden", !products.length || matches.length > 0);
  updateComparison();
}

for (const filter of [categorySelect, feeLimit, favoritesOnly]) {
  filter.addEventListener("change", renderCards);
}
document.querySelector("#reset-filters").addEventListener("click", () => {
  categorySelect.value = "";
  feeLimit.value = "";
  favoritesOnly.checked = false;
  searchInput.value = "";
  sortSelect.value = "default";
  history.replaceState(null, "", location.pathname);
  renderCards();
});
window.addEventListener("storage", event => {
  if (event.key === favoritesKey) {
    favorites = readFavorites();
    renderCards();
  }
});
searchInput.addEventListener("input", renderCards);
sortSelect.addEventListener("change", renderCards);
// Предложения на главной ведут к соответствующей карте в каталоге.
if (location.hash === "#sputnik") searchInput.value = "Спутник";
if (location.hash === "#cinema") searchInput.value = "Кадр";
const selectedCard = new URLSearchParams(location.search).get("card");
if (selectedCard) searchInput.value = selectedCard;
window.addEventListener("DOMContentLoaded", () => {
  loadProducts(() => {
    document.querySelector("#filters").hidden = !products.length;
    const categories = new Set(products.map(product => product.category));
    for (const name of categories) categorySelect.add(new Option(name, name));
    renderCards();
    populateProducts();
  });
});
