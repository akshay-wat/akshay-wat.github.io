// Dokunmatik ekranlarda veya klavyeyle de portre değiştirilebilir.
const portrait = document.querySelector(".portrait");
portrait.addEventListener("click", () => {
  const changed = portrait.classList.toggle("is-surprised");
  portrait.setAttribute("aria-pressed", String(changed));
});
