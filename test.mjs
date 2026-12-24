import assert from "node:assert/strict";
import { safeUrl } from "./public/util.js";
assert.equal(safeUrl("javascript:alert(1)"), "");
assert.equal(safeUrl("data:text/html,x"), "");
assert.equal(safeUrl("a@b.id"), "mailto:a@b.id");
assert.equal(safeUrl("timesales.web.app"), "https://timesales.web.app");
console.log("OK");
