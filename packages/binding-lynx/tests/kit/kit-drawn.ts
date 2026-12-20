import { Animations } from "../../src/elements/animations.mts.ts";
import { CodeStyles } from "../../src/elements/code-styles.mts.ts";
import { ElementTreeMainThread } from "../../src/elements/element-tree.mts.ts";
import type {
	ElementTreeMainThreadDeps,
	PageElements,
} from "../../src/elements/element-tree.mts.ts";
import { Flattening } from "../../src/elements/flattening.mts.ts";
import type { InputFields } from "../../src/elements/inputs.mts.ts";
import { MainThreadFunctions, MountFunctions } from "../../src/functions/functions.mts.ts";
import { CallQueues } from "../../src/page/call-queues.mts.ts";
import { WaitingCalls } from "../../src/page/waiting-calls.ts";
import { shownChildren, TestEngine } from "./kit-engine.ts";
import type { TestElement } from "./kit-engine.ts";

/** What a page keeps of its elements, for an element tree without a page. */
export function pageElements(engine: TestEngine, report: (error: unknown) => void): PageElements {
	const flattening = new Flattening(engine);
	const codeStyles = new CodeStyles(engine);
	const inputs: InputFields = new WeakMap();
	const animations = new Animations({ lynx: engine, flattening, hear() {}, changed() {} });
	const functions = new MainThreadFunctions({
		lynx: engine,
		flattening,
		codeStyles,
		inputs,
		animations,
		setAttribute() {},
		changed() {},
		nextFrame() {},
		report,
	});
	return { flattening, codeStyles, inputs, animations, functions };
}

/** What an element tree without a page does with what it tells its page. */
export function treeDeps(report: (error: unknown) => void): ElementTreeMainThreadDeps {
	return {
		report,
		nextFrame() {},
		askForRows() {},
		rowsMade() {},
		functions: new MountFunctions({ calls: new WaitingCalls(), send() {} }),
		settle() {},
	};
}

function report(error: unknown): never {
	throw error;
}

/** A test engine with `ops` applied by the main thread's element tree, as a patch is. */
export function drawnBy(ops: unknown[]): TestEngine {
	const engine = new TestEngine();
	const tree = new ElementTreeMainThread(
		engine,
		engine.page,
		new CallQueues({ requestAnimationFrame() {}, reply() {} }),
		pageElements(engine, report),
		treeDeps(report),
	);
	tree.apply(ops);
	engine.__FlushElementTree(engine.page, {});
	return engine;
}

/** The engine's page, to compare: each element's tag, events, attributes by name, and children. */
export function pageOf(engine: TestEngine): unknown {
	return contents(engine.inspect(engine.page));
}

function contents(element: TestElement): unknown {
	const attributes: Record<string, unknown> = {
		class: element.classes,
		id: element.id,
		// A cleared style is `{}`, one never set is `""`.
		style: Object.keys(element.styles).length === 0 ? "" : element.styles,
		...Object.fromEntries(element.attributes),
	};
	for (const [name, value] of Object.entries(element.dataset)) {
		attributes[`data-${name}`] = value;
	}
	return {
		tag: element.tag,
		events: handlerNames(element)
			.map((name) => name.replace(/^\d+:/, ""))
			.sort(),
		attributes,
		children: shownChildren(element).map((child) => contents(child)),
	};
}

/** The handler names `element` is bound with: the background's id, the bind type and the event. */
function handlerNames(element: TestElement): string[] {
	return element.listeners.flatMap(({ handlerName }) => handlerName ?? []);
}

/** Every handler name `ops` bind, sorted. */
export function handlersOf(ops: unknown[]): string[] {
	const engine = drawnBy(ops);
	const names: string[] = [];
	const visit = (element: TestElement): void => {
		names.push(...handlerNames(element));
		for (const child of element.children) {
			visit(child);
		}
	};
	visit(engine.inspect(engine.page));
	return names.sort();
}
