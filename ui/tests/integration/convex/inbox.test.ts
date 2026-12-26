import { expect, test } from "vitest";
import { swapTerms } from "@/lib/swap-terms";
import { api } from "../../../convex/_generated/api";
import { asUser, course, createBackend, request, student } from "./fixtures";

test("only active reciprocal matches in the same ICC school count", async () => {
  const t = createBackend();
  const id = await course(t, "CC0001");
  await student(t, id, "jo", "1", ["2"]);
  await student(t, id, "min", "2", ["1"]);
  await student(t, id, "sam", "2", ["3"]);
  await student(t, id, "lee", "2", ["1"], "NBS");
  await student(t, id, "eve", "2", ["1"], "CCDS", true);
  const [entry] = await asUser(t, "jo").query(api.tasks.getAllRequests, {});
  expect(entry).toMatchObject({ type: "matches", directMatchCount: 1, pending: [] });
});

test("a direct request reverses the indexes for the recipient and flags changed preferences", async () => {
  const t = createBackend();
  const id = await course(t);
  const jo = await student(t, id, "jo", "01", ["02"]);
  const min = await student(t, id, "min", "02", ["03"]);
  await request(t, id, jo, min);
  const [entry] = await asUser(t, "min").query(api.tasks.getAllRequests, {});
  expect(entry.pending[0].mismatch).toBe(true);
  const { viewer, from, to } = swapTerms(entry.pending[0]);
  expect([viewer.index, from.index, to.username]).toEqual(["02", "01", "jo"]);
});

test("each participant sees their own three-way terms and the outstanding vote only", async () => {
  const t = createBackend();
  const id = await course(t);
  const jo = await student(t, id, "jo", "1", ["2"]);
  const min = await student(t, id, "min", "2", ["3"]);
  const sam = await student(t, id, "sam", "3", ["1"]);
  await student(t, id, "eve", "3", ["1"]);
  const pending = await request(t, id, jo, min, sam);
  await request(t, id, jo, min, undefined, true);
  await t.run(ctx => ctx.db.patch(pending, { acceptedByMiddlemanSwapper: true }));
  for (const [name, give, receive, recipient] of [
    ["jo", "1", "2", "sam"],
    ["min", "2", "3", "jo"],
    ["sam", "3", "1", "min"],
  ]) {
    const [entry] = await asUser(t, name).query(api.tasks.getAllRequests, {});
    expect(entry.pending).toHaveLength(1);
    expect(entry.pending[0]).toMatchObject({ requestId: pending, mismatch: false });
    const { viewer, from, to, waiting } = swapTerms(entry.pending[0]);
    expect([viewer.index, from.index, to.username]).toEqual([give, receive, recipient]);
    expect(waiting).toEqual(["min"]);
    for (const peer of [viewer, from, to]) {
      expect(Object.keys(peer).sort()).toEqual(["hasAccepted", "index", "username"]);
    }
  }
  const [unrelated] = await asUser(t, "eve").query(api.tasks.getAllRequests, {});
  expect(unrelated.pending).toEqual([]);
  await t.run(ctx => ctx.db.patch(sam, { hasSwapped: true }));
  const [after] = await asUser(t, "min").query(api.tasks.getAllRequests, {});
  expect(after.pending).toEqual([]);
});
