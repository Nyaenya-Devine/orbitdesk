/**
 * Tests for the class-call state engine.
 *
 * The previous contents of this file were a script with no describe/it blocks,
 * so Vitest reported "No test suite found" and the whole file failed. Everything
 * below drives the real exported singleton.
 *
 * Note on isolation: `classCallEngine` is exported as a singleton, so each test
 * clears history rather than constructing a new instance. Timers are faked where
 * the engine schedules delayed cleanup, because declineCall (2s) and endCall (4s)
 * both mutate state on a timeout.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { classCallEngine, type ClassCall } from "./classCallEngine";

const CALLER = { name: "Test Lead", role: "team-lead" };
const CALLEE = { id: "student-1", name: "Student One", role: "student" };

/**
 * Drive the engine into a connected call and return it.
 *
 * answerCall() only reaches 'connecting' synchronously — it opens a real
 * getUserMedia/RTCPeerConnection and schedules the move to 'connected' 800ms
 * later (500ms on the catch path). The extra millisecond ensures the fake clock
 * has advanced far enough for that transition to have fired.
 */
async function connectedCall(): Promise<ClassCall> {
  const call = await classCallEngine.initiateCall(CALLEE);
  await classCallEngine.answerCall(call.id);
  vi.advanceTimersByTime(801);
  return call;
}

beforeEach(() => {
  vi.useFakeTimers();
  classCallEngine.setClassCode("TEST-CLASS-001");
  classCallEngine.setCurrentUser("lead-1", CALLER);
  classCallEngine.clearHistory();
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
  classCallEngine.clearHistory();
});

describe("class code and identity", () => {
  it("stamps initiated calls with the current class code", async () => {
    const call = await classCallEngine.initiateCall(CALLEE);
    expect(call.classCode).toBe("TEST-CLASS-001");
  });

  it("uses the current user profile as the caller", async () => {
    const call = await classCallEngine.initiateCall(CALLEE);
    expect(call.from.id).toBe("lead-1");
    expect(call.from.name).toBe("Test Lead");
  });

  it("falls back to a default caller name when no profile is set", async () => {
    classCallEngine.setCurrentUser("anon-1", null);
    const call = await classCallEngine.initiateCall(CALLEE);
    expect(call.from.name).toBe("You");
    expect(call.from.avatar).toBe("Y");
  });

  it("derives the caller avatar from the first letter of the name", async () => {
    const call = await classCallEngine.initiateCall(CALLEE);
    expect(call.from.avatar).toBe("T");
  });
});

describe("call lifecycle", () => {
  it("starts a new call in the ringing state", async () => {
    const call = await classCallEngine.initiateCall(CALLEE);
    expect(call.status).toBe("ringing");
    expect(call.endedAt).toBeUndefined();
  });

  it("produces a unique id per call", async () => {
    const a = await classCallEngine.initiateCall(CALLEE);
    const b = await classCallEngine.initiateCall(CALLEE);
    expect(a.id).not.toBe(b.id);
  });

  it("defaults to a team-internal call type", async () => {
    const call = await classCallEngine.initiateCall(CALLEE);
    expect(call.type).toBe("team-internal");
  });

  it("honours an explicit call type", async () => {
    const call = await classCallEngine.initiateCall(CALLEE, "escalation");
    expect(call.type).toBe("escalation");
  });

  it("moves to connected on answer and records a timestamp", async () => {
    const call = await connectedCall();
    const live = classCallEngine.getActiveCalls().find((c) => c.id === call.id);
    expect(live?.status).toBe("connected");
    expect(live?.connectedAt).toBeGreaterThan(0);
  });

  it("records the call direction as outgoing when initiated", async () => {
    const call = await classCallEngine.initiateCall(CALLEE);
    expect(call.direction).toBe("outgoing");
  });
});

describe("decline", () => {
  it("marks the call declined and stamps an end time", async () => {
    const call = await classCallEngine.initiateCall(CALLEE);
    classCallEngine.declineCall(call.id);
    const declined = classCallEngine.getCallHistory().find((c) => c.id === call.id);
    expect(declined?.status).toBe("declined");
    expect(declined?.endedAt).toBeGreaterThan(0);
  });

  it("removes the declined call from history after the 2s sweep", async () => {
    const call = await classCallEngine.initiateCall(CALLEE);
    classCallEngine.declineCall(call.id);
    vi.advanceTimersByTime(2000);
    expect(classCallEngine.getCallHistory().find((c) => c.id === call.id)).toBeUndefined();
  });

  it("ignores an unknown call id instead of throwing", async () => {
    expect(() => classCallEngine.declineCall("does-not-exist")).not.toThrow();
  });
});

describe("end", () => {
  it("marks the call ended", async () => {
    const call = await connectedCall();
    classCallEngine.endCall(call.id);
    const ended = classCallEngine.getCallHistory().find((c) => c.id === call.id);
    expect(ended?.status).toBe("ended");
  });

  it("computes duration in whole seconds from connectedAt", async () => {
    const call = await connectedCall();
    vi.advanceTimersByTime(5000);
    classCallEngine.endCall(call.id);
    const ended = classCallEngine.getCallHistory().find((c) => c.id === call.id);
    // connectedAt is stamped when the 800ms connect timer fires, so the elapsed
    // wall clock is 5000ms from that point: duration == 5.
    expect(ended?.duration).toBe(5);
  });

  it("leaves duration undefined when the call was never connected", async () => {
    const call = await classCallEngine.initiateCall(CALLEE);
    classCallEngine.endCall(call.id);
    const ended = classCallEngine.getCallHistory().find((c) => c.id === call.id);
    expect(ended?.duration).toBeUndefined();
  });

  it("removes the ended call from history after the 4s sweep", async () => {
    const call = await connectedCall();
    classCallEngine.endCall(call.id);
    // endCall schedules deletion only when the stored status is still 'ended'
    expect(classCallEngine.getCallHistory().find((c) => c.id === call.id)?.status).toBe("ended");
    vi.advanceTimersByTime(4001);
    expect(classCallEngine.getCallHistory().find((c) => c.id === call.id)).toBeUndefined();
  });

  it("ignores an unknown call id instead of throwing", () => {
    expect(() => classCallEngine.endCall("does-not-exist")).not.toThrow();
  });
});

describe("mute and hold", () => {
  it("toggles mute on", async () => {
    const call = await connectedCall();
    classCallEngine.toggleMute(call.id);
    const live = classCallEngine.getActiveCalls().find((c) => c.id === call.id);
    expect(live?.isMuted).toBe(true);
  });

  it("toggles mute back off", async () => {
    const call = await connectedCall();
    classCallEngine.toggleMute(call.id);
    classCallEngine.toggleMute(call.id);
    const live = classCallEngine.getActiveCalls().find((c) => c.id === call.id);
    expect(live?.isMuted).toBe(false);
  });

  it("toggles hold on", async () => {
    const call = await connectedCall();
    classCallEngine.toggleHold(call.id);
    const live = classCallEngine.getActiveCalls().find((c) => c.id === call.id);
    expect(live?.isOnHold).toBe(true);
  });
});

describe("subscriptions", () => {
  it("delivers the current call list immediately on subscribe", async () => {
    await classCallEngine.initiateCall(CALLEE);
    const seen: ClassCall[][] = [];
    const unsub = classCallEngine.subscribe((calls) => seen.push(calls));
    expect(seen).toHaveLength(1);
    expect(seen[0].length).toBe(1);
    unsub();
  });

  it("notifies subscribers when a call is initiated", async () => {
    const seen: number[] = [];
    const unsub = classCallEngine.subscribe((calls) => seen.push(calls.length));
    await classCallEngine.initiateCall(CALLEE);
    expect(seen[seen.length - 1]).toBe(1);
    unsub();
  });

  it("stops notifying after unsubscribe", async () => {
    const seen: number[] = [];
    const unsub = classCallEngine.subscribe((calls) => seen.push(calls.length));
    unsub();
    const before = seen.length;
    await classCallEngine.initiateCall(CALLEE);
    expect(seen.length).toBe(before);
  });

  it("sorts the call list newest first", async () => {
    // startedAt is Date.now(); vi.useFakeTimers() freezes that clock, so the two
    // calls would get identical timestamps and the sort would be undefined.
    // Move the system clock so the ordering is actually being tested.
    const first = await classCallEngine.initiateCall(CALLEE);
    vi.setSystemTime(Date.now() + 1000);
    const second = await classCallEngine.initiateCall(CALLEE);
    const ids = classCallEngine.getCallHistory().map((c) => c.id);
    expect(ids.indexOf(second.id)).toBeLessThan(ids.indexOf(first.id));
  });
});

describe("history", () => {
  it("returns an empty history once cleared", () => {
    classCallEngine.clearHistory();
    expect(classCallEngine.getCallHistory()).toHaveLength(0);
  });

  it("drops active calls when history is cleared", async () => {
    await classCallEngine.initiateCall(CALLEE);
    classCallEngine.clearHistory();
    expect(classCallEngine.getActiveCalls()).toHaveLength(0);
  });
});
