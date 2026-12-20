// Заявка на выбранную карту. Заполняем список продуктов и проверяем заявку перед подтверждением.
const form = document.querySelector("#application-form");
const productSelect = document.querySelector("#product");
const success = document.querySelector("#success");
const fields = form.querySelectorAll("[required]");

function populateProducts() {
  productSelect.length = 1;
  products.forEach((product) => {
    const option = document.createElement("option");
    option.value = product.name;
    option.textContent = "Карта «" + product.name + "»";
    productSelect.append(option);
  });
}

document.addEventListener("click", (event) => {
  const product = event.target.dataset.product;
  if (product) {
    productSelect.value = product;
    showError(productSelect, "");
    success.textContent = "";
  }
});

function messageFor(field) {
  if (field.value.trim() === "") {
    if (field.id === "product") return "Выберите продукт.";
    if (field.id === "client-name") return "Введите имя.";
    return "Укажите возраст в полных годах.";
  }
  if (field.id === "age" && !field.validity.valid) {
    return "Укажите возраст целым числом. Для заявки нужно 18 лет или больше.";
  }
  return "";
}

function showError(field, message) {
  document.getElementById(field.id + "-error").textContent = message;
  field.classList.toggle("invalid", message !== "");
  field.setAttribute("aria-invalid", message !== "" ? "true" : "false");
}

form.addEventListener("input", (event) => {
  success.textContent = "";
  if (event.target.classList.contains("invalid")) {
    showError(event.target, messageFor(event.target));
  }
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  let firstInvalid = null;
  fields.forEach((field) => {
    const message = messageFor(field);
    showError(field, message);
    if (message !== "" && firstInvalid === null) firstInvalid = field;
  });
  if (firstInvalid !== null) {
    success.textContent = "";
    firstInvalid.focus();
    return;
  }
  const name = document.querySelector("#client-name").value.trim();
  success.textContent = name + ", учебная заявка принята. Продукт: " + productSelect.value + ".";
  form.reset();
  updateCounter();
});

// Счётчик комментария предупреждает, когда осталось 30 символов.
const comment = document.querySelector("#comment");
const counter = document.querySelector("#counter");

function updateCounter() {
  const length = comment.value.length;
  let text = length + " / 300";
  if (length === 300) {
    text += " · Достигнут лимит";
  } else if (length >= 270) {
    text += " · Осталось " + (300 - length);
  }
  counter.textContent = text;
  counter.classList.toggle("warning", length >= 270);
}

comment.addEventListener("input", updateCounter);
updateCounter();
