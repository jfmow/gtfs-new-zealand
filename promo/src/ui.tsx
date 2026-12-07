import { useState, type CSSProperties, type ReactNode } from "react"
import { motion, useMotionValueEvent, useTransform, type MotionValue } from "motion/react"
import { V_PHONE, V_TEXT, VERTICAL } from "./format"

export const ease = [0.22, 1, 0.36, 1] as const
export const spring = { type: "spring", stiffness: 320, damping: 26 } as const
/** A phone rising into its spot. */
export const rise = { type: "spring", stiffness: 150, damping: 22 } as const

export function Background({ seconds }: { seconds: MotionValue<number> }) {
    const drift = useTransform(seconds, (s) => -(s * 40) % 160)
    return (
        <div className="layer" style={{ overflow: "hidden" }}>
            <motion.div
                style={{
                    position: "absolute",
                    width: 1100,
                    height: 1100,
                    borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(23,58,42,0.07), transparent 65%)",
                    left: -200,
                    top: -300,
                }}
                animate={{ x: [0, 260, 0], y: [0, 160, 0] }}
                transition={{ duration: 18, repeat: Infinity, ease: "easeInOut" }}
            />
            <motion.div
                style={{
                    position: "absolute",
                    width: 1200,
                    height: 1200,
                    borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(37,99,235,0.06), transparent 65%)",
                    right: -300,
                    bottom: -500,
                }}
                animate={{ x: [0, -220, 0], y: [0, -120, 0] }}
                transition={{ duration: 22, repeat: Infinity, ease: "easeInOut" }}
            />
            {/* Sleepers drifting by, like track seen from above */}
            <motion.div
                style={{
                    position: "absolute",
                    left: -200,
                    right: -200,
                    bottom: 60,
                    height: 70,
                    x: drift,
                    opacity: 0.07,
                    backgroundImage:
                        "repeating-linear-gradient(90deg, var(--fg) 0 18px, transparent 18px 80px)",
                    borderTop: "4px solid var(--fg)",
                    borderBottom: "4px solid var(--fg)",
                }}
            />
        </div>
    )
}

/** Lines of text that rise out of a mask, one after another. */
export function RevealLines({
    lines,
    delay = 0,
    stagger = 0.09,
    className,
    style,
}: {
    lines: ReactNode[]
    delay?: number
    stagger?: number
    className?: string
    style?: CSSProperties
}) {
    return (
        <div className={className} style={style}>
            {lines.map((line, i) => (
                <span className="mask" key={i}>
                    <motion.span
                        style={{ display: "block" }}
                        initial={{ y: "110%" }}
                        animate={{ y: "0%" }}
                        transition={{ duration: 0.65, ease, delay: delay + i * stagger }}
                    >
                        {line}
                    </motion.span>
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
            initial={{ opacity: 0, y }}
            animate={{ opacity: 1, y: 0 }}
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
            <div style={{ position: "absolute", inset: -7, borderRadius: 78, boxShadow: "0 60px 120px -30px rgba(13,26,18,0.35)" }} />
            <div
                style={{
                    position: "absolute",
                    inset: 13,
                    borderRadius: 55,
                    overflow: "hidden",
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

export function StatusBar({ time = "8:42", color = "var(--fg)" }: { time?: string; color?: string }) {
    return (
        <div
            style={{
                position: "absolute",
                top: 20,
                left: 0,
                right: 0,
                padding: "0 34px 0 44px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                fontSize: 17,
                fontWeight: 600,
                color,
                zIndex: 11,
            }}
        >
            <span>{time}</span>
            <span style={{ display: "flex", gap: 6, alignItems: "flex-end" }}>
                {[6, 9, 12, 15].map((h) => (
                    <span key={h} style={{ width: 4, height: h, borderRadius: 2, background: color }} />
                ))}
                <span
                    style={{
                        marginLeft: 6,
                        width: 26,
                        height: 13,
                        borderRadius: 4,
                        border: `1.5px solid ${color}`,
                        padding: 1.5,
                        display: "flex",
                    }}
                >
                    <span style={{ width: "75%", background: color, borderRadius: 2 }} />
                </span>
            </span>
        </div>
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
export function PhoneSpot({ at, children }: { at: { left: number; top: number }; children: ReactNode }) {
    const v = VERTICAL ? V_PHONE : { ...at, scale: 1 }
    return <div style={{ position: "absolute", left: v.left, top: v.top, transform: `scale(${v.scale})` }}>{children}</div>
}

/** The copy block beside (16:9) or above (9:16) a phone. */
export function copySpot(at: { left: number; top: number; width: number }): CSSProperties {
    return { position: "absolute", ...(VERTICAL ? V_TEXT : at) }
}

/** How far below its spot a phone starts, so it begins out of frame in either shape. */
export const RISE = VERTICAL ? 1300 : 900
