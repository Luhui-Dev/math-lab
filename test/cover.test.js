import test from "node:test";
import assert from "node:assert/strict";
import { needsPoster } from "../public/cover.js";

test("cover respects network limits and reduced motion", () => {
  for (const info of [{saveData:true}, {downlink:1}, {rtt:700},
    ...["slow-2g","2g","3g"].map(effectiveType => ({effectiveType}))]) {
    assert.equal(needsPoster(info, false), true);
  }
  assert.equal(needsPoster(undefined, true), true);
  assert.equal(needsPoster(undefined, false), false);
  assert.equal(needsPoster({effectiveType:"4g", downlink:5}, false), false);
});

test("local previews ignore WAN estimates but respect user preferences", () => {
  const slow = {effectiveType: "3g", rtt: 800, downlink: .9};
  assert.equal(needsPoster(slow, false, true), false);
  assert.equal(needsPoster(slow, false), true);
  assert.equal(needsPoster(slow, true, true), true);
  assert.equal(needsPoster({saveData: true}, false, true), true);
});
