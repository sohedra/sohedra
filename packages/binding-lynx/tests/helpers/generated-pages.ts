import * as fc from "fast-check";

/** What a generated page may hold beyond markup both copies write alike. */
export interface PageOptions {
	/** `{#await}` on a promise, whose pending branch mounts after the nodes that follow it. */
	readonly promises: boolean;
	/**
	 * Markup the copies write differently by design: state set while mounting, an empty dynamic text,
	 * a boundary's `pending` snippet, a boolean on one of HTML's boolean attribute names.
	 */
	readonly differences: boolean;
	/**
	 * Values the copies write alike only once the server copy carries tagged values: a boolean on one
	 * of HTML's boolean attribute names, an object, a string that starts with the tag, an attribute
	 * without a value, capitals in a name, a handler.
	 */
	readonly typed?: boolean;
}

/** A page and the components it uses, as Svelte source by file name. */
export interface GeneratedPage {
	readonly files: Readonly<Record<string, string>>;
}

type TextShape = "static" | "dynamic" | "mixed" | "entities" | "nested" | "loose" | "empty";
type ClassShape = "none" | "static" | "object" | "array" | "directive" | "scoped";
type StyleShape = "none" | "directives" | "string";
type EachShape = "keyed" | "unkeyed" | "index" | "destructured" | "no-as";
type ComponentUse = "plain" | "children" | "row" | "dynamic";

interface Attributes {
	readonly spread: boolean;
	readonly values: boolean;
	readonly classShape: ClassShape;
	readonly styleShape: StyleShape;
	readonly directives: boolean;
}

type PageNode =
	| {
			readonly kind: "view";
			readonly attributes: Attributes;
			readonly children: readonly PageNode[];
	  }
	| { readonly kind: "text"; readonly shape: TextShape }
	| {
			readonly kind: "if";
			readonly shown: number;
			readonly elseIf: boolean;
			readonly branches: readonly (readonly PageNode[])[];
	  }
	| {
			readonly kind: "each";
			readonly list: number;
			readonly shape: EachShape;
			readonly body: readonly PageNode[];
			readonly fallback: readonly PageNode[];
	  }
	| { readonly kind: "list"; readonly list: number; readonly body: readonly PageNode[] }
	| { readonly kind: "key"; readonly body: readonly PageNode[] }
	| {
			readonly kind: "await";
			readonly promise: boolean;
			readonly pending: readonly PageNode[];
			readonly resolved: readonly PageNode[];
	  }
	| { readonly kind: "element"; readonly body: readonly PageNode[] }
	| { readonly kind: "snippet"; readonly body: readonly PageNode[] }
	| { readonly kind: "boundary"; readonly pending: boolean; readonly body: readonly PageNode[] }
	| { readonly kind: "declarations" }
	| { readonly kind: "changed"; readonly when: "effect" | "pre" | "mount" }
	| {
			readonly kind: "component";
			readonly index: number;
			readonly use: ComponentUse;
			readonly body: readonly PageNode[];
	  }
	| { readonly kind: "props" }
	| { readonly kind: "recursion" };

const SHOWN = 6;
const LISTS = 4;
const COMPONENTS = 3;

function pageNodes(options: PageOptions): fc.Arbitrary<PageNode> {
	const attributes: fc.Arbitrary<Attributes> = fc.record({
		spread: fc.boolean(),
		values: fc.boolean(),
		classShape: fc.constantFrom<ClassShape>(
			"none",
			"static",
			"object",
			"array",
			"directive",
			"scoped",
		),
		styleShape: fc.constantFrom<StyleShape>("none", "directives", "string"),
		directives: fc.boolean(),
	});
	const texts: TextShape[] = ["static", "dynamic", "mixed", "entities", "nested", "loose"];
	if (options.differences) {
		texts.push("empty");
	}
	const { node } = fc.letrec<{ node: PageNode }>((tie) => {
		const nodes = fc.array(tie("node"), { maxLength: 3 });
		const kinds: fc.Arbitrary<PageNode>[] = [
			fc.record({ kind: fc.constant("text" as const), shape: fc.constantFrom(...texts) }),
			fc.record({ kind: fc.constant("view" as const), attributes, children: nodes }),
			fc.record({
				kind: fc.constant("if" as const),
				shown: fc.nat(SHOWN - 2),
				elseIf: fc.boolean(),
				branches: fc.array(nodes, { minLength: 3, maxLength: 3 }),
			}),
			fc.record({
				kind: fc.constant("each" as const),
				list: fc.nat(LISTS - 1),
				shape: fc.constantFrom<EachShape>("keyed", "unkeyed", "index", "destructured", "no-as"),
				body: nodes,
				fallback: nodes,
			}),
			fc.record({
				kind: fc.constant("list" as const),
				list: fc.nat(LISTS - 1),
				body: nodes,
			}),
			fc.record({ kind: fc.constant("key" as const), body: nodes }),
			fc.record({
				kind: fc.constant("await" as const),
				promise: options.promises ? fc.boolean() : fc.constant(false),
				pending: nodes,
				resolved: nodes,
			}),
			fc.record({ kind: fc.constant("element" as const), body: nodes }),
			fc.record({ kind: fc.constant("snippet" as const), body: nodes }),
			fc.record({
				kind: fc.constant("boundary" as const),
				pending: options.differences ? fc.boolean() : fc.constant(false),
				body: nodes,
			}),
			fc.record({ kind: fc.constant("declarations" as const) }),
			fc.record({
				kind: fc.constant("component" as const),
				index: fc.nat(COMPONENTS - 1),
				use: fc.constantFrom<ComponentUse>("plain", "children", "row", "dynamic"),
				body: nodes,
			}),
			fc.record({ kind: fc.constant("props" as const) }),
			fc.record({ kind: fc.constant("recursion" as const) }),
		];
		if (options.differences) {
			kinds.push(
				fc.record({
					kind: fc.constant("changed" as const),
					when: fc.constantFrom("effect" as const, "pre" as const, "mount" as const),
				}),
			);
		}
		return { node: fc.oneof({ depthSize: "small", withCrossShrink: true }, ...kinds) };
	});
	return node;
}

/** Writes one file's markup, gathering the script lines, imports and style its nodes need. */
class Writer {
	readonly script: string[] = [];
	readonly imports = new Set<number>();
	style = "";
	private names = 0;
	/** The file's own component number, or -1 for the page. */
	private readonly self: number;
	private readonly options: PageOptions;

	constructor(self: number, options: PageOptions) {
		this.self = self;
		this.options = options;
	}

	all(list: readonly PageNode[]): string {
		return list.map((each) => this.one(each)).join("");
	}

	private one(each: PageNode): string {
		switch (each.kind) {
			case "view":
				return `<view${this.attributes(each.attributes)}>${this.all(each.children)}</view>`;
			case "text":
				return textMarkup[each.shape];
			case "if": {
				const [first = [], second = [], last = []] = each.branches;
				const middle = each.elseIf ? `{:else if shown[${each.shown + 1}]}${this.all(second)}` : "";
				return `{#if shown[${each.shown}]}${this.all(first)}${middle}{:else}${this.all(last)}{/if}`;
			}
			case "each":
				return this.each(each.list, each.shape, each.body, each.fallback);
			case "list": {
				const row = `<list-item item-key={item} full-span={shown[0]}>${this.all(each.body)}</list-item>`;
				return `<list>{#each lists[${each.list}] as item (item)}${row}{/each}</list>`;
			}
			case "key":
				return `{#key label}${this.all(each.body)}{/key}`;
			case "await": {
				const value = each.promise ? "waited" : "label";
				return `{#await ${value}}${this.all(each.pending)}{:then}${this.all(each.resolved)}{/await}`;
			}
			case "element":
				return `<svelte:element this={tag}>${this.all(each.body)}</svelte:element>`;
			case "snippet": {
				const name = this.name("snippet");
				return `{#snippet ${name}()}${this.all(each.body)}{/snippet}{@render ${name}()}`;
			}
			case "boundary": {
				const pending = each.pending ? "{#snippet pending()}<text>wait</text>{/snippet}" : "";
				return `<svelte:boundary>${this.all(each.body)}${pending}</svelte:boundary>`;
			}
			case "declarations": {
				const constant = this.name("constant");
				const variable = this.name("variable");
				return `{const ${constant} = label + "!"}{let ${variable} = $state(1)}<text>{${constant}}{${variable}}</text>`;
			}
			case "changed":
				return this.changed(each.when);
			case "component":
				return this.component(each.index, each.use, each.body);
			case "props":
				return this.self < 0 ? "" : "{@render row?.()}{@render children?.()}";
			case "recursion":
				if (this.self < 0) return "";
				this.imports.add(this.self);
				return `{#if depth > 0}<C${this.self} depth={depth - 1} />{/if}`;
		}
	}

	private name(prefix: string): string {
		return `${prefix}${this.names++}`;
	}

	private attributes(attributes: Attributes): string {
		const parts: string[] = [];
		const booleanNames = this.options.differences || this.options.typed === true;
		if (attributes.spread) {
			const spread = booleanNames ? "withBooleanNames" : "spread";
			parts.push(`{...${this.options.typed === true ? "withHandlers" : spread}}`);
		}
		if (attributes.values) {
			parts.push('title="t" span-count={2} flag={true} off={false}');
		}
		if (attributes.values && this.options.typed === true) {
			parts.push("disabled={shown[0]} hidden={false} {loop} item={{ a: [1] }} name={tagged}");
			parts.push('ontap={attach} onimageTap={null} enable-scroll itemKey={2} alt="n{label}{2}"');
		}
		if (attributes.classShape === "scoped") {
			this.style = "\n<style>\n\t.scoped {\n\t\tcolor: red;\n\t}\n</style>\n";
		}
		const classPart = classMarkup[attributes.classShape];
		if (classPart !== "") {
			parts.push(classPart);
		}
		if (attributes.styleShape === "directives") {
			parts.push('style:color="red" style:width={"10px"}');
		}
		if (attributes.styleShape === "string") {
			parts.push('style="height: 2px" style:color="blue"');
		}
		if (attributes.directives) {
			const ref = this.name("ref");
			this.script.push(`let ${ref} = $state(null);`);
			parts.push(`bind:this={${ref}} {@attach attach}`);
		}
		return parts.map((part) => ` ${part}`).join("");
	}

	private each(
		list: number,
		shape: EachShape,
		body: readonly PageNode[],
		fallback: readonly PageNode[],
	): string {
		const head = {
			keyed: `lists[${list}] as item (item)`,
			unkeyed: `lists[${list}] as item`,
			index: `lists[${list}] as item, index`,
			destructured: `pairs[${list}] as [key, value] (key)`,
			"no-as": `lists[${list}]`,
		}[shape];
		const otherwise = fallback.length > 0 ? `{:else}${this.all(fallback)}` : "";
		return `{#each ${head}}${this.all(body)}${otherwise}{/each}`;
	}

	private changed(when: "effect" | "pre" | "mount"): string {
		const changed = this.name("changed");
		const set = `() => { ${changed} = true; }`;
		this.script.push(
			`let ${changed} = $state(false);`,
			{ effect: `$effect(${set});`, pre: `$effect.pre(${set});`, mount: `onMount(${set});` }[when],
		);
		return `{#if ${changed}}<text>changed</text>{/if}`;
	}

	private component(index: number, use: ComponentUse, body: readonly PageNode[]): string {
		// A component uses only those before it, so no two import each other.
		const limit = this.self < 0 ? COMPONENTS : this.self;
		if (index >= limit) return "<view></view>";
		this.imports.add(index);
		const name = `C${index}`;
		switch (use) {
			case "plain":
				return `<${name} />`;
			case "children":
				return `<${name}>${this.all(body)}</${name}>`;
			case "row": {
				const row = this.name("row");
				return `{#snippet ${row}()}${this.all(body)}{/snippet}<${name} row={${row}} />`;
			}
			case "dynamic": {
				const dynamic = this.name("Dynamic");
				this.script.push(`const ${dynamic} = ${name};`);
				return `<${dynamic} />`;
			}
		}
	}
}

const textMarkup: Record<TextShape, string> = {
	static: "<text>t</text>",
	dynamic: "<text>{label}</text>",
	mixed: "<text>a{label}b{label}</text>",
	entities: "<text>&amp;&lt;&gt;&quot; {'<&>\"'}</text>",
	nested: "<text>o<text>{label}</text>p</text>",
	loose: "<view> t {label} </view>",
	empty: "<text>{empty}</text>",
};

const classMarkup: Record<ClassShape, string> = {
	none: "",
	static: 'class="a b"',
	object: "class={{ on: shown[0], off: !shown[0] }}",
	array: 'class={["c", shown[1] && "d", null]}',
	directive: 'class="e" class:f={shown[2]}',
	scoped: 'class="scoped"',
};

interface PageData {
	readonly shown: boolean[];
	readonly lists: number[][];
}

/** What every file may declare, by name, in order; a file keeps those its markup or script use. */
const declarations: readonly (readonly [string, string])[] = [
	["onMount", 'import { onMount } from "svelte";'],
	["shown", ""],
	["lists", ""],
	["pairs", "const pairs = lists.map((list) => list.map((item) => [item, String(item)]));"],
	["label", 'const label = "L";'],
	["empty", 'const empty = "";'],
	["tag", 'const tag = "view";'],
	["waited", 'const waited = Promise.resolve("W");'],
	["spread", 'const spread = { "item-key": "k", "span-count": 2, gone: null };'],
	["withBooleanNames", "const withBooleanNames = { ...spread, hidden: true, disabled: false };"],
	[
		"withHandlers",
		"const withHandlers = { ...withBooleanNames, rowGap: 1, onscroll: () => {}, ontouchend: null };",
	],
	["attach", "const attach = () => {};"],
	["loop", "const loop = true;"],
	["tagged", 'const tagged = "\\uE000x";'],
];

interface SourceFile {
	readonly text: string;
	readonly imports: ReadonlySet<number>;
}

function source(
	self: number,
	body: readonly PageNode[],
	data: PageData,
	options: PageOptions,
): SourceFile {
	const writer = new Writer(self, options);
	const markup = writer.all(body);
	const dataLines: Record<string, string> = {
		shown: `const shown = ${JSON.stringify(data.shown)};`,
		lists: `const lists = ${JSON.stringify(data.lists)};`,
	};
	let used = [markup, ...writer.script].join("\n");
	const kept: string[] = [];
	for (const [name, line] of [...declarations].reverse()) {
		if (!new RegExp(`\\b${name}\\b`).test(used)) continue;
		const declaration = dataLines[name] ?? line;
		kept.unshift(declaration);
		used += `\n${declaration}`;
	}
	const lines = [
		...[...writer.imports].map((index) => `import C${index} from "./C${index}.svelte";`),
		...(self < 0 ? [] : ["let { depth = 1, row, children } = $props();"]),
		...kept,
		...writer.script,
	];
	const script = lines.map((line) => `\t${line}`).join("\n");
	const text = `<script>\n${script}\n</script>\n\n<view>${markup}</view>\n${writer.style}`;
	return { text, imports: writer.imports };
}

/**
 * Pages of every markup feature the first frame reads: elements and their attributes, texts, every
 * block, snippets, boundaries, markup declarations, directives, and components that nest, recurse,
 * take snippets and are chosen at run time.
 */
export function generatedPages(options: PageOptions): fc.Arbitrary<GeneratedPage> {
	const nodes = fc.array(pageNodes(options), { maxLength: 3 });
	return fc
		.record({
			page: nodes,
			components: fc.array(nodes, { minLength: COMPONENTS, maxLength: COMPONENTS }),
			shown: fc.array(fc.boolean(), { minLength: SHOWN, maxLength: SHOWN }),
			lists: fc.array(fc.uniqueArray(fc.nat(9), { maxLength: 3 }), {
				minLength: LISTS,
				maxLength: LISTS,
			}),
		})
		.map(({ page, components, shown, lists }) => {
			const data = { shown, lists };
			const sources = components.map((body, index) => source(index, body, data, options));
			const pageSource = source(-1, page, data, options);
			const files: Record<string, string> = { "Page.svelte": pageSource.text };
			const waiting = [...pageSource.imports];
			for (let index = waiting.pop(); index !== undefined; index = waiting.pop()) {
				const component = sources[index];
				if (component === undefined || `C${index}.svelte` in files) continue;
				files[`C${index}.svelte`] = component.text;
				waiting.push(...component.imports);
			}
			return { files };
		});
}
