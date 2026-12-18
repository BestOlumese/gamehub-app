import { describe, expect, it } from "vitest";
import { seededRng } from "../../rng";
import {
  getMoleMap,
  mole,
  MOLE_MAP_IDS,
  moleActionSchema,
  moleChaos,
  moleDetective,
  moleNaija,
  moleQuick,
  moleRulesSchema,
  nextStepToward,
  ventTargetsFor,
  type MoleRules,
  type MoleState,
} from "./index";

const T0 = 1_700_000_000_000;

function advanceToRoam(s: MoleState, rules: MoleRules, seed = "adv"): MoleState {
  const rng = seededRng(seed);
  const auto = mole.autoAdvance(s, rules);
  expect(auto?.action).toEqual({ type: "advance" });
  const r = mole.apply(s, { seat: 0, action: { type: "advance" } }, { rng, rules, now: T0 + 4000 });
  expect(r.ok).toBe(true);
  if (!r.ok) throw new Error(r.error);
  return r.state;
}

describe("mole engine", () => {
  it("validates all 4 presets and blocks server-only actions in client schema", () => {
    for (const preset of [moleNaija, moleChaos, moleQuick, moleDetective]) {
      expect(moleRulesSchema.safeParse(preset).success).toBe(true);
    }
    expect(moleActionSchema.safeParse({ type: "advance" }).success).toBe(false);
    expect(moleActionSchema.safeParse({ type: "tick" }).success).toBe(false);
    expect(moleActionSchema.safeParse({ type: "move", to: "kitchen" }).success).toBe(true);
    expect(moleActionSchema.safeParse({ type: "vote", target: "skip" }).success).toBe(true);
  });

  it("verifies all 4 maps are fully connected, symmetric, and have valid gadgets", () => {
    for (const mapId of MOLE_MAP_IDS) {
      const map = getMoleMap(mapId);
      expect(map.rooms).toHaveLength(9);
      const ids = new Set(map.rooms.map((r) => r.id));
      expect(ids.has(map.bellRoom)).toBe(true);
      expect(ids.has(map.cctvRoom)).toBe(true);
      expect(ids.has(map.powerRoom)).toBe(true);
      expect(ids.has(map.visualRoom)).toBe(true);
      for (const cr of map.crisisRooms) expect(ids.has(cr)).toBe(true);
      for (const cam of map.cctvRooms) expect(ids.has(cam)).toBe(true);

      for (const rm of map.rooms) {
        expect(rm.neighbors.length).toBeGreaterThanOrEqual(2);
        for (const nb of rm.neighbors) {
          expect(ids.has(nb)).toBe(true);
          const other = map.rooms.find((r) => r.id === nb);
          expect(other?.neighbors).toContain(rm.id);
        }
        // Every room reaches bellRoom via BFS
        if (rm.id !== map.bellRoom) {
          expect(nextStepToward(map, rm.id, map.bellRoom)).not.toBeNull();
        }
      }
      // Every vent room has at least 1 shortcut partner
      for (const rm of map.rooms) {
        if (rm.ventGroup !== undefined) {
          expect(ventTargetsFor(map, rm.id).length).toBeGreaterThanOrEqual(1);
        }
      }
    }
  });

  it("enforces strict server-side Fog of War and hides roles, tasks, and Case File during play", () => {
    const rng = seededRng("fog-check");
    const rules: MoleRules = { ...moleNaija };
    let s = advanceToRoam(mole.setup(6, { rng, rules, now: T0 }), rules);

    const moleSeat = s.roster.find((p) => p.role === "mole")?.seat ?? 0;
    const resSeat = s.roster.find((p) => p.role === "resident")?.seat ?? 1;

    // Move mole into roof_tank while resident stays in courtyard
    const mv = mole.apply(
      s,
      { seat: moleSeat, action: { type: "move", to: "roof_tank" } },
      { rng, rules, now: T0 + 6000 },
    );
    expect(mv.ok).toBe(true);
    if (!mv.ok) return;
    s = mv.state;

    // Resident in courtyard cannot see mole in roof_tank, nor mole's role, nor caseFile
    const rv = mole.view(s, resSeat);
    expect(rv.myRole).toBe("resident");
    expect(rv.fellowMoles).toEqual([]);
    expect(rv.visibleRooms).toEqual(["courtyard"]);
    expect(rv.visibleOccupants.some((o) => o.seat === moleSeat)).toBe(false);
    expect(rv.players.every((p) => p.role === null)).toBe(true);
    expect(rv.caseFile).toEqual([]);

    // Spectator sees zero roles, zero tasks, zero room occupants during active play!
    const sv = mole.view(s, "spectator");
    expect(sv.myRole).toBeNull();
    expect(sv.myTasks).toEqual([]);
    expect(sv.visibleRooms).toEqual([]);
    expect(sv.visibleOccupants).toEqual([]);
    expect(sv.caseFile).toEqual([]);
  });

  it("supports Guard shield blocking a Mole kill and Watchman confronting a Mole vs innocent", () => {
    const rng = seededRng("special-roles");
    const rules: MoleRules = {
      ...moleNaija,
      roleGuard: true,
      roleWatchman: true,
      killCooldownSeconds: 12,
    };
    let s = advanceToRoam(mole.setup(5, { rng, rules, now: T0 }), rules);
    const moleSeat = s.roster.find((p) => p.role === "mole")?.seat ?? 0;
    const guardSeat = s.roster.find((p) => p.role === "guard")?.seat ?? 1;
    const watchSeat = s.roster.find((p) => p.role === "watchman")?.seat ?? 2;
    const targetSeat = s.roster.find((p) => p.role === "resident")?.seat ?? 3;

    // Guard shields targetSeat in courtyard
    const sh = mole.apply(
      s,
      { seat: guardSeat, action: { type: "protect", target: targetSeat } },
      { rng, rules, now: T0 + 5000 },
    );
    expect(sh.ok).toBe(true);
    if (!sh.ok) return;
    s = sh.state;

    // Mole attempts kill after cooldown → shield absorbs it!
    const k1 = mole.apply(
      s,
      { seat: moleSeat, action: { type: "kill", target: targetSeat } },
      { rng, rules, now: T0 + 25_000 },
    );
    expect(k1.ok).toBe(true);
    if (!k1.ok) return;
    s = k1.state;
    expect(s.roster[targetSeat]?.alive).toBe(true);
    expect(k1.events.some((e) => e.type === "shield_blocked")).toBe(true);

    // Watchman confronts the actual Mole → Mole eliminated → Residents win!
    const w1 = mole.apply(
      s,
      { seat: watchSeat, action: { type: "confront", target: moleSeat } },
      { rng, rules, now: T0 + 26_000 },
    );
    expect(w1.ok).toBe(true);
    if (!w1.ok) return;
    expect(w1.state.phase).toBe("ended");
    expect(w1.state.winTeam).toBe("residents");
    expect(w1.state.timeline.some((t) => t.kind === "watchman_hit")).toBe(true);
  });

  it("handles NEPA Blackout disabling CCTV, Crisis meltdown win, and Cruise solo win on ejection", () => {
    const rng = seededRng("sabotage-cruise");
    const rules: MoleRules = { ...moleNaija, roleCruise: true };
    let s = advanceToRoam(mole.setup(5, { rng, rules, now: T0 }), rules);
    const moleSeat = s.roster.find((p) => p.role === "mole")?.seat ?? 0;
    const cruiseSeat = s.roster.find((p) => p.role === "cruise")?.seat ?? 1;
    const resSeat = s.roster.find((p) => p.role === "resident")?.seat ?? 2;

    // Resident walks to Security Gate and turns CCTV on
    const rGate = mole.apply(
      s,
      { seat: resSeat, action: { type: "move", to: "gate" } },
      { rng, rules, now: T0 + 6000 },
    );
    expect(rGate.ok).toBe(true);
    if (!rGate.ok) return;
    s = rGate.state;
    const rCam = mole.apply(
      s,
      { seat: resSeat, action: { type: "cam_toggle" } },
      { rng, rules, now: T0 + 7000 },
    );
    expect(rCam.ok).toBe(true);
    if (!rCam.ok) return;
    s = rCam.state;
    expect(mole.view(s, resSeat).visibleRooms.length).toBeGreaterThan(1);

    // Mole triggers Blackout → CCTV turns off!
    const rBlk = mole.apply(
      s,
      { seat: moleSeat, action: { type: "sabotage", kind: "blackout" } },
      { rng, rules, now: T0 + 35_000 },
    );
    expect(rBlk.ok).toBe(true);
    if (!rBlk.ok) return;
    s = rBlk.state;
    expect(s.roster[resSeat]?.onCams).toBe(false);
    expect(mole.view(s, resSeat).visibleRooms).toEqual(["gate"]);

    // Test Crisis meltdown win on a fresh branch
    let sCrisis = advanceToRoam(mole.setup(5, { rng: seededRng("cr"), rules, now: T0 }), rules);
    const crMole = sCrisis.roster.find((p) => p.role === "mole")?.seat ?? 0;
    const cStart = mole.apply(
      sCrisis,
      { seat: crMole, action: { type: "sabotage", kind: "crisis" } },
      { rng, rules, now: T0 + 35_000 },
    );
    expect(cStart.ok).toBe(true);
    if (!cStart.ok) return;
    sCrisis = cStart.state;
    const cMelt = mole.apply(
      sCrisis,
      { seat: 0, action: { type: "tick" } },
      { rng, rules, now: T0 + 70_000 },
    );
    expect(cMelt.ok).toBe(true);
    if (!cMelt.ok) return;
    expect(cMelt.state.phase).toBe("ended");
    expect(cMelt.state.winTeam).toBe("moles");
    expect(cMelt.state.winReason).toBe("crisis_meltdown");

    // Test Cruise (Jester) ejected → Cruise wins solo!
    let sJester = advanceToRoam(mole.setup(5, { rng: seededRng("jest"), rules, now: T0 }), rules);
    const jSeat = sJester.roster.find((p) => p.role === "cruise")?.seat ?? 0;
    const caller = sJester.roster.find((p) => p.seat !== jSeat)?.seat ?? 1;
    const em = mole.apply(
      sJester,
      { seat: caller, action: { type: "emergency" } },
      { rng, rules, now: T0 + 6000 },
    );
    expect(em.ok).toBe(true);
    if (!em.ok) return;
    sJester = em.state;
    const toVote = mole.apply(
      sJester,
      { seat: 0, action: { type: "advance" } },
      { rng, rules, now: T0 + 22_000 },
    );
    expect(toVote.ok).toBe(true);
    if (!toVote.ok) return;
    sJester = toVote.state;
    for (let seat = 0; seat < 5; seat++) {
      const v = mole.apply(
        sJester,
        { seat, action: { type: "vote", target: jSeat } },
        { rng, rules, now: T0 + 24_000 + seat * 200 },
      );
      expect(v.ok).toBe(true);
      if (v.ok) sJester = v.state;
    }
    expect(sJester.phase).toBe("eject_reveal");
    const fin = mole.apply(
      sJester,
      { seat: 0, action: { type: "advance" } },
      { rng, rules, now: T0 + 30_000 },
    );
    expect(fin.ok).toBe(true);
    if (!fin.ok) return;
    expect(fin.state.phase).toBe("ended");
    expect(fin.state.winTeam).toBe("cruise");
    expect(fin.state.winners).toEqual([jSeat]);
    expect(mole.view(fin.state, "spectator").caseFile.length).toBeGreaterThan(0);
    void cruiseSeat;
  });

  it("plays a full 6-player Simultaneous Detective Manor match with bots to completion", () => {
    const rng = seededRng("sim-manor");
    const rules: MoleRules = { ...moleDetective };
    let s = mole.setup(6, { rng, rules, now: T0 });
    let now = T0;
    let steps = 0;
    while (!mole.isOver(s) && steps < 500) {
      now += 2500;
      const auto = mole.autoAdvance(s, rules);
      if (auto) {
        const res = mole.apply(s, { seat: auto.seat, action: auto.action }, { rng, rules, now });
        expect(res.ok).toBe(true);
        if (res.ok) s = res.state;
        steps++;
        continue;
      }
      for (const seat of mole.currentSeats(s)) {
        if (mole.isOver(s)) break;
        const action = mole.bots.hard(s, seat, rules, rng);
        const res = mole.apply(s, { seat, action }, { rng, rules, now });
        if (res.ok) s = res.state;
      }
      steps++;
    }
    expect(mole.isOver(s)).toBe(true);
    const ranked = mole.ranking(s).flat();
    expect(ranked.length).toBe(6);
    expect(new Set(ranked).size).toBe(6);
  });

  it("Resident bots never peek at hidden roles (identical vote when hidden roles swap)", () => {
    const rules: MoleRules = { ...moleNaija };
    let s1 = advanceToRoam(mole.setup(5, { rng: seededRng("fair-bot"), rules, now: T0 }), rules);
    const em = mole.apply(
      s1,
      { seat: 0, action: { type: "emergency" } },
      { rng: seededRng("fair-em"), rules, now: T0 + 5000 },
    );
    if (!em.ok) return;
    s1 = em.state;
    const tv = mole.apply(
      s1,
      { seat: 0, action: { type: "advance" } },
      { rng: seededRng("fair-adv"), rules, now: T0 + 21_000 },
    );
    if (!tv.ok) return;
    s1 = tv.state;

    const resSeat = s1.roster.find((p) => p.role === "resident")?.seat ?? 0;
    // Rotate roles of all OTHER seats while keeping resSeat as resident!
    const otherSeats = s1.roster.filter((p) => p.seat !== resSeat);
    const rolesRotated = otherSeats.map(
      (_, i) => otherSeats[(i + 1) % otherSeats.length]?.role ?? "resident",
    );
    const s2: MoleState = {
      ...s1,
      roster: s1.roster.map((p) => {
        if (p.seat === resSeat) return { ...p };
        const idx = otherSeats.findIndex((o) => o.seat === p.seat);
        return { ...p, role: rolesRotated[idx] ?? "resident" };
      }),
    };

    for (const level of ["easy", "medium", "hard"] as const) {
      const v1 = mole.bots[level](s1, resSeat, rules, seededRng("vote-seed"));
      const v2 = mole.bots[level](s2, resSeat, rules, seededRng("vote-seed"));
      expect(v1).toEqual(v2);
    }
  });
});
