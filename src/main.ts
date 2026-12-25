import "@fontsource/alegreya-sans/400.css";
import "@fontsource/alegreya-sans/500.css";
import "@fontsource/alegreya-sans/700.css";
import "@fontsource/cormorant-sc/600.css";
import "./styles/main.css";
import { App } from "./app/app.ts";

void new App(document.querySelector<HTMLElement>("#app")!).start();
