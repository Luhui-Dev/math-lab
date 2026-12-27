import { openLab } from "./lab.js";
const main = document.querySelector(".work-page");
const button = main.querySelector(".experiment");
if (button) button.onclick = () => openLab({
  art: main.dataset.art,
  title: main.querySelector("h1").textContent,
});
