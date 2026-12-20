// На телефоне кнопка открывает меню, а выбор ссылки закрывает его.
const menuButton = document.querySelector("#menu-button");
const navigation = document.querySelector("#navigation");

function closeMenu() {
  navigation.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "Открыть меню");
}

menuButton.addEventListener("click", () => {
  if (navigation.classList.contains("open")) {
    closeMenu();
  } else {
    navigation.classList.add("open");
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Закрыть меню");
  }
});
navigation.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeMenu);
});

// Кнопка меняет тему, а localStorage запоминает выбор после перезагрузки.
const themeButton = document.querySelector("#theme-button");

function applyTheme(theme) {
  const dark = theme === "dark";
  document.body.classList.toggle("dark", dark);
  const label = dark ? "Включить светлую тему" : "Включить тёмную тему";
  themeButton.setAttribute("aria-label", label);
  themeButton.title = label;
}

applyTheme(localStorage.getItem("orbita-theme"));
themeButton.addEventListener("click", () => {
  const theme = document.body.classList.contains("dark") ? "light" : "dark";
  applyTheme(theme);
  localStorage.setItem("orbita-theme", theme);
});
