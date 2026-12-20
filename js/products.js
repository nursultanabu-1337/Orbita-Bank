let products = [];

async function loadProducts(onReady) {
  const status = document.querySelector("#products-status");
  const retry = document.querySelector("#products-retry");
  const controls = document.querySelectorAll("#finder select, #finder button, #search, #sort, #application-form button, #product");
  controls.forEach(control => control.disabled = true);
  retry.hidden = true;
  status.textContent = "Загружаем карты…";
  try {
    products = await requestJSON("/api/cards");
    status.textContent = products.length ? "" : "В каталоге пока нет карт.";
    controls.forEach(control => control.disabled = !products.length);
    onReady();
  } catch (error) {
    status.textContent = error.message;
    retry.hidden = false;
  }
  if (!retry.hidden) {
    retry.addEventListener("click", () => loadProducts(onReady), { once: true });
  }
}
