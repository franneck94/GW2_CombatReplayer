import { formatTime } from "../hud/dom.ts";

const WATERMARK = "Made with GW2 Combat Replayer";

/** Saves the scene as a picture, without the interface and so without names. It has to be called right after the scene was drawn, later the canvas is empty. */
export function saveScreenshot(scene: HTMLCanvasElement, fight: string, time: number): void {
  const picture = document.createElement("canvas");
  picture.width = scene.width;
  picture.height = scene.height;
  const context = picture.getContext("2d")!;
  context.drawImage(scene, 0, 0);

  const size = Math.max(12, Math.round(picture.height / 40));
  context.font = `700 ${size}px "Alegreya Sans", sans-serif`;
  context.textAlign = "right";
  context.textBaseline = "bottom";
  /* readable on bright and on dark arenas */
  context.shadowColor = "rgba(0, 0, 0, 0.9)";
  context.shadowBlur = size / 3;
  context.fillStyle = "rgba(255, 240, 210, 0.9)";
  context.fillText(WATERMARK, picture.width - size, picture.height - size * 0.7);

  picture.toBlob((blob) => {
    if (!blob) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${fight} ${formatTime(time)}.png`.replace(/[\\/:*?"<>|]/g, "-");
    link.click();
    /* the desktop app reads it only after asking where to save it */
    setTimeout(() => URL.revokeObjectURL(link.href), 600_000);
  }, "image/png");
}
