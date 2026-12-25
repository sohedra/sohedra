import type { Rspack } from "@rsbuild/core";
import { parseCss } from "svelte/compiler";
import type { AST } from "svelte/compiler";

type Nodes = AST.CSS.StyleSheetFile["children"] | AST.CSS.Block["children"];

/** Svelte's scoping of every part of a selector but the first. */
const WHERE_SCOPE = /:where\((\.svelte-[\w-]+)\)/g;
const SCOPE = /\.svelte-[\w-]+/g;

/** What Lynx matches of these (`selector_matcher.cc`), and what only CSS modules have. */
const PSEUDO_CLASSES = /^(?:active|focus|hover|not|root|export|global|import|local)$/;
const PSEUDO_ELEMENTS = /^(?:placeholder|selection)$/;

/** CSS for Lynx, and what Lynx ignores in it. */
export interface LynxCss {
	readonly code: string;
	readonly warnings: readonly string[];
}

/** Gives every CSS file, and the CSS of components, to `lynxCss`. */
export default function lynxCssLoader(this: Rspack.LoaderContext, source: string): void {
	const { code, warnings } = lynxCss(source);
	if (warnings.length > 0) {
		this.emitWarning(new Error(warnings.join("\n")));
	}
	this.callback(null, code);
}

/**
 * Writes CSS so that Lynx applies it: a nested rule becomes one of its own, and Svelte's
 * `:where(.svelte-x)` becomes the class. A class adds to a selector's weight and `:where()` doesn't,
 * so each scoped selector gets as many as the one with the most.
 *
 * @workaround css-nesting-and-where kind=lynx-gap delete-when="Lynx's CSS applies nested rules and `:where()`"
 */
export function lynxCss(css: string): LynxCss {
	const { children } = parseCss(css);
	const selectors: string[] = [];
	writeNodes(css, children, [], (selector) => {
		selectors.push(selector);
		return selector;
	});

	const most = Math.max(0, ...selectors.map(scopeCount));
	const code = writeNodes(css, children, [], (selector) => {
		const [scope] = selector.match(SCOPE) ?? [];
		if (scope === undefined) return selector;
		return selector.replace(scope, scope.repeat(1 + most - scopeCount(selector)));
	});
	return { code, warnings: [...new Set(selectors.flatMap(unmatched))] };
}

/** Writes `nodes`, found in the rule of `parents`, each rule with its full selectors. */
function writeNodes(
	css: string,
	nodes: Nodes,
	parents: readonly string[],
	write: (selector: string) => string,
): string {
	let code = "";
	let declarations = "";
	const endRule = (): void => {
		if (declarations !== "") {
			code += `${parents.map(write).join(", ")} { ${declarations}}\n`;
		}
		declarations = "";
	};

	for (const node of nodes) {
		if (node.type === "Declaration") {
			declarations += `${css.slice(node.start, node.end).trimEnd()}; `;
			continue;
		}
		endRule();
		if (node.type === "Rule") {
			const own = node.prelude.children.map(({ start, end }) => {
				return css.slice(start, end).replaceAll(WHERE_SCOPE, "$1");
			});
			code += writeNodes(css, node.block.children, nested(own, parents), write);
		} else if (node.block !== null && holdsRules(node, parents)) {
			const inner = writeNodes(css, node.block.children, parents, write);
			code += `@${node.name} ${node.prelude} {\n${inner}}\n`;
		} else {
			code += `${css.slice(node.start, node.end)}\n`;
		}
	}
	endRule();
	return code;
}

/** The full selectors of a rule that writes `own` inside the rule of `parents`. */
function nested(own: readonly string[], parents: readonly string[]): readonly string[] {
	if (parents.length === 0) return own;
	return parents.flatMap((parent) => {
		return own.map((selector) => {
			return selector.includes("&") ? selector.replaceAll("&", parent) : `${parent} ${selector}`;
		});
	});
}

/** Whether an at-rule's block has rules of elements, as `@media`'s has and `@keyframes`' hasn't. */
function holdsRules({ name, block }: AST.CSS.Atrule, parents: readonly string[]): boolean {
	if (name.endsWith("keyframes")) return false;
	return parents.length > 0 || block?.children.some(({ type }) => type !== "Declaration") === true;
}

function scopeCount(selector: string): number {
	return selector.match(SCOPE)?.length ?? 0;
}

/** What to tell about the parts of `selector` Lynx never matches. */
function unmatched(selector: string): string[] {
	const written = selector.replaceAll(SCOPE, "");
	return [...written.matchAll(/(?<!\\)(?:(::?)([\w-]+)|\[)/g)].flatMap(
		([part, colons, name = ""]) => {
			const matched = colons === "::" ? PSEUDO_ELEMENTS : PSEUDO_CLASSES;
			if (matched.test(name)) return [];
			return `Lynx never applies \`${written}\`: it doesn't match ${part === "[" ? "attributes" : part}.`;
		},
	);
}
