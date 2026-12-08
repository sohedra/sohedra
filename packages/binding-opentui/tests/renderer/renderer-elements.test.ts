// The elements the compile step knows are the ones the renderer makes.

import { expect, it } from "vitest";

import { MAKERS } from "../../src/renderer/make.ts";
import { ELEMENTS } from "../../src/shared/index.ts";

it("the renderer makes every element the compile step allows, and no other", () => {
	expect([...MAKERS.keys()].sort()).toEqual([...ELEMENTS.keys()].sort());
});
