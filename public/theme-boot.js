/* global localStorage, window, document */
(() => {
  try {
    const saved = localStorage.getItem("kelo:theme");
    const dark =
      saved === "dark" ||
      (saved !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
  } catch {
    // If storage is unavailable, the stylesheet's light defaults apply.
  }
})();
