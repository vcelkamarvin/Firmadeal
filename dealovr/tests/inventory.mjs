import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { inventory } from "../core/data.ts";
test("isolated fixture distribution and asset coverage", () => {
  assert.equal(new Set(inventory.map((x) => x.slug)).size, 100);
  for (const [state, count] of Object.entries({
    FL: 25,
    TX: 25,
    NC: 15,
    AZ: 15,
    GA: 10,
  }))
    assert.equal(inventory.filter((x) => x.state === state).length, count);
  for (const b of inventory) {
    assert.equal(b.history.at(-1).SDE, b.sde);
    assert.ok(b.sde < b.revenue && b.ebitda <= b.sde && b.net <= b.ebitda);
    assert.ok(b.photos.length >= 3);
    for (const path of b.photos) {
      assert.ok(existsSync("public" + path));
      assert.ok(existsSync("public" + path.replace("/photos/", "/small/")));
    }
  }
});
