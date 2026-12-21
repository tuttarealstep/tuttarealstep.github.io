const MAX_WAVES = 6
const RIPPLE_LIFETIME_MS = 1450
const MIN_WAVE_INTERVAL_MS = 55

type Wave = {
  x: number
  y: number
  startedAt: number
}

export type PaintingRipple = {
  addWave: (event: PointerEvent) => void
  dispose: () => void
}

const vertexShader = `
  attribute vec2 position;
  varying vec2 uv;

  void main() {
    uv = vec2(.5 + .5 * position.x, .5 - .5 * position.y);
    gl_Position = vec4(position, 0., 1.);
  }
`

const fragmentShader = `
  precision highp float;

  varying vec2 uv;
  uniform sampler2D painting;
  uniform vec3 waves[${MAX_WAVES}];
  uniform float viewportAspect;
  uniform float imageAspect;
  uniform float focus;

  void main() {
    vec2 scale = vec2(viewportAspect, 1.);
    vec2 offset = vec2(0.);

    for (int i = 0; i < ${MAX_WAVES}; i++) {
      vec2 distanceFromWave = (uv - waves[i].xy) * scale;
      float radius = length(distanceFromWave);
      float age = waves[i].z;
      float phase = radius - .32 * age;

      offset += distanceFromWave / (radius + .015)
        * sin(47. * phase)
        * exp(-45. * phase * phase - 3.8 * age)
        * .012
        * (1. - smoothstep(.45, 1.42, age))
        * cos(2.5 * age);
    }

    vec2 crop = min(
      vec2(1.),
      vec2(viewportAspect / imageAspect, imageAspect / viewportAspect)
    );
    vec2 imagePosition = (uv + offset / scale) * crop
      + (1. - crop) * vec2(focus, .5);

    gl_FragColor = texture2D(painting, imagePosition);
  }
`

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null

  gl.shaderSource(shader, source)
  gl.compileShader(shader)

  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader

  gl.deleteShader(shader)
  return null
}

function createProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram()
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShader)
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShader)

  if (!program || !vertex || !fragment) {
    if (program) gl.deleteProgram(program)
    if (vertex) gl.deleteShader(vertex)
    if (fragment) gl.deleteShader(fragment)
    return null
  }

  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)

  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program

  gl.deleteProgram(program)
  return null
}

/**
 * Mirrors an image into WebGL and distorts its sampling coordinates around
 * pointer positions. The image remains the fallback if WebGL is unavailable.
 */
export function createRippleEffect(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  focus = 0.5,
): PaintingRipple | null {
  const context = canvas.getContext('webgl', { alpha: true, antialias: false })
  if (!context) return null
  const gl: WebGLRenderingContext = context

  const program = createProgram(gl)
  const buffer = gl.createBuffer()
  const texture = gl.createTexture()
  if (!program || !buffer || !texture) {
    if (program) gl.deleteProgram(program)
    if (buffer) gl.deleteBuffer(buffer)
    if (texture) gl.deleteTexture(texture)
    return null
  }

  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  )

  const position = gl.getAttribLocation(program, 'position')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)

  const wavesUniform = gl.getUniformLocation(program, 'waves[0]')
  const viewportAspectUniform = gl.getUniformLocation(program, 'viewportAspect')
  gl.uniform1i(gl.getUniformLocation(program, 'painting'), 0)
  gl.uniform1f(
    gl.getUniformLocation(program, 'imageAspect'),
    image.naturalWidth / image.naturalHeight,
  )
  gl.uniform1f(gl.getUniformLocation(program, 'focus'), Math.min(1, Math.max(0, focus)))

  const waves: Wave[] = Array.from({ length: MAX_WAVES }, () => ({
    x: 0,
    y: 0,
    startedAt: -RIPPLE_LIFETIME_MS,
  }))
  const waveData = new Float32Array(MAX_WAVES * 3)
  let animationFrame: number | null = null
  let disposed = false

  function stop() {
    if (animationFrame !== null) cancelAnimationFrame(animationFrame)
    animationFrame = null
    canvas.style.opacity = '0'
  }

  function draw(now: number) {
    if (disposed || now - waves[0]!.startedAt > RIPPLE_LIFETIME_MS) {
      stop()
      return
    }

    const density = Math.min(window.devicePixelRatio, 1.5)
    const width = Math.max(1, Math.round(canvas.clientWidth * density))
    const height = Math.max(1, Math.round(canvas.clientHeight * density))

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    }

    for (const [index, wave] of waves.entries()) {
      const offset = index * 3
      waveData[offset] = wave.x
      waveData[offset + 1] = wave.y
      waveData[offset + 2] = Math.min(RIPPLE_LIFETIME_MS, Math.max(0, now - wave.startedAt)) / 1000
    }

    gl.uniform1f(viewportAspectUniform, width / height)
    gl.uniform3fv(wavesUniform, waveData)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    canvas.style.opacity = '1'
    animationFrame = requestAnimationFrame(draw)
  }

  function addWave(event: PointerEvent) {
    const now = performance.now()
    if (disposed || now - waves[0]!.startedAt < MIN_WAVE_INTERVAL_MS) return

    const bounds = canvas.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return

    waves.pop()
    waves.unshift({
      x: (event.clientX - bounds.left) / bounds.width,
      y: (event.clientY - bounds.top) / bounds.height,
      startedAt: now,
    })

    if (animationFrame === null) animationFrame = requestAnimationFrame(draw)
  }

  return {
    addWave,
    dispose() {
      if (disposed) return
      disposed = true
      stop()

      gl.deleteTexture(texture)
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}
