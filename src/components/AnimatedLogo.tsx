"use client";

import Image from "next/image";
import { motion } from "framer-motion";

// Base artwork (public/logo-atom.png, 620x780) already draws the shield, the
// "Χ" letterform, and 3 static yellow elliptical orbits with red/orange
// electrons on them. This overlay adds 3 EXTRA electrons that travel along
// invisible copies of those same 3 orbits, so they periodically pass by/over
// the static ones already baked into the image.
//
// Uses CSS motion-path (offset-path/offset-distance, see the @keyframes in
// globals.css) rather than SVG's <animateMotion>/<mpath> — the latter was
// tried first but Chromium's SMIL engine turned out unreliable here even
// after the usual xlink:href fix, while CSS motion-path is a plain,
// well-supported animation with no SVG-specific resolution quirks.
const ORBITS = [
  { angle: 30, duration: "5.5s" },
  { angle: 90, duration: "4.5s" },
  { angle: 150, duration: "6.2s" },
];

// Shared center/radii for all 3 orbits, in a 310x390 reference box (half the
// source image's 620x780 — kept from the original spec so the numbers below
// are easy to cross-check against the artwork).
const CX = 145;
const CY = 158;
const RX = 93;
const RY = 41;
const REF = 310;

// A rotated ellipse expressed as two 180° arcs — the arc command's
// x-axis-rotation parameter gives us the rotation directly, no manual
// per-point rotation math needed.
function ellipsePath(cx: number, cy: number, rx: number, ry: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  const x1 = cx + rx * Math.cos(rad);
  const y1 = cy + rx * Math.sin(rad);
  const x2 = cx - rx * Math.cos(rad);
  const y2 = cy - rx * Math.sin(rad);
  return `M ${x1} ${y1} A ${rx} ${ry} ${angleDeg} 1 1 ${x2} ${y2} A ${rx} ${ry} ${angleDeg} 1 1 ${x1} ${y1}`;
}

export default function AnimatedLogo({
  size = 64,
  animateIn = false,
  priority = false,
  className,
}: {
  /** Width in px — height is derived from the source image's 620/780 ratio. */
  size?: number;
  /** Pop-in (opacity+scale) on scroll into view — for the Hero, not the navbar. */
  animateIn?: boolean;
  priority?: boolean;
  className?: string;
}) {
  const height = Math.round((size * 780) / 620);
  const k = size / REF;
  const dotSize = Math.max(2, Math.round(22 * k));

  const content = (
    <div className={className} style={{ position: "relative", width: size, height }}>
      <Image
        src="/logo-atom.png"
        alt="Λογότυπο Φροντιστηρίου Χριστακόγλου"
        width={size}
        height={height}
        priority={priority}
        className="w-full h-full object-contain"
      />
      {ORBITS.map((orbit, i) => (
        <div
          key={orbit.angle}
          aria-hidden="true"
          style={
            {
              position: "absolute",
              top: 0,
              left: 0,
              width: dotSize,
              height: dotSize,
              borderRadius: "9999px",
              background: "radial-gradient(circle at 35% 35%, #FFE9A8 0%, #E8843C 55%, #C0501E 100%)",
              offsetPath: `path('${ellipsePath(CX * k, CY * k, RX * k, RY * k, orbit.angle)}')`,
              offsetAnchor: "50% 50%",
              offsetRotate: "0deg",
              animation: `electron-orbit ${orbit.duration} linear infinite`,
              animationDelay: `${-i * 0.7}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );

  if (!animateIn) return content;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 1, ease: "easeOut" }}
    >
      {content}
    </motion.div>
  );
}
