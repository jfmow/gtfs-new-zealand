import { isValidElement, useState, type CSSProperties, type ReactNode } from "react"
import { AnimatePresence, motion, useMotionValueEvent, useTransform, type MotionValue } from "motion/react"
import { V_PHONE, V_TEXT, VERTICAL } from "./format"

export const ease = [0.22, 1, 0.36, 1] as const
export const spring = { type: "spring", stiffness: 320, damping: 26 } as const
/** A phone rising into its spot. */
export const rise = { type: "spring", stiffness: 150, damping: 22 } as const

/** Film grain: a tiny tile of noise, laid over the whole frame. */
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>',
)}")`

/**
 * Soft light in the app's colours drifting behind everything, a faint dot grid
 * that fades out from the centre, and grain on top: no hard shapes.
 */
export function Background({ seconds }: { seconds: MotionValue<number> }) {
    const a = useTransform(seconds, (s) => `translate(${Math.sin(s * 0.21) * 220}px, ${Math.cos(s * 0.17) * 140}px)`)
    const b = useTransform(seconds, (s) => `translate(${Math.cos(s * 0.15) * 260}px, ${Math.sin(s * 0.23) * 160}px)`)
    const c = useTransform(seconds, (s) => `translate(${Math.sin(s * 0.12 + 2) * 300}px, ${Math.cos(s * 0.19 + 1) * 120}px)`)
    const blob = (color: string, size: number): CSSProperties => ({
        position: "absolute",
        width: size,
        height: size,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${color}, transparent 68%)`,
    })
    return (
        <div className="layer" style={{ overflow: "hidden" }}>
            <motion.div style={{ ...blob("rgba(23,58,42,0.10)", 1300), left: -350, top: -450, transform: a }} />
            <motion.div style={{ ...blob("rgba(37,99,235,0.09)", 1300), right: -400, bottom: -550, transform: b }} />
            <motion.div style={{ ...blob("rgba(22,163,74,0.07)", 900), left: "35%", top: "30%", transform: c }} />
            <div
                className="layer"
                style={{
                    backgroundImage: "radial-gradient(rgba(13,26,18,0.13) 1.2px, transparent 1.4px)",
                    backgroundSize: "28px 28px",
                    maskImage: "radial-gradient(ellipse 55% 55% at 50% 50%, #000 0%, transparent 100%)",
                    WebkitMaskImage: "radial-gradient(ellipse 55% 55% at 50% 50%, #000 0%, transparent 100%)",
                    opacity: 0.5,
                }}
            />
        </div>
    )
}

/** Grain over the finished frame, above the scenes. */
export function Grain() {
    return <div className="layer" style={{ backgroundImage: GRAIN, opacity: 0.06, mixBlendMode: "multiply", pointerEvents: "none", zIndex: 60 }} />
}

/** A card that floats out of the phone: a piece of the UI, larger, in front. */
export function GlassCard({ children, style }: { children: ReactNode; style?: CSSProperties }) {
    return (
        <div
            style={{
                borderRadius: 24,
                // Near-opaque: backdrop blur doesn't render inside the phone's 3D tilt.
                background: "rgba(255,255,255,0.96)",
                border: "1px solid rgba(13,26,18,0.06)",
                boxShadow: "0 1px 0 rgba(255,255,255,0.9) inset, 0 40px 80px -20px rgba(13,26,18,0.28), 0 12px 24px -12px rgba(13,26,18,0.18)",
                fontFamily: "var(--font)",
                fontFeatureSettings: '"ss01", "cv11", "tnum"',
                ...style,
            }}
        >
            {children}
        </div>
    )
}

/** A line's words, keeping an accent span's class on each of its words. */
function words(line: ReactNode): { text: string; className?: string }[] {
    if (typeof line === "string") return line.split(" ").map((text) => ({ text }))
    if (isValidElement<{ className?: string; children?: ReactNode }>(line) && typeof line.props.children === "string")
        return line.props.children.split(" ").map((text) => ({ text, className: line.props.className }))
    return [{ text: String(line) }]
}

/** Lines of text whose words come into focus one after another: rising, unblurring. */
export function RevealLines({
    lines,
    delay = 0,
    stagger = 0.07,
    className,
    style,
}: {
    lines: ReactNode[]
    delay?: number
    stagger?: number
    className?: string
    style?: CSSProperties
}) {
    let n = 0
    return (
        <div className={className} style={style}>
            {lines.map((line, i) => (
                <span key={i} style={{ display: "block" }}>
                    {words(line).map((w, j) => {
                        const k = n++
                        return (
                            <motion.span
                                key={j}
                                className={w.className}
                                style={{ display: "inline-block", marginRight: "0.24em" }}
                                initial={{ opacity: 0, y: "0.3em", filter: "blur(14px)" }}
                                animate={{ opacity: 1, y: "0em", filter: "blur(0px)" }}
                                transition={{ duration: 0.7, ease, delay: delay + k * stagger }}
                            >
                                {w.text}
                            </motion.span>
                        )
                    })}
                </span>
            ))}
        </div>
    )
}

export function FadeUp({
    children,
    delay = 0,
    y = 30,
    style,
    className,
}: {
    children: ReactNode
    delay?: number
    y?: number
    style?: CSSProperties
    className?: string
}) {
    return (
        <motion.div
            className={className}
            style={style}
            initial={{ opacity: 0, y, filter: "blur(8px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, ease, delay }}
        >
            {children}
        </motion.div>
    )
}

export function LiveDot({ size = 12, color = "var(--green)" }: { size?: number; color?: string }) {
    return (
        <span style={{ position: "relative", width: size, height: size, display: "inline-block", flex: "none" }}>
            <motion.span
                style={{ position: "absolute", inset: 0, borderRadius: 99, background: color }}
                animate={{ scale: [1, 2.6], opacity: [0.6, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "easeOut" }}
            />
            <span style={{ position: "absolute", inset: 0, borderRadius: 99, background: color }} />
        </span>
    )
}

/** True once the scene's local clock passes `at` seconds. */
export function useAfter(local: MotionValue<number>, at: number) {
    const [after, setAfter] = useState(() => local.get() >= at)
    useMotionValueEvent(local, "change", (s) => {
        if (s >= at !== after) setAfter(s >= at)
    })
    return after
}

/** Which of `times` the scene's local clock has most recently passed (-1 before the first). */
export function useStep(local: MotionValue<number>, times: number[]) {
    const pick = (s: number) => times.reduce((n, t, i) => (s >= t ? i : n), -1)
    const [step, setStep] = useState(() => pick(local.get()))
    useMotionValueEvent(local, "change", (s) => {
        const next = pick(s)
        if (next !== step) setStep(next)
    })
    return step
}

/**
 * The iPhone 16 frame (public/iphone-16.png, 1359 × 2736, screen 1179 × 2556 at
 * 90, 90) drawn over a 394 × 854 screen. The layout box stays 420 × 880 with
 * the screen 13px in, so scenes place phones the same way; the frame spills
 * 17px past it on every side.
 */
const FRAME = { scale: 394 / 1179, w: 1359, h: 2736, screen: 90 }
const SPILL = FRAME.screen * FRAME.scale - 13

export function Phone({
    children,
    style,
    screen = "#F6F9F6",
}: {
    children: ReactNode
    style?: CSSProperties
    screen?: string
}) {
    return (
        <div data-audit="phone" style={{ position: "relative", width: 420, height: 880, ...style }}>
            {/* The body's shadow, under the frame's rounded outline */}
            <div style={{ position: "absolute", inset: -7, borderRadius: 78, boxShadow: "0 80px 120px -40px rgba(13,26,18,0.4), 0 30px 60px -30px rgba(13,26,18,0.3)" }} />
            <div
                style={{
                    position: "absolute",
                    inset: 13,
                    borderRadius: 55,
                    overflow: "hidden",
                    // Its own layers: no screen's z-index rises over the frame and its island.
                    isolation: "isolate",
                    background: screen,
                    fontFamily: "var(--font)",
                    fontFeatureSettings: '"ss01", "cv11", "tnum"',
                }}
            >
                {children}
            </div>
            <img
                src="/iphone-16.png"
                alt=""
                style={{
                    position: "absolute",
                    left: -SPILL,
                    top: -SPILL,
                    width: FRAME.w * FRAME.scale,
                    height: FRAME.h * FRAME.scale,
                    pointerEvents: "none",
                    zIndex: 1,
                }}
            />
        </div>
    )
}

/** Text whose changed characters roll up into place, as iOS's clocks do. */
export function Rolling({ text, duration = 0.3, style }: { text: string; duration?: number; style?: CSSProperties }) {
    return (
        <span style={{ display: "inline-flex", fontVariantNumeric: "tabular-nums", whiteSpace: "pre", ...style }}>
            {[...text].map((ch, i) => (
                // Counted from the end, so "8:59" to "10:00" would keep its minutes in place.
                <span key={text.length - i} style={{ position: "relative", overflow: "hidden", display: "inline-block" }}>
                    <AnimatePresence initial={false} mode="popLayout">
                        <motion.span
                            key={ch}
                            style={{ display: "inline-block" }}
                            initial={{ y: "100%", opacity: 0 }}
                            animate={{ y: "0%", opacity: 1 }}
                            exit={{ y: "-100%", opacity: 0 }}
                            transition={{ duration, ease }}
                        >
                            {ch}
                        </motion.span>
                    </AnimatePresence>
                </span>
            ))}
        </span>
    )
}

/** The phone's clock: each `[seconds into the scene, time]` in turn. */
export type ClockTimes = readonly (readonly [number, string])[]
export function useClock(local: MotionValue<number>, times: ClockTimes) {
    return times[Math.max(0, useStep(local, times.map(([at]) => at)))][1]
}

/** The dynamic island in the frame: 126pt wide, centred, on the status bar's middle line. */
const ISLAND = { width: 126, middle: 30.5 }
const SYSTEM = 'system-ui, -apple-system, "SF Pro Text", sans-serif'

/**
 * iOS 18's status bar on an iPhone 16: the time centred left of the dynamic
 * island; signal, Wi-Fi and battery centred right of it. No `time` on the Lock
 * Screen, where iOS leaves it to the big clock.
 */
export function StatusBar({ time, color = "var(--fg)" }: { time?: string; color?: string }) {
    const side: CSSProperties = {
        position: "absolute",
        top: ISLAND.middle - 11,
        height: 22,
        width: `calc(50% - ${ISLAND.width / 2}px)`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color,
        zIndex: 11,
    }
    return (
        <>
            {time && (
                <div style={{ ...side, left: 0, fontFamily: SYSTEM, fontSize: 17, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: "22px" }}>
                    <Rolling text={time} />
                </div>
            )}
            <div style={{ ...side, right: 0, gap: 7 }}>
                {/* Cellular: four rounded bars */}
                <svg width="19.2" height="12.2" viewBox="0 0 19.2 12.2" fill="currentColor">
                    <rect x="0" y="8.2" width="3.2" height="4" rx="1" />
                    <rect x="5.33" y="5.8" width="3.2" height="6.4" rx="1" />
                    <rect x="10.67" y="3" width="3.2" height="9.2" rx="1" />
                    <rect x="16" y="0" width="3.2" height="12.2" rx="1" />
                </svg>
                <Wifi />
                {/* Battery: a faint outline and cap, about 80% full */}
                <svg width="27.4" height="13" viewBox="0 0 27.4 13" fill="none">
                    <rect x="0.5" y="0.5" width="24" height="12" rx="3.8" stroke="currentColor" strokeOpacity="0.38" />
                    <path d="M26 4.4v4.2a2.3 2.3 0 0 0 0-4.2Z" fill="currentColor" fillOpacity="0.42" />
                    <rect x="2" y="2" width="16.8" height="9" rx="2.5" fill="currentColor" />
                </svg>
            </div>
        </>
    )
}

/** Wi-Fi: two arcs and a wedge, cut from one fan by its centre's rings. */
function Wifi() {
    const cx = 8.55
    const cy = 12
    const HALF = (45 * Math.PI) / 180
    const at = (r: number, side: 1 | -1) => `${(cx + side * r * Math.sin(HALF)).toFixed(2)} ${(cy - r * Math.cos(HALF)).toFixed(2)}`
    const band = (inner: number, outer: number) =>
        `M${at(outer, -1)} A${outer} ${outer} 0 0 1 ${at(outer, 1)} L${at(inner, 1)} A${inner} ${inner} 0 0 0 ${at(inner, -1)}Z`
    return (
        <svg width="17.1" height="12.3" viewBox="0 0 17.1 12.3" fill="currentColor" stroke="currentColor" strokeWidth="0.5" strokeLinejoin="round">
            <path d={band(9.1, 11.5)} />
            <path d={band(5.1, 7.5)} />
            <path d={`M${cx} ${cy - 0.2} L${at(3.5, -1)} A3.5 3.5 0 0 1 ${at(3.5, 1)}Z`} />
        </svg>
    )
}

/** A front-on train, drawn after the app icon. */
export function TrainIcon({ size = 28, color = "#fff" }: { size?: number; color?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
            <rect x="5" y="2.5" width="14" height="15" rx="3.5" stroke={color} strokeWidth="2" />
            <rect x="7.5" y="5.5" width="9" height="5" rx="1.2" fill={color} />
            <circle cx="9" cy="14" r="1.1" fill={color} />
            <circle cx="15" cy="14" r="1.1" fill={color} />
            <path d="M8 21l1.5-3.5M16 21l-1.5-3.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
    )
}

export function WalkIcon({ size = 22, color = "#fff" }: { size?: number; color?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="13" cy="4" r="2" fill={color} stroke="none" />
            <path d="M10 21l2-6 3 3v3M8 12l2-4h4l2 4 3 1M12 8l-1 6" />
        </svg>
    )
}

/**
 * Positions a scene's phone: at `at` in 16:9, centred under the copy (and a
 * little larger) in 9:16. Entrance animations go on a motion.div inside.
 */
export function PhoneSpot({
    at,
    children,
    tilt = -6,
    flat = false,
}: {
    at: { left: number; top: number }
    children: ReactNode
    tilt?: number
    /** Face on and at rest, for the camera to go into the screen. */
    flat?: boolean
}) {
    tilt = VERTICAL ? tilt / 2 : tilt
    const v = VERTICAL ? V_PHONE : { ...at, scale: 1 }
    return (
        <div style={{ position: "absolute", left: v.left, top: v.top, transform: `scale(${v.scale})`, perspective: 2400 }}>
            {/* A slow push in, and the phone turning gently toward the copy */}
            <motion.div
                style={{ transformStyle: "preserve-3d" }}
                initial={{ scale: 0.97, rotateY: tilt, rotateX: 4 }}
                animate={flat ? { scale: 1, rotateY: 0, rotateX: 0 } : { scale: 1.03, rotateY: tilt * 0.35, rotateX: 1 }}
                transition={flat ? { duration: 0.8, ease: [0.4, 0, 0.2, 1] } : { duration: 6, ease: [0.4, 0, 0.2, 1] }}
            >
                {children}
            </motion.div>
        </div>
    )
}

/**
 * A piece of the UI lifting out of the phone: it rises from inside the screen
 * (`from`, phone pixels), grows and comes into focus at `at`, from `show` to
 * `hide` seconds into the scene. Place it inside a PhoneSpot, after the phone.
 */
export function Breakout({
    local,
    show,
    hide = Infinity,
    from,
    at,
    width,
    zoom = 1.35,
    float = 8,
    children,
}: {
    local: MotionValue<number>
    show: number
    hide?: number
    from: { x: number; y: number }
    at: { x: number; y: number }
    /** Width of the content at the phone's own scale; the card is `zoom` times larger. */
    width: number
    zoom?: number
    /** How far it bobs. */
    float?: number
    children: ReactNode
}) {
    const shown = useAfter(local, show)
    const hidden = useAfter(local, hide)
    const on = shown && !hidden
    return (
        <AnimatePresence>
            {on && (
                <motion.div
                    data-audit="overlay"
                    style={{ position: "absolute", left: 0, top: 0, width: width * zoom, zIndex: 20 }}
                    initial={{ x: from.x, y: from.y, scale: 0.72, opacity: 0, filter: "blur(10px)" }}
                    animate={{ x: at.x, y: at.y, scale: 1, opacity: 1, filter: "blur(0px)" }}
                    exit={{ x: from.x, y: from.y, scale: 0.72, opacity: 0, filter: "blur(10px)", transition: { duration: 0.4, ease: [0.4, 0, 0.2, 1] } }}
                    transition={{ type: "spring", stiffness: 170, damping: 22 }}
                >
                    <motion.div animate={{ y: [0, -float, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}>
                        <GlassCard>
                            <div style={{ zoom }}>{children}</div>
                        </GlassCard>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    )
}

/** The copy block beside (16:9) or above (9:16) a phone. */
export function copySpot(at: { left: number; top: number; width: number }): CSSProperties {
    return { position: "absolute", ...(VERTICAL ? V_TEXT : at) }
}

/** How far below its spot a phone starts, so it begins out of frame in either shape. */
export const RISE = VERTICAL ? 1300 : 900
