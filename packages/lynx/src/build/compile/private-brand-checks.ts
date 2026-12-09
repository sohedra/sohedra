// `#x in` in a module Svelte compiles: the build lowers its private fields to properties
// (plugin/rules-script.ts), and SWC lowers `#x in` wrong for them, so it would throw where it runs.

import { field, nodes } from "../../svelte/build/index.ts";
import { buildErrors, placeAt } from "../diagnostics/messages.ts";
import type { Report, SourceText } from "../diagnostics/messages.ts";
import type { Pass } from "./pass.ts";

/**
 * Throws the build's error at each `#x in` of `tree`, a syntax tree of `source`.
 *
 * @workaround private-brand-check-refused kind=tooling delete-when="private-fields-as-properties goes, or SWC lowers #x in right with privateFieldsAsProperties"
 */
export function refusePrivateBrandChecks(source: SourceText, tree: readonly unknown[]): void {
	const reports = [...nodes(tree)].flatMap((node): Report<"private_brand_check">[] => {
		const left = node.type === "BinaryExpression" && node.operator === "in" && field(node, "left");
		if (!left || left.type !== "PrivateIdentifier") return [];
		return [
			{
				code: "private_brand_check",
				details: { name: `#${String(left.name)}` },
				place: placeAt(source, left.start!),
			},
		];
	});
	const [first, ...rest] = reports;
	if (first !== undefined) throw buildErrors([first, ...rest]);
}

/** Refuses a component's `#x in`, in the background's copy, so each place is reported once. */
export const privateBrandChecks: Pass = ({ ast, source, filename, thread }) => {
	if (thread === "background")
		refusePrivateBrandChecks({ file: filename, text: source }, [
			ast.instance,
			ast.module,
			ast.fragment,
		]);
	return [];
};
