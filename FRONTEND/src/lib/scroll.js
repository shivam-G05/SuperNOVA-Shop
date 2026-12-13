// Tiny singleton so any component can reach the Lenis instance.
let instance = null;
export const setLenis = (l) => { instance = l; };
export const getLenis = () => instance;
export const scrollToTop = (immediate = true) => {
  if (instance) instance.scrollTo(0, { immediate });
  else window.scrollTo(0, 0);
};
export const scrollToEl = (el, offset = -80) => {
  if (!el) return;
  if (instance) instance.scrollTo(el, { offset, duration: 1.4 });
  else el.scrollIntoView({ behavior: "smooth" });
};
