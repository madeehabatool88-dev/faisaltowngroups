const mobileMenu = document.querySelector<HTMLDetailsElement>("[data-mobile-menu]");
if (mobileMenu) {
  mobileMenu.querySelectorAll("a").forEach(link => link.addEventListener("click", () => { mobileMenu.open = false; }));
  mobileMenu.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      mobileMenu.open = false;
      mobileMenu.querySelector("summary")?.focus();
    }
  });
}

const switcher = document.querySelector<HTMLElement>("[data-sector-map-switcher]");
if (switcher) {
  const controls = switcher.querySelector<HTMLElement>("[data-sector-map-buttons]")!;
  const buttons = Array.from(controls.querySelectorAll<HTMLButtonElement>("[data-sector-map]"));
  const panels = Array.from(switcher.querySelectorAll<HTMLElement>("[data-sector-map-panel]"));
  const selectSector = (sector: string) => {
    buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.sectorMap === sector)));
    panels.forEach(panel => { panel.hidden = panel.dataset.sectorMapPanel !== sector; });
  };
  buttons.forEach(button => button.addEventListener("click", () => selectSector(button.dataset.sectorMap || "")));
  const initial = buttons.find(button => button.getAttribute("aria-pressed") === "true") || buttons[0];
  if (initial?.dataset.sectorMap) {
    selectSector(initial.dataset.sectorMap);
    controls.hidden = false;
  }
}
