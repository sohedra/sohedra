import { BoxRenderable, CliRenderer } from "@opentui/core";
import type { Renderable, ScrollbackRenderContext, ScrollbackSnapshot } from "@opentui/core";
import { flushSync, untrack } from "svelte";
import { createSubscriber } from "svelte/reactivity";

import { withRenderer } from "../app/context.ts";
import type { Contexts } from "../app/context.ts";
import { throwUncaught } from "../app/lifetime.ts";
import type { Mounted } from "../app/lifetime.ts";
import { assertComponent, mountGuarded } from "../app/render.ts";
import type { AnyComponent, Bag, OptionsFor, WithProps } from "../app/render.ts";
import { rootOf } from "../elements/element-tree.ts";
import { sohedraError } from "../shared/index.ts";

interface DrawingOptions {
	/** The contexts the component gets, as `getAllContexts()` returns them. */
	context?: Contexts;
	/** The columns the component is drawn on; the terminal's by default. */
	width?: number;
	/** The rows it is drawn on; by default as many as it needs. */
	height?: number;
	/** How many columns of its last row count as written, for what continues that row. */
	rowColumns?: number;
	/** Whether it starts on a new row when the last output ended within one (default `true`). */
	startOnNewLine?: boolean;
	/** Whether a line break follows it (default `true`). */
	trailingNewline?: boolean;
}

/** What `writeToScrollback` takes besides the component. */
export type ScrollbackOptions<Props extends Bag = Bag> = WithProps<DrawingOptions, Props>;

/** How often the content may answer its new height with another one. */
const MAX_HEIGHT_PASSES = 4;

/**
 * Draws a component once into the scrollback above the app, which the terminal keeps after the app
 * ends: a finished message, a log line. The renderer needs `screenMode: "split-footer"` and
 * `externalOutputMode: "capture-stdout"`.
 *
 * ```ts
 * writeToScrollback(renderer, Message, { props: { text } });
 * ```
 *
 * Call it from an event or an effect. The component runs until its first effects have run, is drawn as
 * it is then, and is unmounted. In it, `useRenderer()` and `useTerminal()` tell the size it is drawn on.
 */
export function writeToScrollback<Props extends Bag>(
	renderer: CliRenderer,
	component: AnyComponent<Props, Bag>,
	...[options]: OptionsFor<ScrollbackOptions<NoInfer<Props>>, NoInfer<Props>>
): void {
	assertComponent(component);
	// An effect may write, and must not run again when the content is told another height.
	renderer.writeToScrollback((surface) =>
		untrack(() => snapshotOf(surface, component, { ...options, app: renderer })),
	);
}

function snapshotOf<Props extends Bag>(
	surface: ScrollbackRenderContext,
	component: AnyComponent<Props, Bag>,
	options: DrawingOptions & { props?: Props; app: CliRenderer },
): ScrollbackSnapshot {
	const { startOnNewLine = true } = options;
	const width = cells("width", options.width ?? surface.width);
	const height = options.height === undefined ? undefined : cells("height", options.height);
	const drawing = createDrawing(surface, {
		width,
		height,
		firstLineOffset: startOnNewLine ? 0 : columnsTaken(surface, width),
		app: options.app,
	});
	const { root } = drawing;

	let mounted: Mounted<Bag> | null = null;
	const failures: unknown[] = [];
	let isDrawn = false;
	const teardown = (): void => {
		mounted?.unmount().catch(throwUncaught);
		mounted = null;
	};
	try {
		mounted = mountGuarded(component, {
			target: rootOf(root),
			props: options.props,
			context: withRenderer(options.context, drawing.renderer),
			onError(error) {
				if (isDrawn) {
					throwUncaught(error);
				} else {
					failures.push(error);
				}
			},
		});
		flushSync();
		const drawnHeight = height ?? settleHeight(surface, drawing);
		if (failures.length > 0) {
			throwUncaught(...failures.slice(1));
			throw failures[0];
		}
		isDrawn = true;
		return {
			root,
			width,
			height: drawnHeight,
			rowColumns: options.rowColumns,
			startOnNewLine,
			trailingNewline: options.trailingNewline,
			teardown,
		};
	} catch (error) {
		// The root goes with the surface.
		teardown();
		throw error;
	}
}

/** A size in whole cells, at least one. */
function cells(axis: "width" | "height", value: number): number {
	if (!Number.isFinite(value)) throw sohedraError("scrollback_size", { axis, value });
	return Math.max(1, Math.trunc(value));
}

/** The columns the last output already took of the first row, when this one continues it. */
function columnsTaken(surface: ScrollbackRenderContext, width: number): number {
	const { tailColumn } = surface;
	if (tailColumn <= 0 || tailColumn >= surface.width) return 0;
	return Math.max(0, width - (surface.width - tailColumn));
}

interface Drawing {
	/** What `useRenderer()` returns in the component. */
	readonly renderer: CliRenderer;
	readonly root: Renderable;
	setHeight(height: number): void;
}

function createDrawing(
	surface: ScrollbackRenderContext,
	options: {
		width: number;
		height: number | undefined;
		firstLineOffset: number;
		app: CliRenderer;
	},
): Drawing {
	const { width, app } = options;
	let height = options.height ?? Math.max(1, surface.renderContext.height);
	let offset = options.firstLineOffset;
	// Boundary: a surface has the part of a `CliRenderer` that drawing needs, and no terminal.
	const renderer = Object.create(surface.renderContext) as CliRenderer;
	const readsHeight = createSubscriber((update) => {
		renderer.on("resize", update);
		return () => renderer.off("resize", update);
	});
	Object.defineProperties(renderer, {
		width: { value: width },
		height: {
			get() {
				readsHeight();
				return height;
			},
		},
		// What the app's terminal told. `useTerminal()` reads the private one, which has no getter.
		themeMode: { value: app.themeMode },
		_terminalFocusState: { value: app["_terminalFocusState"] },
		// It is drawn once, so a timeline shows its first values.
		setFrameCallback: { value() {} },
		hasFrameCallback: { value: () => false },
		removeFrameCallback: { value() {} },
		// The first text asks for it, once.
		claimFirstLineOffset: {
			value() {
				const claimed = offset;
				offset = 0;
				return claimed;
			},
		},
	});
	refuseMissing(renderer);
	const root = new BoxRenderable(renderer, {
		position: "absolute",
		left: 0,
		top: 0,
		width,
		height: options.height ?? "auto",
		shouldFill: false,
	});
	Object.defineProperty(renderer, "root", { value: root });
	return {
		renderer,
		root,
		setHeight(next) {
			height = next;
			renderer.emit("resize", width, height);
			flushSync();
		},
	};
}

/** A surface has no terminal: what asks for one says so, in place of `is not a function`. */
function refuseMissing(renderer: CliRenderer): void {
	const methods = Object.entries(Object.getOwnPropertyDescriptors(CliRenderer.prototype));
	for (const [name, { value }] of methods) {
		if (typeof value !== "function" || name in renderer) continue;
		Object.defineProperty(renderer, name, {
			value() {
				throw sohedraError("scrollback_renderer", { name });
			},
		});
	}
}

/** The height of the content, which may itself depend on the height it is told. */
function settleHeight(surface: ScrollbackRenderContext, drawing: Drawing): number {
	const { renderContext } = surface;
	for (let pass = 0; pass < MAX_HEIGHT_PASSES; pass++) {
		const height = renderContext.nativeScene.measureSnapshot(drawing.root);
		if (height === drawing.renderer.height) {
			// They ran for this height, and drawing would run them once more.
			for (const renderable of renderContext.getLifecyclePasses()) {
				renderContext.unregisterLifecyclePass(renderable);
			}
			return height;
		}
		drawing.setHeight(height);
	}
	return renderContext.nativeScene.measureSnapshot(drawing.root);
}
