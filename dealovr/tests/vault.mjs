import test from "node:test";
import assert from "node:assert/strict";
import { signedDocument } from "../infra/services.ts";
test("signing requires ownership or a current grant with NDA", async () => {
  let approved = false;
  const vault = {
    lookup: async () => ({ key: "seller/report.pdf", owner: "seller" }),
    activeApprovalWithSignedNda: async () => approved,
    sign: async (bucket, key, ttl) => [bucket, key, ttl].join(":"),
  };
  const get = (user) => signedDocument(vault, user, "id");
  assert.equal(await get(""), null);
  assert.equal(await get("buyer"), null);
  assert.ok(await get("seller"));
  approved = true;
  assert.equal(await get("buyer"), "dealovr-private:seller/report.pdf:60");
  approved = false;
  assert.equal(await get("buyer"), null);
});
