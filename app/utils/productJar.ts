import {
    AmbientLight,
    ClampToEdgeWrapping,
    FrontSide,
    LatheGeometry,
    LinearFilter,
    LinearMipmapLinearFilter,
    Mesh,
    MeshStandardMaterial,
    OrthographicCamera,
    RepeatWrapping,
    Scene,
    SpotLight,
    SRGBColorSpace,
    TextureLoader,
    Vector2,
    WebGLRenderer,
} from 'three'

export interface ProductJarInstance {
    setSpin: (progress: number) => void
    destroy: () => void
}

export function createProductJar(
    container: HTMLElement,
    options: { labelUrl: string; onReady?: () => void }
): ProductJarInstance | null {
    const canvas = container.querySelector<HTMLCanvasElement>('[data-jar-canvas]')
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx || !options.labelUrl) return null

    const L = 630 / 1013
    const FRONT_ROT = 182
    const cfg = {
        CYL_TOP: 0.27,
        CYL_BOT: 0.87,
        CYL_WIDTH: 0.885,
        CYL_CURV: 3,
        GAP_LABEL: 0.09,
        LIGHT_INT: 0.58,
        LIGHT_AMB: 0.89,
        LIGHT_X: -1,
    }

    const initialOffset = FRONT_ROT / 360
    const renderer = new WebGLRenderer({ alpha: true, antialias: true })
    renderer.outputColorSpace = SRGBColorSpace

    const scene = new Scene()
    const camera = new OrthographicCamera(-L / 2, L / 2, 0.5, -0.5, 0.01, 10)
    camera.position.z = 5

    const ambientLight = new AmbientLight(0xffffff, cfg.LIGHT_AMB)
    scene.add(ambientLight)

    const spotLight = new SpotLight(0xffffff, cfg.LIGHT_INT * 5)
    spotLight.distance = 6
    spotLight.angle = Math.PI / 4
    spotLight.penumbra = 0.7
    spotLight.decay = 1.2
    spotLight.position.set(cfg.LIGHT_X, 0.5, 0.6)
    scene.add(spotLight, spotLight.target)
    spotLight.target.position.x = 0
    spotLight.target.updateMatrixWorld()

    const cylHeight = cfg.CYL_BOT - cfg.CYL_TOP
    const cylRadius = (cfg.CYL_WIDTH * L) / 2
    const points: Vector2[] = []
    const steps = 16
    for (let i = 0; i <= steps; i += 1) {
        points.push(new Vector2(cylRadius, (i / steps - 0.5) * cylHeight))
    }
    const geometry = new LatheGeometry(points, 128)

    const uOffset = { value: initialOffset }
    const uGap = { value: cfg.GAP_LABEL }

    let needsDraw = true
    let isReadyFired = false
    let isTextureLoaded = false

    const textureLoader = new TextureLoader()
    const texture = textureLoader.load(options.labelUrl, () => {
        isTextureLoaded = true
        needsDraw = true
    })
    texture.wrapS = RepeatWrapping
    texture.wrapT = ClampToEdgeWrapping
    texture.colorSpace = SRGBColorSpace
    texture.generateMipmaps = true
    texture.minFilter = LinearMipmapLinearFilter
    texture.magFilter = LinearFilter
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy()

    const material = new MeshStandardMaterial({
        map: texture,
        side: FrontSide,
        roughness: 0.72,
        metalness: 0,
    })

    material.onBeforeCompile = (shader) => {
        shader.uniforms.uGap = uGap
        shader.uniforms.uOffset = uOffset
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <common>',
            `#include <common>
uniform float uGap;
uniform float uOffset;`
        )
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <map_fragment>',
            `
            #ifdef USE_MAP
              float _u = fract(vMapUv.x + uOffset);
              if (_u >= 1.0 - uGap) discard;
              float _r = _u / max(1.0 - uGap, 0.001);
              vec4 sampledDiffuseColor = texture2D(map, vec2(_r, vMapUv.y));
              diffuseColor *= sampledDiffuseColor;
            #endif
            `
        )
    }

    const mesh = new Mesh(geometry, material)
    mesh.position.y = 0.5 - (cfg.CYL_TOP + cfg.CYL_BOT) / 2
    mesh.rotation.x = (cfg.CYL_CURV * Math.PI) / 180
    scene.add(mesh)

    let domW = 0
    let domH = 0

    const updateSize = () => {
        const clientW = canvas.clientWidth || 540
        const clientH = canvas.clientHeight || 869
        if (!clientW || !clientH) return
        const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)
        renderer.setPixelRatio(dpr)
        renderer.setSize(clientW, clientH, false)
        domW = renderer.domElement.width
        domH = renderer.domElement.height
        canvas.width = domW
        canvas.height = domH
        needsDraw = true
    }

    updateSize()
    const resizeObserver = new ResizeObserver(updateSize)
    resizeObserver.observe(canvas)

    let spin = 0
    let lastOffset = Number.NaN
    let isRunning = true
    let rafId = 0

    const renderLoop = () => {
        if (!isRunning) return
        rafId = requestAnimationFrame(renderLoop)
        // Never draw before the label texture is uploaded: an unloaded map renders solid black.
        if (!isTextureLoaded) return
        const offset = initialOffset + spin
        if (!needsDraw && Math.abs(offset - lastOffset) < 1e-6) return
        needsDraw = false
        lastOffset = offset
        uOffset.value = offset
        renderer.render(scene, camera)
        ctx.clearRect(0, 0, domW, domH)
        ctx.drawImage(renderer.domElement, 0, 0)
        if (!isReadyFired) {
            isReadyFired = true
            options.onReady?.()
        }
    }

    rafId = requestAnimationFrame(renderLoop)

    return {
        setSpin(progress: number) {
            spin = progress
            needsDraw = true
        },
        destroy() {
            isRunning = false
            cancelAnimationFrame(rafId)
            resizeObserver.disconnect()
            geometry.dispose()
            material.dispose()
            texture.dispose()
            renderer.dispose()
        },
    }
}
