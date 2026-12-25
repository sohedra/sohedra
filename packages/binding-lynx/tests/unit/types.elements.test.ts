import fs from "node:fs";
import path from "node:path";

import { expect, it } from "@rstest/core";

import { elementTypes } from "../../scripts/generate-element-types.ts";
import { PACKAGE } from "../helpers/test-app.ts";

// After a new version of `@lynx-js/types`: `pnpm generate`, and read what changed.
it("the types of Lynx's elements are the ones the installed version gives", () => {
	const written = fs.readFileSync(path.join(PACKAGE, "src/types/elements.ts"), "utf8");
	expect(written === elementTypes()).toBe(true);
});
