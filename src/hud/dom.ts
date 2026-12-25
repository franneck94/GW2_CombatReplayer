type Child = Node | string | undefined;

/** Creates an element with classes like in CSS: "button.primary" */
export function element<K extends keyof HTMLElementTagNameMap = "div">(description: K | `${K}.${string}` | `.${string}`, ...children: Child[]): HTMLElementTagNameMap[K] {
  const [tag, ...classes] = description.split(".");
  const node = document.createElement(tag || "div") as HTMLElementTagNameMap[K];
  node.className = classes.join(" ");
  node.append(...children.filter((child) => child !== undefined));
  return node;
}

/** Icons can be missing, then only their frame stays visible. */
export function icon(url: string, className = "icon"): HTMLImageElement {
  const image = element(`img.${className}`);
  image.draggable = false;
  image.alt = "";
  image.onerror = () => image.removeAttribute("src");
  setIcon(image, url);
  return image;
}

export function setIcon(image: HTMLImageElement, url: string): void {
  if (image.dataset.url === url) return;
  image.dataset.url = url;
  /* the old icon would stay visible until the new one is loaded */
  image.removeAttribute("src");
  if (url) image.src = url;
}

/** Writing to the page is slow, so this only does it for a new text. */
export function setText(node: HTMLElement, text: string): void {
  if (node.textContent !== text) node.textContent = text;
}

export function setStyle(node: HTMLElement, name: string, value: string): void {
  if (node.style.getPropertyValue(name) !== value) node.style.setProperty(name, value);
}

export function formatTime(milliseconds: number, withTenths = false): string {
  const seconds = Math.max(0, milliseconds) / 1000;
  const minutes = Math.floor(seconds / 60);
  const rest = withTenths ? (seconds % 60).toFixed(1).padStart(4, "0") : String(Math.floor(seconds % 60)).padStart(2, "0");
  return `${minutes}:${rest}`;
}

/** Like 36.0M or 412k */
export function formatShort(value: number): string {
  if (value >= 1e6) return `${(value / 1e6).toFixed(1)}M`;
  if (value >= 1e4) return `${Math.round(value / 1e3)}k`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(1)}k`;
  return String(Math.round(value));
}
