// The types generated from `@lynx-js/types` are committed: they are the binding's API, and a move to
// a new `@lynx-js/types` shows as their diff. This fails while they differ from what the generator
// makes, and while they hold a type the editor would compute for each element.

import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "@rstest/core";
import ts from "typescript";

import {
	generateTypes,
	OMITTED_TAGS,
	readLynxTypes,
	withAdditions,
} from "../../../scripts/types/index.ts";

const ROOT = path.resolve(import.meta.dirname, "../../..");

describe("the generated types", { timeout: 60_000 }, () => {
	it("are what the generator makes of @lynx-js/types: run `pnpm -F @sohedra/lynx generate`", async () => {
		for (const file of await generateTypes())
			expect(fs.readFileSync(path.join(ROOT, file.path), "utf8"), file.path).toBe(file.text);
	});

	it("hold no mapped or conditional type, and no key made from a template", () => {
		const file = path.join(ROOT, "types/generated/elements.d.ts");
		const source = ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.ESNext);
		const found: string[] = [];
		const visit = (node: ts.Node): void => {
			if (ts.isMappedTypeNode(node) || ts.isConditionalTypeNode(node))
				found.push(node.getText(source).slice(0, 60));
			if (
				ts.isIndexSignatureDeclaration(node) &&
				node.parameters.some(
					(parameter) => parameter.type && ts.isTemplateLiteralTypeNode(parameter.type),
				)
			)
				found.push(node.getText(source));
			ts.forEachChild(node, visit);
		};
		visit(source);
		expect(found).toEqual([]);
	});

	it("leave out <frame>, and name no type of @lynx-js/types", () => {
		const text = fs.readFileSync(path.join(ROOT, "types/generated/elements.d.ts"), "utf8");
		expect(text).not.toMatch(/^\s*frame: /m);
		expect(text).not.toContain('from "@lynx-js/types');
	});

	it("say the binding's event spellings and American English in their doc comments", () => {
		const text = fs.readFileSync(path.join(ROOT, "types/generated/elements.d.ts"), "utf8");
		const docs = text.match(/\/\*\*[\s\S]*?\*\//g)!.join("\n");
		expect(
			docs.match(/\b(?:bind|catch|capture-bind|capture-catch|global-bind)[a-z]+\b/gi) ?? [],
		).toEqual([]);
		expect(docs.match(/\bcancell\w+/gi) ?? []).toEqual([]);
	});

	it("give SystemInfo's every field a doc comment, and its deprecated one a replacement", () => {
		const text = fs.readFileSync(path.join(ROOT, "src/background/host/system-info.ts"), "utf8");
		const fields = text.match(/^\t(?:\/\*\*.*| \*\/|readonly .*)$/gm)!;
		fields.forEach((line, index) => {
			if (line.startsWith("\treadonly")) expect(fields[index - 1], line).toMatch(/\*\/$/);
		});
		expect(text).toMatch(/@deprecated Use `engineVersion`/);
	});

	it("name an event's interface with the word its element and event share once", () => {
		const names = readLynxTypes(OMITTED_TAGS).events.map((event) => event.name);
		expect(names).toContain("LynxInputEvent");
		expect(names.filter((name) => /^Lynx([A-Z][a-z]+)\1[A-Z]/.test(name))).toEqual([]);
	});

	it("hear an overlay's close request under one name, with both platforms in its doc", () => {
		const text = fs.readFileSync(path.join(ROOT, "types/generated/elements.d.ts"), "utf8");
		expect(text).not.toContain("onRequestClose?:");
		const overlay = withAdditions(readLynxTypes(OMITTED_TAGS)).elements.find(
			(element) => element.tag === "overlay",
		)!;
		const close = overlay.events.find((event) => event.name === "requestclose")!;
		expect(close.doc.join(" ")).toMatch(/Android.*iOS/);
	});

	it("give the editor each element, its attributes and its events as a component writes them", () => {
		const data = JSON.parse(
			fs.readFileSync(path.join(ROOT, "types/generated/html-custom-data.json"), "utf8"),
		) as {
			version: number;
			tags: { name: string; attributes: { name: string; values?: { name: string }[] }[] }[];
			globalAttributes: { name: string }[];
		};
		expect(data.version).toBe(1.1);
		const tags = new Map(data.tags.map((tag) => [tag.name, tag]));
		expect(tags.has("frame")).toBe(false);
		expect(tags.get("scroll-view")!.attributes.map((each) => each.name)).toContain("onscroll");
		expect(tags.get("overlay")!.attributes.map((each) => each.name)).toContain("onrequestclose");
		const names = data.globalAttributes.map((each) => each.name);
		expect(names).toContain("ontap");
		expect(names.filter((name) => /^(?:bind|catch|global-bind)/.test(name))).toEqual([]);
		const withValues = data.tags.flatMap((tag) => tag.attributes).filter((each) => each.values);
		expect(withValues.length).toBeGreaterThan(0);
	});

	it("stop generating once Lynx's types declare what the binding adds for them", () => {
		const model = readLynxTypes(OMITTED_TAGS);
		const overlay = model.elements.find((element) => element.tag === "overlay")!;
		overlay.attributes.push({
			name: "events-pass-through",
			optional: true,
			type: "boolean",
			doc: [],
		});
		expect(() => withAdditions(model)).toThrow(
			"@lynx-js/types now declares events-pass-through on <overlay>: remove it from scripts/types/additions.ts.",
		);
		const platforms = readLynxTypes(OMITTED_TAGS);
		platforms.systemInfo.platforms += ' | "Linux"';
		expect(() => withAdditions(platforms)).toThrow(
			"@lynx-js/types now declares Linux in PlatformType: remove it from scripts/types/additions.ts.",
		);
	});
});
