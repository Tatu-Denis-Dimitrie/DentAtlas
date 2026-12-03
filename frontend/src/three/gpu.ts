/**
 * GPU capability detection. When WebGL runs on a software rasterizer (SwiftShader, llvmpipe, WARP — e.g. Chrome with
 * a blocklisted GPU, VMs, headless browsers) every frame and every context costs a lot, so the 3D stages switch to a
 * low-power mode: no MSAA, device pixel ratio 1, smaller environment maps, capped frame rate and coarser meshes.
 *
 * Detection reads the renderer string of the first real WebGL context (no extra probe context: creating contexts is
 * itself expensive on software renderers); later stages already know the answer before creating theirs.
 */
let software: boolean | null = null;

/** The answer once a context has been inspected, otherwise null. */
export function knownSoftwareRenderer(): boolean | null {
  return software;
}

/** Inspects a WebGL context and remembers whether it is a software rasterizer. */
export function detectSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  if (software !== null) return software;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
    software = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i.test(name);
  } catch {
    software = false;
  }
  return software;
}
