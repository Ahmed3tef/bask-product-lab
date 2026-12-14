import {
  Box3,
  Color,
  Sphere,
  Vector2,
  Vector3,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  type ShaderMaterial,
  type WebGLRenderer,
} from "three";

/** What sits behind the product in the exported image. */
export type ExportBackground =
  | { type: "studio" } // the studio sweep, as on screen
  | { type: "transparent" } // alpha PNG, for compositing
  | { type: "color"; color: string };

export interface ProductImageOptions {
  /** Output size in pixels. Clamped to what the GPU supports. */
  width: number;
  height: number;
  background: ExportBackground;
  /** Keep the soft floor shadows (also on transparent backgrounds). */
  shadows: boolean;
  /** Empty space around the product, as a fraction of the frame (0.12 = 12%). */
  margin?: number;
}

export interface CaptureContext {
  gl: WebGLRenderer;
  scene: Scene;
  /** The live camera. It is reused (and restored) rather than cloned: three.js
   * keeps a transmission buffer per camera, so a throwaway camera would leak one. */
  camera: PerspectiveCamera;
  /** Orbit target, so the export keeps the current viewing angle. */
  target: Vector3;
  /** The product to frame (the stage group). */
  subject: Object3D;
  backdrop?: Object3D | null;
  shadows?: Object3D | null;
}

export interface CaptureResult {
  blob: Blob;
  width: number;
  height: number;
}

/** Lets the browser paint (e.g. an "Exporting…" state) before the heavy frame. */
const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

/**
 * Renders the current product to a high-resolution PNG.
 *
 * - Same renderer, scene, materials, lighting, tone mapping and color space
 *   as the live view, so material quality matches what's on screen. Only the
 *   canvas (never the HTML UI) is captured.
 * - The camera keeps the user's current angle, re-framed so the whole
 *   product fits the export's aspect ratio with a margin.
 * - The drawing buffer is resized for one frame, read with toBlob (which
 *   snapshots synchronously), and every renderer, camera and scene setting
 *   is restored in the same task, before the browser can paint, so the live
 *   view never flickers. PNG encoding then runs off the main thread.
 *
 * Call `invalidate()` afterwards: the next normal frame also shrinks
 * three.js's transmission buffer back to screen size.
 */
export async function captureProductImage(ctx: CaptureContext, options: ProductImageOptions): Promise<CaptureResult> {
  const { gl, scene, camera, target, subject, backdrop, shadows } = ctx;
  await nextFrame();

  // GPU limits: never ask for a buffer the device can't allocate.
  const glContext = gl.getContext();
  const maxSize = Math.min(gl.capabilities.maxTextureSize, glContext.getParameter(glContext.MAX_RENDERBUFFER_SIZE) as number);
  const scaleDown = Math.min(1, maxSize / Math.max(options.width, options.height));
  const width = Math.floor(options.width * scaleDown);
  const height = Math.floor(options.height * scaleDown);

  // --- Save everything we touch -------------------------------------------
  const saved = {
    pixelRatio: gl.getPixelRatio(),
    size: gl.getSize(new Vector2()),
    clearColor: gl.getClearColor(new Color()),
    clearAlpha: gl.getClearAlpha(),
    background: scene.background,
    backdropVisible: backdrop?.visible ?? false,
    shadowsVisible: shadows?.visible ?? false,
    position: camera.position.clone(),
    quaternion: camera.quaternion.clone(),
    aspect: camera.aspect,
    zoom: camera.zoom,
    resolution: backdropResolution(backdrop)?.clone() ?? null,
  };

  let blobPromise: Promise<Blob | null>;
  try {
    // --- Frame the whole product from the current angle ---------------------
    const sphere = new Box3().setFromObject(subject).getBoundingSphere(new Sphere());
    const direction = new Vector3().subVectors(camera.position, target).normalize();
    const margin = options.margin ?? 0.12;
    const aspect = width / height;
    const vFov = (camera.fov * Math.PI) / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
    const fitFov = Math.min(vFov, hFov) * (1 - margin);
    const distance = sphere.radius / Math.sin(fitFov / 2);
    camera.position.copy(sphere.center).addScaledVector(direction, distance);
    camera.lookAt(sphere.center);
    camera.aspect = aspect;
    camera.zoom = 1;
    camera.updateProjectionMatrix();

    // --- Background and shadows --------------------------------------------
    const bg = options.background;
    if (backdrop) backdrop.visible = bg.type === "studio";
    if (shadows) shadows.visible = options.shadows;
    if (bg.type === "transparent") {
      scene.background = null;
      gl.setClearColor(0x000000, 0);
    } else if (bg.type === "color") {
      scene.background = new Color(bg.color);
    }

    // --- One high-resolution frame -----------------------------------------
    gl.setPixelRatio(1);
    gl.setSize(width, height, false); // buffer only: the canvas keeps its CSS size
    backdropResolution(backdrop)?.set(width, height);
    gl.render(scene, camera);
    // toBlob copies the bitmap now; encoding happens asynchronously.
    blobPromise = new Promise((resolve) => gl.domElement.toBlob(resolve, "image/png"));
  } finally {
    // --- Restore, in the same task, before anything paints -------------------
    gl.setPixelRatio(saved.pixelRatio);
    gl.setSize(saved.size.x, saved.size.y, false);
    gl.setClearColor(saved.clearColor, saved.clearAlpha);
    scene.background = saved.background;
    if (backdrop) backdrop.visible = saved.backdropVisible;
    if (shadows) shadows.visible = saved.shadowsVisible;
    if (saved.resolution) backdropResolution(backdrop)?.copy(saved.resolution);
    camera.position.copy(saved.position);
    camera.quaternion.copy(saved.quaternion);
    camera.aspect = saved.aspect;
    camera.zoom = saved.zoom;
    camera.updateProjectionMatrix();
  }

  const blob = await blobPromise!;
  if (!blob) throw new Error("The browser could not encode the image.");
  return { blob, width, height };
}

/** The studio backdrop's resolution uniform (its vignette is computed in screen space). */
function backdropResolution(backdrop?: Object3D | null): Vector2 | null {
  const material = (backdrop as { material?: ShaderMaterial } | null | undefined)?.material;
  const value = material?.uniforms?.uResolution?.value;
  return value instanceof Vector2 ? value : null;
}

/** Saves a blob as a file, then releases its object URL. */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the download a moment to start before the URL is revoked.
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
