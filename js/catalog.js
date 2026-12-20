// Строим карточки из массива и ищем по названию или категории.
const searchInput = document.querySelector("#search");
const sortSelect = document.querySelector("#sort");
const cardList = document.querySelector("#cards");
const emptyMessage = document.querySelector("#empty");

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

  body.append(title, detail, fee, link);
  article.append(image, body);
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
    return words.toLowerCase().includes(query);
  });
  sortCards(matches);
  cardList.textContent = "";
  matches.forEach((product) => cardList.append(createCard(product)));
  emptyMessage.classList.toggle("hidden", !products.length || matches.length > 0);
}

searchInput.addEventListener("input", renderCards);
sortSelect.addEventListener("change", renderCards);
// Предложения на главной ведут к соответствующей карте в каталоге.
if (location.hash === "#sputnik") searchInput.value = "Спутник";
if (location.hash === "#cinema") searchInput.value = "Кадр";
const selectedCard = new URLSearchParams(location.search).get("card");
if (selectedCard) searchInput.value = selectedCard;
window.addEventListener("DOMContentLoaded", () => {
  loadProducts(() => {
    renderCards();
    populateProducts();
  });
});
