// The word list of packages/primitives-core/GLOSSARY.md, on the type, interface and class names
// the primitives declare: `…State` names only a part's public state; a `…Store` is built by a part;
// no name ends in a word the list leaves out (`…Intent`, `…ContextValue`, `…Config`, `…Manager`
// and the rest).
//
//   node scripts/primitives-names.ts

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { codeText } from "./code-text.ts";
import { type Finding, unexempted } from "./exemptions.ts";
import { PRIMITIVES } from "./primitives-layout.ts";
import { sourceFiles } from "./source-files.ts";

/** Endings the word list leaves out, each with what to use instead. */
export const BANNED_ENDINGS: Record<string, string> = {
	Intent: "a `…Store` for state, an intent for a change",
	ContextValue: "a context holds a view",
	Config: "`…Props` and `…Deps` for a store or building block, `…Options` for a call",
	Manager: "name what it holds or decides",
	Keys: "a platform's input table is a key map: `…KeyMap`",
	Host: "`Platform` is what core gets from where it runs",
	Scope: "`focus-scope` is a unit's folder name; no class in it ends in `…Scope`",
	Helper: "name the idea",
	Util: "name the idea",
	Utils: "name the idea",
	Port: 'what one block reads of another is a `…View`; "port" names the `Platform` contract',
	Interaction:
		"a block that turns a host's facts into intents is a plain noun for its behavior (`Dismissal`)",
	Source: "what a host reports to core is `…Facts`",
	Info: "what a host reports to core is `…Facts`",
};

const DECLARATION =
	/^\s*(?:export\s+)?(?:declare\s+)?(?:abstract\s+)?(?:(?:interface|class|enum)\s+([A-Z]\w*)|type\s+([A-Z]\w*)\s*(?:<[^=]*>)?\s*=)/gm;

/**
 * Names the word list allows by reason, keyed `<file>#<name>`: the state of a shared part, which no
 * component's parts list holds. "todo:" marks a name to change.
 */
const EXEMPTIONS: Record<string, string> = {
	"packages/primitives-core/src/foundation/popup/popup-store.svelte.ts#PopupStore":
		"todo: each popup kind's store owns it; it is named for what it keeps when the popup splits into units.",
	"packages/primitives-core/src/foundation/form/form-types.ts#ValiditySource":
		"todo: the field reads its controls' validity from `Platform`, an environment fact.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteArrowState":
		"The public state of Autocomplete.Arrow, which renders Combobox.Arrow under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteBackdropState":
		"The public state of Autocomplete.Backdrop, which renders Combobox.Backdrop under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteClearState":
		"The public state of Autocomplete.Clear, which renders Combobox.Clear under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteCollectionState":
		"The public state of Autocomplete.Collection, which renders Combobox.Collection under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteEmptyState":
		"The public state of Autocomplete.Empty, which renders Combobox.Empty under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteGroupLabelState":
		"The public state of Autocomplete.GroupLabel, which renders Combobox.GroupLabel under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteGroupState":
		"The public state of Autocomplete.Group, which renders Combobox.Group under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteIconState":
		"The public state of Autocomplete.Icon, which renders Combobox.Icon under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteInputGroupState":
		"The public state of Autocomplete.InputGroup, which renders Combobox.InputGroup under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteInputState":
		"The public state of Autocomplete.Input, which renders Combobox.Input under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteItemState":
		"The public state of Autocomplete.Item, which renders Combobox.Item under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteListState":
		"The public state of Autocomplete.List, which renders Combobox.List under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompletePopupState":
		"The public state of Autocomplete.Popup, which renders Combobox.Popup under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompletePortalState":
		"The public state of Autocomplete.Portal, which renders Combobox.Portal under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompletePositionerState":
		"The public state of Autocomplete.Positioner, which renders Combobox.Positioner under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteRowState":
		"The public state of Autocomplete.Row, which renders Combobox.Row under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteSeparatorState":
		"The public state of Autocomplete.Separator, which renders Combobox.Separator under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteStatusState":
		"The public state of Autocomplete.Status, which renders Combobox.Status under Autocomplete's name.",
	"packages/primitives-web/src/components/autocomplete/autocomplete-types.ts#AutocompleteTriggerState":
		"The public state of Autocomplete.Trigger, which renders Combobox.Trigger under Autocomplete's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuArrowState":
		"The public state of ContextMenu.Arrow, which renders Menu.Arrow under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuBackdropState":
		"The public state of ContextMenu.Backdrop, which renders Menu.Backdrop under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuCheckboxItemIndicatorState":
		"The public state of ContextMenu.CheckboxItemIndicator, which renders Menu.CheckboxItemIndicator under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuCheckboxItemState":
		"The public state of ContextMenu.CheckboxItem, which renders Menu.CheckboxItem under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuGroupLabelState":
		"The public state of ContextMenu.GroupLabel, which renders Menu.GroupLabel under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuGroupState":
		"The public state of ContextMenu.Group, which renders Menu.Group under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuItemState":
		"The public state of ContextMenu.Item, which renders Menu.Item under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuLinkItemState":
		"The public state of ContextMenu.LinkItem, which renders Menu.LinkItem under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuPopupState":
		"The public state of ContextMenu.Popup, which renders Menu.Popup under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuPortalState":
		"The public state of ContextMenu.Portal, which renders Menu.Portal under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuPositionerState":
		"The public state of ContextMenu.Positioner, which renders Menu.Positioner under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuRadioGroupState":
		"The public state of ContextMenu.RadioGroup, which renders Menu.RadioGroup under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuRadioItemIndicatorState":
		"The public state of ContextMenu.RadioItemIndicator, which renders Menu.RadioItemIndicator under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuRadioItemState":
		"The public state of ContextMenu.RadioItem, which renders Menu.RadioItem under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuSubmenuRootState":
		"The public state of ContextMenu.SubmenuRoot, which renders Menu.SubmenuRoot under ContextMenu's name.",
	"packages/primitives-web/src/components/context-menu/context-menu-types.ts#ContextMenuSubmenuTriggerState":
		"The public state of ContextMenu.SubmenuTrigger, which renders Menu.SubmenuTrigger under ContextMenu's name.",
	"packages/primitives-core/src/foundation/position/position-types.ts#AnchoredPositionerState":
		"The public state of the shared part AnchoredPositioner, which each popup's Positioner renders.",
	"packages/primitives-core/src/foundation/position/position-types.ts#AnchoredPopupState":
		"The public state of a popup element placed by AnchoredPositioner, shared by every popup's Popup.",
	"packages/primitives-core/src/foundation/position/position-types.ts#AnchoredArrowState":
		"The public state of the shared part AnchoredArrow.",
	"packages/primitives-core/src/foundation/position/position-types.ts#AnchoredViewportState":
		"The public state of the shared part AnchoredViewport.",
	"packages/primitives-core/src/foundation/popup/popup-types.ts#PopupPortalState":
		"The public state of the shared part PopupPortal.",
	"packages/primitives-core/src/foundation/popup/popup-types.ts#PopupTriggerState":
		"The public state every popup's Trigger renders, built by PopupTriggerStore.",
};

/** Where a declared name in the primitives packages of `root` breaks the word list. */
export function checkPrimitivesNames(root: string): string[] {
	const findings: Finding[] = [];
	const stores = new Map<string, string>();
	const builtByParts = new Set<string>();
	for (const pkg of PRIMITIVES) {
		const src = join(root, "packages", pkg, "src");
		if (!existsSync(src)) continue;
		const parts = partNames(root);
		for (const { file, path } of sourceFiles(root, { under: src, names: /\.(?:ts|svelte)$/ })) {
			const { code } = codeText(readFileSync(path, "utf8"), file, { strings: true });
			if (file.endsWith(".svelte")) {
				for (const built of code.matchAll(/\bnew\s+([A-Z]\w*Store)\b/g))
					builtByParts.add(built[1]!);
			}
			for (const match of code.matchAll(DECLARATION)) {
				const name = match[1] ?? match[2]!;
				if (match[0].includes("class") && name.endsWith("Store")) stores.set(name, file);
				const key = `${file}#${name}`;
				const ending = Object.keys(BANNED_ENDINGS).find((word) => name.endsWith(word));
				if (ending !== undefined) {
					findings.push({
						key,
						message: `${file}: ${name} ends in "${ending}", which the word list leaves out: ${BANNED_ENDINGS[ending]}.`,
					});
				}
				if (
					name.endsWith("State") &&
					name !== "State" &&
					!parts.has(name.slice(0, -5).toLowerCase())
				) {
					findings.push({
						key,
						message: `${file}: ${name} isn't a part's public state (<Component><Part>State). Name what a needer reads \`…View\`, constructor inputs \`…Props\`/\`…Deps\`, a call's options \`…Options\`.`,
					});
				}
			}
		}
	}
	for (const [name, file] of stores) {
		if (builtByParts.has(name)) continue;
		findings.push({
			key: `${file}#${name}`,
			message: `${file}: ${name} isn't built by a part, so it isn't a store. Name it for what it holds or does.`,
		});
	}
	return unexempted(findings, EXEMPTIONS, "scripts/primitives-names.ts");
}

/**
 * Every `<Component><Part>` the platform packages render, from their part files, lowercased: an
 * acronym (`CSPProvider`) matches its kebab words (`csp-provider`) in any case.
 */
function partNames(root: string): Set<string> {
	const names = new Set<string>();
	const pascal = (kebab: string): string =>
		kebab.replace(/(?:^|-)([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
	for (const pkg of PRIMITIVES) {
		const components = join(root, "packages", pkg, "src/components");
		if (!existsSync(components)) continue;
		for (const component of readdirSync(components)) {
			const dir = join(components, component);
			if (!existsSync(dir)) continue;
			for (const file of readdirSync(dir)) {
				const part = new RegExp(`^${component}-([a-z0-9-]+)\\.svelte$`).exec(file)?.[1];
				if (part !== undefined) names.add((pascal(component) + pascal(part)).toLowerCase());
				if (file === `${component}.svelte`) names.add(pascal(component).toLowerCase());
			}
		}
	}
	return names;
}

if (import.meta.main) {
	const problems = checkPrimitivesNames(".");
	for (const problem of problems) console.error(problem);
	process.exit(problems.length > 0 ? 1 : 0);
}
