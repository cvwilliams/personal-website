// The 404 screensavers (museum.ts under Bauhaus, apiary.ts under Bees, satellite.ts under Skies, sewing.ts under
// Fabric): a canvas behind the whole page, a
// stage where the wall art was (the focal subject goes there, so it never sits under the text) and a pause
// button. Nothing on the page changes until the scene is ready, so if it can't start (no WebGL, an image that
// won't load, forced colors) the still artwork stays.
import css from '../../styles/404-scene.css?url';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Scene {
  /** The canvas was resized, or the stage moved. Sizes are in canvas pixels. */
  resize: (width: number, height: number, stage: Box) => void;
  /** Draw the frame at t seconds. */
  draw: (t: number) => void;
}

export const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

/** `stillAt` is the moment shown to people who ask for reduced motion, until they press play. */
export async function startScene(
  name: string,
  stillAt: number,
  init: (canvas: HTMLCanvasElement, stage: HTMLElement) => Promise<Scene>,
) {
  const stage = document.querySelector<HTMLElement>('.stage');
  const top = document.querySelector('.top');
  if (!stage || !top || matchMedia('(forced-colors: active)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'scene-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  const sheet = new Promise((done, fail) => {
    const link = document.createElement('link');
    Object.assign(link, { rel: 'stylesheet', href: css, onload: done, onerror: fail });
    document.head.append(link);
  });
  const [scene] = await Promise.all([init(canvas, stage), sheet]);

  document.body.prepend(canvas);
  stage.hidden = false;
  document.documentElement.dataset.scene = name;

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !calm.matches;
  let time = playing ? 0 : stillAt;
  let last = 0;
  let frame = 0;

  const tick = (now: number) => {
    // Capped, so time doesn't jump after the tab has been in the background.
    time += last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    scene.draw(time);
    frame = requestAnimationFrame(tick);
  };

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'scene-pause';
  const set = (play: boolean) => {
    playing = play;
    button.textContent = play ? 'Pause motion' : 'Play motion';
    cancelAnimationFrame(frame);
    last = 0;
    if (play) frame = requestAnimationFrame(tick);
  };
  button.addEventListener('click', () => set(!playing));
  calm.addEventListener('change', () => set(!calm.matches));
  top.append(button);

  const resize = () => {
    const ratio = Math.min(devicePixelRatio, 1.5);
    const page = canvas.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    canvas.width = Math.round(page.width * ratio);
    canvas.height = Math.round(page.height * ratio);
    scene.resize(canvas.width, canvas.height, {
      x: (box.left - page.left) * ratio,
      y: (box.top - page.top) * ratio,
      w: box.width * ratio,
      h: box.height * ratio,
    });
    scene.draw(time);
  };
  // Size the canvas before the first frame: an observer's first callback comes after it.
  resize();
  new ResizeObserver(resize).observe(document.body);
  set(playing);
}
