import { AfterFlushQueues } from "../../src/main-thread/after-flush.ts";
import { Animations } from "../../src/main-thread/elements/animations.ts";
import type { PageElements } from "../../src/main-thread/elements/element-stores.ts";
import { ElementTreeMainThread } from "../../src/main-thread/elements/element-tree.ts";
import type { ElementTreeMainThreadDeps } from "../../src/main-thread/elements/element-tree.ts";
import { Flattening } from "../../src/main-thread/elements/flattening.ts";
import { InlineStyles } from "../../src/main-thread/elements/inline-styles.ts";
import type { InputFields } from "../../src/main-thread/elements/inputs.ts";
import {
	MainThreadFunctions,
	ReceivedFunctions,
} from "../../src/main-thread/functions/main-thread-function.ts";
import { WaitingCalls } from "../../src/shared/messages/waiting-calls.ts";
import { shownChildren, TestEngine } from "./engine.ts";
import type { TestElement } from "./engine.ts";

/** What a page keeps of its elements, for an element tree without a page. */
export function pageElements(engine: TestEngine, report: (error: unknown) => void): PageElements {
	const flattening = new Flattening(engine);
	const inlineStyles = new InlineStyles(engine);
	const inputs: InputFields = new WeakMap();
	const animations = new Animations({ lynx: engine, flattening, hear() {}, changed() {} });
	const functions = new MainThreadFunctions({
		lynx: engine,
		flattening,
		inlineStyles,
		inputs,
		animations,
		changed() {},
		report,
	});
	return { flattening, inlineStyles, inputs, animations, functions };
}

/** What an element tree without a page does with what it tells its page. */
export function treeDeps(report: (error: unknown) => void): ElementTreeMainThreadDeps {
	return {
		runNumber: 0,
		report,
		askForRows() {},
		rowsMade() {},
		uids() {},
		functions: new ReceivedFunctions({ calls: new WaitingCalls(), send() {} }),
		ofBackground: new WaitingCalls(),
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
		new AfterFlushQueues(engine, () => {}),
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
			.map((name) => name.replace(/^\d+:\d+:/, ""))
			.sort(),
		attributes,
		children: shownChildren(element).map((child) => contents(child)),
	};
}

/** The handler names `element` is bound with: the run's number, the background's id, the bind type and the event. */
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
