import { describe, expect, it } from '@jest/globals';
import {
  letterPose,
  letterPull,
  makeParticles,
  particlePose,
  pullDurationMs,
} from '../components/CreateTab/magnetAttractMath';

describe('magnet pull of the letters', () => {
  it('fits every letter into the timeline', () => {
    expect(pullDurationMs(1, 11, 300)).toBe(300);
    expect(pullDurationMs(24, 11, 300)).toBe(23 * 11 + 300);
    expect(pullDurationMs(0, 11, 300)).toBe(300);
  });

  it('starts with the nearest letter and speeds up', () => {
    expect(letterPull(0, 0, 11, 300)).toBe(0);
    expect(letterPull(150, 0, 11, 300)).toBeCloseTo(0.25);
    expect(letterPull(300, 0, 11, 300)).toBe(1);
    // The fifth letter only starts after 4 × 11 ms.
    expect(letterPull(44, 4, 11, 300)).toBe(0);
    expect(letterPull(1000, 4, 11, 300)).toBe(1);
  });

  it('flies a letter into the poles and lets it vanish there', () => {
    expect(letterPose(0, 100, 8)).toEqual({ translateX: 0, translateY: 0, scale: 1, opacity: 1 });
    const half = letterPose(0.5, -100, 8);
    expect(half.translateX).toBe(-50);
    expect(half.opacity).toBe(1);
    const done = letterPose(1, -100, 8);
    expect(done.translateX).toBe(-100);
    expect(done.translateY).toBe(8);
    expect(done.scale).toBeCloseTo(0.15);
    // Still full size halfway, so the letters never look spaced out.
    expect(half.scale).toBe(1);
    expect(done.opacity).toBe(0);
  });
});

describe('particle stream', () => {
  const particles = makeParticles(16, 100, 230, 34);

  it('starts every particle to the right of the poles within reach', () => {
    expect(particles).toHaveLength(16);
    for (const p of particles) {
      const distance = Math.hypot(p.fromX, p.fromY);
      expect(p.fromX).toBeGreaterThan(0);
      expect(distance).toBeGreaterThanOrEqual(100 - 1e-6);
      expect(distance).toBeLessThanOrEqual(230 + 1e-6);
      expect(Math.abs(Math.atan2(p.fromY, p.fromX))).toBeLessThanOrEqual((34 * Math.PI) / 180 + 1e-6);
    }
  });

  it('spreads the particles over the loop', () => {
    const phases = new Set(particles.map((p) => p.phase));
    expect(phases.size).toBe(16);
  });

  it('pulls a particle into the poles, faded in and out at the ends', () => {
    const p = { fromX: 200, fromY: 20, size: 4, phase: 0 };
    expect(particlePose(0, p)).toMatchObject({ x: 200, y: 20, opacity: 0 });
    const mid = particlePose(0.5, p);
    expect(mid.x).toBeCloseTo(150);
    expect(mid.opacity).toBe(0.5);
    const end = particlePose(0.999, p);
    expect(end.x).toBeLessThan(2);
    expect(end.opacity).toBeLessThan(0.05);
  });
});
