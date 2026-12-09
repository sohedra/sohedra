// The checks of contributing/concepts.md: where a settled concept has one way to do its job and a
// script can see the other ways. No `$derived` of a literal; no class in core that extends another,
// except a handle class in its handle file; no `as unknown as` in popup code (the jobs a popup
// owns and the popup kinds' folders); no set of listener functions outside the kernel's `Emitter`
// and `FrameChannel`; no optional or defaulted boolean parameter (a flag) on a function; no
// `disabled` combined, or `interactive` worked out, outside a core store's derived; no context
// default written where the context is read, and no store cast to fit a context. In core, no
// intent named like a handler (`on…`), and no effect cleanup that takes back what a child pushed
// into its parent: the child registers a view and the cleanup is the release. No id slot written
// by hand in core (a `ClaimedValue` holds it), no core building block built outside core, and no
// lifetime entry point in core but one `connect()` without arguments. No Positioner placement prop
// declared in a component's props unless they extend `AnchoredPositionerProps`. No exit-animation
// wait written out, and no dismiss bubbling written as a fixed object. In core, no key name outside
// the `move` unit, and no block that takes the whole `Platform`. No `…Deps` field that names a
// concrete `…Store` or `…Behavior`, and no context that holds a class.
//
//   node scripts/primitives-concepts.ts

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { codeText } from "./code-text.ts";
import { type Finding, unexempted } from "./exemptions.ts";
import { PRIMITIVES } from "./primitives-layout.ts";
import { sourceFiles } from "./source-files.ts";

const LITERAL = String.raw`(?:true|false|null|undefined|-?\d[\d_.]*|"[^"\n]*"|'[^'\n]*'|\x60[^\x60$]*\x60|\[\s*\]|\{\s*\})`;
// The arrow's body: the literal, the literal in parentheses, or a block that returns it.
const BODY = String.raw`(?:${LITERAL}|\(\s*${LITERAL}\s*\)|\{\s*return\s+${LITERAL}\s*;?\s*\})`;
const DERIVED_LITERAL = new RegExp(
	String.raw`\$derived(?:<[^()]*?>)?(?:\(\s*${LITERAL}|\.by(?:<[^()]*?>)?\(\s*\(\)\s*(?::[^=]+?)?=>\s*${BODY})\s*,?\s*\)`,
	"g",
);
const CLASS = /\bclass\b(?:\s+(?!extends\b)([A-Za-z_$][\w$]*))?\s*/g;
const UNKNOWN_CAST = /\bas\s+unknown\s+as\b/g;
const HANDLE_FILE = /-handle\.(?:svelte\.)?ts$/;
const BEHAVIOR_FILE = "packages/primitives-core/src/foundation/popup/popup-behavior.ts";
// The jobs whose code serves only popups; the `as unknown as` check covers them and the kinds.
const POPUP_JOBS = new Set(["popup", "dismiss", "hover", "focus", "position", "portal"]);
// A set of functions is a listener list: only the kernel's two notification objects keep one. A
// set of a named function type counts when the name says so (`Set<Listener>`).
const LISTENER_SET = /\bSet<\s*(?:\(|[\w$]*(?:Listener|Callback|Handler)\s*>)/g;
const NOTIFIERS = new Set([
	"packages/primitives-core/src/foundation/kernel/kernel-emitter.ts",
	"packages/primitives-core/src/foundation/gesture/gesture-frame-channel.ts",
]);
// A platform combining two `disabled` (or `readOnly`) values: core's stores combine them.
const DISABLED_COMBINE =
	/(?:[\w$.]*(?:disabled|Disabled|readOnly)[\w$]*\)?|\?\?\s*false\))\s*(?:\|\||\?\?)\s*\(?[\w$.?]*\.(?:disabled|readOnly)\b/g;
// `interactive` worked out again: it is one `$derived` on the control's store.
const INTERACTIVE_AGAIN =
	/\bget\s+interactive\s*\(|\.disabled\s*\|\|\s*[\w$.#]*\.readOnly\b|\.readOnly\s*\|\|\s*[\w$.#]*\.disabled\b/g;
// A key's name in core: stores and rules see moves from the `move` unit, never keys (F9).
const KEY_NAME =
	/["'](?:Arrow(?:Up|Down|Left|Right)|Home|End|Page(?:Up|Down)|Enter|Escape|Tab|Backspace|Delete)["']/g;
const MOVE_UNIT = "packages/primitives-core/src/foundation/move/";
// The whole `Platform` in a block's deps: a block names the services it uses.
const WHOLE_PLATFORM = /\bplatform\??\s*:\s*Platform\b(?![\w$])/g;
// A context read with a default other than `null`: the context carries its fallback.
const CONTEXT_DEFAULT = /\.getOr\((?!\s*null\s*\))/g;
// A store forced into a context: a store with a value generic publishes a view for its parts.
const CONTEXT_CAST = /\b\w+Context\.set\([^;]*?\bas\s+unknown\s+as\b/g;
// A part's state put together in the part: a default or a condition in `state={…}`, or a derived
// object literal named for a state that reads a store. Core computes it; a part's own props pass.
const PART_STATE_BUILT =
	/\bstate=\{[^}]*?(?:\?|\|\|)|\b[\w$]*(?:State|state)\b\s*(?::[^=;]+)?=\s*\$derived(?:\.by)?\(\s*(?:\(\)\s*=>\s*\(?\s*)?\{[^}]*\./g;
// A native listener, kept only with a comment above saying why `on` won't do (architecture.md
// § Wiring); a `flushSync`, only with a comment saying why it can't wait (code.md).
const NATIVE_LISTENER = /\.addEventListener\(/g;
const NATIVE_REASON = /\bnative\b/i;
const NATIVE_REASON_LINES = 12;
const FLUSH_SYNC = /\bflushSync\(/g;
const FLUSH_REASON_LINES = 3;
// A core member named like a handler: an intent is named for the change it proposes.
const HANDLER_INTENT = /^[ \t]+(?:readonly[ \t]+)?(on[A-Z][\w$]*)[ \t]*(?:=[ \t]*\(|\()/gm;
// An effect's cleanup that undoes a push into another object with a fixed value.
const PUSH_UNDONE = new RegExp(
	String.raw`(?:return|=>)\s*\(\)\s*=>\s*[\w$#]+(?:\.[\w$#]+)*\.[\w$]+\(\s*(?:this\b|${LITERAL})`,
	"g",
);
// An id slot written by hand: `undefined` for the default and `null` for none.
const ID_SLOT = /:\s*string\s*\|\s*null\s*\|\s*undefined\s*=\s*\$state\(/g;
// A second lifetime entry point in core: a class member named `connect…`, or a `connect` taking an
// argument. A store's late inputs are deps; the platform's order observer is on the `Platform`.
const CONNECT_ENTRY =
	/^\t(?:readonly[ \t]+)?(?:(connect[A-Z][\w$]*)[ \t]*(?:=[ \t]*)?\(|(connect)[ \t]*\((?!\s*\)))/gm;
// A core building block a platform builds: the store it belongs to owns it.
const BLOCK_BUILT =
	/\bnew\s+(ClaimedValue|LabelableControlId|ControlLabels|FieldControlLink|CheckedControl|RegisteredViews|CollectionItem)\b/g;
// The pieces of a control's native input, outside the form job that composes them into its halves.
const NATIVE_INPUT_PIECE =
	/\b(onFormReset|attachFieldInput|attachUserChanges|isUserChangeEvent)\(/g;
const FORM_JOB = "packages/primitives-web/src/foundation/form/";
// A list popup's listbox props or trigger press written in a component: the list job writes them.
const LISTBOX_ROLE = /\brole\s*[=:]\s*["']listbox["']/g;
const PRESS_RELEASE = /\bisMouseWithinBounds\(/g;
// A wait for exit animations that unmounts or completes, written out: `usePopupUnmount` and
// `attachPresenceExit` are the two ways (contributing/concepts.md, "Presence").
const EXIT_WAIT = /\bwaitForAnimations\([^;]*?\b(?:unmount|complete)\b/g;
const EXIT_WAITERS = new Set([
	"packages/primitives-web/src/foundation/popup/popup-unmount.svelte.ts",
	"packages/primitives-web/src/foundation/presence/presence-exit.svelte.ts",
]);
// Dismiss bubbling written as a fixed object: it is a kind's answer, derived in `PopupStore`.
const BUBBLES_OBJECT = /\bdismissBubbles\b[^=\n]*=\s*\{/g;
// A Positioner's placement prop declared in a component: its props extend `AnchoredPositionerProps`.
const PLACEMENT_PROP =
	/^\t(sideOffset|alignOffset|collisionBoundary|collisionPadding|arrowPadding|disableAnchorTracking|collisionAvoidance|positionMethod)\?:/gm;
// The field's focused state, held other than through a control's link.
const FIELD_FOCUS = /\bfield\.(focus|blur)\(/g;
const CONTROL_LINK = "packages/primitives-core/src/foundation/form/form-control-link.svelte.ts";
// A change's reason compared on a platform: what follows from a reason is a core rule's decision.
const REASON_DECISION = /\.reason\s*[!=]==|[!=]==\s*[\w$.?]*\.reason\b|\bREASONS\.\w+\s*[!=]==/g;
// A parameter that is an optional boolean or defaults to one; `flagParameter` checks it is one.
const FLAG =
	/([\w$]+)\s*(?:\?\s*:\s*boolean\b(?:\s*\|\s*undefined\b)?|(?::\s*boolean\b(?:\s*\|\s*undefined\b)?\s*)?=\s*(?:true|false)\b)(?=\s*[,)])/g;

/**
 * Findings the checks allow by reason, keyed `<file>#<rule>` (`<file>#flag:<parameter>` for a
 * flag), or "todo:" for one to fix.
 */
const EXEMPTIONS: Record<string, string> = {
	"packages/primitives-core/src/foundation/dismiss/dismiss-interaction.svelte.ts#flag:composing":
		"`composing` is a fact about the key event the platform read, the function's value, not a mode.",
	"packages/primitives-core/src/foundation/popup/popup-rules.ts#flag:triggerChanged":
		"`triggerChanged` is a fact about the change a pure rule decides on, not a mode.",
	"packages/primitives-core/src/foundation/position/position-rules.ts#flag:capRaised":
		"`capRaised` is a fact about this placement a pure rule decides on, not a mode.",
	"packages/primitives-web/src/foundation/form/form-label-fallback.svelte.ts#listener-set":
		"The set also counts the controls in one tree, so its shared observer stops with the last one.",
	"packages/primitives-core/src/components/drawer/drawer-store.svelte.ts#push-undone":
		"todo: Drawer.Provider's keyed registry (`setDrawerOpen`, `removeDrawer`) is what its copied tests drive; a view registration changes them (refactor unit 4 report).",
	"packages/primitives-core/src/components/collapsible/collapsible-store.svelte.ts#id-slot":
		"todo: a `ClaimedValue` names its reserved id again after a release; this slot names none once its panel unmounts (refactor unit 5 report).",
	"packages/primitives-core/src/components/accordion/accordion-item-store.svelte.ts#id-slot":
		"todo: a `ClaimedValue` names its reserved id again after a release; this slot names none once its trigger unmounts (refactor unit 5 report).",
	"packages/primitives-core/src/foundation/form/form-labelable-store.svelte.ts#id-slot":
		"The control id is what the controls' registrations decide, not one part's claim: `null` tells the label to omit `for`.",
	"packages/primitives-web/src/components/navigation-menu/navigation-menu-link.svelte#block-built":
		"todo: NavigationMenu.Link has no store to own its `CollectionItem` (refactor unit 8 report).",
	"packages/primitives-web/src/components/navigation-menu/navigation-menu-trigger.svelte#block-built":
		"todo: NavigationMenu.Trigger's store doesn't own its `CollectionItem` yet (refactor unit 8 report).",
	"packages/primitives-web/src/components/toolbar/toolbar-link.svelte#block-built":
		"Toolbar.Link is a listed exception with no store (contributing/primitives-recipes.md); its item stays in the part.",
	"packages/primitives-web/src/components/select/select-group.svelte#block-built":
		"todo: Select.Group has no store to own its label slot (refactor unit 5 report).",
	"packages/primitives-core/src/components/field/field-validation.ts#flag:revalidate":
		"todo: a named options object (findings row F33, quality pass).",
	"packages/primitives-core/src/components/field/field-validation.ts#flag:cancelPending":
		"todo: a named options object (findings row F33, quality pass).",
	"packages/primitives-core/src/foundation/hover/hover-rules.ts#flag:strict":
		"todo: a named options object (findings row F33, quality pass).",
	"packages/primitives-core/src/foundation/popup/popup-tree.ts#flag:onlyOpenChildren":
		"todo: a named options object (findings row F33, quality pass).",
	"packages/primitives-web/src/components/collapsible/collapsible-panel-measure.ts#flag:important":
		"todo: a named options object (findings row F33, quality pass).",
	"packages/primitives-web/src/components/collapsible/collapsible-panel-motion.svelte.ts#flag:important":
		"todo: a named options object (findings row F33, quality pass).",
	"packages/primitives-web/src/components/drawer/drawer-swipe.ts#flag:ignoreScrollable":
		"todo: a named options object (findings row F33, quality pass).",
	"packages/primitives-web/src/components/navigation-menu/navigation-menu-sizing.svelte.ts#flag:force":
		"todo: a named options object (findings row F33, quality pass).",
	"packages/primitives-web/src/foundation/gesture/gesture-scrollable.ts#flag:allowOverflowIntent":
		"todo: a named options object (findings row F33, quality pass).",
	// Moves (F9) and the platform shape, from the restructure's dry run.
	"packages/primitives-core/src/components/field/field-error-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/field/field-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/field/field-validity-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/form/form-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/meter/meter-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/navigation-menu/navigation-menu-rules.ts#key-name":
		"todo: its keys become moves from the move unit, with each platform's key map.",
	"packages/primitives-core/src/components/number-field/number-field-rules.ts#key-name":
		"todo: its keys become moves from the move unit, with each platform's key map.",
	"packages/primitives-core/src/components/number-field/number-field-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/number-field/number-field-text-entry.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/otp-field/otp-field-rules.ts#key-name":
		"todo: its keys become moves from the move unit, with each platform's key map.",
	"packages/primitives-core/src/components/otp-field/otp-field-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/progress/progress-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/scroll-area/scroll-area-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/slider/slider-rules.ts#key-name":
		"todo: its keys become moves from the move unit, with each platform's key map.",
	"packages/primitives-core/src/components/slider/slider-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/toast/toast-provider-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/components/toast/toast-viewport-interaction.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/foundation/collection/collection-rules.ts#key-name":
		"todo: its keys become moves from the move unit, with each platform's key map.",
	"packages/primitives-core/src/foundation/composite/composite-rules.ts#key-name":
		"todo: its keys become moves from the move unit, with each platform's key map.",
	"packages/primitives-core/src/foundation/filter/filter-key-rules.ts#key-name":
		"todo: its keys become moves from the move unit, with each platform's key map.",
	"packages/primitives-core/src/foundation/kernel/kernel-held-key.ts#key-name":
		"todo: its keys become moves from the move unit, with each platform's key map.",
	"packages/primitives-core/src/foundation/list/list-navigation.svelte.ts#key-name":
		"todo: its keys become moves from the move unit, with each platform's key map.",
	"packages/primitives-core/src/foundation/popup/popup-store.svelte.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	"packages/primitives-core/src/foundation/popup/popup-types.ts#whole-platform":
		"todo: it names the services it uses in its deps.",
	// Ports (architecture.md § Ports and § Contexts), from the restructure's dry run.
	"packages/primitives-core/src/components/accordion/accordion-trigger-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/avatar/avatar-fallback-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/avatar/avatar-image-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/checkbox/checkbox-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/collapsible/collapsible-panel-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/collapsible/collapsible-trigger-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/drawer/drawer-stack-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/drawer/drawer-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/drawer/drawer-swipe-area-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/navigation-menu/navigation-menu-content-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/navigation-menu/navigation-menu-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/navigation-menu/navigation-menu-trigger-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/number-field/number-field-scrub-area-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/number-field/number-field-stepper-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/otp-field/otp-field-input-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/select/select-item-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/select/select-scroll-arrow-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/select/select-trigger-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/slider/slider-thumb-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/tabs/tabs-indicator-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/tabs/tabs-list-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/tabs/tabs-panel-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/tabs/tabs-tab-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/toast/toast-root-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/toolbar/toolbar-group-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/components/toolbar/toolbar-item-store.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/foundation/collection/collection-item.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-core/src/foundation/popup/popup-open-record.svelte.ts#store-dep":
		"todo: its deps take the ports it declares.",
	"packages/primitives-web/src/components/accordion/accordion-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/avatar/avatar-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/checkbox-group/checkbox-group-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/checkbox/checkbox-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/collapsible/collapsible-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/combobox/combobox-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/dialog/dialog-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/drawer/drawer-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/meter/meter-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/navigation-menu/navigation-menu-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/number-field/number-field-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/otp-field/otp-field-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/popover/popover-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/preview-card/preview-card-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/progress/progress-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/radio/radio-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/scroll-area/scroll-area-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/select/select-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/slider/slider-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/switch/switch-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/tabs/tabs-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/toast/toast-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/toolbar/toolbar-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/components/tooltip/tooltip-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/foundation/composite/composite-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/foundation/form/form-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/foundation/kernel/kernel-csp.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/foundation/kernel/kernel-direction.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/foundation/popup/popup-context.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/foundation/popup/popup-layout.svelte.ts#context-class":
		"todo: its contexts hold ports.",
	"packages/primitives-web/src/foundation/portal/portal-context.ts#context-class":
		"todo: its contexts hold ports.",
};

/** Where the primitives packages of `root` do a settled concept's job another way. */
export function checkPrimitivesConcepts(root: string): string[] {
	const findings: Finding[] = [];
	const kinds = popupKindFolders(root);
	if (kinds === undefined) {
		return [
			`${BEHAVIOR_FILE}: no rows found in POPUP_BEHAVIOR. Update the parser in scripts/primitives-concepts.ts.`,
		];
	}
	for (const pkg of PRIMITIVES) {
		const src = join(root, "packages", pkg, "src");
		if (!existsSync(src)) continue;
		for (const { file, path } of sourceFiles(root, { under: src, names: /\.(?:ts|svelte)$/ })) {
			const { code, comments } = codeText(readFileSync(path, "utf8"), file, { strings: true });
			const lineOf = (index: number): number => code.slice(0, index).split("\n").length;
			// Whether a comment matching `text` ends on `line` or within `lines` lines above it.
			const commented = (line: number, lines: number, text: RegExp = /./): boolean =>
				comments.some((c) => c.end <= line && c.end >= line - lines && text.test(c.text));
			for (const found of code.matchAll(NATIVE_LISTENER)) {
				if (commented(lineOf(found.index), NATIVE_REASON_LINES, NATIVE_REASON)) continue;
				findings.push({
					key: `${file}#native-listener`,
					message: `${file}:${lineOf(found.index)}: a native listener with no comment saying why. Use \`on\` from \`svelte/events\`, or say above why it stays native (contributing/architecture.md § Wiring).`,
				});
			}
			for (const found of code.matchAll(FLUSH_SYNC)) {
				if (commented(lineOf(found.index), FLUSH_REASON_LINES)) continue;
				findings.push({
					key: `${file}#flush-sync`,
					message: `${file}:${lineOf(found.index)}: a \`flushSync\` with no comment saying why the update can't wait (contributing/code.md).`,
				});
			}
			for (const found of code.matchAll(DERIVED_LITERAL)) {
				findings.push({
					key: `${file}#derived-literal`,
					message: `${file}:${lineOf(found.index)}: a \`$derived\` of a literal never changes. Make it a plain field or a constant (contributing/architecture.md § Stores).`,
				});
			}
			for (const found of code.matchAll(CLASS)) {
				const name = found[1];
				if (!name?.endsWith("Store") || file.endsWith(".svelte.ts")) continue;
				findings.push({
					key: `${file}#store-name`,
					message: `${file}:${lineOf(found.index)}: ${name} holds no runes. Only a class with reactive state is a \`…Store\`; name it for what it holds (contributing/architecture.md § Stores).`,
				});
			}
			if (pkg === "primitives-core" && !file.startsWith(MOVE_UNIT)) {
				const withStrings = codeText(readFileSync(path, "utf8"), file).code;
				const key = KEY_NAME.exec(withStrings);
				KEY_NAME.lastIndex = 0;
				if (key !== null) {
					findings.push({
						key: `${file}#key-name`,
						message: `${file}:${lineOf(key.index)}: ${key[0]} names a key in core. A platform's key map turns keys into moves; stores and rules read moves (contributing/architecture.md § The ten flows, F9).`,
					});
				}
			}
			if (pkg === "primitives-core") {
				const whole = WHOLE_PLATFORM.exec(code);
				WHOLE_PLATFORM.lastIndex = 0;
				if (whole !== null) {
					findings.push({
						key: `${file}#whole-platform`,
						message: `${file}:${lineOf(whole.index)}: a block takes the whole \`Platform\`. Name the services it uses in its deps (\`scheduler\`, \`focus\`) (contributing/architecture.md § Ports).`,
					});
				}
			}
			if (pkg === "primitives-core") {
				for (const found of code.matchAll(CLASS)) {
					const name = found[1];
					if (HANDLE_FILE.test(file) && name?.endsWith("Handle")) continue;
					if (!extendsAnother(code, found.index + found[0].length)) continue;
					findings.push({
						key: `${file}#extends`,
						message: `${file}:${lineOf(found.index)}: ${name ?? "A class expression"} extends another class. A store owns what it shares instead; only a handle extends the handle base (contributing/architecture.md § Stores).`,
					});
				}
			}
			if (!NOTIFIERS.has(file)) {
				for (const found of code.matchAll(LISTENER_SET)) {
					findings.push({
						key: `${file}#listener-set`,
						message: `${file}:${lineOf(found.index)}: a set of listeners. Notify through the kernel's \`Emitter\`, whose \`on\` returns the removal (contributing/concepts.md, "Notifications between objects").`,
					});
				}
			}
			if (pkg !== "primitives-core" && file.endsWith(".svelte")) {
				for (const found of code.matchAll(PART_STATE_BUILT)) {
					findings.push({
						key: `${file}#part-state`,
						message: `${file}:${lineOf(found.index)}: a part's state put together in the part. Its store computes it; read \`store.state\`, \`store.<part>State\` or a core rule (contributing/concepts.md, "A part's state").`,
					});
				}
			}
			for (const found of file === CONTROL_LINK ? [] : code.matchAll(FIELD_FOCUS)) {
				findings.push({
					key: `${file}#focus-holder`,
					message: `${file}:${lineOf(found.index)}: the field's focused state held with \`field.${found[1]}\`. Go through the control's link: \`link.focus(holder)\` and \`link.releaseFocus(holder)\` (contributing/concepts.md, "Value controls").`,
				});
			}
			if (pkg !== "primitives-core") {
				for (const found of code.matchAll(BLOCK_BUILT)) {
					findings.push({
						key: `${file}#block-built`,
						message: `${file}:${lineOf(found.index)}: a ${found[1]} built in a platform. The store it belongs to builds it (contributing/concepts.md, "A child joining its parent").`,
					});
				}
				const inComponent = file.includes("/src/components/");
				// With its strings, which hold the role.
				const withStrings = inComponent ? codeText(readFileSync(path, "utf8"), file).code : "";
				for (const found of withStrings.matchAll(LISTBOX_ROLE)) {
					findings.push({
						key: `${file}#listbox`,
						message: `${file}:${lineOf(found.index)}: a listbox's props written in a part. Use the list job's \`listboxProps\` (contributing/concepts.md, "List popups").`,
					});
				}
				for (const found of EXIT_WAITERS.has(file) ? [] : code.matchAll(EXIT_WAIT)) {
					findings.push({
						key: `${file}#exit-wait`,
						message: `${file}:${lineOf(found.index)}: an exit-animation wait written out. Use \`usePopupUnmount\` (with its \`element\` option) or \`attachPresenceExit\` (contributing/concepts.md, "Presence").`,
					});
				}
				for (const found of inComponent ? code.matchAll(PLACEMENT_PROP) : []) {
					const head = code.slice(code.lastIndexOf("interface ", found.index), found.index);
					if (/\bextends\b[^{]*PositionerProps\b/.test(head.slice(0, head.indexOf("{")))) continue;
					findings.push({
						key: `${file}#positioner-props`,
						message: `${file}:${lineOf(found.index)}: a Positioner's \`${found[1]}\` declared again. Extend \`AnchoredPositionerProps\` and declare only a member whose default differs (contributing/concepts.md, "Positioning").`,
					});
				}
				for (const found of inComponent ? code.matchAll(PRESS_RELEASE) : []) {
					findings.push({
						key: `${file}#list-press`,
						message: `${file}:${lineOf(found.index)}: a trigger press's release wired in a part. Use the list job's \`useListTriggerPress\` (contributing/concepts.md, "List popups").`,
					});
				}
				for (const found of file.startsWith(FORM_JOB) ? [] : code.matchAll(NATIVE_INPUT_PIECE)) {
					findings.push({
						key: `${file}#native-input`,
						message: `${file}:${lineOf(found.index)}: a native input wired by hand with \`${found[1]}\`. Use the form job's halves: \`attachFocusTarget\` and \`useFieldNativeInput\` (contributing/concepts.md, "Value controls").`,
					});
				}
				for (const found of code.matchAll(DISABLED_COMBINE)) {
					findings.push({
						key: `${file}#disabled-combine`,
						message: `${file}:${lineOf(found.index)}: \`disabled\` combined in a platform. The control's store combines its own prop with its parents' (contributing/concepts.md, "Disabled and interactive").`,
					});
				}
			}
			for (const found of code.matchAll(BUBBLES_OBJECT)) {
				findings.push({
					key: `${file}#bubbles`,
					message: `${file}:${lineOf(found.index)}: dismiss bubbling written as a fixed object. A kind answers \`dismissBubbles\` in its \`answers\`; \`PopupStore\` derives it (contributing/concepts.md, "Dismissal").`,
				});
			}
			for (const found of code.matchAll(CONTEXT_DEFAULT)) {
				findings.push({
					key: `${file}#context-default`,
					message: `${file}:${lineOf(found.index)}: a context's default written where it is read. Define the context with its \`fallback\` and read \`current()\` (contributing/architecture.md § Contexts).`,
				});
			}
			for (const found of code.matchAll(CONTEXT_CAST)) {
				findings.push({
					key: `${file}#context-cast`,
					message: `${file}:${lineOf(found.index)}: a store cast to fit its context. Type the context with a \`…View\` the store implements (contributing/architecture.md § Contexts).`,
				});
			}
			for (const found of code.matchAll(INTERACTIVE_AGAIN)) {
				findings.push({
					key: `${file}#interactive`,
					message: `${file}:${lineOf(found.index)}: \`interactive\` worked out again. Read the store's \`interactive\` derived (contributing/concepts.md, "Disabled and interactive").`,
				});
			}
			if (pkg !== "primitives-core") {
				for (const found of code.matchAll(REASON_DECISION)) {
					findings.push({
						key: `${file}#reason-decision`,
						message: `${file}:${lineOf(found.index)}: a change's reason decided on in a platform package. Pass the reason and what the platform measures to a core rule (contributing/concepts.md, "Focus").`,
					});
				}
			}
			if (pkg === "primitives-core") {
				for (const found of code.matchAll(HANDLER_INTENT)) {
					findings.push({
						key: `${file}#handler-intent`,
						message: `${file}:${lineOf(found.index)}: ${found[1]} is named like a handler. Name an intent for the change it proposes (contributing/code.md § Names (primitives)).`,
					});
				}
				for (const found of code.matchAll(ID_SLOT)) {
					findings.push({
						key: `${file}#id-slot`,
						message: `${file}:${lineOf(found.index)}: an id slot written by hand. Hold it in a \`ClaimedValue\` its part claims (contributing/concepts.md, "A child joining its parent").`,
					});
				}
				for (const found of code.matchAll(CONNECT_ENTRY)) {
					findings.push({
						key: `${file}#connect-entry`,
						message: `${file}:${lineOf(found.index)}: ${found[1] ?? "a `connect` with an argument"} is a second lifetime entry point. Give its input in the deps and start it from the one \`connect()\` (contributing/concepts.md, "Store lifetime").`,
					});
				}
				for (const found of code.matchAll(PUSH_UNDONE)) {
					findings.push({
						key: `${file}#push-undone`,
						message: `${file}:${lineOf(found.index)}: a cleanup that takes back what an effect pushed into another object. Register a view and return its release (contributing/concepts.md, "A child joining its parent").`,
					});
				}
			}
			for (const found of code.matchAll(FLAG)) {
				if (!flagParameter(code, found.index + found[0].length)) continue;
				findings.push({
					key: `${file}#flag:${found[1]}`,
					message: `${file}:${lineOf(found.index)}: a boolean flag parameter. Take a named options object instead (contributing/code.md § Shape).`,
				});
			}
			const area = /\/src\/(components|foundation)\/([a-z0-9-]+)\//.exec(file);
			const isPopup =
				area?.[1] === "components" ? kinds.has(area[2]!) : POPUP_JOBS.has(area?.[2] ?? "");
			if (isPopup) {
				for (const found of code.matchAll(UNKNOWN_CAST)) {
					findings.push({
						key: `${file}#unknown-cast`,
						message: `${file}:${lineOf(found.index)}: \`as unknown as\` in a popup. Give the value a type that fits, such as the pipeline's own details type (contributing/concepts.md, "Popup kinds").`,
					});
				}
			}
		}
	}
	findings.push(...checkPorts(root));
	return unexempted(findings, EXEMPTIONS, "scripts/primitives-concepts.ts");
}

/**
 * Whether the class whose name ends at `at` in `code` extends another: its `extends` comes after
 * its type parameters, whose own `extends` are constraints.
 */
/** A `…Deps` interface and its body. */
const DEPS_INTERFACE = /\binterface\s+(\w+Deps)\b[^{]*\{([\s\S]*?)\n\}/g;
const DEPS_FIELD = /^\s*(?:readonly\s+)?(\w+)\??\s*:(.*\b([A-Z]\w*(?:Store|Behavior))\b.*)$/gm;
const CONTEXT_TYPE = /\bdefineContext<\s*([A-Z]\w*)/g;
const CLASS_NAME = /^\s*(?:export\s+)?(?:abstract\s+)?class\s+([A-Z]\w*)/gm;

/**
 * Ports (architecture.md § Ports): a `…Deps` field never names a concrete `…Store` or `…Behavior`,
 * and a context holds a port, never a class. A flat port also ends reach-through chains, so they
 * get no rule of their own.
 */
function checkPorts(root: string): Finding[] {
	const files = PRIMITIVES.flatMap((pkg) => {
		const src = join(root, "packages", pkg, "src");
		return existsSync(src) ? sourceFiles(root, { under: src, names: /\.(?:ts|svelte)$/ }) : [];
	}).map(({ file, path }) => ({ file, code: codeText(readFileSync(path, "utf8"), file).code }));
	const classes = new Set(
		files.flatMap(({ code }) => [...code.matchAll(CLASS_NAME)].map((m) => m[1]!)),
	);
	const findings: Finding[] = [];
	for (const { file, code } of files) {
		const fields = [...code.matchAll(DEPS_INTERFACE)].flatMap(([, deps, body]) =>
			[...body!.matchAll(DEPS_FIELD)].map((m) => `${deps}.${m[1]} (${m[3]})`),
		);
		if (fields.length > 0) {
			findings.push({
				key: `${file}#store-dep`,
				message: `${file}: ${fields.join(", ")} names a concrete class in its deps. Take the port the needer declares, \`<Needer><Provider>Port\` (contributing/architecture.md § Ports).`,
			});
		}
		if (file.startsWith("packages/primitives-core/")) continue;
		const typed = [...code.matchAll(CONTEXT_TYPE)]
			.map((m) => m[1]!)
			.filter((name) => classes.has(name));
		if (typed.length > 0) {
			findings.push({
				key: `${file}#context-class`,
				message: `${file}: a context holds ${[...new Set(typed)].join(", ")}, a class. A context holds a port (contributing/architecture.md § Contexts).`,
			});
		}
	}
	return findings;
}

function extendsAnother(code: string, at: number): boolean {
	let index = at;
	if (code[index] === "<") {
		let depth = 0;
		for (; index < code.length; index++) {
			const char = code[index];
			if (char === "<") depth++;
			// An arrow's `>` in a parameter's type closes nothing.
			if (char === ">" && code[index - 1] !== "=" && --depth === 0) break;
		}
		index++;
	}
	return /^\s*extends\b/.test(code.slice(index, index + 40));
}

/**
 * Whether the parameter that ends at `at` in `code` belongs to a function: the first bracket left
 * open around it is a `(` whose `)` is followed by an optional return type and `=>` or `{`.
 */
function flagParameter(code: string, at: number): boolean {
	let depth = 0;
	for (let index = at; index < code.length; index++) {
		const char = code[index]!;
		if ("([{<".includes(char)) depth++;
		else if (char === ">" && code[index - 1] === "=") continue;
		else if (")]}>".includes(char) && depth-- === 0) {
			return (
				char === ")" && /^\s*(?::[^={;]+?)?\s*(?:=>|\{)/.test(code.slice(index + 1, index + 200))
			);
		}
	}
	return false;
}

/**
 * The component folders of the popup kinds: one per row of the behaviour table, and each folder
 * built on one of them (AlertDialog on Dialog). `undefined` when the table has no row this reads.
 */
function popupKindFolders(root: string): Set<string> | undefined {
	const path = join(root, BEHAVIOR_FILE);
	if (!existsSync(path)) return new Set();
	const table = /POPUP_BEHAVIOR = \{([\s\S]*?)\n\} as const/.exec(readFileSync(path, "utf8"))?.[1];
	const rows = [...(table ?? "").matchAll(/^\t(\w+): \{/gm)].map((found) =>
		found[1]!.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`),
	);
	if (rows.length === 0) return undefined;
	const kinds = new Set(rows);
	for (const pkg of PRIMITIVES) {
		const components = join(root, "packages", pkg, "src/components");
		if (!existsSync(components)) continue;
		for (const folder of readdirSync(components)) {
			const files = sourceFiles(root, {
				under: join(components, folder),
				names: /\.(?:ts|svelte)$/,
			});
			const builtOn = files.some(({ path: file }) => {
				const text = readFileSync(file, "utf8");
				return rows.some((row) => text.includes(`from "../${row}/`));
			});
			if (builtOn) kinds.add(folder);
		}
	}
	return kinds;
}

if (import.meta.main) {
	const problems = checkPrimitivesConcepts(".");
	for (const problem of problems) console.error(problem);
	process.exit(problems.length > 0 ? 1 : 0);
}
