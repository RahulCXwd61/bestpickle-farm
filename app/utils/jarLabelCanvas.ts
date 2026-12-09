export const JAR_LABEL_GEOMETRY = {
    top: 0.27,
    bottom: 0.87,
    width: 0.885,
    gap: 0.09,
    frontRotation: 182,
} as const

const TWO_PI = Math.PI * 2

export function drawStaticJarLabel(
    context: CanvasRenderingContext2D,
    image: HTMLImageElement,
    textureOffset: number
) {
    const { width, height } = context.canvas
    if (!width || !height || !image.naturalWidth || !image.naturalHeight) return

    const radius = width * JAR_LABEL_GEOMETRY.width / 2
    const top = height * JAR_LABEL_GEOMETRY.top
    const labelHeight = height * (JAR_LABEL_GEOMETRY.bottom - JAR_LABEL_GEOMETRY.top)
    const segmentCount = Math.max(180, Math.min(512, Math.ceil(width / 2)))
    const angleStep = Math.PI / segmentCount
    const textureStep = angleStep / TWO_PI
    const offset = ((textureOffset % 1) + 1) % 1

    context.clearRect(0, 0, width, height)

    for (let segment = 0; segment < segmentCount; segment++) {
        const startAngle = -Math.PI / 2 + segment * angleStep
        const endAngle = startAngle + angleStep
        const angle = (startAngle + endAngle) / 2
        const textureU = ((offset + angle / TWO_PI) % 1 + 1) % 1
        if (textureU >= 1 - JAR_LABEL_GEOMETRY.gap ||
            textureU + textureStep >= 1 - JAR_LABEL_GEOMETRY.gap) {
            continue
        }

        const sourceX = textureU / (1 - JAR_LABEL_GEOMETRY.gap) * image.naturalWidth
        const sourceWidth = textureStep / (1 - JAR_LABEL_GEOMETRY.gap) * image.naturalWidth
        const left = width / 2 + radius * Math.sin(startAngle)
        const right = width / 2 + radius * Math.sin(endAngle)

        context.drawImage(
            image,
            sourceX,
            0,
            sourceWidth,
            image.naturalHeight,
            left,
            top,
            right - left + 0.5,
            labelHeight
        )

        context.globalCompositeOperation = 'source-atop'
        context.fillStyle = `rgba(0, 0, 0, ${0.1 + (1 - Math.cos(angle)) * 0.15})`
        context.fillRect(left, top, right - left + 0.5, labelHeight)
        context.globalCompositeOperation = 'source-over'
    }
}
