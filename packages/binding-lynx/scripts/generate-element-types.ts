// Writes src/types/elements.ts, the types of Lynx's elements in markup, from `@lynx-js/types`:
// `pnpm generate`. Apps get a copy because that package declares globals of its own, such as a
// `lynx` that mixes both threads. After moving to a new version of it, generate and read the diff.

import fs from "node:fs";
import path from "node:path";

import { isEnumMember, SyntaxKind } from "typescript/ast";
import type { Declaration, Node } from "typescript/ast";
import { API, SignatureKind, SymbolFlags } from "typescript/sync";
import type { Checker, Symbol as TypeSymbol, Program, Type } from "typescript/sync";

import { ADDED, LEFT_OUT_ATTRIBUTES, LEFT_OUT_ELEMENTS, RETYPED } from "./element-corrections.ts";

const PACKAGE = path.resolve(import.meta.dirname, "..");
const LYNX_TYPES = path.join(PACKAGE, "node_modules/@lynx-js/types");
const OUTPUT = path.join(PACKAGE, "src/types/elements.ts");

/** The platforms an app runs on, in the order the comments name them. */
const PLATFORMS = ["Android", "iOS", "Harmony"];

/** What `LynxEvent` in markup.ts has, and what only the DOM's events do. */
const EVERY_EVENT_HAS: readonly string[] = [
	"currentTarget",
	"detail",
	"preventDefault",
	"stopPropagation",
	"target",
	"timestamp",
	"type",
];

/** A type that the package declares. */
type NamedType = Declaration & { readonly name: Node };

/** What an element has of its own, or every element has. */
interface Members {
	readonly attributes: TypeSymbol[];
	/** By the event's name in lowercase, as markup has it. */
	readonly events: Map<string, TypeSymbol>;
}

/** What the types of one tag say in place of the comments of an attribute it shares with another. */
type Overrides = ReadonlyMap<string, ReadonlyMap<string, string>>;

/** A UI method: the forms its params and results have, each by its text without comments. */
interface Method {
	readonly comment: string;
	/** The elements that have it; none when all do. */
	readonly tags: Set<string>;
	readonly params: Map<string, string>;
	readonly results: Map<string, string>;
}

/** Marks params with a member that isn't optional. */
const REQUIRED = "!";

const NONE: Overrides = new Map();

class ElementTypes {
	private readonly checker: Checker;
	private readonly declared: ReadonlyMap<string, NamedType>;
	/** The text of each type that an attribute or an event names, by the name it gets here. */
	private readonly named = new Map<string, string>();
	/** Lynx's comments on the events every element has, which it writes on another interface. */
	private readonly eventComments = new Map<string, string>();
	private readonly corrected = new Set<string>();

	constructor(checker: Checker, program: Program) {
		this.checker = checker;
		this.declared = namedTypes(program);
		for (const name of ["LynxEvent", "LynxBindCatchEvent"]) {
			for (const symbol of this.propertiesOf(name)) {
				this.eventComments.set(symbol.name.toLowerCase(), symbol.getDocumentationComment(checker));
			}
		}
	}

	text(version: string): string {
		const shared = this.propertiesOf("StandardProps");
		const elements = this.propertiesOf("IntrinsicElements")
			.filter(({ name }) => !LEFT_OUT_ELEMENTS.includes(name))
			.map((element) => {
				const all = this.checker.getPropertiesOfType(this.checker.getTypeOfSymbol(element));
				const own = all.filter((member) => !shared.some((other) => isSame(member, other)));
				return { element, own: membersOf(own), takesCommon: own.length < all.length };
			});
		// An interface can't give an event of the one it extends another type, so those are apart.
		const common = membersOf(shared);
		const replaceable: Members = { attributes: [], events: new Map() };
		for (const [name, symbol] of common.events) {
			if (elements.some(({ own }) => own.events.has(name))) {
				common.events.delete(name);
				replaceable.events.set(name, symbol);
			}
		}
		const parts = [
			this.element("Common", "What every element has.", ["BindingAttributes"], common),
			this.element("Replaceable", "Events that some elements type themselves.", [], replaceable),
			...elements.map(({ element, own, takesCommon }) => {
				const replaces = [...replaceable.events.keys()].some((name) => own.events.has(name));
				const bases = takesCommon
					? ["LynxCommonAttributes", ...(replaces ? [] : ["LynxReplaceableAttributes"])]
					: ["BindingAttributes"];
				const overrides = overridesOf(element, this.checker);
				const comment = `The attributes of \`<${element.name}>\`.`;
				return this.element(pascal(element.name), comment, bases, own, element.name, overrides);
			}),
			[
				"/**",
				" * Lynx's elements, by tag. Declare one of your own app's in this interface, in the module",
				" * `@sohedra/svelte-lynx`.",
				" */",
				"export interface LynxElements {",
				...elements.map(
					({ element: { name } }) => `\t${key(name)}: Lynx${pascal(name)}Attributes;`,
				),
				"}",
			].join("\n"),
			this.methods(),
		];
		this.checkCorrections();
		const named = [...this.named].sort(([one], [other]) => (one < other ? -1 : 1));
		const body = [...named.map(([, text]) => text), ...parts].join("\n\n");
		return `// Generated by scripts/generate-element-types.ts from @lynx-js/types ${version}, Copyright The Lynx
// Authors, Apache License 2.0, and changed: names as Svelte's markup has them. Don't edit it.
/* oxlint-disable */

import type { AccessibilityTraits, BindingAttributes, EventHandler, LynxEvent, LynxEventTarget, OtherEventAttributes } from "./markup.ts";

${body}
`;
	}

	/** The interface of an element's attributes, and one of its events. */
	private element(
		name: string,
		comment: string,
		bases: readonly string[],
		{ attributes, events }: Members,
		tag = "",
		overrides: Overrides = NONE,
	): string {
		const lines = attributes
			.filter((symbol) => runsSomewhere(symbol.name, overrides))
			.map((symbol) => this.property(symbol, { orNull: true, overrides }));
		for (const { elements, name: added, type, doc } of ADDED) {
			if (!elements.includes(tag)) continue;
			if (attributes.some((symbol) => symbol.name === added)) {
				throw new Error(`Lynx's types have ${added} on <${tag}> now: take it out of ADDED.`);
			}
			lines.push(`\t/** ${doc} */\n\t${key(added)}?: ${type} | null;\n`);
		}
		const ofEvents: string[] = [];
		for (const [event, symbol] of events) {
			const type = this.eventType(symbol);
			ofEvents.push(`\t${event}: ${type};\n`);
			const comment = this.comment(symbol, overrides.get(event), this.eventComments.get(event));
			lines.push(`${comment}\ton${event}?: EventHandler<${type}>;\n`);
		}
		const all = [...bases];
		let text = "";
		if (ofEvents.length > 0) {
			all.push(`OtherEventAttributes<Lynx${name}Events>`);
			text = `export interface Lynx${name}Events {\n${ofEvents.join("")}}\n\n`;
		}
		return `${text}/** ${comment} */\nexport interface Lynx${name}Attributes extends ${all.join(", ")} {\n${lines.join("")}}`;
	}

	/**
	 * The UI methods of all elements in one interface, since an element's own type doesn't say its tag.
	 * One that elements take differently has each form.
	 */
	private methods(): string {
		const methods = new Map<string, Method>();
		const add = (type: Type, tag?: string): void => {
			const members = this.checker.getPropertiesOfType(type);
			const member = (name: string): TypeSymbol | undefined => {
				return members.find((each) => each.name === name);
			};
			const name = this.print(this.typeOfMember(member("method"))).slice(1, -1);
			const symbol = type.getSymbol();
			const method = methods.get(name) ?? {
				comment: symbol === undefined ? "" : this.comment(symbol),
				tags: new Set(),
				params: new Map(),
				results: new Map(),
			};
			methods.set(name, method);
			if (tag !== undefined) {
				method.tags.add(`\`<${tag}>\``);
			}
			const { params, result } = this.methodForm(member("params"), member("success"));
			for (const [forms, form] of [
				[method.params, params],
				[method.results, result],
			] as const) {
				if (!forms.has(withoutComments(form))) {
					forms.set(withoutComments(form), form);
				}
			}
		};
		for (const element of this.propertiesOf("UIMethods")) {
			for (const type of membersOfUnion(this.checker.getTypeOfSymbol(element))) {
				add(type, element.name);
			}
		}
		const known = new Set(methods.keys());
		for (const type of membersOfUnion(this.typeNamed("InvokeParams"))) {
			const [method] = this.checker
				.getPropertiesOfType(type)
				.filter(({ name }) => name === "method");
			if (!known.has(this.print(this.typeOfMember(method)).slice(1, -1))) {
				add(type);
			}
		}
		return [
			"/**",
			" * Lynx's UI methods, for `invoke`: what each takes and gives. Declare one of your own app's in",
			" * this interface, as in `LynxElements`.",
			" */",
			"export interface LynxMethods {",
			...[...methods]
				.sort(([one], [other]) => (one < other ? -1 : 1))
				.map(([name, method]) => methodText(name, method)),
			"}",
		].join("\n");
	}

	/** What a method takes and gives, as text; the params start with `REQUIRED` when it needs them. */
	private methodForm(
		params: TypeSymbol | undefined,
		success: TypeSymbol | undefined,
	): { readonly params: string; readonly result: string } {
		const taken = params === undefined ? undefined : this.typeOfMember(params);
		const needs = this.membersOf(taken).some(({ flags }) => (flags & SymbolFlags.Optional) === 0);
		const callback = this.checker.getNonNullableType(this.typeOfMember(success));
		const [signature] = this.checker.getSignaturesOfType(callback, SignatureKind.Call);
		const given = signature?.getParameters()[0];
		const result = given === undefined ? undefined : this.typeOfMember(given);
		return {
			params: (needs ? REQUIRED : "") + (this.membersText(taken) ?? "Record<string, never>"),
			result: this.membersText(result) ?? "unknown",
		};
	}

	/** The type written out, or `undefined` for one without members. */
	private membersText(type: Type | undefined): string | undefined {
		const members = this.membersOf(type);
		if (type === undefined || members.length === 0) return undefined;
		// A text or a list has methods.
		const isObject = members.every(({ flags }) => (flags & SymbolFlags.Method) === 0);
		if (!isObject) return this.withNames(this.print(type));
		return `{\n${members.map((member) => this.property(member)).join("")}}`;
	}

	private membersOf(type: Type | undefined): readonly TypeSymbol[] {
		return type === undefined ? [] : this.checker.getPropertiesOfType(type);
	}

	private typeOfMember(symbol: TypeSymbol | undefined): Type {
		if (symbol === undefined) throw new Error("A UI method of Lynx's types has another form now.");
		return this.checker.getTypeOfSymbol(symbol);
	}

	private typeNamed(name: string): Type {
		const node = this.declared.get(name);
		if (node === undefined) throw new Error(`Lynx's types have no ${name} now.`);
		return this.checker.getDeclaredTypeOfSymbol(this.symbolOf(node));
	}

	private property(
		symbol: TypeSymbol,
		{ orNull = false, overrides = NONE }: { orNull?: boolean; overrides?: Overrides } = {},
	): string {
		const optional = (symbol.flags & SymbolFlags.Optional) !== 0;
		const comment = this.comment(symbol, overrides.get(symbol.name));
		if ((symbol.flags & SymbolFlags.Method) !== 0) {
			throw new Error(`${symbol.name} is a method, which no attribute or event had before.`);
		}
		const type = this.typeOf(symbol) + (optional && orNull ? " | null" : "");
		return `${comment}\t${key(symbol.name)}${optional ? "?" : ""}: ${type};\n`;
	}

	/** The type as Lynx wrote it, or as the checker has it where Lynx wrote a type parameter. */
	private typeOf(symbol: TypeSymbol): string {
		// Boundary: a property's declaration has its type, which the API has no name for.
		const declaration = symbol.declarations[0]?.resolve() as { type?: Node } | undefined;
		const written = declaration?.type?.getText();
		const type =
			written === undefined || /\b[TD]\b/.test(written)
				? this.print(this.checker.getTypeOfSymbol(symbol)).replace(/ \| undefined$/, "")
				: written;
		const retyped = RETYPED.find(({ name, from }) => name === symbol.name && from === type);
		if (retyped === undefined) return this.withNames(type);
		this.corrected.add(retyped.name);
		return retyped.to;
	}

	private print(type: Type): string {
		const NO_TRUNCATION = 1;
		return this.checker.typeToString(type, undefined, NO_TRUNCATION);
	}

	/** `type` with the names that Lynx's own types get here, each of which is written out too. */
	private withNames(type: string): string {
		// A comment or a quoted text in the type stays as it is.
		const text = type.replace(/^\s*\/\/ eslint-disable.*\n/gm, "");
		return text.replace(/\/\*[^]*?\*\/|"[^"]*"|'[^']*'|\b[A-Za-z]\w*\b(?!\??:)/g, (word) => {
			if (word === "any") return "unknown";
			if (word === "Target") return "LynxEventTarget";
			const node = this.declared.get(word);
			if (node === undefined) return word;
			// Lynx types some details as a whole event, which has the event's name.
			const isEvent = /extends Base\w*Event</.test(node.getText());
			const name = isEvent ? lynxName(word).replace(/Event$/, "Detail") : lynxName(word);
			if (!this.named.has(name)) {
				// Before its text is made, as a type may name itself.
				this.named.set(name, "");
				this.named.set(name, this.declaration(node, name));
			}
			return name;
		});
	}

	private declaration(node: NamedType, name: string): string {
		const symbol = this.symbolOf(node);
		const comment = this.comment(symbol, undefined, undefined, "");
		if (node.kind === SyntaxKind.EnumDeclaration) {
			const members = [...symbol.getExports().values()].map((member, index) => ({
				member: member.name,
				value: this.enumValue(member) ?? index,
			}));
			const names = members.map(({ member, value }) => `${value}: ${member}`).join(", ");
			return `/** ${names}. */\nexport type ${name} = ${members.map(({ value }) => value).join(" | ")};`;
		}
		if (node.kind === SyntaxKind.TypeAliasDeclaration) {
			// Boundary: an alias has the type it stands for.
			const { type } = node as unknown as { readonly type: Node };
			return `${comment}export type ${name} = ${this.withNames(type.getText())};`;
		}
		const type = this.checker.getDeclaredTypeOfSymbol(symbol);
		const members = this.checker.getPropertiesOfType(type);
		const isEvent = members.some((member) => member.name === "currentTarget");
		const lines = members
			.filter((member) => !isEvent || !EVERY_EVENT_HAS.includes(member.name))
			.map((member) => this.property(member));
		for (const { keyType, valueType } of this.checker.getIndexInfosOfType(type)) {
			const value = this.withNames(this.print(valueType));
			lines.push(`\t[name: ${this.print(keyType)}]: ${value};\n`);
		}
		return `${comment}export interface ${name} {\n${lines.join("")}}`;
	}

	/** `undefined` for a member without a value, which a declaration file only counts. */
	private enumValue(member: TypeSymbol): number | string | undefined {
		const node = member.declarations[0]?.resolve();
		if (node === undefined || !isEnumMember(node)) return undefined;
		return this.checker.getConstantValue(node);
	}

	/** `LynxEvent` with its detail, or an interface of its own for an event with more fields. */
	private eventType(listener: TypeSymbol): string {
		const { checker } = this;
		const type = checker.getNonNullableType(checker.getTypeOfSymbol(listener));
		const [signature] = checker.getSignaturesOfType(type, SignatureKind.Call);
		const parameter = signature?.getParameters()[0];
		if (parameter === undefined) throw new Error(`${listener.name} takes no event.`);
		const event = checker.getTypeOfSymbol(parameter);
		const members = checker.getPropertiesOfType(event);
		const detail = members.find((member) => member.name === "detail");
		const printed = detail === undefined ? "any" : this.print(checker.getTypeOfSymbol(detail));
		const isUnknown = printed === "any" || printed === "{}";
		const base = isUnknown ? "LynxEvent" : `LynxEvent<${this.withNames(printed)}>`;
		const more = members.filter((member) => !EVERY_EVENT_HAS.includes(member.name));
		if (more.length === 0) return base;
		const name = lynxName(event.getSymbol()?.name ?? "");
		if (!this.named.has(name)) {
			const lines = more.map((member) => this.property(member)).join("");
			this.named.set(name, `export interface ${name} extends ${base} {\n${lines}}`);
		}
		return name;
	}

	/** Lynx's comment, with the versions of the platforms on one line. */
	private comment(
		symbol: TypeSymbol,
		overrides: ReadonlyMap<string, string> = new Map(),
		instead = "",
		indent = "\t",
	): string {
		const own = symbol.getDocumentationComment(this.checker).trim();
		const lines = (own === "" ? instead.trim() : own).split("\n").map((line) => line.trim());
		const versions = new Map<string, string>();
		for (const { name, text = "" } of symbol.getJsDocTags(this.checker)) {
			if (PLATFORMS.includes(name)) {
				versions.set(name, text.trim());
			}
			if (["defaultValue", "deprecated", "experimental"].includes(name)) {
				lines.push(`@${name} ${text.trim()}`.trim());
			}
		}
		for (const [platform, version] of overrides) {
			versions.set(platform, version);
		}
		const since = PLATFORMS.filter((name) => (versions.get(name) ?? "false") !== "false").map(
			(name) => `${name} ${versions.get(name)}`.trim(),
		);
		if (since.length > 0) {
			lines.push(`@since ${since.join(", ")}`);
		}
		const kept = lines.filter(
			(line, index) => line !== "" || (index > 0 && lines[index - 1] !== ""),
		);
		if (kept.length === 0) return "";
		if (kept.length === 1) return `${indent}/** ${kept[0]} */\n`;
		const body = kept.map((line) => `${indent} * ${line}`.trimEnd()).join("\n");
		return `${indent}/**\n${body}\n${indent} */\n`;
	}

	private propertiesOf(name: string): readonly TypeSymbol[] {
		const node = this.declared.get(name);
		if (node === undefined) throw new Error(`Lynx's types have no ${name} now.`);
		const type = this.checker.getDeclaredTypeOfSymbol(this.symbolOf(node));
		return this.checker.getPropertiesOfType(type);
	}

	private symbolOf(node: NamedType): TypeSymbol {
		const symbol = this.checker.getSymbolAtLocation(node.name);
		if (symbol === undefined) throw new Error(`${node.name.getText()} has no symbol.`);
		return symbol;
	}

	private checkCorrections(): void {
		for (const { name } of RETYPED) {
			if (!this.corrected.has(name)) {
				throw new Error(`Lynx's types have another type for ${name} now: look at RETYPED.`);
			}
		}
	}
}

function namedTypes(program: Program): ReadonlyMap<string, NamedType> {
	const found = new Map<string, NamedType>();
	const kinds: readonly SyntaxKind[] = [
		SyntaxKind.EnumDeclaration,
		SyntaxKind.InterfaceDeclaration,
		SyntaxKind.TypeAliasDeclaration,
	];
	for (const file of program.getSourceFileNames()) {
		if (!file.includes("/types/types/")) continue;
		for (const node of program.getSourceFile(file)?.statements ?? []) {
			if (!kinds.includes(node.kind)) continue;
			// Boundary: each of these kinds has a name.
			const named = node as unknown as NamedType;
			const name = named.name.getText();
			if (!found.has(name) || file.includes("/common/")) {
				found.set(name, named);
			}
		}
	}
	return found;
}

/** Sorts what Lynx's types list for an element; an event has one name of ten here, `bind…`. */
function membersOf(symbols: readonly TypeSymbol[]): Members {
	const members: Members = { attributes: [], events: new Map() };
	for (const symbol of symbols) {
		const event = /^bind(.+)$/.exec(symbol.name)?.[1];
		if (event !== undefined) {
			members.events.set(event.toLowerCase(), symbol);
		} else if (
			!/^(?:catch|capture-|global-bind|main-thread:)/.test(symbol.name) &&
			!LEFT_OUT_ATTRIBUTES.includes(symbol.name)
		) {
			members.attributes.push(symbol);
		}
	}
	return members;
}

function membersOfUnion(type: Type | undefined): readonly Type[] {
	if (type === undefined) return [];
	return type.isUnionType() ? type.getTypes() : [type];
}

function methodText(name: string, { comment, tags, params, results }: Method): string {
	const forms = [...params.values()];
	const isOptional = !forms.some((form) => form.startsWith(REQUIRED));
	const takes = forms.map((form) => form.replace(REQUIRED, "")).join(" | ");
	const isAlone = results.size === 1;
	// Beside another form, `unknown` would hide it.
	const given = [...results.values()].map((form) => {
		return form === "unknown" && !isAlone ? "undefined" : form;
	});
	const gives = given.join(" | ");
	const on = `On ${tags.size === 0 ? "every element" : [...tags].join(", ")}.`;
	const lines = [`params${isOptional ? "?" : ""}: ${takes};`, `result: ${gives};`];
	const body = lines.map((line) => `\t\t${line.replaceAll("\n", "\n\t\t")}\n`).join("");
	return `${withLine(comment, on)}\t${key(name)}: {\n${body}\t};`;
}

/** The comment, as `comment` makes one, with one more line above its tags. */
function withLine(comment: string, line: string): string {
	const text = comment.replace(/^\s*\/\*\*\s*|\s*\*\/\s*$/g, "").replace(/^\s*\* ?/gm, "");
	const lines = text.split("\n").filter((each) => each !== "");
	const tag = lines.findIndex((each) => each.startsWith("@"));
	lines.splice(tag === -1 ? lines.length : tag, 0, line);
	return `\t/**\n${lines.map((each) => `\t * ${each}\n`).join("")}\t */\n`;
}

function withoutComments(text: string): string {
	return text.replace(/\/\*[^]*?\*\//g, "").replace(/\s+/g, " ");
}

function isSame(one: TypeSymbol, other: TypeSymbol): boolean {
	const [mine] = one.declarations;
	const [its] = other.declarations;
	return one.name === other.name && mine?.index === its?.index && mine?.path === its?.path;
}

/** `@compatOverride attribute src Android=false iOS=2.0` of an element, by the name it is about. */
function overridesOf(element: TypeSymbol, checker: Checker): Overrides {
	const overrides = new Map<string, ReadonlyMap<string, string>>();
	for (const { name, text = "" } of element.getJsDocTags(checker)) {
		if (name !== "compatOverride") continue;
		const [kind, about = "", ...platforms] = text.trim().split(/\s+/);
		if (kind === "method") continue;
		const versions = platforms.map((platform) => platform.split("="));
		overrides.set(
			about,
			new Map(
				versions
					.filter(([platform = ""]) => PLATFORMS.includes(platform))
					.map(([platform = "", version = ""]) => [platform, version]),
			),
		);
	}
	return overrides;
}

/** Whether a platform has the attribute, when Lynx's types say so of each. */
function runsSomewhere(name: string, overrides: Overrides): boolean {
	const versions = overrides.get(name);
	return PLATFORMS.some((platform) => versions?.get(platform) !== "false");
}

function key(name: string): string {
	return /^\w+$/.test(name) ? name : JSON.stringify(name);
}

function pascal(tag: string): string {
	return tag.replace(/(?:^|-)(\w)/g, (_, letter: string) => letter.toUpperCase());
}

function lynxName(name: string): string {
	return `Lynx${name.replace(/^(?:Base|Lynx)/, "").replace(/DetailEvent$/, "Event")}`;
}

/** The text of src/types/elements.ts. */
export function elementTypes(): string {
	const api = new API({ cwd: LYNX_TYPES });
	try {
		const rootFiles = [path.join(LYNX_TYPES, "types/common/index.d.ts")];
		const compilerOptions = { strict: true, types: [] };
		const snapshot = api.createSnapshot({ createPrograms: [{ rootFiles, compilerOptions }] });
		const [project] = snapshot.getProjects();
		if (project === undefined) throw new Error("TypeScript made no program of Lynx's types.");
		// Boundary: the package's own file.
		const { version } = JSON.parse(
			fs.readFileSync(path.join(LYNX_TYPES, "package.json"), "utf8"),
		) as { version: string };
		return new ElementTypes(project.checker, project.program).text(version);
	} finally {
		api.close();
	}
}

if (import.meta.main) {
	fs.writeFileSync(OUTPUT, elementTypes());
}
