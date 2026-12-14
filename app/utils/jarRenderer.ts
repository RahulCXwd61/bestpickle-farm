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
    Texture,
    TextureLoader,
    Vector2,
    WebGLRenderer,
} from 'three'
import { JAR_LABEL_GEOMETRY } from './jarLabelCanvas'

export interface JarMaterialItem {
    material: MeshStandardMaterial
    setOffset: (offset: number) => void
    dispose: () => void
}

export interface JarRenderer {
    createMaterial: (url: string, onLoad?: () => void, blob?: Blob) => JarMaterialItem
    render: (item: JarMaterialItem, offset: number) => void
    blit: (ctx: CanvasRenderingContext2D) => void
    resize: (width: number, height: number) => void
    getDimensions: () => { width: number; height: number }
    dispose: () => void
}

const CYL_CONFIG = {
    CYL_CURV: 3,
    LIGHT_INT: 0.58,
    LIGHT_AMB: 0.89,
    LIGHT_X: -1,
} as const

const ASPECT_RATIO = 630 / 1013

export async function createJarRenderer(): Promise<JarRenderer> {
    const renderer = new WebGLRenderer({ alpha: true, antialias: true })
    renderer.outputColorSpace = SRGBColorSpace
    const maxAnisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
    const textureLoader = new TextureLoader()

    const scene = new Scene()
    const camera = new OrthographicCamera(
        -ASPECT_RATIO / 2,
        ASPECT_RATIO / 2,
        0.5,
        -0.5,
        0.01,
        10
    )
    camera.position.z = 5

    const ambientLight = new AmbientLight(0xffffff, CYL_CONFIG.LIGHT_AMB)
    scene.add(ambientLight)

    const spotLight = new SpotLight(0xffffff, CYL_CONFIG.LIGHT_INT * 5)
    spotLight.distance = 6
    spotLight.angle = Math.PI / 4
    spotLight.penumbra = 0.7
    spotLight.decay = 1.2
    spotLight.position.set(CYL_CONFIG.LIGHT_X, 0.5, 0.6)
    scene.add(spotLight, spotLight.target)
    spotLight.target.position.x = 0
    spotLight.target.updateMatrixWorld()

    const mesh = new Mesh()
    scene.add(mesh)

    const cylHeight = JAR_LABEL_GEOMETRY.bottom - JAR_LABEL_GEOMETRY.top
    const cylRadius = JAR_LABEL_GEOMETRY.width * ASPECT_RATIO / 2
    const points: Vector2[] = []
    const segments = 4
    for (let i = 0; i <= segments; i++) {
        points.push(new Vector2(cylRadius, (i / segments - 0.5) * cylHeight))
    }
    mesh.geometry = new LatheGeometry(points, 72)
    mesh.position.y = 0.5 - (JAR_LABEL_GEOMETRY.top + JAR_LABEL_GEOMETRY.bottom) / 2
    mesh.rotation.x = CYL_CONFIG.CYL_CURV * Math.PI / 180

    let renderWidth = 0
    let renderHeight = 0

    return {
        createMaterial(url: string, onLoad?: () => void, blob?: Blob) {
            const uGap = { value: JAR_LABEL_GEOMETRY.gap }
            const uOffset = { value: JAR_LABEL_GEOMETRY.frontRotation / 360 }

            const texture = blob && typeof createImageBitmap === 'function'
                ? new Texture()
                : textureLoader.load(url, () => {
                    onLoad?.()
                })
            if (blob && typeof createImageBitmap === 'function') {
                createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none' })
                    .then((bitmap) => {
                        texture.image = bitmap
                        texture.flipY = false
                        texture.needsUpdate = true
                        onLoad?.()
                    })
                    .catch(() => {
                        textureLoader.load(url, (loaded) => {
                            texture.image = loaded.image
                            texture.needsUpdate = true
                            onLoad?.()
                        })
                    })
            }
            texture.wrapS = RepeatWrapping
            texture.wrapT = ClampToEdgeWrapping
            texture.colorSpace = SRGBColorSpace
            texture.generateMipmaps = true
            texture.minFilter = LinearMipmapLinearFilter
            texture.magFilter = LinearFilter
            texture.anisotropy = maxAnisotropy

            const material = new MeshStandardMaterial({
                map: texture,
                side: FrontSide,
                roughness: 0.72,
                metalness: 0,
            })

            material.customProgramCacheKey = () => 'jar-label-v1'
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

            return {
                material,
                setOffset(offset: number) {
                    uOffset.value = offset
                },
                dispose() {
                    material.dispose()
                    texture.dispose()
                },
            }
        },

        render(item: JarMaterialItem, offset: number) {
            item.setOffset(offset)
            mesh.material = item.material
            renderer.render(scene, camera)
        },

        blit(ctx: CanvasRenderingContext2D) {
            ctx.clearRect(0, 0, renderWidth, renderHeight)
            ctx.drawImage(renderer.domElement, 0, 0)
        },

        resize(width: number, height: number) {
            const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2)
            const MAX_SCALE = 1.35
            renderer.setPixelRatio(dpr)
            renderer.setSize(width * MAX_SCALE, height * MAX_SCALE, false)
            renderWidth = renderer.domElement.width
            renderHeight = renderer.domElement.height
        },

        getDimensions() {
            return { width: renderWidth, height: renderHeight }
        },

        dispose() {
            mesh.geometry.dispose()
            renderer.dispose()
            renderer.forceContextLoss?.()
        },
    }
}
