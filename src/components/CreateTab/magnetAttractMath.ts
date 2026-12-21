/**
 * Pure math of the Sticker-Magnet pill animation: how far each letter is pulled into the poles
 * and where each particle of the endless stream is. Worklets, so the UI thread runs them.
 */

/** Pull timeline of one line: the letter nearest the magnet starts first, each next one `staggerMs` later. */
export function pullDurationMs(letters: number, staggerMs: number, letterMs: number): number {
  'worklet';
  return Math.max(0, letters - 1) * staggerMs + letterMs;
}

/**
 * How far letter `index` is on its way into the poles (0 = at rest, 1 = swallowed), at `timeMs`
 * of the pull timeline. Eased in, so the letter speeds up like something a magnet attracts.
 */
export function letterPull(timeMs: number, index: number, staggerMs: number, letterMs: number): number {
  'worklet';
  const local = (timeMs - index * staggerMs) / letterMs;
  const t = Math.min(1, Math.max(0, local));
  return t * t;
}

/** A letter keeps its full size until it is this far on its way. */
const SHRINK_FROM = 0.6;

export interface LetterPose {
  translateX: number;
  translateY: number;
  scale: number;
  opacity: number;
}

/** Pose of a letter that sits `dx`/`dy` away from the poles and is `pull` of the way there. */
export function letterPose(pull: number, dx: number, dy: number): LetterPose {
  'worklet';
  return {
    translateX: dx * pull,
    translateY: dy * pull,
    // Keeps its size while it flies and only shrinks in the last stretch, close to the poles.
    scale: pull < SHRINK_FROM ? 1 : 1 - (0.85 * (pull - SHRINK_FROM)) / (1 - SHRINK_FROM),
    // Stays solid while it flies, vanishes in the last stretch.
    opacity: pull < 0.7 ? 1 : Math.max(0, 1 - (pull - 0.7) / 0.3),
  };
}

export interface Particle {
  /** Start of the flight, relative to the poles (dp). */
  fromX: number;
  fromY: number;
  size: number;
  /** Phase in the shared loop (0..1), so the particles never arrive together. */
  phase: number;
}

/**
 * The particle stream: `count` particles fan out to the right of the poles (±`spreadDeg`) and
 * start between `minDistance` and `maxDistance` away. Deterministic, so every render looks the same.
 */
export function makeParticles(count: number, minDistance: number, maxDistance: number, spreadDeg: number): Particle[] {
  const out: Particle[] = [];
  for (let i = 0; i < count; i++) {
    const lane = count === 1 ? 0.5 : i / (count - 1);
    // Mix the lanes so neighbours in time come from different directions.
    const shuffled = (lane * 7) % 1;
    const angle = ((shuffled * 2 - 1) * spreadDeg * Math.PI) / 180;
    const distance = minDistance + ((i * 0.618) % 1) * (maxDistance - minDistance);
    out.push({
      fromX: Math.cos(angle) * distance,
      fromY: Math.sin(angle) * distance,
      size: 2.5 + (i % 3) * 0.75,
      phase: i / count,
    });
  }
  return out;
}

/** Strongest a particle gets, so the stream reads as dust and not as stray dots in the text. */
const PARTICLE_OPACITY = 0.5;

export interface ParticlePose {
  x: number;
  y: number;
  scale: number;
  opacity: number;
}

/** Where a particle is at `loop` (0..1) of the shared flight: accelerating towards the poles at 0/0. */
export function particlePose(loop: number, particle: Particle): ParticlePose {
  'worklet';
  const t = (((loop + particle.phase) % 1) + 1) % 1;
  const travel = t * t;
  const fadeIn = Math.min(1, t / 0.15);
  const fadeOut = Math.min(1, (1 - t) / 0.12);
  return {
    x: particle.fromX * (1 - travel),
    y: particle.fromY * (1 - travel),
    scale: 1 - 0.7 * travel,
    // A soft dust behind the text, never as strong as a letter.
    opacity: PARTICLE_OPACITY * Math.min(fadeIn, fadeOut),
  };
}
