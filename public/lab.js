import { mount } from "./figures.js?v=2";
const lab = document.querySelector("dialog");
export function openLab(item) {
  const diagram = lab.querySelector(".diagram");
  lab.querySelector("h2").textContent = item.title;
  lab.querySelector("p").textContent = item.art === "helix"
    ? "拖动滑块，观察正弦和余弦的峰值相隔多少个周期。"
    : "拖动滑块，比较 P 在顶点和其他位置时的加权和。长度使用示意图单位。";
  const cleanup = mount(diagram, item.art, lab.querySelector(".values"));
  lab.onclose = () => {
    cleanup();
    diagram.replaceChildren();
  };
  lab.showModal();
}
