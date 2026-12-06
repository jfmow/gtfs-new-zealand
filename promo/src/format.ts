/**
 * The promo renders in two shapes from the same scenes: 16:9 (1920×1080) and,
 * with ?format=vertical, 9:16 (1080×1920) for socials. Scenes read VERTICAL to
 * pick their layout; timing is shared, so the soundtrack fits both.
 */
export const VERTICAL = new URLSearchParams(location.search).get("format") === "vertical"
export const W = VERTICAL ? 1080 : 1920
export const H = VERTICAL ? 1920 : 1080

/**
 * Vertical phone scenes: the copy sits at the top, inside the area social
 * apps leave clear, and the phone below it, a little larger than in 16:9.
 */
export const V_TEXT = { left: 80, top: 180, width: 920 } as const
export const V_PHONE_SCALE = 1.28
/** Where to put the 420×880 phone so that, scaled, it's centred with its top at y 700. */
export const V_PHONE = { left: (1080 - 420) / 2, top: 700 - 440 + 440 * V_PHONE_SCALE, scale: V_PHONE_SCALE } as const
