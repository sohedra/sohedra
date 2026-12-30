import type { CliRenderer, MouseEvent, Renderable } from "@opentui/core";

/** The box a mouse handler was given to. Boundary: OpenTUI sets it while the handler runs. */
const boxOf = (event: MouseEvent): Renderable => event.currentTarget as Renderable;

/** Whether the mouse is on `box`: the one the handler was given to, unless it says another. */
export function isMouseOver(event: MouseEvent, box = boxOf(event)): boolean {
	const { x, y } = event;
	return x >= box.x && x < box.x + box.width && y >= box.y && y < box.y + box.height;
}

/** The presses that a label prevented, and nothing else since. */
const labelPresses = new WeakSet<MouseEvent>();

/**
 * Keeps OpenTUI from giving focus to what is around a label that answered `press`, a scrollbox say. What
 * the label is in may still answer it too: see {@link isPressPrevented}.
 */
export function preventLabelPress(press: MouseEvent): void {
	if (press.defaultPrevented) return;
	press.preventDefault();
	labelPresses.add(press);
	press.preventDefault = () => void labelPresses.delete(press);
}

/** Whether something prevented `press` that isn't a label. */
export const isPressPrevented = (press: MouseEvent): boolean =>
	press.defaultPrevented && !labelPresses.has(press);

/** Whether `target`, what a mouse event is on, is `box` or in it. */
export function isWithin(target: Renderable | null, box: Renderable): boolean {
	for (let at = target; at; at = at.parent) {
		if (at === box) return true;
	}
	return false;
}

/** Boundary: OpenTUI keeps what is pressed and what has the mouse in private fields. */
const holderOf = (renderer: CliRenderer) =>
	renderer as unknown as Record<"pressedRenderable" | "capturedRenderable", Renderable | undefined>;

/**
 * Gives the box the handler was given to the mouse until its button goes up, wherever it goes: call it from the press. OpenTUI
 * does so itself on the first drag, but not for a press on a text, which selects the text instead.
 *
 * @workaround opentui-mouse-capture kind=opentui-gap delete-when="OpenTUI lets a renderable capture the mouse, or keeps a press on a text from selecting it"
 */
export function captureMouse(renderer: CliRenderer, press: MouseEvent): void {
	renderer.clearSelection();
	holderOf(renderer).capturedRenderable = boxOf(press);
}

/** Where the mouse was at the last {@link startPress}. */
const pressedAt = new WeakMap<CliRenderer, Pick<MouseEvent, "x" | "y">>();

/**
 * Notes a press on the box the handler was given to, for {@link followPress}, and keeps it from selecting
 * text. Unlike {@link captureMouse}, it leaves the button's release to a control in the box.
 */
export function startPress(renderer: CliRenderer, press: MouseEvent): void {
	renderer.clearSelection();
	pressedAt.set(renderer, { x: press.x, y: press.y });
	// OpenTUI has noted what is pressed, unless it is a text.
	holderOf(renderer).pressedRenderable ??= boxOf(press);
}

/**
 * Gives what is pressed the mouse until its button goes up, also while the mouse rests: a popup that opens
 * under it doesn't get the release. A control in the box still hears its own. If what is pressed goes
 * meanwhile, such as a label that says "closed", the box has the mouse. Returns what ends the wait for that.
 */
export function holdPress(renderer: CliRenderer, press: MouseEvent): () => void {
	const holder = holderOf(renderer);
	const box = boxOf(press);
	const held = press.target ?? box;
	holder.capturedRenderable ??= held;
	const onGone = () => {
		if (holder.capturedRenderable === held) {
			holder.capturedRenderable = box;
		}
	};
	held.on("destroyed", onGone);
	return () => void held.off("destroyed", onGone);
}

/**
 * Gives the box the mouse while a press that began on it is dragged off it: call it as the mouse is
 * dragged.
 */
export function followPress(renderer: CliRenderer, event: MouseEvent): void {
	const box = boxOf(event);
	const holder = holderOf(renderer);
	const { pressedRenderable: pressed, capturedRenderable: captured } = holder;
	if (!pressed || !isWithin(pressed, box)) return;
	// A control in the box may have taken the mouse, as a slider does.
	if (captured && captured !== pressed && captured !== box) return;
	holder.capturedRenderable = isMouseOver(event, box) ? undefined : box;
}

/**
 * Whether the mouse of an `over` is dragged, which OpenTUI tells only once something has the mouse. One at
 * rest since its press isn't, though OpenTUI sends an `over` for what is placed under it.
 */
export function isDragged(renderer: CliRenderer, { source, x, y }: MouseEvent): boolean {
	if (source !== undefined) return true;
	const start = pressedAt.get(renderer);
	const isAtRest = start?.x === x && start.y === y;
	return holderOf(renderer).pressedRenderable !== undefined && !isAtRest;
}
