import { createHash } from "node:crypto";
import path from "node:path";

import { rspack } from "@rsbuild/core";
import type { Rspack } from "@rsbuild/core";
import { parse } from "svelte/compiler";
import type { Warning } from "svelte/compiler";

import { edited } from "../transforms.ts";
import type { Edit, Source, Stretch } from "../transforms.ts";

const { ConcatSource, OriginalSource, SourceMapSource } = rspack.sources;

export interface MainThreadFunctionsOptions {
	/** The main thread's copy also gets the functions' bodies. */
	readonly isMainThread: boolean;
	/** Whether the copy can be replaced in a running page. */
	readonly isReplaceable: boolean;
	/** The binding's file with `mainThreadFunction` and `isMainThreadRef`. */
	readonly valueFrom: string;
	/** The binding's file with `defineMainThreadFunction`. */
	readonly bodiesFrom: string;
}

/** A node of the syntax tree, of a script or the markup. Only a `Fragment` has no place. */
interface Node {
	readonly type: string;
	readonly start: number;
	readonly end: number;
	readonly [key: string]: unknown;
}

/** The names that a block, a function or a file declares. */
type Scope = ReadonlySet<string>;

/** A main-thread function with what is around it, from the file down. */
interface Found {
	readonly node: Node;
	readonly parents: readonly Node[];
	readonly scopes: readonly Scope[];
}

/** The members a function reads of a value it captures; `null` for the value itself. */
type Members = Map<string, Members> | null;

/** What a main-thread function gives to `runOnBackground`, which stays the background's code. */
interface Given {
	readonly node: Node;
	/** The names the main-thread function declares around it. */
	readonly scopes: readonly Scope[];
}

/** An element the background has, by the name that `bind:this` gives it. */
interface BoundElement {
	readonly name: string;
	readonly scope: Scope;
}

const VALUE = "__sohedra_mainThreadFunction";
const IS_REF = "__sohedra_isMainThreadRef";
const BACKGROUND = "__sohedra_background";
const DEFINE = "__sohedra_defineMainThreadFunction";

/** Edits a module as `mainThreadFunctionsSource` does a component. */
export default function mainThreadFunctionsLoader(
	this: Rspack.LoaderContext<MainThreadFunctionsOptions>,
	code: string,
	map?: string,
): void {
	if (!needsEdits(code, this.getOptions())) {
		this.callback(null, code, map);
		return;
	}
	const name = path.basename(this.resourcePath);
	const source =
		map === undefined ? new OriginalSource(code, name) : new SourceMapSource(code, name, map);
	const file = path.relative(this.rootContext, this.resourcePath);
	try {
		const edited = new ModuleFile(source, file, this.getOptions()).edited();
		if (edited === null) {
			this.callback(null, code, map);
		} else {
			this.callback(null, edited.source().toString(), JSON.stringify(edited.map()));
		}
	} catch (error) {
		// Boundary: Svelte's parser and the edit throw only errors.
		this.callback(error as Error);
	}
}

/**
 * The component's source with a value in place of each main-thread function: its id, and a function
 * that reads what it captures. `file` is the component's path, the same for both threads' copies.
 */
export function mainThreadFunctionsSource(
	source: Source,
	file: string,
	options: MainThreadFunctionsOptions,
): Source {
	if (!needsEdits(source.source().toString(), options)) return source;
	return new ComponentFile(source, file, options).edited() ?? source;
}

/** The same for a module that isn't a component. */
export function mainThreadFunctionsModuleSource(
	source: Source,
	file: string,
	options: MainThreadFunctionsOptions,
): Source {
	if (!needsEdits(source.source().toString(), options)) return source;
	return new ModuleFile(source, file, options).edited() ?? source;
}

/**
 * Svelte takes the colon in `main-thread:ontap` for a mistaken directive.
 *
 * @workaround main-thread-colon kind=svelte-gap delete-when="Svelte doesn't warn of a colon in an attribute's name"
 */
export function isMainThreadName({ code, position }: Warning, source: string): boolean {
	if (code !== "attribute_illegal_colon" || position === undefined) return false;
	return source.startsWith("main-thread:", position[0]);
}

const MAIN_THREAD_FUNCTIONS = /["'](?:main thread|shared)["']|\brunOnMainThread\b/;
/** An `import()`, and what a file shows or mounts components with. */
const OTHER_FILES = /\bimport\s*\(|\.svelte["']|<[A-Z]|<[\w$]+\.|\bmount\b/;

/** Spares most files the parser. */
function needsEdits(code: string, { isMainThread }: MainThreadFunctionsOptions): boolean {
	return MAIN_THREAD_FUNCTIONS.test(code) || (isMainThread && OTHER_FILES.test(code));
}

/** A file whose main-thread functions are taken out. */
abstract class EditedFile {
	protected readonly source: Source;
	protected readonly text: string;
	/** Where the file itself is in `text`. */
	protected readonly code: Stretch;
	private readonly file: string;
	private readonly options: MainThreadFunctionsOptions;
	private readonly edits: Edit[] = [];
	/** The functions' bodies by id, for the main thread's copy. */
	private readonly definitions: (string | Source)[] = [];
	private readonly ids = new Map<string, number>();
	private boundElements: readonly BoundElement[] = [];
	/** What the file calls `runOnBackground`. */
	private runOnBackground: Scope = new Set();

	/** `around` is what makes a component of a file that isn't one. */
	constructor(
		source: Source,
		file: string,
		options: MainThreadFunctionsOptions,
		around: readonly [before: string, after: string] = ["", ""],
	) {
		const [before, after] = around;
		this.source = new ConcatSource(before, source, after);
		this.text = this.source.source().toString();
		this.code = { start: before.length, end: this.text.length - after.length };
		this.file = file;
		this.options = options;
	}

	/** The file's syntax tree, as of a component. */
	protected abstract tree(): Node;

	/** The file with `imports` and `definitions` at its module level. */
	protected abstract assembled(
		root: Node,
		imports: string,
		definitions: readonly (string | Source)[],
	): Source;

	/** The file with its edits, or `null` when it has none. */
	edited(): Source | null {
		const root = this.tree();
		const imports = programsIn(root).flatMap(({ body }) => {
			return nodesIn(body).filter(({ type }) => type === "ImportDeclaration");
		});
		const shared = imports.filter(isSharedImport);
		this.runOnBackground = localNames(imports, "runOnBackground");
		this.edits.push(...shared.map((node) => withoutSharedMark(node, this.text)));
		const sharedImports = shared.map(({ start, end }) => this.text.slice(start, end));
		const { functions, boundElements } = foundIn(root);
		this.boundElements = boundElements;
		for (const found of functions) {
			this.takeOut(found, sharedImports);
		}
		const { isMainThread, isReplaceable, valueFrom, bodiesFrom } = this.options;
		if (isMainThread) {
			this.definitions.push(...this.kept(root, imports));
		}
		if (functions.length === 0) {
			const isEdited = this.edits.length > 0 || this.definitions.length > 0;
			return isEdited ? this.assembled(root, "", this.definitions) : null;
		}
		const value = `import { isMainThreadRef as ${IS_REF}, mainThreadFunction as ${VALUE} } from ${JSON.stringify(valueFrom)};`;
		if (!isMainThread) {
			if (!isReplaceable) return this.assembled(root, value, []);
			// The background uses them only so that it runs again, and sends its functions again, when a
			// file of theirs changes.
			const names = shared.flatMap((node) => [...namesDeclaredAs(node)]);
			const uses = names.length === 0 ? [] : [`\nvoid [${names.join(", ")}];`];
			return this.assembled(root, value, uses);
		}
		const define = `import { defineMainThreadFunction as ${DEFINE} } from ${JSON.stringify(bodiesFrom)};`;
		return this.assembled(root, value + define, this.definitions);
	}

	/**
	 * What the main thread's copy needs of other files, in functions nobody calls. Svelte leaves event
	 * handlers, effects and the children of a pending boundary out of this copy, and the bundler then
	 * would leave out the modules that only they use, with their main-thread functions.
	 */
	private kept(root: Node, imports: readonly Node[]): string[] {
		const names = [...importsCalled(root, imports), ...componentsImported(root, imports)];
		const lazy = nodesOfType(root, "ImportExpression").map(({ start, end }) => {
			return this.text.slice(start, end);
		});
		return [...new Set([...names, ...lazy])].map((use) => `\nvoid (() => ${use});`);
	}

	/** The stretch of the file, with those of `edits` that are in it. */
	protected piece({ start, end }: Stretch, edits: readonly Edit[] = this.edits): Source {
		const before = start > 0 ? [{ start: 0, end: start, text: "" }] : [];
		const inside = edits.filter((edit) => {
			return edit.start >= start && edit.start < end && edit.end <= end;
		});
		const after = end < this.text.length ? [{ start: end, end: this.text.length, text: "" }] : [];
		return edited(this.source, [...before, ...inside, ...after]);
	}

	/**
	 * Puts a value in place of the function, and keeps its body for the main thread. `isInGiven` says
	 * that it is in what another one gives to `runOnBackground`.
	 */
	private takeOut(found: Found, shared: readonly string[], isInGiven = false): void {
		const { node, parents } = found;
		if (node["generator"] === true) {
			throw this.problem(node.start, "A main-thread function can't be a generator.");
		}
		if (isMethod(parents.at(-1))) {
			throw this.problem(
				node.start,
				"A method can't be a main-thread function: write `name: () => {}`.",
			);
		}
		const written = this.text.slice(node.start, node.end);
		const given = this.givenToBackground(found, shared);
		const body = this.piece(
			node,
			given.map(({ node: { start, end } }, index) => {
				return { start, end, text: `${BACKGROUND}[${index}]` };
			}),
		);
		const captured = this.capturedBy(found, given);
		const reads = [...captured].map(([name, members]) => `${name}: ${read(name, members)}`);
		const id = JSON.stringify(this.idOf([...shared, ...reads, written]));
		const names = [...captured.keys()].join(", ");
		const self = declaratorName(found);
		const background = given.length === 0 ? "" : `, ${BACKGROUND}`;
		this.definitions.push(`\n${DEFINE}(${id}, ({ ${names} }${background}) => `);
		if (self === null) {
			this.definitions.push("(", body, "));");
		} else {
			this.definitions.push(`{ const ${self} = `, body, `; return ${self}; });`);
		}

		const name = JSON.stringify(nameOf(found) ?? "This function");
		const value = `${VALUE}(${id}, () => ({ ${reads.join(", ")} }), ${name}`;
		if (!this.options.isMainThread) {
			this.edits.push(...this.valueInPlace(found, value, given));
		} else if (!isInGiven) {
			// There only their number counts: their code stays out of its script.
			const readers = given.length === 0 ? "" : `, () => [${given.map(() => "() => null").join()}]`;
			this.edits.push(...this.valueInPlace(found, value + readers, []));
		}
	}

	/** What the function gives to `runOnBackground`, with the main-thread functions in it taken out. */
	private givenToBackground(found: Found, shared: readonly string[]): Given[] {
		const given: Given[] = [];
		walk(found.node, [], [], (node, _, scopes) => {
			if (given.some((each) => each.node === node)) return false;
			const callee = node.type === "CallExpression" ? identifierName(node["callee"]) : null;
			const [first] = nodesIn(node["arguments"]);
			if (callee === null || first === undefined || first.type === "SpreadElement") return true;
			if (this.runOnBackground.has(callee) && !isDeclared(callee, [...found.scopes, ...scopes])) {
				given.push({ node: first, scopes });
			}
			return true;
		});
		for (const { node, scopes } of given) {
			walk(node, [], [], (inner, _, own) => {
				const name = identifierName(inner);
				if (name !== null && isDeclared(name, scopes) && !isDeclared(name, own)) {
					throw this.problem(
						inner.start,
						`The background can't read \`${name}\` of a main-thread function: pass it as an argument, as \`runOnBackground(save)(${name})\`.`,
					);
				}
				return true;
			});
			for (const inner of foundIn(node, found.scopes).functions) {
				this.takeOut(inner, shared, true);
			}
		}
		return given;
	}

	/**
	 * The edits that put a value where the function was written. `start` is its code without the end,
	 * and `given` stays where it is, each in a function that reads it.
	 */
	private valueInPlace({ node, parents }: Found, start: string, given: readonly Given[]): Edit[] {
		const name = identifierName(node["id"]);
		if (node.type !== "FunctionDeclaration" || name === null) {
			return this.around(node, given, [`${start}, () => [`, "])"], `${start})`);
		}

		const parent = parents.at(-1);
		const isBlock = parent?.type === "Program" || parent?.type === "BlockStatement";
		const isExport = /^Export(?:Named|Default)Declaration$/.test(parent?.type ?? "");
		if (parent === undefined || (!isBlock && !isExport)) {
			const own = `const ${name} = ${start}`;
			return this.around(node, given, [`${own}, () => [`, "]);"], `${own});`);
		}

		// Code above a function can use it, so its value is declared first in the block. What it gives to
		// the background stays in a function, which that code can use too.
		const readers = `${BACKGROUND}_${name}`;
		const end = given.length === 0 ? ")" : `, ${readers})`;
		const declaration = first(isBlock ? parent : parents.at(-2), `const ${name} = ${start}${end};`);
		const isDefault = parent.type === "ExportDefaultDeclaration";
		const exported = isDefault ? `export default ${name};` : `export { ${name} };`;
		const before = isExport ? exported : "";
		const around = [`${before}function ${readers}() { return [`, "]; }"] as const;
		return [declaration, ...this.around(isBlock ? node : parent, given, around, before)];
	}

	/**
	 * The edits that keep only `given` of `node`, as a list of readers between `before` and `after`, or
	 * put `none` there when nothing is given. All that follows stays on its line, for the places in
	 * Svelte's warnings.
	 */
	private around(
		node: Node,
		given: readonly Given[],
		[before, after]: readonly [before: string, after: string],
		none: string,
	): Edit[] {
		const instead = (start: number, end: number, text: string): Edit => {
			const lines = this.text.slice(start, end).split("\n").length - 1;
			return { start, end, text: text + "\n".repeat(lines) };
		};
		if (given.length === 0) return [instead(node.start, node.end, none)];
		let { start } = node;
		let text = `${before}() => (`;
		const edits = given.map(({ node: kept }) => {
			const edit = instead(start, kept.start, text);
			start = kept.end;
			text = "), () => (";
			return edit;
		});
		return [...edits, instead(start, node.end, `)${after}`)];
	}

	/** The id both threads' copies give a function, another one when it would run another way. */
	private idOf(parts: readonly string[]): string {
		const content = [this.file, ...parts].join("\0");
		const id = createHash("sha256").update(content).digest("base64url").slice(0, 12);
		const count = this.ids.get(id) ?? 0;
		this.ids.set(id, count + 1);
		return count === 0 ? id : `${id}:${count}`;
	}

	/** The names the function reads that the file declares around it, with the members it reads. */
	private capturedBy(found: Found, given: readonly Given[]): Map<string, Members> {
		const captured = new Map<string, Members>();
		const self = declaratorName(found);
		const isCaptured = (name: string, inner: readonly Scope[]): boolean => {
			return name !== self && !isDeclared(name, inner) && isDeclared(name, found.scopes);
		};
		walk(found.node, [], [], (node, parents, scopes) => {
			if (given.some((each) => each.node === node)) return false;
			if (node.type === "ThisExpression" && !hasOwnThis(parents)) {
				throw this.problem(node.start, "A main-thread function has no `this`.");
			}
			for (const name of assignedBy(node)) {
				if (isCaptured(name, scopes)) {
					throw this.problem(
						node.start,
						`A main-thread function can't change \`${name}\`: it gets a copy of the value.`,
					);
				}
			}
			const name = identifierName(node);
			if (name === null) return true;
			if (isCaptured(name, scopes)) {
				const scope = scopeOf(name, found.scopes);
				if (this.boundElements.some((each) => each.name === name && each.scope === scope)) {
					throw this.problem(
						node.start,
						`\`${name}\` is the background's element, as bind:this gives it: use a mainThreadRef() with main-thread:ref.`,
					);
				}
				capture(captured, [name, ...membersRead(node, parents)]);
			} else if (/^\$./.test(name) && this.isSvelte && !isDeclared(name, scopes)) {
				throw this.problem(
					node.start,
					`\`${name}\` doesn't work in a main-thread function: read it into a variable outside.`,
				);
			}
			return true;
		});
		return captured;
	}

	private get isSvelte(): boolean {
		return /\.svelte(?:\.|$)/.test(this.file);
	}

	/** An error with its place and the line it is on. */
	protected problem(start: number, message: string): Error {
		const before = this.text.slice(this.code.start, start).split("\n");
		const column = before.at(-1)?.length ?? 0;
		const [line = ""] = this.text.slice(start - column).split("\n");
		const mark = `${line.slice(0, column).replace(/[^\t]/g, " ")}^`;
		const place = `${this.file}:${before.length}:${column + 1}`;
		const error = new Error([message, place, line, mark].join("\n"));
		// It would name lines of this loader.
		error.stack = "";
		return error;
	}
}

class ComponentFile extends EditedFile {
	protected tree(): Node {
		return parsed(this.text);
	}

	protected assembled(
		root: Node,
		imports: string,
		definitions: readonly (string | Source)[],
	): Source {
		if (imports === "" && definitions.length === 0) return this.piece(this.code);
		const module = programOf(root["module"]);
		if (module !== null) {
			return new ConcatSource(
				this.piece({ start: 0, end: module.start }),
				imports,
				this.piece(module),
				...definitions,
				this.piece({ start: module.end, end: this.code.end }),
			);
		}
		const lang = this.langOf(root["instance"]);
		const open = `<script module${lang}>`;
		return new ConcatSource(open, imports, ...definitions, "</script>", this.piece(this.code));
	}

	/** The script's `lang`, as written: the functions in it may have types. */
	private langOf(script: unknown): string {
		if (!isNode(script)) return "";
		const lang = nodesIn(script["attributes"]).find((attribute) => attribute["name"] === "lang");
		return lang === undefined ? "" : ` ${this.text.slice(lang.start, lang.end)}`;
	}
}

const MODULE_START = '<script module lang="ts">';
// On a line of its own, after a comment at the file's end.
const MODULE_END = "\n</script>";
/** Stands for `</script` in a module, where it would end the script, and is as long. */
const SCRIPT_END = "<\uE000script";

/** A module, which Svelte's parser reads as a component's script. */
class ModuleFile extends EditedFile {
	constructor(source: Source, file: string, options: MainThreadFunctionsOptions) {
		super(source, file, options, [MODULE_START, MODULE_END]);
	}

	protected tree(): Node {
		const written = this.text.slice(this.code.start, this.code.end);
		const code = written.replaceAll("</script", SCRIPT_END);
		try {
			return parsed(MODULE_START + code + MODULE_END);
		} catch (error) {
			// Boundary: Svelte's parser gives its errors a place, in the component made here.
			const { message, position } = error as Warning;
			throw this.problem(position?.[0] ?? this.code.start, message);
		}
	}

	protected assembled(
		_root: Node,
		imports: string,
		definitions: readonly (string | Source)[],
	): Source {
		return new ConcatSource(imports, this.piece(this.code), ...definitions);
	}
}

function parsed(component: string): Node {
	// Boundary: every node of Svelte's parser has a type and a place.
	return parse(component, { modern: true }) as unknown as Node;
}

/** Whether a function under `parent` is a method, a getter or a setter. */
function isMethod(parent: Node | undefined): boolean {
	if (parent?.type === "MethodDefinition") return true;
	return parent?.type === "Property" && (parent["method"] === true || parent["kind"] !== "init");
}

/** The edit that puts `statement` first in a script or a block. */
function first(block: Node | undefined, statement: string): Edit {
	if (block === undefined) throw new Error("An export is always in a script.");
	const start = block.type === "Program" ? block.start : block.start + 1;
	return { start, end: start, text: statement };
}

/**
 * An expression that gives `members` of the value at `place`, or a value that has no members. A
 * main-thread ref is given whole: only the main thread has its `current`.
 */
function read(place: string, members: Members): string {
	if (members === null) return place;
	const reads = [...members].map(([name, inner]) => {
		const isName = /^[\w$]+$/.test(name) && !/^\d/.test(name);
		const key = isName ? name : JSON.stringify(name);
		return `${key}: ${read(isName ? `${place}.${name}` : `${place}[${key}]`, inner)}`;
	});
	const own = `${place} && { ${reads.join(", ")} }`;
	return members.has("current") ? `${IS_REF}(${place}) ? ${place} : ${own}` : own;
}

function capture(captured: Map<string, Members>, [name, ...members]: readonly string[]): void {
	if (name === undefined) return;
	if (members.length === 0) {
		captured.set(name, null);
		return;
	}
	const known = captured.get(name);
	if (known === null) return;
	const read = known ?? new Map<string, Members>();
	captured.set(name, read);
	capture(read, members);
}

/** The members the function reads of the value at `node`: `size` in `settings.size.toFixed()`. */
function membersRead(node: Node, parents: readonly Node[]): string[] {
	const members: string[] = [];
	let object = node;
	for (let index = parents.length - 1; index >= 0; index--) {
		const member = parents[index];
		if (member?.type !== "MemberExpression" || member["object"] !== object) break;
		const name = member["optional"] === true ? null : memberName(member);
		const user = parents[index - 1];
		// A method needs the object it is called on.
		if (name === null || user?.["callee"] === member || user?.["tag"] === member) break;
		members.push(name);
		object = member;
	}
	return members;
}

function memberName({ computed, property }: Node): string | null {
	if (computed !== true) return identifierName(property);
	if (!isNode(property) || property.type !== "Literal") return null;
	const { value } = property;
	return typeof value === "string" ? value.replaceAll(SCRIPT_END, "</script") : null;
}

/** The names `node` gives a new value. */
function assignedBy(node: Node): Scope {
	switch (node.type) {
		case "AssignmentExpression":
		case "ForInStatement":
		case "ForOfStatement":
			return namesIn(node["left"]);
		case "UpdateExpression":
			return namesIn(node["argument"]);
		default:
			return new Set();
	}
}

/** Whether a function or class in the main-thread function gives `this` a value. */
function hasOwnThis(parents: readonly Node[]): boolean {
	return parents.slice(1).some(({ type }) => {
		return /^(?:FunctionExpression|FunctionDeclaration|PropertyDefinition|StaticBlock)$/.test(type);
	});
}

/** The name of the variable that the function is the value of. */
function declaratorName({ node, parents }: Found): string | null {
	const parent = parents.at(-1);
	return parent?.type === "VariableDeclarator" && parent["init"] === node
		? identifierName(parent["id"])
		: null;
}

function nameOf(found: Found): string | null {
	const key = found.parents.at(-1)?.["key"];
	return identifierName(found.node["id"]) ?? declaratorName(found) ?? identifierName(key);
}

/**
 * Every main-thread function in `root` that isn't in another one, and every element of `bind:this`.
 * `around` has the names declared around `root`.
 */
function foundIn(
	root: Node,
	around: readonly Scope[] = [],
): { readonly functions: readonly Found[]; readonly boundElements: readonly BoundElement[] } {
	const functions: Found[] = [];
	const boundElements: BoundElement[] = [];
	walk(root, [], around, (node, parents, scopes) => {
		if (node.type === "BindDirective" && node["name"] === "this") {
			const name = identifierName(node["expression"]);
			const scope = name === null ? undefined : scopeOf(name, scopes);
			if (name !== null && scope !== undefined) {
				boundElements.push({ name, scope });
			}
		}
		if (!isFunction(node) || !isForMainThread(node)) return true;
		functions.push({ node, parents, scopes });
		return false;
	});
	return { functions, boundElements };
}

/** Whether the function starts with the directive. */
function isForMainThread({ body }: Node): boolean {
	if (!isNode(body)) return false;
	for (const { type, expression } of nodesIn(body["body"])) {
		if (type !== "ExpressionStatement" || !isNode(expression)) return false;
		if (expression.type !== "Literal" || typeof expression["value"] !== "string") return false;
		if (expression["value"] === "main thread") return true;
	}
	return false;
}

/** The edit that takes the mark off a shared import, which the bundler doesn't know. */
function withoutSharedMark(node: Node, text: string): Edit {
	const others = nodesIn(node["attributes"])
		.filter((attribute) => identifierName(attribute["key"]) !== "runtime")
		.map(({ start, end }) => text.slice(start, end));
	const rest = others.length === 0 ? ";" : ` with { ${others.join(", ")} };`;
	// Boundary: every import has a source.
	const { end } = node["source"] as Node;
	return { start: end, end: node.end, text: rest };
}

/** `import … with { runtime: "shared" }`: each thread has its own copy of what it imports. */
function isSharedImport(node: Node): boolean {
	if (node.type !== "ImportDeclaration") return false;
	return nodesIn(node["attributes"]).some(({ key, value }) => {
		return identifierName(key) === "runtime" && isNode(value) && value["value"] === "shared";
	});
}

/** Calls `enter` for each node of code in `node`, which says whether to go on into it. */
function walk(
	node: Node,
	parents: readonly Node[],
	scopes: readonly Scope[],
	enter: (node: Node, parents: readonly Node[], scopes: readonly Scope[]) => boolean,
): void {
	if (!enter(node, parents, scopes)) return;
	const names = namesDeclaredBy(node);
	const inner = names.size === 0 ? scopes : [...scopes, names];
	const around = [...parents, node];
	for (const child of codeIn(node)) {
		walk(child, around, inner, enter);
	}
}

/** The nodes in `node` that are code: no types, and no names that aren't variables. */
function codeIn(node: Node): Node[] {
	if (node.type.startsWith("TS")) return nodesIn(node["expression"]);
	if (/^(?:MetaProperty|ImportDeclaration|ExportSpecifier)$/.test(node.type)) return [];
	return Object.entries(node).flatMap(([key, value]) => {
		if (/^(?:metadata|css|options|label|implements)$|type|Type|omments$/.test(key)) return [];
		if ((key === "property" || key === "key") && node["computed"] === false) return [];
		return nodesIn(value);
	});
}

/** The names `node` declares for what is in it. */
function namesDeclaredBy(node: Node): Scope {
	if (isFunction(node)) {
		return new Set([...namesIn(node["id"]), ...namesIn(node["params"]), ...varsIn(node["body"])]);
	}
	switch (node.type) {
		case "Root":
			return new Set(
				programsIn(node).flatMap((script) => [
					...namesOfStatements(script["body"]),
					...varsIn(script),
				]),
			);
		case "BlockStatement":
		case "StaticBlock":
			return namesOfStatements(node["body"]);
		case "SwitchStatement":
			return namesOfStatements(
				nodesIn(node["cases"]).flatMap((each) => nodesIn(each["consequent"])),
			);
		case "ForStatement":
			return namesOfStatements(node["init"]);
		case "ForInStatement":
		case "ForOfStatement":
			return namesOfStatements(node["left"]);
		case "CatchClause":
			return namesIn(node["param"]);
		case "ClassDeclaration":
		case "ClassExpression":
			return namesIn(node["id"]);
		case "Fragment":
			return namesOfStatements(node["nodes"]);
		case "EachBlock": {
			const { context, index } = node;
			return new Set([...namesIn(context), ...(typeof index === "string" ? [index] : [])]);
		}
		case "AwaitBlock":
			return new Set([...namesIn(node["value"]), ...namesIn(node["error"])]);
		case "SnippetBlock":
			return namesIn(node["parameters"]);
		default:
			return new Set();
	}
}

/** The names that statements or tags declare beside them, but for shared imports. */
function namesOfStatements(statements: unknown): Scope {
	const names = new Set<string>();
	for (const statement of nodesIn(statements)) {
		const { declaration } = statement;
		const declared = isNode(declaration) ? declaration : statement;
		const isVar = declared.type === "VariableDeclaration" && declared["kind"] === "var";
		if (isVar || isSharedImport(declared)) continue;
		for (const name of namesDeclaredAs(declared)) {
			names.add(name);
		}
	}
	return names;
}

function namesDeclaredAs(declaration: Node): Scope {
	switch (declaration.type) {
		case "VariableDeclaration":
			return namesIn(nodesIn(declaration["declarations"]).map(({ id }) => id));
		case "FunctionDeclaration":
		case "ClassDeclaration":
		case "TSEnumDeclaration":
			return namesIn(declaration["id"]);
		case "ImportDeclaration":
			return namesIn(valueSpecifiers(declaration).map(({ local }) => local));
		case "SnippetBlock":
			return namesIn(declaration["expression"]);
		default:
			return new Set();
	}
}

/** What an import gives besides types, and `runOnBackground`, which each thread has its own of. */
function valueSpecifiers(node: Node): Node[] {
	if (node["importKind"] === "type") return [];
	return nodesIn(node["specifiers"]).filter((specifier) => {
		return specifier["importKind"] !== "type" && !isRunOnBackground(specifier);
	});
}

function isRunOnBackground({ imported }: Node): boolean {
	return identifierName(imported) === "runOnBackground";
}

/** What `imports` call the export `name`. */
function localNames(imports: readonly Node[], name: string): Scope {
	const specifiers = imports.flatMap(({ specifiers }) => nodesIn(specifiers));
	const named = specifiers.filter(({ imported }) => identifierName(imported) === name);
	return namesIn(named.map(({ local }) => local));
}

/** The nodes of `type` in the file. */
function nodesOfType(root: Node, type: string): Node[] {
	const found: Node[] = [];
	walk(root, [], [], (node) => {
		if (node.type === type) {
			found.push(node);
		}
		return true;
	});
	return found;
}

/** The components the file imports: from a component's file, or used as one in the markup. */
function componentsImported(root: Node, imports: readonly Node[]): string[] {
	const tags = nodesOfType(root, "Component").map(
		({ name }) => String(name).split(".", 1)[0] ?? "",
	);
	const used = new Set(tags);
	return imports.flatMap((each) => {
		const names = [...namesDeclaredAs(each)];
		const { source } = each;
		const isFile = isNode(source) && String(source["value"]).endsWith(".svelte");
		return isFile ? names : names.filter((name) => used.has(name));
	});
}

/** The names in what the file gives to `runOnMainThread` and `mount` that it imports. */
function importsCalled(root: Node, imports: readonly Node[]): string[] {
	const callers = new Set([
		...localNames(imports, "runOnMainThread"),
		...localNames(imports, "mount"),
	]);
	const imported = new Set(imports.flatMap((each) => [...namesDeclaredAs(each)]));
	const given = nodesOfType(root, "CallExpression")
		.filter(({ callee }) => callers.has(identifierName(callee) ?? ""))
		.flatMap((call) => nodesIn(call["arguments"]));
	const names = given
		.flatMap((each) => nodesOfType(each, "Identifier"))
		.map((node) => identifierName(node) ?? "");
	return [...new Set(names.filter((name) => imported.has(name)))];
}

/** The names `var` declares in a function or script, at any depth outside the functions in it. */
function varsIn(node: unknown): string[] {
	if (!isNode(node) || isFunction(node)) return [];
	const own =
		node.type === "VariableDeclaration" && node["kind"] === "var" ? namesDeclaredAs(node) : [];
	return [...own, ...codeIn(node).flatMap(varsIn)];
}

/** The names a pattern, or a list of them, gives a value. */
function namesIn(pattern: unknown, into = new Set<string>()): Set<string> {
	for (const node of nodesIn(pattern)) {
		switch (node.type) {
			case "Identifier":
				into.add(identifierName(node) ?? "");
				break;
			case "ObjectPattern":
				namesIn(node["properties"], into);
				break;
			case "Property":
				namesIn(node["value"], into);
				break;
			case "ArrayPattern":
				namesIn(node["elements"], into);
				break;
			case "AssignmentPattern":
				namesIn(node["left"], into);
				break;
			case "RestElement":
				namesIn(node["argument"], into);
				break;
		}
	}
	return into;
}

function isDeclared(name: string, scopes: readonly Scope[]): boolean {
	return scopeOf(name, scopes) !== undefined;
}

/** The scope a name is of, when the innermost is the last. */
function scopeOf(name: string, scopes: readonly Scope[]): Scope | undefined {
	return scopes.findLast((names) => names.has(name));
}

function isFunction({ type }: Node): boolean {
	return /^(?:ArrowFunctionExpression|FunctionDeclaration|FunctionExpression)$/.test(type);
}

function identifierName(node: unknown): string | null {
	return isNode(node) && node.type === "Identifier" ? String(node["name"]) : null;
}

/** What is in a component's scripts, the module's first. */
function programsIn(root: Node): Node[] {
	return [programOf(root["module"]), programOf(root["instance"])].filter((each) => each !== null);
}

function programOf(script: unknown): Node | null {
	if (!isNode(script)) return null;
	const { content } = script;
	return isNode(content) ? content : null;
}

/** The nodes in a value of a node: itself, or those of a list. */
function nodesIn(value: unknown): Node[] {
	return Array.isArray(value) ? value.filter(isNode) : [value].filter(isNode);
}

function isNode(value: unknown): value is Node {
	return typeof value === "object" && value !== null && "type" in value;
}
