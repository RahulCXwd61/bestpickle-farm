export const JAR_LABEL_GEOMETRY = {
    top: 0.27,
    bottom: 0.87,
    width: 0.885,
    gap: 0.09,
    frontRotation: 182,
} as const

const TWO_PI = Math.PI * 2
const SHADE_STOPS = 48

/** A decoded label texture. An ImageBitmap is already decoded (off the main thread), so drawing it is cheap. */
export type JarLabelSource = HTMLImageElement | ImageBitmap

function getSourceSize(image: JarLabelSource) {
    return 'naturalWidth' in image
        ? { width: image.naturalWidth, height: image.naturalHeight }
        : { width: image.width, height: image.height }
}

export function drawStaticJarLabel(
    context: CanvasRenderingContext2D,
    image: JarLabelSource,
    textureOffset: number
) {
    const { width, height } = context.canvas
    const { width: imageWidth, height: imageHeight } = getSourceSize(image)
    if (!width || !height || !imageWidth || !imageHeight) return

    const radius = width * JAR_LABEL_GEOMETRY.width / 2
    const top = height * JAR_LABEL_GEOMETRY.top
    const labelHeight = height * (JAR_LABEL_GEOMETRY.bottom - JAR_LABEL_GEOMETRY.top)
    const segmentCount = Math.max(180, Math.min(512, Math.ceil(width / 2)))
    const angleStep = Math.PI / segmentCount
    const textureStep = angleStep / TWO_PI
    const offset = ((textureOffset % 1) + 1) % 1

    context.clearRect(0, 0, width, height)

    // 1) Draw the label as thin vertical strips. Strips are plain source-over draws, so the
    //    rasterizer can batch them.
    for (let segment = 0; segment < segmentCount; segment++) {
        const startAngle = -Math.PI / 2 + segment * angleStep
        const endAngle = startAngle + angleStep
        const angle = (startAngle + endAngle) / 2
        const textureU = ((offset + angle / TWO_PI) % 1 + 1) % 1
        if (textureU >= 1 - JAR_LABEL_GEOMETRY.gap ||
            textureU + textureStep >= 1 - JAR_LABEL_GEOMETRY.gap) {
            continue
        }

        const sourceX = textureU / (1 - JAR_LABEL_GEOMETRY.gap) * imageWidth
        const sourceWidth = textureStep / (1 - JAR_LABEL_GEOMETRY.gap) * imageWidth
        const left = width / 2 + radius * Math.sin(startAngle)
        const right = width / 2 + radius * Math.sin(endAngle)

        context.drawImage(
            image,
            sourceX,
            0,
            sourceWidth,
            imageHeight,
            left,
            top,
            right - left + 0.5,
            labelHeight
        )
    }

    // 2) Shade the cylinder edges in a single pass. The darkness only depends on the angle
    //    (0.1 + (1 - cos(angle)) * 0.15), i.e. on the horizontal position, so one gradient replaces
    //    one source-atop fillRect per strip (which forced a compositing flush for every strip).
    const shade = context.createLinearGradient(width / 2 - radius, 0, width / 2 + radius, 0)
    for (let stop = 0; stop <= SHADE_STOPS; stop++) {
        const angle = -Math.PI / 2 + (stop / SHADE_STOPS) * Math.PI
        const position = (Math.sin(angle) + 1) / 2
        shade.addColorStop(position, `rgba(0, 0, 0, ${(0.1 + (1 - Math.cos(angle)) * 0.15).toFixed(4)})`)
    }
    context.globalCompositeOperation = 'source-atop'
    context.fillStyle = shade
    context.fillRect(width / 2 - radius, top, radius * 2, labelHeight)
    context.globalCompositeOperation = 'source-over'
}
