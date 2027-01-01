import React from "react";

/** An H wearing a hard hat. The same shapes as tool/make_icons.swift in the mobile app. */
export default function Logo({ height = 38 }) {
  return (
    <svg viewBox="0 0 600 658" height={height} width={(height * 600) / 658} aria-hidden="true">
      <g fill="#FFC02E">
        <path d="M78 240 A222 222 0 0 1 228 30 V166 A20 20 0 0 0 248 186 H352 A20 20 0 0 0 372 166 V30 A222 222 0 0 1 522 240 Z" />
        <path d="M274 0 H326 A28 28 0 0 1 354 28 V140 A28 28 0 0 1 326 168 H274 A28 28 0 0 1 246 140 V28 A28 28 0 0 1 274 0 Z" />
        <path d="M39 232 H561 A39 39 0 0 1 561 310 H39 A39 39 0 0 1 39 232 Z" />
      </g>
      <path fill="#FFFFFF" d="M146 340 H198 A34 34 0 0 1 232 374 V444 H368 V374 A34 34 0 0 1 402 340 H454 A34 34 0 0 1 488 374 V624 A34 34 0 0 1 454 658 H402 A34 34 0 0 1 368 624 V554 H232 V624 A34 34 0 0 1 198 658 H146 A34 34 0 0 1 112 624 V374 A34 34 0 0 1 146 340 Z" />
    </svg>
  );
}
