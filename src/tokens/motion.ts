/**
 * Motion tokens for Reanimated (see src/motion). Spring configs are passed to
 * `withSpring`; Reanimated honours the system "remove animations" setting.
 */
/**
 * "Heavy stone": over-damped and clamped, so nothing ever overshoots or wobbles.
 * Starts with the gesture's speed and slows down evenly (~0.3 s).
 */
const HEAVY = { damping: 46, stiffness: 210, mass: 1.6, overshootClamping: true } as const;

export const Motion = {
  /**
   * Former base curve ("heavy stone"), kept for reference. Since 2026-12-04 the
   * base curve is `glide` (K3 in the micro-interaction catalogue).
   */
  heavy: HEAVY,
  /**
   * Base curve of every movement (Flori, 2026-12-04, K3 "weich auslaufend"):
   * starts quickly and eases out smoothly, no overshoot. Use `glide()` from
   * src/motion, which applies it with `withTiming`.
   */
  glide: { duration: 420, bezier: [0.2, 0.8, 0.2, 1] as const },
  /** `quickGlide()`: the base curve for what should feel instant (sheets, dialogs, opening a pack). */
  quickGlideMs: 260,
  /** A page or picture growing out of its tile fades in (and out again) over this first share of the way. */
  morphFade: 0.2,
  /** One breath of a loading placeholder (grey tiles fade between `skeletonDim` and full). */
  skeletonPulseMs: 900,
  skeletonDim: 0.45,
  /**
   * Snapping onto a detent (ruler stop, sheet open/closed, trim handle): firm and
   * short (~120 ms). Clamped, so it lands hard without any wobble.
   */
  snap: { damping: 40, stiffness: 900, mass: 1, overshootClamping: true },
  /** Press-in / release feedback. */
  press: { damping: 40, stiffness: 400, mass: 1, overshootClamping: true },
  /** Scale of a pressed button, tab or chip: barely smaller. */
  pressScale: 0.98,
  /** Scale of a pressed tile, card or large button (D2 "tief eindrücken"): clearly gives way. */
  pressScaleDeep: 0.9,
  /** Opacity of a pressed button, so it looks pushed in. */
  pressOpacity: 0.85,
  /** Rubber-band stiffness past an edge (0..1, lower = more resistance). */
  rubberBand: 0.5,
  /** A swipe commits after this share of the target distance … */
  swipeCommitFraction: 0.35,
  /** … or when released faster than this (dp/s). */
  swipeCommitVelocity: 500,
  /** Horizontal travel (dp) before a swipe takes over from a tap. */
  swipeActivate: 12,
  /** Side handle (tablet): dragging it this far toward the middle moves the panel to the other side … */
  sideSwitch: 140,
  /** … and this far toward the edge folds the panel in. */
  sideCollapse: 48,
  /** Gallery zoom: a pinch below this (log scale) does nothing yet, so a two-finger touch does not zoom. */
  zoomDeadZone: 0.03,
  /** Gallery zoom: let go past this share of the way to the next grid and the photos settle there. */
  zoomCommitAt: 0.35,
  /** Gallery zoom: after letting go the photos glide into their grid this long (ms) … */
  zoomSettleMs: 280,
  /** Two taps closer than this count as a double tap (crop canvas: zoom back to 1×). */
  doubleTapMs: 300,
  /** Source-pixel crop steps while a plus or minus button is held. */
  cropStepHoldMs: 400,
  /** The crop size pill stays this long after the finger lifts, then fades (#315). */
  sizePillHoldMs: 1000,
  /** "Freistellen": the pen size in the middle of the canvas stays this long after the ruler, then fades. */
  penSizeHoldMs: 500,
  cropStepRepeatMs: 90,
  /** Crop edge candidates appear, latch and release at these distances in dp. */
  cropGuideDistance: 19,
  cropSnapDistance: 8,
  cropSnapReleaseDistance: 14,
  /** Ignore small movements when matching a handle double tap or starting a loupe drag. */
  cropLoupeTapDistance: 20,
  /** … on One UI's basic curve (fast start, soft end, no overshoot) … */
  zoomCurve: [0.22, 0.25, 0, 1] as const,
  /** … and the zoom layer stays over the re-laid-out list until it shows every tile, at most this long (ms). */
  zoomHandoffMaxMs: 1200,
  /** Grid drag-select: hold this long (ms) before the finger starts marking tiles. */
  dragSelectHoldMs: 280,
  /** Grid drag-select: near the top or bottom edge (dp) the list scrolls by itself … */
  dragSelectEdge: 64,
  /** … only after the finger rested there this long (ms), so sideways marking never scrolls … */
  dragSelectScrollDelayMs: 350,
  /** … at most this fast (dp/s), easing in the closer the finger is to the edge. */
  dragSelectScrollMax: 420,
  /** Ruler: a named stop holds the value while the finger is within this distance (dp). */
  rulerMagnet: 10,
  /** Ruler: how quickly a flung scale slows down (Reanimated `withDecay`, 0..1). */
  rulerDeceleration: 0.996,
  /** Ruler: the needle widens for this long when the value snaps onto a stop (ms). */
  snapPulseMs: 70,
  /**
   * Sticker-Magnet pill (Variante A „Einsaugen“, Flori 2026-12-21): switching on turns the magnet
   * this far to the upper left, so its poles face the text. The only spring that may overshoot:
   * the magnet swings past and clicks into place, like a real one.
   */
  magnetTurnDeg: 45,
  magnetTurn: { damping: 11, stiffness: 230, mass: 0.9 },
  /** … it clicks into place after this long: `snap` haptic, the icon circle squashes once. */
  magnetClickMs: 260,
  /** Letters are pulled into the poles one after the other, nearest first, this far apart (ms) … */
  magnetLetterStaggerMs: 11,
  /** … each flying this long, speeding up on the way. */
  magnetLetterMs: 300,
  /** The new state text glides in this long after the tap (ms). */
  magnetArriveDelayMs: 560,
  /** While on, a stream of particles is pulled into the poles: one flight takes this long … */
  magnetFlowMs: 1600,
  /** … with this many particles in the air. */
  magnetParticles: 26,
  /**
   * Bottom nav drop (B „Glatter Tropfen“, Flori 2026-12-26): one tab switch takes this long (ms); its shape lives in
   * `NavDrop.kt`. At `landAt` of the way it arrives on the other tab (`snap`); it must have been back below `rearmAt`
   * before it can arrive again.
   */
  navDrop: { ms: 460, landAt: 0.985, rearmAt: 0.6 },
  /** C3: delay between neighbouring diagonals when a grid builds up (ms). */
  listStaggerMs: 45,
  /** C3: only this many items take part; later ones appear at once. */
  listStaggerMax: 18,
  /** Grid/list entering and leaving items (C3, C4, C6) take this long (ms). */
  listItemMs: 300,
  /** E5: confetti bursts out for this long (ms). */
  confettiMs: 900,
  /** A dialog grows from this scale to full size while it fades in (and back while it closes). */
  dialogFromScale: 0.94,
  /** Distance (dp) new tab content slides in from. */
  contentShift: 24,
  /** Cross-fade of tab content and colours (ms). */
  fadeMs: 180,
  /** "Wird erstellt" stays at least this long, so the first ring of the dot matrix reaches the edge … */
  minProgressMs: 450,
  /** … then the second ring clears the dots this long before the buttons come (ms). */
  progressClearMs: 240,
  /** Percent and "Abbrechen" only appear when making the sticker takes longer than this (ms). */
  progressDetailsMs: 600,
  /** The dot matrix is gone this long after the sticker was finished (ms; DotWave.CLEAR_SECONDS). */
  dotWaveClearMs: 750,
  /** A trim handle closer than this to the parked playhead jumps onto it. */
  trimSnapMs: 150,
  /** "Aufnahme": slid this far left or right, the microphone clicks onto the trash or the lock; up this far is the lock too. */
  recordTargetPx: 75,
  recordUpPx: 60,
  /** … the arrows towards both targets light up one after the other, one round this long (ms). */
  recordArrowsMs: 1200,
  /** … let go sooner than this (ms) was a tap: the recording goes on hands-free. */
  recordTapMs: 350,
  /** … the level is read this often (ms); the ring around the microphone grows by this share at full level. */
  recordPollMs: 60,
  recordRing: 0.3,
  /** Measure the trim strip again after the tool sheet has settled, for the back-gesture guard. */
  gestureGuardSettleMs: 450,
  /** "Einmal" in the preview: how long the last frame stays before it starts again. */
  playbackHoldMs: 1200,
  /**
   * "Aus Zwischenablage": wait this long after the sheet closes, because Android only lets the
   * focused window read the clipboard and the sheet slides away first (`quickGlideMs`); one more try after the same time if it came back empty.
   */
  clipboardFocusMs: 450,
  /** Notices stay for one of two times (`noticeMs()` in src/app/noticeTime.ts): a confirmation … */
  noticeMs: 2500,
  /** … and everything with a button, an error or an instruction. */
  noticeLongMs: 4000,
  /** One run of the working bar on the Google Drive page (ms). */
  workingBarMs: 1100,
  /** A1: Cutout scan beam sweep duration (ms), peak lift scale, and spring settle. */
  cutoutScanMs: 1100,
  cutoutLiftScale: 1.035,
  cutoutLift: { damping: 14, stiffness: 280, mass: 0.9 },
  /**
   * "Punkte" (the removed background goes in shrinking dots, 1300 ms, `CutoutDots.kt`): the cut-out appears
   * under the dots, the subject lifts when they are past it, its outline comes last.
   */
  cutoutDots: { underMs: 80, liftMs: 715, outlineMs: 936, doneMs: 1500 },
  /** One picture crosses over into the next one (cut-out after a change). */
  swapMs: 300,
  /** A3: Sticker stack fan angle (deg), target pack hover scale, and drop settle (ms). */
  stackFanDeg: 4,
  stackTargetScale: 1.06,
  stackSettleMs: 180,
  /** A4: Export preview 3D tilt max angle (deg), perspective, and settle spring. */
  previewTiltMaxDeg: 8,
  previewPerspective: 800,
  previewTiltSettle: { damping: 18, stiffness: 220, mass: 0.9 },
  /** C8: Editor top bar icon nudge (deg) and pulse scale. */
  iconNudgeDeg: 22,
  iconPulseScale: 1.18,
  /** C9: Snap guide thickness pulse duration (ms). */
  snapGuidePulseMs: 180,
  /** D11: Quick tiles vibration micro-shake (dp, step ms) and Drive sync spin (ms). */
  tileShakeDp: 3,
  tileShakeStepMs: 45,
  syncSpinMs: 1200,
} as const;
