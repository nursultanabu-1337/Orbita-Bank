// Справка на главной. Аккордеон раскрывает выбранный ответ и закрывает предыдущий.
const questions = document.querySelectorAll(".question");

questions.forEach((button) => {
  button.addEventListener("click", () => {
    const wasOpen = button.getAttribute("aria-expanded") === "true";
    questions.forEach((question) => {
      const answer = document.getElementById(question.getAttribute("aria-controls"));
      answer.classList.add("hidden");
      question.setAttribute("aria-expanded", "false");
    });
    if (!wasOpen) {
      const answer = document.getElementById(button.getAttribute("aria-controls"));
      answer.classList.remove("hidden");
      button.setAttribute("aria-expanded", "true");
    }
  });
});
