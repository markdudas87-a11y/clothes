/**
 * A real spring, the same one Hearth uses: it keeps its velocity, so it can be grabbed
 * mid-flight and sent somewhere else. response is how fast (seconds); damping 1 means no
 * bounce, below 1 a little bounce.
 */
export interface Spring {
  stop: () => void;
}

interface Options {
  from: number;
  to: number;
  velocity?: number;
  response?: number;
  damping?: number;
  eps?: number;
  onUpdate: (value: number) => void;
  onDone?: () => void;
}

export const reduceMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function spring({
  from,
  to,
  velocity = 0,
  response = 0.4,
  damping = 1,
  eps = 0.5,
  onUpdate,
  onDone,
}: Options): Spring {
  if (reduceMotion()) {
    onUpdate(to);
    onDone?.();
    return { stop() {} };
  }
  const k = ((2 * Math.PI) / response) ** 2;
  const c = (4 * Math.PI * damping) / response;
  let x = from;
  let v = velocity;
  let last = performance.now();
  let raf = 0;
  const step = (now: number) => {
    const dt = Math.min(0.064, (now - last) / 1000);
    last = now;
    for (let i = 0; i < 8; i++) {
      const a = -k * (x - to) - c * v;
      v += (a * dt) / 8;
      x += (v * dt) / 8;
    }
    if (Math.abs(x - to) < eps && Math.abs(v) < eps * 10) {
      onUpdate(to);
      onDone?.();
      return;
    }
    onUpdate(x);
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  return { stop: () => cancelAnimationFrame(raf) };
}
