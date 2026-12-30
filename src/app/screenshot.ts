const WATERMARK = "Made with GW2 Combat Replayer";

/** A picture of the window as it is. The browser asks for leave each time, the desktop app does not. */
async function takePicture(): Promise<Blob> {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, preferCurrentTab: true } as DisplayMediaStreamOptions);
  const picture = document.createElement("canvas");
  try {
    const video = document.createElement("video");
    video.srcObject = stream;
    await video.play();
    picture.width = video.videoWidth;
    picture.height = video.videoHeight;
    picture.getContext("2d")!.drawImage(video, 0, 0);
  } finally {
    for (const track of stream.getTracks()) track.stop();
  }

  /* at the top, left of the settings button, where no panel is */
  const scale = window.devicePixelRatio;
  const context = picture.getContext("2d")!;
  context.font = `700 ${14 * scale}px "Alegreya Sans", sans-serif`;
  context.textAlign = "right";
  context.textBaseline = "middle";
  /* readable on bright and on dark arenas */
  context.shadowColor = "rgba(0, 0, 0, 0.9)";
  context.shadowBlur = 5 * scale;
  context.fillStyle = "rgba(255, 240, 210, 0.9)";
  context.fillText(WATERMARK, picture.width - 64 * scale, 30 * scale);

  return new Promise<Blob>((resolve, reject) => picture.toBlob((png) => (png ? resolve(png) : reject(new Error("No picture"))), "image/png"));
}

/** Has to be called from a click. */
export function copyScreenshot(): Promise<void> {
  return navigator.clipboard.write([new ClipboardItem({ "image/png": takePicture() })]);
}
