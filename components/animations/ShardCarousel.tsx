// Shard Carousel — Originkit

"use client"

import {
    forwardRef,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
} from "react"
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent } from "react"

/*
 * ShardCarousel — a looping strip of cards that break into jagged shards as
 * they leave the middle and knit back whole as they return. Dragging scrubs the
 * break, so a parked card is always one clean sheet.
 *
 * Built after a screen recording (vid27.mp4: 728 × 754, 30 fps, six sample
 * dashboard cards on a light grey stage).
 *
 * Measured off the frames (d = a card's offset from the middle, in cards):
 * - A card's centre sits at 468·d world px and its scale is
 *   1 − 0.339·|d|^1.45. Twelve flat frames fit that curve.
 * - About 30 jagged cells each slide a nearly equal distance away from the
 *   card's centre, so a hole opens in the middle and the rim stays together.
 * - The hairline cracks are not drawn: they are cell edges whose direction lets
 *   them open first, which is why they read as broken dashes.
 *
 * Deviations, for a component:
 * - Nothing photographic ships in the file. The six sample cards are painted
 *   on a 2D canvas from a few measured colour fields and vector marks.
 * - Vertical wheel moves the strip without blocking the page, so the component
 *   cannot trap a visitor's scroll. Horizontal wheel moves it alone.
 * - It draws no text of its own, only the cards, so it sits under any page's
 *   copy.
 *
 * How it is built:
 * - One WebGL2 canvas filling the frame. Cards live in one texture array.
 * - One mesh of fan-triangulated cells, rebuilt only when Pieces, Jagged or Seed
 *   change. Each cell's edge is antialiased analytically.
 * - A closed card is one plain sheet, so it cannot show seams. A sheet stays
 *   under the shards until their gaps are wide enough to read as cracks.
 * - Settled scenes draw nothing, off-screen ones never run. While moving,
 *   frames are locked to whole vsyncs near 60 fps and motion is stepped at a
 *   fixed 120 Hz. Resolution steps down on its own if frames run late.
 */

// ---------------------------------------------------------------- reference

const REF_W = 728
const REF_H = 754
const REF_ASPECT = REF_W / REF_H

const CARD_W = 296
const CARD_H = 372

/** Bulge-grade magnification on a 2× buffer needs about 980 px across. */
const TEX_W = 1024
const TEX_H = 1280
/** Reads a slightly sharper mip, so small type on the cards stays crisp. */
const LOD_BIAS = "-0.5"
const TILT_CAM = 1400

const DRAG_OMEGA = 34
const SNAP_OMEGA = 9.5
const STEP = 1 / 120

/** The cards' type. The component draws no text of its own. */
const CARD_FONT = '"Segoe UI", Arial, sans-serif'

/** The arrow keys work, so a keyboard user needs to see the focus. */
const FOCUS_RING = "[data-carousel-root]:focus-visible{outline:2px solid #1B1B1D!important;outline-offset:-2px}"

// ------------------------------------------------------------------ defaults

export interface CarouselPlacement {
    x?: number
    y?: number
    angle?: number
    tilt?: number
}

const DEFAULT_PLACEMENT = { x: 0, y: 0, angle: 0, tilt: 0 }

const DEFAULT_SHARDS = { pieces: 30, spread: 5, spin: 26, jagged: 5 }

const DEFAULT_AUTO = {
    enabled: true,
    interval: 3,
    direction: "next" as "next" | "previous",
    pauseOnHover: true,
    glide: 5,
}

export type AutoOptions = Partial<typeof DEFAULT_AUTO>

const DEFAULT_ADVANCED = {
    pitch: 468,
    depthPower: 1.45,
    openCurve: 1.05,
    shutAt: 0.012,
    seed: 77,
}

type Advanced = Partial<typeof DEFAULT_ADVANCED>

export interface CardImage {
    image?: unknown
    offsetY?: number
}

export interface ShardCarouselProps {
    /** Pictures for the cards. Empty shows the six sample cards. */
    images?: Array<CardImage | string>
    background?: string
    ariaLabel?: string
    spacing?: number
    cardWidth?: number
    cardHeight?: number
    radius?: number
    placement?: CarouselPlacement
    sideDepth?: number
    shards?: Partial<typeof DEFAULT_SHARDS>
    dragSensitivity?: number
    scrollSensitivity?: number
    /** Steps to the next card on its own. */
    autoplay?: boolean
    /** Seconds each card rests in the middle before the next one moves in. */
    delay?: number
    direction?: "next" | "previous"
    pauseOnHover?: boolean
    /** How fast a card travels to the middle, 1–10. */
    glide?: number
    advanced?: Advanced
    style?: CSSProperties
}

export interface ShardCarouselHandle {
    step: (direction: "next" | "previous") => void
}

// -------------------------------------------------------------------- images

function imageOf(item: CardImage | string | null | undefined): string {
    if (!item) return ""
    if (typeof item === "string") return item
    const inner = (item as CardImage).image ?? item
    if (typeof inner === "string") return inner
    const src = (inner as { src?: unknown }).src
    return typeof src === "string" ? src : ""
}

function offsetOf(item: CardImage | string | null | undefined): number {
    if (!item || typeof item === "string") return 0
    const v = (item as CardImage).offsetY
    return typeof v === "number" ? v : 0
}

// ------------------------------------------------------------- sample cards

type Blob = readonly [number, number, number, number, number, number, number, number]

interface SampleCard {
    base: readonly [number, number, number]
    blobs: readonly Blob[]
    lines: readonly [string, string]
    foot: string
    value: string
    unit: string
    /** x of the numeral's left, baseline, size, in card px. */
    num: readonly [number, number, number]
    /** x, baseline and size of the unit. */
    tail: readonly [number, number, number]
    numTop: string
    numBottom: string
    /** Tracking of the numeral. */
    track: string
    /** Soft copy under the numeral: colour, drop, clip bottom, composite. */
    ghost: readonly [string, number, number, GlobalCompositeOperation]
    badge?: string
    mark: "solar" | "surf" | "coffee" | "heart" | "deep" | "night"
}

// Colour fields: least-squares Gaussians over the card's own pixels with the
// text masked out (under 4.4/255 rms on every card). Fields, not pictures.
const SAMPLES: readonly SampleCard[] = [
    {
        base: [244, 139, 65],
        blobs: [
            [264, 330, 73, 84, 255, 147, 184, 0.87],
            [307, 94, 65, 91, 249, 56, 53, 0.91],
            [25, 94, 185, 67, 255, 228, 74, 1],
            [135, 220, 64, 65, 0, 194, 12, 0.47],
            [-46, 124, 87, 159, 248, 0, 48, 0.62],
            [3, 371, 125, 53, 248, 104, 75, 1],
        ],
        lines: ["Solar output", "Rooftop array"],
        foot: "Peak today at 13:10",
        value: "6.4",
        unit: "kW",
        num: [72, 215, 92],
        tail: [199, 170, 25],
        numTop: "#FFFFFF",
        numBottom: "#FFF3D8",
        track: "-0.07em",
        ghost: ["rgba(26, 116, 16, 0.55)", 36, 250, "source-over"],
        mark: "solar",
    },
    {
        base: [21, 116, 94],
        blobs: [
            [259, 321, 55, 43, 153, 213, 197, 0.88],
            [232, 103, 57, 58, 55, 255, 204, 1],
            [-80, 153, 216, 78, 9, 0, 7, 0.84],
            [79, 34, 43, 277, 0, 13, 20, 0.47],
            [10, -18, 26, 201, 1, 50, 46, 0.62],
            [95, 297, 67, 70, 5, 137, 103, 1],
        ],
        lines: ["Surf report", "North beach"],
        foot: "Period 14 s · Low tide 16:05",
        value: "2.8",
        unit: "m",
        num: [80, 215, 92],
        tail: [204, 170, 25],
        numTop: "#F2FFFA",
        numBottom: "#44DDAE",
        track: "-0.065em",
        ghost: ["rgba(80, 220, 170, 0.34)", 48, 262, "source-over"],
        badge: "Offshore",
        mark: "surf",
    },
    {
        base: [60, 41, 64],
        blobs: [
            [58, 313, 74, 61, 255, 147, 38, 1],
            [272, 120, 31, 48, 110, 80, 255, 1],
            [45, 242, 46, 52, 255, 150, 57, 0.81],
            [279, 343, 46, 36, 248, 72, 143, 0.49],
            [145, 102, 162, 126, 0, 3, 34, 0.75],
            [248, 54, 77, 52, 100, 72, 255, 0.71],
        ],
        lines: ["Coffee roast", "Batch 27"],
        foot: "First crack in 3:40",
        value: "212",
        unit: "°C",
        num: [71, 226, 86],
        tail: [201, 189, 25],
        numTop: "#FFE9C6",
        numBottom: "#F58A3E",
        track: "-0.04em",
        ghost: ["rgba(240, 150, 70, 0.3)", 44, 262, "source-over"],
        mark: "coffee",
    },
    {
        base: [176, 33, 50],
        blobs: [
            [200, 215, 66, 57, 0, 19, 6, 0.74],
            [58, 198, 56, 115, 238, 67, 31, 1],
            [249, 33, 66, 212, 255, 40, 116, 1],
            [36, 370, 105, 71, 62, 0, 40, 0.67],
            [126, 255, 32, 54, 37, 0, 34, 0.35],
            [233, -23, 175, 85, 98, 17, 34, 0.91],
        ],
        lines: ["Heart rate", "Morning run"],
        foot: "Zone 4 · 38 min",
        value: "142",
        unit: "bpm",
        num: [68, 226, 90],
        tail: [211, 195, 23],
        numTop: "#FFFFFF",
        numBottom: "#FFB0C4",
        track: "-0.04em",
        ghost: ["rgba(60, 0, 20, 0.28)", 40, 258, "source-over"],
        mark: "heart",
    },
    {
        base: [6, 14, 44],
        blobs: [
            [249, 128, 51, 205, 23, 70, 138, 0.82],
            [176, 263, 125, 42, 19, 85, 197, 1],
            [264, 346, 62, 54, 212, 255, 253, 1],
            [123, 339, 81, 42, 12, 88, 249, 0.76],
            [248, -59, 37, 256, 2, 0, 60, 0.42],
            [226, 189, 44, 55, 12, 71, 220, 0.73],
        ],
        lines: ["Deep focus", "This week"],
        foot: "Best day, Thursday",
        value: "18.5",
        unit: "h",
        num: [64, 202, 86],
        tail: [214, 166, 25],
        numTop: "#A4F0FF",
        numBottom: "#2FA6FF",
        track: "-0.04em",
        ghost: ["rgba(70, 170, 255, 0.3)", 48, 245, "source-over"],
        badge: "+12%",
        mark: "deep",
    },
    {
        base: [118, 51, 187],
        blobs: [
            [197, 192, 120, 44, 0, 0, 0, 0.99],
            [85, 174, 36, 59, 73, 43, 49, 0.46],
            [86, 153, 66, 300, 26, 0, 73, 0.64],
            [233, 188, 72, 155, 155, 67, 255, 0.78],
            [-20, 141, 39, 201, 33, 5, 76, 0.57],
            [230, 289, 68, 69, 249, 212, 202, 0.33],
        ],
        lines: ["Night sky", "Moon phase"],
        foot: "Waxing gibbous · Rises 18:42",
        value: "84",
        unit: "%",
        num: [104, 291, 52],
        tail: [170, 268, 17],
        numTop: "#F4DCFF",
        numBottom: "#C25CF2",
        track: "-0.04em",
        ghost: ["rgba(214, 120, 255, 0.34)", 30, 322, "source-over"],
        mark: "night",
    },
]

const GAUSS_STOPS = [0, 0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4, 2.8, 3.2]

function fillBlob(ctx: CanvasRenderingContext2D, b: Blob): void {
    const [cx, cy, sx, sy, r, g, b2, a] = b
    ctx.save()
    ctx.translate(cx, cy)
    ctx.scale(sx, sy)
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 3.2)
    for (const t of GAUSS_STOPS) {
        const al = t >= 3.2 ? 0 : a * Math.exp(-0.5 * t * t)
        grad.addColorStop(t / 3.2, `rgba(${r},${g},${b2},${al.toFixed(4)})`)
    }
    ctx.fillStyle = grad
    ctx.fillRect(-3.2, -3.2, 6.4, 6.4)
    ctx.restore()
}

function setSpacing(ctx: CanvasRenderingContext2D, value: string): void {
    const c = ctx as CanvasRenderingContext2D & { letterSpacing?: string }
    if ("letterSpacing" in c) c.letterSpacing = value
}

/** Draws text's blurred shadow only, so nothing depends on `ctx.filter`. */
function softText(
    ctx: CanvasRenderingContext2D,
    text: string,
    x: number,
    y: number,
    colour: string,
    blur: number,
    pxScale: number
): void {
    const FAR = 4000
    ctx.save()
    ctx.shadowColor = colour
    ctx.shadowBlur = blur * pxScale
    ctx.shadowOffsetX = FAR * pxScale
    ctx.fillStyle = "#000"
    ctx.fillText(text, x - FAR, y)
    ctx.restore()
}

function roundBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number): void {
    const r = Math.min(radius, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + r, y)
    ctx.arcTo(x + w, y, x + w, y + h, r)
    ctx.arcTo(x + w, y + h, x, y + h, r)
    ctx.arcTo(x, y + h, x, y, r)
    ctx.arcTo(x, y, x + w, y, r)
    ctx.closePath()
}

function smoothPath(ctx: CanvasRenderingContext2D, xs: number[], ys: number[]): void {
    ctx.moveTo(xs[0], ys[0])
    for (let i = 1; i < xs.length - 1; i++) {
        const mx = (xs[i] + xs[i + 1]) / 2
        const my = (ys[i] + ys[i + 1]) / 2
        ctx.quadraticCurveTo(xs[i], ys[i], mx, my)
    }
    ctx.lineTo(xs[xs.length - 1], ys[ys.length - 1])
}

function drawMark(
    ctx: CanvasRenderingContext2D,
    card: SampleCard,
    w: number,
    h: number,
    family: string
): void {
    const ox = (w - CARD_W) / 2
    const oy = (h - CARD_H) / 2
    ctx.save()
    ctx.translate(ox, oy)
    if (card.mark === "solar") {
        const count = 24
        for (let i = 0; i < count; i++) {
            const x = 28 + i * (240 / (count - 1)) - 1.7
            const t = (i - 12.2) / 5.4
            const tall = 2 + 45 * Math.exp(-0.5 * t * t) * (i > 3 && i < 21 ? 1 : 0.05)
            const peak = i === 13
            ctx.fillStyle = peak ? "rgba(255,255,255,0.98)" : "rgba(255,246,226,0.5)"
            const top = 295 - tall
            roundBox(ctx, x, top, peak ? 4.6 : 4.2, tall, 2)
            ctx.fill()
        }
        ctx.font = `400 9.5px ${family}`
        ctx.fillStyle = "rgba(255,246,235,0.62)"
        ctx.textAlign = "left"
        ctx.fillText("06", 28, 311)
        ctx.textAlign = "center"
        ctx.fillText("12", 147, 311)
        ctx.textAlign = "right"
        ctx.fillText("18", 268, 311)
        ctx.textAlign = "left"
    } else if (card.mark === "surf") {
        const rows: Array<[number, number, number, number]> = [
            [0, 0.88, 10, 0],
            [13, 0.46, 7.5, 0.045],
            [26, 0.2, 4.6, 0.09],
        ]
        for (const [drop, alpha, amp, lag] of rows) {
            const xs: number[] = []
            const ys: number[] = []
            for (let i = 0; i <= 60; i++) {
                const t = i / 60
                xs.push(20 + t * 256)
                const th = 17.75 * (t - 0.168 - lag) + Math.PI / 2
                ys.push(260 + drop - amp * Math.sin(th + 0.55 * Math.sin(th)) + (t < 0.08 ? 7 * (1 - t / 0.08) : 0))
            }
            ctx.beginPath()
            smoothPath(ctx, xs, ys)
            ctx.strokeStyle = `rgba(214,255,240,${alpha})`
            ctx.lineWidth = 1.05
            ctx.stroke()
        }
    } else if (card.mark === "coffee") {
        const count = 24
        for (let i = 0; i < count; i++) {
            const x = 28 + i * (240 / (count - 1)) - 3.4
            const lit = i < 15
            const t = i / 14
            ctx.fillStyle = lit ? `rgba(${242 + 8 * t},${150 - 40 * t},${90 - 30 * t},${0.55 + 0.42 * t})` : "rgba(255,255,255,0.11)"
            roundBox(ctx, x, 257.6, 7.2, 3.6, 1.2)
            ctx.fill()
        }
        ctx.font = `400 9.5px ${family}`
        ctx.textAlign = "left"
        ctx.fillStyle = "rgba(255,255,255,0.42)"
        ctx.fillText("Drying", 27, 277)
        ctx.textAlign = "center"
        ctx.fillStyle = "rgba(255,255,255,0.82)"
        ctx.fillText("Maillard", 148, 277)
        ctx.textAlign = "right"
        ctx.fillStyle = "rgba(255,255,255,0.42)"
        ctx.fillText("Develop", 269, 277)
        ctx.textAlign = "left"
    } else if (card.mark === "heart") {
        ctx.fillStyle = "#FFFFFF"
        ctx.save()
        ctx.shadowColor = "rgba(255,255,255,0.9)"
        ctx.shadowBlur = 8
        ctx.beginPath()
        ctx.arc(24, 83.6, 2.9, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
        ctx.font = `400 10.5px ${family}`
        ctx.fillStyle = "rgba(255,255,255,0.72)"
        ctx.fillText("Live", 32, 87.4)
        const pts: Array<[number, number]> = [[20, 269]]
        const beats = [42, 104, 169, 232]
        for (const b of beats) {
            pts.push(
                [b - 2, 269],
                [b + 1, 264],
                [b + 4, 269],
                [b + 7, 269],
                [b + 11, 244],
                [b + 15, 277],
                [b + 18, 269],
                [b + 25, 269],
                [b + 28, 259],
                [b + 32, 269]
            )
        }
        pts.push([276, 269])
        const grad = ctx.createLinearGradient(20, 0, 276, 0)
        grad.addColorStop(0, "rgba(255,226,232,0)")
        grad.addColorStop(0.18, "rgba(255,226,232,0.55)")
        grad.addColorStop(1, "rgba(255,240,244,0.96)")
        ctx.strokeStyle = grad
        ctx.lineWidth = 1.35
        ctx.lineJoin = "round"
        ctx.beginPath()
        ctx.moveTo(pts[0][0], pts[0][1])
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
        ctx.stroke()
    } else if (card.mark === "deep") {
        const tall = [30, 42, 35, 52, 45, 24, 21]
        const days = ["M", "T", "W", "T", "F", "S", "S"]
        for (let i = 0; i < 7; i++) {
            const x = 32 + i * 37
            const top = 296 - tall[i]
            const lit = i === 3
            const grad = ctx.createLinearGradient(0, top, 0, 296)
            grad.addColorStop(0, lit ? "rgba(150,226,255,0.98)" : "rgba(120,190,255,0.52)")
            grad.addColorStop(1, lit ? "rgba(40,140,255,0.9)" : "rgba(50,120,235,0.32)")
            ctx.save()
            if (lit) {
                ctx.shadowColor = "rgba(60,170,255,0.9)"
                ctx.shadowBlur = 16
            }
            ctx.fillStyle = grad
            roundBox(ctx, x, top, 16.5, tall[i], 4.5)
            ctx.fill()
            ctx.restore()
            ctx.font = `${lit ? 600 : 400} 9.5px ${family}`
            ctx.textAlign = "center"
            ctx.fillStyle = lit ? "rgba(255,255,255,0.86)" : "rgba(255,255,255,0.42)"
            ctx.fillText(days[i], x + 8.2, 312)
        }
        ctx.textAlign = "left"
    } else if (card.mark === "night") {
        const cx = 155
        const cy = 176
        const r = 48.5
        ctx.save()
        const halo = ctx.createRadialGradient(cx - 8, cy, r * 0.8, cx - 8, cy, r * 1.32)
        halo.addColorStop(0, "rgba(255,226,255,0.3)")
        halo.addColorStop(1, "rgba(255,226,255,0)")
        ctx.fillStyle = halo
        ctx.beginPath()
        ctx.arc(cx - 8, cy, r * 1.34, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = "rgba(44,10,104,0.74)"
        ctx.beginPath()
        ctx.arc(cx - 8, cy, r, 0, Math.PI * 2)
        ctx.fill()
        const moon = ctx.createRadialGradient(cx - 14, cy - 18, 4, cx, cy, r * 1.04)
        moon.addColorStop(0, "#F9E7FF")
        moon.addColorStop(0.55, "#EFD2FF")
        moon.addColorStop(1, "#BE92F2")
        ctx.fillStyle = moon
        ctx.beginPath()
        ctx.ellipse(cx + 2, cy, r * 0.87, r * 1.02, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
        const stars: Array<[number, number, number]> = [
            [172, 90, 0.5],
            [228, 120, 0.6],
            [262, 127, 0.7],
            [34, 110, 0.5],
            [254, 141, 0.5],
            [214, 146, 0.45],
            [36, 128, 0.4],
            [184, 236, 0.5],
            [262, 289, 0.45],
            [50, 304, 0.4],
            [78, 258, 0.4],
        ]
        ctx.fillStyle = "rgba(255,232,255,0.55)"
        for (const [x, y, s] of stars) {
            ctx.beginPath()
            ctx.arc(x, y, s, 0, Math.PI * 2)
            ctx.fill()
        }
    }
    ctx.restore()
}

/** Paints one sample card into a canvas of TEX_W × TEX_H, shown at w × h px. */
function paintSample(
    ctx: CanvasRenderingContext2D,
    card: SampleCard,
    w: number,
    h: number,
    family: string
): void {
    const sx = TEX_W / w
    const sy = TEX_H / h
    const ox = (w - CARD_W) / 2
    const oy = (h - CARD_H) / 2
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.globalCompositeOperation = "source-over"
    ctx.fillStyle = `rgb(${card.base[0]},${card.base[1]},${card.base[2]})`
    ctx.fillRect(0, 0, TEX_W, TEX_H)
    ctx.setTransform(sx, 0, 0, sy, 0, 0)

    ctx.save()
    ctx.scale(w / CARD_W, h / CARD_H)
    for (const blob of card.blobs) fillBlob(ctx, blob)
    ctx.restore()

    ctx.textBaseline = "alphabetic"
    ctx.textAlign = "left"
    const [nx, ny, ns] = card.num
    const numFont = `500 ${ns}px ${family}`

    // The soft copy under the numeral, cut off by the chart's box as in the
    // recording.
    const [ghostColour, drop, clipBottom, ghostOp] = card.ghost
    ctx.save()
    ctx.translate(ox, oy)
    ctx.beginPath()
    ctx.rect(0, 0, CARD_W, clipBottom)
    ctx.clip()
    ctx.globalCompositeOperation = ghostOp
    ctx.font = numFont
    setSpacing(ctx, card.track)
    softText(ctx, card.value, nx, ny + drop, ghostColour, 26, Math.min(sx, sy))
    softText(ctx, card.value, nx, ny + drop, ghostColour, 26, Math.min(sx, sy))
    ctx.restore()

    drawMark(ctx, card, w, h, family)

    ctx.save()
    ctx.translate(ox, oy)
    ctx.font = numFont
    setSpacing(ctx, card.track)
    const top = ny - ns * 0.74
    const grad = ctx.createLinearGradient(0, top, 0, ny)
    grad.addColorStop(0, card.numTop)
    grad.addColorStop(1, card.numBottom)
    ctx.fillStyle = grad
    ctx.fillText(card.value, nx, ny)
    const [tx, ty, ts] = card.tail
    ctx.font = `500 ${ts}px ${family}`
    setSpacing(ctx, "-0.01em")
    ctx.fillStyle = card.numTop
    ctx.fillText(card.unit, tx, ty)
    ctx.restore()

    // Copy hugs the card's corners, so it stays put when the card is resized.
    ctx.font = `400 12.7px ${family}`
    setSpacing(ctx, "-0.022em")
    ctx.fillStyle = "rgba(255,255,255,0.94)"
    ctx.fillText(card.lines[0], 21, 44)
    ctx.fillText(card.lines[1], 21, 60)
    ctx.fillText(card.foot, 21, h - 26.6)

    if (card.badge) {
        ctx.font = `400 8.7px ${family}`
        const textW = ctx.measureText(card.badge).width
        const bw = textW + 13
        const bx = w - 21 - bw
        ctx.fillStyle = "rgba(255,255,255,0.11)"
        roundBox(ctx, bx, 33.4, bw, 16.4, 8.2)
        ctx.fill()
        ctx.fillStyle = "rgba(255,255,255,0.8)"
        ctx.fillText(card.badge, bx + 6.5, 44.6)
    }
    setSpacing(ctx, "0px")
    ctx.setTransform(1, 0, 0, 1, 0, 0)
}

// ------------------------------------------------------------- shard mesh

function mulberry(seed: number): () => number {
    let a = seed >>> 0
    return () => {
        a = (a + 0x6d2b79f5) >>> 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

type Pt = [number, number]

function clipHalf(poly: Pt[], px: number, py: number, nx: number, ny: number): Pt[] {
    const out: Pt[] = []
    for (let i = 0; i < poly.length; i++) {
        const a = poly[i]
        const b = poly[(i + 1) % poly.length]
        const da = (a[0] - px) * nx + (a[1] - py) * ny
        const db = (b[0] - px) * nx + (b[1] - py) * ny
        if (da <= 0) out.push(a)
        if (da <= 0 !== db <= 0) {
            const t = da / (da - db)
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
        }
    }
    return out
}

/**
 * The Voronoi cells of a jittered grid on a W × H card, with every interior
 * edge broken into a zigzag. The zigzag is keyed on the edge, so the two cells
 * either side share it exactly and the card closes without a seam.
 * Five floats per vertex plus shard data: pos.xy, centre.xy, rand.xy, edge.
 */
function buildShards(pieces: number, jagged: number, seed: number): { data: Float32Array; count: number } {
    const W = CARD_W
    const H = CARD_H
    const NY = Math.max(2, Math.round(Math.sqrt((pieces * H) / W)))
    const NX = Math.max(2, Math.round(pieces / NY))
    const rnd = mulberry(seed)
    const seeds: Pt[] = []
    for (let j = 0; j < NY; j++) {
        for (let i = 0; i < NX; i++) {
            seeds.push([((i + 0.2 + rnd() * 0.6) / NX) * W, ((j + 0.2 + rnd() * 0.6) / NY) * H])
        }
    }
    const key = (p: Pt) => `${Math.round(p[0] * 16)},${Math.round(p[1] * 16)}`
    const zig = (a: Pt, b: Pt): Pt[] => {
        const ka = key(a)
        const kb = key(b)
        const flip = ka > kb
        const s = flip ? b : a
        const e = flip ? a : b
        const len = Math.hypot(e[0] - s[0], e[1] - s[1])
        const onRim = (p: Pt) => p[0] < 0.01 || p[1] < 0.01 || p[0] > W - 0.01 || p[1] > H - 0.01
        if (len < 9 || (onRim(s) && onRim(e) && (s[0] === e[0] || s[1] === e[1]))) return []
        let h = 0
        for (const c of ka < kb ? ka + kb : kb + ka) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0
        const r = mulberry(h)
        const steps = len > 52 ? 4 : len > 26 ? 3 : 2
        const nx = -(e[1] - s[1]) / len
        const ny = (e[0] - s[0]) / len
        const pts: Pt[] = []
        for (let k = 1; k < steps; k++) {
            const t = (k + (r() - 0.5) * 0.5) / steps
            const off = (k % 2 ? 1 : -1) * (0.5 + r()) * Math.min(len * 0.15, 7) * jagged
            pts.push([s[0] + (e[0] - s[0]) * t + nx * off, s[1] + (e[1] - s[1]) * t + ny * off])
        }
        return flip ? pts.reverse() : pts
    }
    const rows: number[] = []
    for (let i = 0; i < seeds.length; i++) {
        let cell: Pt[] = [
            [0, 0],
            [W, 0],
            [W, H],
            [0, H],
        ]
        const [sx, sy] = seeds[i]
        for (let j = 0; j < seeds.length; j++) {
            if (i === j) continue
            const [ox, oy] = seeds[j]
            cell = clipHalf(cell, (sx + ox) / 2, (sy + oy) / 2, ox - sx, oy - sy)
            if (cell.length < 3) break
        }
        if (cell.length < 3) continue
        // Both cells on a seam clip it on their own, so their shared corners
        // differ in the last bits and the zigzag keyed on them can differ
        // outright. Snapped to one grid they are the same points.
        cell = cell.map((p): Pt => [Math.round(p[0] * 16) / 16, Math.round(p[1] * 16) / 16])
        cell = cell.filter((p, k) => {
            const q = cell[(k + 1) % cell.length]
            return p[0] !== q[0] || p[1] !== q[1]
        })
        if (cell.length < 3) continue
        const ring: Pt[] = []
        for (let k = 0; k < cell.length; k++) {
            const a = cell[k]
            const b = cell[(k + 1) % cell.length]
            ring.push(a, ...zig(a, b))
        }
        let cx = 0
        let cy = 0
        for (const p of cell) {
            cx += p[0]
            cy += p[1]
        }
        cx /= cell.length
        cy /= cell.length
        const ra = rnd()
        const rb = rnd()
        const fx = cx / W - 0.5
        const fy = cy / H - 0.5
        for (let k = 0; k < ring.length; k++) {
            const a = ring[k]
            const b = ring[(k + 1) % ring.length]
            const dx = b[0] - a[0]
            const dy = b[1] - a[1]
            const len = Math.hypot(dx, dy) || 1
            const dist = Math.abs((cx - a[0]) * dy - (cy - a[1]) * dx) / len
            const put = (p: Pt, e: number) => rows.push(p[0] / W - 0.5, p[1] / H - 0.5, fx, fy, ra, rb, e)
            put([cx, cy], dist)
            put(a, 0)
            put(b, 0)
        }
    }
    return { data: new Float32Array(rows), count: rows.length / 7 }
}

// -------------------------------------------------------------------- shaders

const VS_HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uView;
uniform vec2 uCentre;
uniform vec4 uPlace;
uniform vec2 uShift;
// Placement: Angle and Tilt about the strip's centre, offsets last, so a moved
// strip spins in place. Tilt is a true lean, not a squash.
vec4 toClip(vec2 p) {
    vec2 q = vec2(uPlace.x * p.x - uPlace.y * p.y, uPlace.y * p.x + uPlace.x * p.y);
    float w = 1.0 - q.y * uPlace.z / ${TILT_CAM.toFixed(1)};
    q.y *= uPlace.w;
    vec2 o = uCentre + uShift;
    return vec4(2.0 * (q.x + o.x * w) / uView.x - w, w - 2.0 * (q.y + o.y * w) / uView.y, 0.0, w);
}
`

const FS_HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform sampler2DArray uTex;
uniform float uLayer;
uniform vec4 uCrop;
uniform vec2 uSize;
uniform float uRadius;
uniform float uAlpha;
out vec4 outColor;
float rrect(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
vec2 cropUv(vec2 uv) { return uCrop.xy + uv * uCrop.zw; }
// Analytic edge of the rounded card, so no MSAA is needed. The mesh stops at
// the card's outline, so no fragment exists outside it: the fade has to sit
// wholly inside, from 0 on the outline to 1 a pixel in. Centred on the outline
// it starts at 0.5, every slanted edge turns into hard steps and reads dashed.
float cardCover(vec2 uv) {
    float d = rrect((uv - 0.5) * uSize, uSize * 0.5, uRadius);
    float w = max(length(vec2(dFdx(d), dFdy(d))), 1e-4);
    return clamp(-d / w, 0.0, 1.0);
}
`

const SHARD_VS = VS_HEAD + `
in vec2 aPos;
in vec2 aCell;
in vec2 aRnd;
in float aEdge;
uniform vec2 uSize;
uniform vec4 uFlat;
out vec2 vUv;
out float vEdge;
out float vOpen;
void main() {
    float amount = uFlat.z;
    float turn = uFlat.w * (aRnd.x - 0.5);
    float c = cos(turn), sn = sin(turn);
    vec2 q = (aPos - aCell) * uSize;
    vec2 cell = aCell * uSize;
    float len = max(length(cell), 1.0);
    // The vertex's own position plus what moved it, not centre + arm: with
    // nothing to move, two shards then land on the very same float.
    vec2 turned = vec2(c * q.x - sn * q.y, sn * q.x + c * q.y) - q;
    vec2 move = cell / len * amount * (0.55 + 0.9 * aRnd.y);
    vec2 p = (aPos * uSize + turned + move) * uFlat.y + vec2(uFlat.x, 0.0);
    vUv = aPos + 0.5;
    vEdge = aEdge;
    vOpen = amount;
    gl_Position = toClip(p);
}
`

const SHARD_FS = FS_HEAD + `
in vec2 vUv;
in float vEdge;
in float vOpen;
void main() {
    float cover = cardCover(vUv);
    float w = max(length(vec2(dFdx(vEdge), dFdy(vEdge))), 1e-4);
    float edge = clamp(vEdge / w, 0.0, 1.0);
    // A closed card must show no seams at all.
    cover *= mix(1.0, edge, smoothstep(0.0, 1.0, vOpen));
    if (cover <= 0.0) discard;
    vec3 col = texture(uTex, vec3(cropUv(vUv), uLayer), ${LOD_BIAS}).rgb;
    float a = cover * uAlpha;
    outColor = vec4(col * a, a);
}
`

const SHEET_VS = VS_HEAD + `
in vec2 aP;
uniform vec2 uSize;
uniform vec2 uPose;
out vec2 vUv;
void main() {
    vUv = aP + 0.5;
    gl_Position = toClip(aP * uSize * uPose.y + vec2(uPose.x, 0.0));
}
`

const SHEET_FS = FS_HEAD + `
in vec2 vUv;
void main() {
    float cover = cardCover(vUv);
    if (cover <= 0.0) discard;
    vec3 col = texture(uTex, vec3(cropUv(vUv), uLayer), ${LOD_BIAS}).rgb;
    float a = cover * uAlpha;
    outColor = vec4(col * a, a);
}
`

// ------------------------------------------------------------------ GL setup

type Uniforms = Record<string, WebGLUniformLocation | null>

interface Prog {
    id: WebGLProgram
    loc: Uniforms
    last: Record<string, Float64Array>
}

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader | null {
    const s = gl.createShader(type)
    if (!s) return null
    gl.shaderSource(s, src)
    gl.compileShader(s)
    return s
}

function makeProgram(
    gl: WebGL2RenderingContext,
    vs: string,
    fs: string,
    defines: string,
    attribs: string[]
): Prog | null {
    const inject = (src: string) => src.replace("precision highp float;", `precision highp float;\n${defines}`)
    const v = compile(gl, gl.VERTEX_SHADER, inject(vs))
    const f = compile(gl, gl.FRAGMENT_SHADER, inject(fs))
    const id = gl.createProgram()
    if (!v || !f || !id) return null
    gl.attachShader(id, v)
    gl.attachShader(id, f)
    attribs.forEach((a, i) => gl.bindAttribLocation(id, i, a))
    gl.linkProgram(id)
    if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
        if (typeof console !== "undefined") {
            console.warn("ShardCarousel:", gl.getProgramInfoLog(id), gl.getShaderInfoLog(v), gl.getShaderInfoLog(f))
        }
        return null
    }
    gl.deleteShader(v)
    gl.deleteShader(f)
    return { id, loc: {}, last: {} }
}

function slot(gl: WebGL2RenderingContext, p: Prog, name: string): Float64Array {
    let s = p.last[name]
    if (!s) {
        p.loc[name] = gl.getUniformLocation(p.id, name)
        s = p.last[name] = new Float64Array(4).fill(NaN)
    }
    return s
}

function set1(gl: WebGL2RenderingContext, p: Prog, name: string, a: number): void {
    const s = slot(gl, p, name)
    if (s[0] === a) return
    s[0] = a
    gl.uniform1f(p.loc[name], a)
}

function set2(gl: WebGL2RenderingContext, p: Prog, name: string, a: number, b: number): void {
    const s = slot(gl, p, name)
    if (s[0] === a && s[1] === b) return
    s[0] = a
    s[1] = b
    gl.uniform2f(p.loc[name], a, b)
}

function set4(gl: WebGL2RenderingContext, p: Prog, name: string, a: number, b: number, c: number, d: number): void {
    const s = slot(gl, p, name)
    if (s[0] === a && s[1] === b && s[2] === c && s[3] === d) return
    s[0] = a
    s[1] = b
    s[2] = c
    s[3] = d
    gl.uniform4f(p.loc[name], a, b, c, d)
}

function seti(gl: WebGL2RenderingContext, p: Prog, name: string, a: number): void {
    const s = slot(gl, p, name)
    if (s[0] === a) return
    s[0] = a
    gl.uniform1i(p.loc[name], a)
}

function parseColour(input: string): [number, number, number, number] {
    if (typeof document === "undefined") return [0.94, 0.94, 0.94, 1]
    const c = document.createElement("canvas").getContext("2d")
    if (!c) return [0.94, 0.94, 0.94, 1]
    c.fillStyle = "#000"
    c.fillStyle = input
    c.fillRect(0, 0, 1, 1)
    const d = c.getImageData(0, 0, 1, 1).data
    return [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255]
}

/** Waits for any local fonts before painting the built-in sample cards. */
function whenFontReady(): Promise<void> {
    if (typeof document === "undefined" || !document.fonts) return Promise.resolve()
    return document.fonts.ready.then(() => undefined)
}

function clamp01(v: number): number {
    return v < 0 ? 0 : v > 1 ? 1 : v
}

/** A card's scale by distance. Past one card it keeps falling, gently. */
function flatScale(a: number, depth: number, power: number): number {
    return a <= 1 ? 1 - depth * Math.pow(a, power) : 1 - depth - 0.1 * (a - 1)
}

/**
 * Side Depth to the fall in scale at one card out. 5 is the measured 0.339. It
 * stops at 0.5: any further and cards two steps out slide behind the middle one.
 */
function sideFall(v: number): number {
    return v <= 5 ? 0.339 * (v / 5) : 0.339 + 0.161 * ((v - 5) / 5)
}

// ---------------------------------------------------------------- component

function resolveFx(sideDepth: number, shards: Partial<typeof DEFAULT_SHARDS> | undefined, advanced: Advanced | undefined) {
    const s = { ...DEFAULT_SHARDS, ...shards }
    const adv = { ...DEFAULT_ADVANCED, ...advanced }
    return {
        depth: sideFall(sideDepth),
        depthPower: adv.depthPower,
        pitch: adv.pitch,
        pieces: Math.round(s.pieces),
        jagged: s.jagged / 5,
        seed: Math.round(adv.seed),
        travel: 52 * (s.spread / 5),
        spin: (s.spin * Math.PI) / 180,
        openCurve: adv.openCurve,
        shutAt: adv.shutAt,
    }
}

type Fx = ReturnType<typeof resolveFx>

interface LiveProps {
    cards: number
    spacing: number
    cardWidth: number
    cardHeight: number
    radius: number
    placement: Required<CarouselPlacement>
    dragSensitivity: number
    scrollSensitivity: number
    auto: typeof DEFAULT_AUTO
    offsets: number[]
    bg: [number, number, number, number]
    fx: Fx
}

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 728
 * @framerIntrinsicHeight 754
 */
const ShardCarousel = forwardRef<ShardCarouselHandle, ShardCarouselProps>(function ShardCarousel({
    images = [],
    background = "#000000",
    spacing = 4,
    cardWidth = 400,
    cardHeight = 500,
    radius = 10,
    placement,
    sideDepth = 5,
    shards,
    dragSensitivity = 5,
    scrollSensitivity = 5,
    autoplay = true,
    delay = 3,
    direction = "next",
    pauseOnHover = true,
    glide = 5,
    advanced,
    ariaLabel = "Card carousel. Drag, scroll or use the arrow keys.",
    style,
}, ref) {
    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const wakeRef = useRef<() => void>(() => undefined)

    useImperativeHandle(ref, () => ({
        step(direction) {
            const step = (
                rootRef.current as
                    | (HTMLDivElement & { carouselStep?: (dir: number) => void })
                    | null
            )?.carouselStep
            step?.(direction === "next" ? 1 : -1)
        },
    }), [])

    const place = { ...DEFAULT_PLACEMENT, ...placement }
    const urls = images.map(imageOf).filter(Boolean)
    const offsets = images.filter((i) => imageOf(i)).map(offsetOf)
    const urlKey = urls.join("\n")
    const count = urls.length || SAMPLES.length
    const bg = useMemo(() => parseColour(background), [background])
    const fx = resolveFx(sideDepth, shards, advanced)
    const autoOpts: typeof DEFAULT_AUTO = {
        enabled: autoplay !== false,
        interval: typeof delay === "number" ? delay : DEFAULT_AUTO.interval,
        direction: direction === "previous" ? "previous" : "next",
        pauseOnHover: pauseOnHover !== false,
        glide: typeof glide === "number" ? glide : DEFAULT_AUTO.glide,
    }

    const live = useRef<LiveProps | null>(null)
    const next: LiveProps = {
        cards: count,
        spacing,
        cardWidth,
        cardHeight,
        radius,
        placement: place,
        dragSensitivity,
        scrollSensitivity,
        auto: autoOpts,
        offsets,
        bg,
        fx,
    }
    live.current = next

    // Autoplay switched or its timing changed: restart the countdown.
    const autoRef = useRef<() => void>(() => undefined)
    const autoKey = JSON.stringify([autoOpts.enabled, autoOpts.interval, autoOpts.direction, autoOpts.pauseOnHover])
    useEffect(() => autoRef.current(), [autoKey])

    // Framer re-renders on every panel tick; only a real change wakes the loop.
    const liveKey = JSON.stringify([count, spacing, cardWidth, cardHeight, radius, place, offsets, bg, fx])
    useEffect(() => wakeRef.current(), [liveKey])

    const paintRef = useRef<{ urlKey: string; w: number; h: number } | null>(null)
    paintRef.current = { urlKey, w: cardWidth, h: cardHeight }
    const repaintRef = useRef<() => void>(() => undefined)
    useEffect(() => repaintRef.current(), [urlKey, cardWidth, cardHeight])

    useEffect(() => {
        const canvasEl = canvasRef.current
        const rootEl = rootRef.current
        if (!canvasEl || !rootEl) return
        const canvas: HTMLCanvasElement = canvasEl
        const root: HTMLDivElement = rootEl

        const glOrNull = canvas.getContext("webgl2", {
            alpha: true,
            premultipliedAlpha: true,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: "low-power",
            preserveDrawingBuffer: false,
        })
        if (!glOrNull) return // Fail soft: the Background still shows.
        const gl = glOrNull

        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")
        const stillMotion = () => !!reduced?.matches

        // --------------------------------------------- scene state, kept across
        // a context loss
        let pos = 0
        let vel = 0
        let target = 0
        let dragging = false
        let dragStartX = 0
        let dragStartY = 0
        let dragStartPos = 0
        let dragNowX = 0
        let dragNowY = 0
        let dragScale = 1
        // Where a press landed along the strip, in world px from its centre,
        // so a press that never moved can step to the card it was on.
        let downAlong = 0
        let downHalf = 0
        let lastWheel = 0
        let wheelActive = false
        let hovering = false
        let visible = true
        let hidden = document.hidden
        let viewW = 1
        let viewH = 1
        let cssK = 1
        let cssW = 1
        let cssH = 1
        let shown = 1
        let pendingSize = true
        let lost = false

        // ------------------------------------------------------------ GL objects
        let tex: WebGLTexture | null = null
        let progs: Record<string, Prog | null> = {}
        let quadVao: WebGLVertexArrayObject | null = null
        let shardVao: WebGLVertexArrayObject | null = null
        let shardBuffer: WebGLBuffer | null = null
        let shardCount = 0
        let builtPieces = -1
        let builtJagged = -1
        let builtSeed = -1

        const layerReady: boolean[] = []
        const imageAspect: number[] = []

        const scratch = document.createElement("canvas")
        scratch.width = TEX_W
        scratch.height = TEX_H
        const scratchCtx = scratch.getContext("2d", { willReadFrequently: true })

        function buildGL(): boolean {
            gl.disable(gl.DEPTH_TEST)
            gl.disable(gl.CULL_FACE)
            gl.enable(gl.BLEND)
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)

            progs = {
                shard: makeProgram(gl, SHARD_VS, SHARD_FS, "", ["aPos", "aCell", "aRnd", "aEdge"]),
                sheet: makeProgram(gl, SHEET_VS, SHEET_FS, "", ["aP"]),
            }
            if (Object.values(progs).some((p) => !p)) return false

            shardVao = gl.createVertexArray()
            gl.bindVertexArray(shardVao)
            shardBuffer = gl.createBuffer()
            gl.bindBuffer(gl.ARRAY_BUFFER, shardBuffer)
            const stride = 7 * 4
            gl.enableVertexAttribArray(0)
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0)
            gl.enableVertexAttribArray(1)
            gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 8)
            gl.enableVertexAttribArray(2)
            gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 16)
            gl.enableVertexAttribArray(3)
            gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 24)
            builtPieces = -1

            quadVao = gl.createVertexArray()
            gl.bindVertexArray(quadVao)
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW)
            gl.enableVertexAttribArray(0)
            gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

            gl.bindVertexArray(null)
            allocateCards()
            return true
        }

        let layers = 0
        function allocateCards(): void {
            const want = Math.max(1, live.current?.cards ?? SAMPLES.length)
            if (tex) gl.deleteTexture(tex)
            tex = gl.createTexture()
            layers = want
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex)
            const levels = Math.floor(Math.log2(Math.max(TEX_W, TEX_H))) + 1
            gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA8, TEX_W, TEX_H, want)
            gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
            gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
            gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
            gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
            const aniso = gl.getExtension("EXT_texture_filter_anisotropic")
            if (aniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
            layerReady.length = 0
            for (let i = 0; i < want; i++) layerReady.push(false)
        }

        function upload(source: TexImageSource, layer: number, width: number, height: number): void {
            gl.activeTexture(gl.TEXTURE0)
            gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex)
            gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, width, height, 1, gl.RGBA, gl.UNSIGNED_BYTE, source)
            gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
            layerReady[layer] = true
        }

        // One card per frame, so filling the array never stalls an animation.
        let paintQueue: number[] = []
        let paintedKey = ""
        let fontReady = false
        const imageCache = new Map<string, HTMLImageElement>()

        function queueAll(): void {
            const cur = paintRef.current
            const props = live.current
            if (!cur || !props) return
            const n = cur.urlKey ? cur.urlKey.split("\n").length : SAMPLES.length
            if (n !== layers) allocateCards()
            paintedKey = `${cur.urlKey}|${cur.w}|${cur.h}`
            paintQueue = []
            const start = ((Math.round(pos) % n) + n) % n
            for (let i = 0; i < n; i++) {
                const a = Math.ceil(i / 2) * (i % 2 ? 1 : -1)
                paintQueue.push(((start + a) % n + n) % n)
            }
            wake()
        }

        function paintNext(): void {
            const cur = paintRef.current
            if (!cur || !scratchCtx) return
            const layer = paintQueue.shift()
            if (layer === undefined) return
            if (cur.urlKey) {
                const url = cur.urlKey.split("\n")[layer]
                const cached = imageCache.get(url)
                const blit = (img: HTMLImageElement) => {
                    if (lost || !tex || layer >= layers) return
                    imageAspect[layer] = img.naturalWidth / Math.max(1, img.naturalHeight)
                    scratchCtx.setTransform(1, 0, 0, 1, 0, 0)
                    scratchCtx.clearRect(0, 0, TEX_W, TEX_H)
                    scratchCtx.drawImage(img, 0, 0, TEX_W, TEX_H)
                    upload(scratch, layer, TEX_W, TEX_H)
                    wake()
                }
                if (cached?.complete && cached.naturalWidth) {
                    blit(cached)
                } else {
                    const img = cached ?? new window.Image()
                    if (!cached) {
                        img.crossOrigin = "anonymous"
                        imageCache.set(url, img)
                        img.src = url
                    }
                    img.addEventListener("load", () => blit(img), { once: true })
                }
            } else {
                imageAspect[layer] = 0
                paintSample(scratchCtx, SAMPLES[layer % SAMPLES.length], cur.w, cur.h, CARD_FONT)
                upload(scratch, layer, TEX_W, TEX_H)
            }
        }

        // ---------------------------------------------------------------- sizing
        function measure(): void {
            const cw = root.clientWidth
            const ch = root.clientHeight
            if (cw < 1 || ch < 1) return
            cssW = cw
            cssH = ch
            cssK = Math.min(cw / REF_W, ch / REF_H)
            const r = root.getBoundingClientRect()
            const ratio = r.width / cw
            // Never draw under the layout box: hosts read a smaller buffer as a
            // component that mis-measured. Zoomed in, stay sharp.
            const next = Math.min(2, Math.max(1, ratio))
            if (Math.abs(next - shown) / shown > 0.05) shown = next
            pendingSize = true
            wake()
        }

        const QUALITY = [1, 0.85, 0.72, 0.6]

        let quality = 0

        function applySize(): void {
            pendingSize = false
            // Two buffer px per CSS px even on a 1× screen: the browser scales
            // the canvas down, which is what keeps type and edges sharp there.
            let pr = Math.max(2, Math.min(window.devicePixelRatio || 1, 2) * shown) * QUALITY[quality]
            const cap = 4.2e6
            const area = cssW * cssH * pr * pr
            if (area > cap) pr *= Math.sqrt(cap / area)
            const bw = Math.max(1, Math.round(cssW * pr))
            const bh = Math.max(1, Math.round(cssH * pr))
            if (canvas.width !== bw || canvas.height !== bh) {
                canvas.width = bw
                canvas.height = bh
            }
            gl.viewport(0, 0, bw, bh)
            viewW = cssW / cssK
            viewH = cssH / cssK
        }

        // ---------------------------------------------------------------- drawing
        function bindCommon(p: Prog, props: LiveProps, cw: number, ch: number): void {
            gl.useProgram(p.id)
            const pl = props.placement
            const ang = (pl.angle * Math.PI) / 180
            const tilt = (pl.tilt * Math.PI) / 180
            set2(gl, p, "uView", viewW, viewH)
            set2(gl, p, "uCentre", viewW / 2, viewH / 2)
            set4(gl, p, "uPlace", Math.cos(ang), Math.sin(ang), Math.sin(tilt), Math.cos(tilt))
            set2(gl, p, "uShift", (pl.x / 100) * viewW, (pl.y / 100) * viewH)
            set2(gl, p, "uSize", cw, ch)
            set1(gl, p, "uRadius", Math.min(props.radius, Math.min(cw, ch) / 2))
        }

        function bindCard(p: Prog, layer: number, cw: number, ch: number, props: LiveProps): void {
            set1(gl, p, "uLayer", layer)
            const na = imageAspect[layer] || 0
            if (!na) {
                set4(gl, p, "uCrop", 0, 0, 1, 1)
                return
            }
            const box = cw / ch
            let sx = 1
            let sy = 1
            if (na > box) sx = box / na
            else sy = na / box
            const off = props.offsets[layer] ?? 0
            // Spans the picture's own overflow, so the ends of the slider are
            // the ends of the crop whatever the picture's proportions.
            const oy = (1 - sy) * (0.5 - (off / 250) * 0.5)
            set4(gl, p, "uCrop", (1 - sx) / 2, oy, sx, sy)
        }

        function bindTex(p: Prog): void {
            seti(gl, p, "uTex", 0)
        }

        function drawScene(props: LiveProps): void {
            const fx = props.fx
            const cw = props.cardWidth
            const ch = props.cardHeight
            const sp = props.spacing / 5
            const n = Math.max(1, layers)
            const spread = Math.max(1, viewW / REF_W)
            const base = Math.round(pos)
            // Spacing is the edge-to-edge gap between neighbouring cards after
            // depth scaling, so 0 means they touch. At 5 it is the measured gap
            // of the recording (468 px pitch with the side card at 0.661).
            const s1 = 1 - 0.339
            const refGap = Math.max(0, fx.pitch * s1 - (CARD_W * (1 + s1)) / 2)
            const gap = refGap * sp * spread
            const stepAt = (k: number) =>
                (cw * (flatScale(k - 1, fx.depth, fx.depthPower) + flatScale(k, fx.depth, fx.depthPower))) / 2 + gap
            const centreAt = (d: number) => {
                const a = Math.abs(d)
                const k = Math.floor(a)
                let x = 0
                for (let j = 1; j <= k; j++) x += stepAt(j)
                x += (a - k) * stepAt(k + 1)
                return d < 0 ? -x : x
            }
            const p = progs.shard as Prog
            const sheet = progs.sheet as Prog
            if (fx.pieces !== builtPieces || fx.jagged !== builtJagged || fx.seed !== builtSeed) {
                const mesh = buildShards(fx.pieces, fx.jagged, fx.seed)
                gl.bindBuffer(gl.ARRAY_BUFFER, shardBuffer)
                gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW)
                shardCount = mesh.count
                builtPieces = fx.pieces
                builtJagged = fx.jagged
                builtSeed = fx.seed
            }
            const reach = spread > 1.3 ? 3 : 2
            for (let a = reach; a >= 0; a--) {
                for (let s = -1; s <= 1; s += 2) {
                    if (a === 0 && s > 0) continue
                    const i = base + a * s
                    const d = i - pos
                    const ad = Math.abs(d)
                    const layer = ((i % n) + n) % n
                    if (!layerReady[layer]) continue
                    const sc = flatScale(ad, fx.depth, fx.depthPower)
                    const cx = centreAt(d)
                    // Stays shut for the last hair of travel, so a card that has
                    // rejoined is exactly closed, not nearly.
                    const open = Math.max(0, Math.pow(ad, fx.openCurve) - fx.shutAt)
                    const travel = fx.travel * open
                    // Under a sub-pixel crack the shards no longer share edges,
                    // so a sheet stays beneath them until the gaps are wide
                    // enough to read as cracks, not dots of background.
                    const under = 1 - clamp01((travel - 0.6) / 1.2)
                    if (under > 0) {
                        bindCommon(sheet, props, cw, ch)
                        bindTex(sheet)
                        set1(gl, sheet, "uAlpha", under)
                        bindCard(sheet, layer, cw, ch, props)
                        set2(gl, sheet, "uPose", cx, sc)
                        gl.bindVertexArray(quadVao)
                        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
                    }
                    if (travel <= 0) continue
                    bindCommon(p, props, cw, ch)
                    bindTex(p)
                    set1(gl, p, "uAlpha", 1)
                    bindCard(p, layer, cw, ch, props)
                    set4(gl, p, "uFlat", cx, sc, travel, fx.spin * open)
                    gl.bindVertexArray(shardVao)
                    gl.drawArrays(gl.TRIANGLES, 0, shardCount)
                }
            }
        }

        // ----------------------------------------------------------------- loop
        let raf = 0
        let running = false
        let lastTick = 0
        let lastMotion = 0
        let carry = 0
        let dirty = true

        const gaps = new Float64Array(9)
        let gapAt = 0
        let gapN = 0
        let tick = 0
        let every = 1
        let bench = 0
        let slowSince = 0
        let probeAt = 0
        let probeBase = 0
        let bannedUntil = 0
        let banLength = 30000
        let quickSince = 0
        let climbedAt = 0
        let drawnAt = 0
        const medianScratch = new Float64Array(9)

        function median(): number {
            const c = Math.min(gapN, gaps.length)
            if (!c) return 16.7
            const tmp = medianScratch
            for (let i = 0; i < c; i++) tmp[i] = gaps[i]
            for (let i = 1; i < c; i++) {
                const v = tmp[i]
                let j = i - 1
                while (j >= 0 && tmp[j] > v) {
                    tmp[j + 1] = tmp[j]
                    j--
                }
                tmp[j + 1] = v
            }
            return tmp[c >> 1]
        }

        function ladder(now: number, gap: number): void {
            const late = gap > Math.min(every * bench, 33.4) * 1.3
            if (probeAt && now > probeAt) {
                // A step that did not speed frames up was not the bottleneck.
                if (gap > probeBase * 0.87 && quality > 0) {
                    quality -= 1
                    pendingSize = true
                    bannedUntil = now + 30000
                }
                probeAt = 0
                slowSince = 0
                return
            }
            if (!late) {
                slowSince = 0
                if (!quickSince) quickSince = now
                // Win it back once frames have been quick for a while.
                if (quality > 0 && now > bannedUntil && now - quickSince > 4000) {
                    quality -= 1
                    pendingSize = true
                    quickSince = 0
                    climbedAt = now
                }
                return
            }
            quickSince = 0
            if (now < bannedUntil || quality >= QUALITY.length - 1) return
            if (!slowSince) slowSince = now
            if (now - slowSince > 500 && !probeAt) {
                // A climb that failed at once marks that level as too much.
                if (climbedAt && now - climbedAt < 3000) {
                    bannedUntil = now + banLength
                    banLength *= 2
                }
                probeBase = gap
                quality += 1
                pendingSize = true
                probeAt = now + 1500
            }
        }

        function dragPosition(props: LiveProps): number {
            const ang = (props.placement.angle * Math.PI) / 180
            const along = (dragNowX - dragStartX) * Math.cos(ang) + (dragNowY - dragStartY) * Math.sin(ang)
            return dragStartPos - along * dragScale * (props.dragSensitivity / 5)
        }

        function stepMotion(dt: number, props: LiveProps): boolean {
            if (stillMotion()) {
                pos = dragging ? dragPosition(props) : target
                vel = 0
                return dragging
            }
            carry = Math.min(carry + dt, 0.1)
            // Glide 5 is the measured snap; 1 drifts in slowly, 10 snaps fast.
            const glide = Math.max(1, props.auto.glide) / 5
            const follow = dragging ? DRAG_OMEGA : SNAP_OMEGA * glide
            while (carry >= STEP) {
                carry -= STEP
                if (dragging) target = dragPosition(props)
                const force = follow * follow * (target - pos) - 2 * follow * vel
                vel += force * STEP
                pos += vel * STEP
            }
            if (!dragging && !wheelActive && Math.abs(target - pos) < 4e-4 && Math.abs(vel) < 4e-3) {
                pos = target
                vel = 0
                return false
            }
            return true
        }

        function frame(now: number): void {
            raf = 0
            if (!running) return
            const props = live.current
            // Off screen or in a hidden tab nothing runs.
            if (!props || lost || !visible || hidden) {
                running = false
                return
            }
            raf = requestAnimationFrame(frame)

            const rawGap = lastTick ? now - lastTick : 16.7
            lastTick = now
            if (rawGap > 0 && rawGap < 250) {
                gaps[gapAt] = rawGap
                gapAt = (gapAt + 1) % gaps.length
                gapN++
            }
            const period = median()
            if (!bench || period < bench) bench = period
            bench += (period - bench) * 0.02
            // Whole vsyncs only, or steady motion lands unevenly on 144 Hz.
            const x = 16.7 / Math.max(bench, 1)
            if (x < every - 0.1 || x >= every + 1.1) every = Math.max(1, Math.floor(x + 0.1))
            tick = (tick + 1) % every
            const onBeat = tick === 0

            const dt = lastMotion ? Math.min((now - lastMotion) / 1000, 0.05) : 1 / 60
            lastMotion = now

            if (wheelActive && now - lastWheel > 140) {
                wheelActive = false
                target = Math.round(target)
            }

            const active = stepMotion(dt, props)

            const painting = paintQueue.length > 0

            if (painting) {
                paintNext()
                dirty = true
            }

            const due = dirty || pendingSize || active
            if ((active ? onBeat : true) && due) {
                if (pendingSize) applySize()
                gl.clearColor(0, 0, 0, 0)
                gl.clear(gl.COLOR_BUFFER_BIT)
                drawScene(props)

                dirty = false
                if (active && drawnAt) ladder(now, now - drawnAt)
                drawnAt = now
            }

            if (!active && !painting && !dirty && !pendingSize) {
                running = false
                lastMotion = 0
                drawnAt = 0
                cancelAnimationFrame(raf)
                raf = 0
            }
        }

        function wake(): void {
            dirty = true
            if (running || lost || !visible || hidden) return
            running = true
            lastTick = 0
            if (!raf) raf = requestAnimationFrame(frame)
        }
        wakeRef.current = wake

        // ---------------------------------------------------------------- input
        const onDown = (e: PointerEvent) => {
            if (e.button !== 0) return
            const props = live.current
            if (!props) return
            // The press is the carousel's. Left to the browser, a press while
            // anything on the page is selected becomes a native drag of that
            // selection, which cancels the pointer before a card can move. The
            // wheel never goes this way, so the strip scrolls and will not drag.
            if (e.pointerType === "mouse") e.preventDefault()
            const r = root.getBoundingClientRect()
            // Screen px to cards, through the frame's shown scale, along the
            // strip's own axis when Angle has turned it.
            const worldPerPx = viewW / Math.max(1, r.width)
            dragScale = worldPerPx / 300
            const pl = props.placement
            const ang = (pl.angle * Math.PI) / 180
            const lx = (e.clientX - r.left) * worldPerPx - viewW / 2 - (pl.x / 100) * viewW
            const ly = (e.clientY - r.top) * (viewH / Math.max(1, r.height)) - viewH / 2 - (pl.y / 100) * viewH
            downAlong = lx * Math.cos(ang) + ly * Math.sin(ang)
            downHalf = props.cardWidth / 2
            dragging = true
            dragStartX = dragNowX = e.clientX
            dragStartY = dragNowY = e.clientY
            dragStartPos = pos
            target = pos
            root.setPointerCapture?.(e.pointerId)
            root.focus({ preventScroll: true })
            root.style.cursor = "grabbing"
            wake()
        }
        const onMove = (e: PointerEvent) => {
            if (!dragging) return
            // Released outside the window: no pointerup ever arrives.
            if (e.pointerType === "mouse" && e.buttons === 0) {
                onUp()
                return
            }
            dragNowX = e.clientX
            dragNowY = e.clientY
            wake()
        }
        const noNativeDrag = (e: Event) => e.preventDefault()

        // ------------------------------------------------------------- autoplay
        // One timeout per step, restarted by every interaction, so the strip
        // never moves on its own right after someone has moved it.
        let autoTimer = 0
        let autoCancelled = false
        function scheduleAuto(): void {
            window.clearTimeout(autoTimer)
            const props = live.current
            if (autoCancelled || !props || !props.auto.enabled || stillMotion()) return
            autoTimer = window.setTimeout(autoStep, Math.max(1, props.auto.interval) * 1000)
        }
        function autoStep(): void {
            if (autoCancelled) return
            const props = live.current
            if (!props) return
            const held = props.auto.pauseOnHover && hovering
            if (dragging || wheelActive || held || hidden || !visible || lost) {
                scheduleAuto()
                return
            }
            target = Math.round(target) + (props.auto.direction === "previous" ? -1 : 1)
            wake()
            scheduleAuto()
        }
        autoRef.current = scheduleAuto
        const onEnter = (e: PointerEvent) => {
            if (e.pointerType === "mouse") hovering = true
        }
        const onLeave = () => {
            hovering = false
        }

        const onUp = () => {
            if (!dragging) return
            dragging = false
            root.style.cursor = "grab"
            scheduleAuto()
            const moved = Math.hypot(dragNowX - dragStartX, dragNowY - dragStartY)
            if (moved < 6 && Math.abs(downAlong) > downHalf) {
                // A click on a side card brings it to the middle: left steps
                // back one card, right steps on one.
                target = Math.round(pos) + (downAlong < 0 ? -1 : 1)
            } else {
                target = Math.round(pos + vel * 0.14)
            }
            wake()
        }
        const onWheel = (e: WheelEvent) => {
            const props = live.current
            if (!props || props.scrollSensitivity <= 0) return
            const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY)
            if (horizontal) e.preventDefault()
            const delta = horizontal ? e.deltaX : e.deltaY
            target += (delta / 420) * (props.scrollSensitivity / 5)
            wheelActive = true
            lastWheel = performance.now()
            scheduleAuto()
            wake()
        }
        const onLost = (e: Event) => {
            e.preventDefault()
            lost = true
            running = false
            if (raf) cancelAnimationFrame(raf)
            raf = 0
        }
        const onRestored = () => {
            lost = false
            tex = null // Died with the old context; there is nothing to delete.
            if (buildGL()) {
                pendingSize = true
                queueAll()
            }
        }
        const onVisibility = () => {
            hidden = document.hidden
            if (!hidden) wake()
        }

        root.addEventListener("pointerdown", onDown)
        root.addEventListener("pointermove", onMove)
        root.addEventListener("pointerup", onUp)
        root.addEventListener("pointercancel", onUp)
        root.addEventListener("lostpointercapture", onUp)
        root.addEventListener("wheel", onWheel, { passive: false })
        root.addEventListener("pointerenter", onEnter)
        root.addEventListener("pointerleave", onLeave)
        root.addEventListener("dragstart", noNativeDrag)
        root.addEventListener("selectstart", noNativeDrag)
        canvas.addEventListener("webglcontextlost", onLost)
        canvas.addEventListener("webglcontextrestored", onRestored)
        document.addEventListener("visibilitychange", onVisibility)

        const keyTarget = root as HTMLElement & { carouselStep?: (dir: number) => void }
        keyTarget.carouselStep = (dir: number) => {
            target = Math.round(target) + dir
            scheduleAuto()
            wake()
        }

        const ro = new ResizeObserver(measure)
        ro.observe(root)
        const io = new IntersectionObserver((entries) => {
            visible = entries[entries.length - 1].isIntersecting
            if (visible) wake()
        })
        io.observe(root)

        let cancelled = false
        if (buildGL()) {
            measure()
            whenFontReady().then(() => {
                if (cancelled) return
                fontReady = true
                queueAll()
            })
            scheduleAuto()
        }

        // Card shape or pictures changed: repaint, a little after the slider
        // rests.
        let repaint = 0
        repaintRef.current = () => {
            const cur = paintRef.current
            if (!cur || !fontReady) return
            if (`${cur.urlKey}|${cur.w}|${cur.h}` === paintedKey) return
            window.clearTimeout(repaint)
            repaint = window.setTimeout(() => {
                if (!cancelled) queueAll()
            }, 120)
        }

        return () => {
            cancelled = true
            autoCancelled = true
            window.clearTimeout(autoTimer)
            autoRef.current = () => undefined
            running = false
            if (raf) cancelAnimationFrame(raf)
            window.clearTimeout(repaint)
            repaintRef.current = () => undefined
            ro.disconnect()
            io.disconnect()
            root.removeEventListener("pointerdown", onDown)
            root.removeEventListener("pointermove", onMove)
            root.removeEventListener("pointerup", onUp)
            root.removeEventListener("pointercancel", onUp)
            root.removeEventListener("lostpointercapture", onUp)
            root.removeEventListener("wheel", onWheel)
            root.removeEventListener("pointerenter", onEnter)
            root.removeEventListener("pointerleave", onLeave)
            root.removeEventListener("dragstart", noNativeDrag)
            root.removeEventListener("selectstart", noNativeDrag)
            canvas.removeEventListener("webglcontextlost", onLost)
            canvas.removeEventListener("webglcontextrestored", onRestored)
            document.removeEventListener("visibilitychange", onVisibility)
            wakeRef.current = () => undefined
        }
    }, [])

    const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
        e.preventDefault()
        const step = (rootRef.current as (HTMLDivElement & { carouselStep?: (dir: number) => void }) | null)?.carouselStep
        step?.(e.key === "ArrowLeft" ? -1 : 1)
    }

    return (
        <div
            ref={rootRef}
            data-carousel-root=""
            tabIndex={0}
            onKeyDown={onKeyDown}
            role="region"
            aria-roledescription="carousel"
            aria-label={ariaLabel}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                aspectRatio: REF_ASPECT,
                overflow: "hidden",
                outline: "none",
                background,
                cursor: "grab",
                touchAction: "pan-y",
                userSelect: "none",
                WebkitUserSelect: "none",
                ...style,
            }}
        >
            <style>{FOCUS_RING}</style>
            <canvas
                ref={canvasRef}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }}
            />
        </div>
    )
})

export default ShardCarousel
