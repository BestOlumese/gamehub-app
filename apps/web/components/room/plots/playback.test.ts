import { describe, expect, it } from "vitest";
import { tileCenter, tokenSpot } from "./geometry";
import { hopPath, PlotsPlayback } from "./playback";

describe("Naija Plots playback", () => {
  it("hop paths wrap past Payday and run backwards for 'move back'", () => {
    expect(hopPath(37, 5)).toEqual([38, 39, 0, 1, 2]);
    expect(hopPath(2, -3)).toEqual([1, 0, 39]);
  });

  it("plays from the position before the burst: dice, hops, the Police Post, then the snapshot", () => {
    const boards: Array<number[] | null> = [];
    const hops: Array<[number | undefined, number | undefined, boolean | undefined]> = [];
    const flights: Array<{ seat: number; kind: "express" | "police" } | null> = [];
    const queue: Array<() => void> = [];
    const pb = new PlotsPlayback({
      board: (b) => boards.push(b),
      dice: () => {},
      event: () => {},
      hop: (s, sq, last) => hops.push([s, sq, last]),
      fly: (f) => flights.push(f),
      wait: (_ms, fn) => queue.push(fn),
    });
    pb.push(
      [
        { type: "rolled", seat: 0, dice: [1, 2] },
        { type: "moved", seat: 0, from: 27, to: 30, steps: 3 },
        { type: "police", seat: 0 },
      ],
      [27, 0],
    );
    while (queue.length) queue.shift()?.();
    expect(boards.filter(Boolean).map((b) => b?.[0])).toEqual([27, 28, 29, 30, 10]);
    expect(hops).toEqual([
      [0, 28, false],
      [0, 29, false],
      [0, 30, true],
    ]);
    expect(flights).toEqual([{ seat: 0, kind: "police" }, null]);
    expect(boards.at(-1)).toBeNull();
    expect(pb.busy).toBe(false);
  });

  it("plays Transport Express as a board flight from origin to destination", () => {
    const boards: Array<number[] | null> = [];
    const flights: Array<{ seat: number; kind: "express" | "police" } | null> = [];
    const queue: Array<() => void> = [];
    const pb = new PlotsPlayback({
      board: (b) => boards.push(b),
      dice: () => {},
      event: () => {},
      hop: () => {},
      fly: (f) => flights.push(f),
      wait: (_ms, fn) => queue.push(fn),
    });
    pb.push([{ type: "express", seat: 1, from: 5, to: 25, fare: 20 }], [0, 5]);
    while (queue.length) queue.shift()?.();
    expect(boards.filter(Boolean).map((b) => b?.[1])).toEqual([5, 25]);
    expect(flights).toEqual([{ seat: 1, kind: "express" }, null]);
    expect(pb.busy).toBe(false);
  });

  it("computes valid board percentage centres and separates Police Post cell vs visiting spots", () => {
    for (let space = 0; space < 40; space++) {
      const c = tileCenter(space);
      expect(c.x).toBeGreaterThan(0);
      expect(c.x).toBeLessThan(100);
      expect(c.y).toBeGreaterThan(0);
      expect(c.y).toBeLessThan(100);
    }
    expect(tileCenter(-1)).toEqual({ x: 50, y: 50 });
    expect(tileCenter(0).x).toBeGreaterThan(90);
    expect(tileCenter(0).y).toBeGreaterThan(90);
    expect(tileCenter(10).x).toBeLessThan(10);
    expect(tileCenter(10).y).toBeGreaterThan(90);

    const cell = tokenSpot(10, 0, 1, true);
    const visiting = tokenSpot(10, 0, 1, false);
    expect(cell.x).toBeGreaterThan(visiting.x);
    expect(cell.y).toBeLessThan(visiting.y);
  });
});
