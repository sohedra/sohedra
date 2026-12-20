import { expect, it } from "@rstest/core";

import { runtimeStatements } from "./facade.ts";
import { lynxGlobalReads } from "./lynx-globals.ts";
import { moduleState } from "./module-state.ts";
import { found } from "./program.ts";
import { writableValueFields } from "./values.ts";

it("reads Lynx's globals only in the start files", () => {
	expect(found(lynxGlobalReads)).toEqual([]);
});

it("declares only types in Lynx's façade", () => {
	expect(found((_program, file, name) => runtimeStatements(file, name))).toEqual([]);
});

it("keeps state in its owner, not in a module", () => {
	expect(found((_program, file, name) => moduleState(file, name))).toEqual([]);
});

it("makes every field of a value readonly", () => {
	expect(found((_program, file, name) => writableValueFields(file, name))).toEqual([]);
});
