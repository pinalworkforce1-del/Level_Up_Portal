/* Return inside the Level Up Plaza, or follow the normal top-level link. */
document.querySelectorAll("[data-vcc-return]").forEach(link => {
  link.addEventListener("click", event => {
    if (window.parent === window) return;
    event.preventDefault();
    window.parent.postMessage({ type: "levelup-vcc-return" }, window.location.origin);
  });
});
