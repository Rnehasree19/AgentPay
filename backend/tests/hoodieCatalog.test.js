import test from "node:test";
import assert from "node:assert/strict";

import { HoodieCatalogSourceAdapter } from "../services/productSearch/sources/HoodieCatalogSourceAdapter.js";

test("hoodie catalog search treats user text as literal text, not a regex", () => {
  const adapter = new HoodieCatalogSourceAdapter();
  const filter = adapter.buildSearchFilter({ queryText: ".*(hoodie|jacket)", brand: "A+B" });

  assert.equal(filter.$or[0].title.source, "\\.\\*\\(hoodie\\|jacket\\)");
  assert.equal(filter.brand.source, "A\\+B");
  assert.equal(filter.$or[0].title.test(".*(hoodie|jacket)"), true);
  assert.equal(filter.$or[0].title.test("anything hoodie"), false);
});

test("hoodie catalog search keeps normal substring matching case insensitive", () => {
  const adapter = new HoodieCatalogSourceAdapter();
  const filter = adapter.buildSearchFilter({ queryText: "black hoodie" });

  assert.equal(filter.$or[0].title.test("BLACK HOODIE"), true);
});
