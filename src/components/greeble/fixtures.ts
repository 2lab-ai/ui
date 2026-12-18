// Test fixtures for the Greeble elements (not part of the build). happy-dom has no 2D canvas: `installFakeCanvas()`
// gives every canvas a recording context that behaves like the real one where it matters to the port — an arc or an
// ellipse with a negative radius throws (IndexSizeError), as in a browser — so a test that draws every instrument
// proves no face ever hands the canvas a value a browser would refuse.

export interface FakeContext {
  calls: string[];
  canvas: HTMLCanvasElement;
}

function gradient(): CanvasGradient {
  return { addColorStop() {} } as unknown as CanvasGradient;
}

/** A 2D context that records the method names it was called with and throws where a browser's would. */
export function fakeContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D & FakeContext {
  const calls: string[] = [];
  const state: Record<string, unknown> = {
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    font: '10px sans-serif',
    shadowColor: 'transparent',
    shadowBlur: 0,
    imageSmoothingEnabled: true,
  };
  const negative = (name: string, ...r: number[]) => {
    if (r.some((v) => v < 0)) throw new DOMException(`${name}: negative radius`, 'IndexSizeError');
  };
  const methods: Record<string, (...a: any[]) => unknown> = {
    arc: (_x: number, _y: number, r: number) => negative('arc', r),
    ellipse: (_x: number, _y: number, rx: number, ry: number) => negative('ellipse', rx, ry),
    createLinearGradient: gradient,
    createRadialGradient: (_x0: number, _y0: number, r0: number, _x1: number, _y1: number, r1: number) => {
      negative('createRadialGradient', r0, r1);
      return gradient();
    },
  };
  const target = { calls, canvas } as unknown as Record<string, unknown>;
  return new Proxy(target, {
    get(t, key: string) {
      if (key in t) return t[key];
      if (key in state) return state[key];
      return (...args: unknown[]) => {
        calls.push(key);
        return methods[key]?.(...args);
      };
    },
    set(_t, key: string, value) {
      state[key] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D & FakeContext;
}

/** Make every canvas's getContext('2d') a fake one. Returns the undo. */
export function installFakeCanvas(): () => void {
  const proto = HTMLCanvasElement.prototype as unknown as { getContext: unknown };
  const original = proto.getContext;
  const made = new WeakMap<HTMLCanvasElement, CanvasRenderingContext2D>();
  proto.getContext = function (this: HTMLCanvasElement, kind: string) {
    if (kind !== '2d') return null;
    let c = made.get(this);
    if (!c) {
      c = fakeContext(this);
      made.set(this, c);
    }
    return c;
  };
  const g = globalThis as unknown as { Path2D?: unknown };
  const hadPath = typeof g.Path2D === 'function';
  if (!hadPath)
    g.Path2D = class {
      rect() {}
      lineTo() {}
      moveTo() {}
    };
  return () => {
    proto.getContext = original;
    if (!hadPath) delete g.Path2D;
  };
}
