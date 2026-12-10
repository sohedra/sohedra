import { FrameChannel, finiteOrZero } from "../../foundation/gesture/index.js";
import type { DrawerIndentState } from "./drawer-types.js";

/** What the frontmost drawer's swipe shows outside it (Drawer.Indent's variables). */
export interface DrawerSwipeVisual {
	/** How far the drawer being swiped has moved towards closed, from 0 to 1. */
	readonly swipeProgress: number;
	/** The frontmost open drawer's height while it is swiped (0 otherwise). */
	readonly frontmostHeight: number;
}

const REST: DrawerSwipeVisual = { swipeProgress: 0, frontmostHeight: 0 };
const INACTIVE: DrawerIndentState = { active: false };

/** The state of Drawer.Indent and Drawer.IndentBackground: never active outside a provider. */
export function drawerIndentState(provider: DrawerProviderStore | null): DrawerIndentState {
	return provider ? provider.indentState : INACTIVE;
}

/**
 * Drawer.Provider's state: whether any drawer inside it is open (`active`, for Drawer.Indent and
 * Drawer.IndentBackground) and the swiped drawer's visual state, a frame channel.
 */
export class DrawerProviderStore {
	// 2. Owned objects
	/** The swiped drawer's progress and height, written every frame of a swipe. */
	readonly visualState = new FrameChannel<DrawerSwipeVisual>(
		REST,
		(a, b) => a.swipeProgress === b.swipeProgress && a.frontmostHeight === b.frontmostHeight,
	);

	// 3. State. The drawers that report themselves open: bookkeeping, read only to update
	// `active`.
	readonly #openDrawers = new Set<object>();
	#active = $state(false);

	/** Whether any drawer within the provider is open. */
	get active(): boolean {
		return this.#active;
	}

	/** The state of Drawer.Indent and Drawer.IndentBackground. */
	readonly indentState: DrawerIndentState = $derived.by(() => ({ active: this.#active }));

	// 4. Intents
	/** A drawer reports whether it is open. */
	setDrawerOpen(drawer: object, open: boolean): void {
		if (this.#openDrawers.has(drawer) === open) {
			return;
		}
		if (open) {
			this.#openDrawers.add(drawer);
		} else {
			this.#openDrawers.delete(drawer);
		}
		const active = this.#openDrawers.size > 0;
		if (this.#active !== active) {
			this.#active = active;
		}
	}

	/** A drawer that goes away no longer counts as open. */
	removeDrawer(drawer: object): void {
		this.setDrawerOpen(drawer, false);
	}

	/** Writes the swiped drawer's visual state (a non-finite number is 0). */
	setVisualState(next: Partial<DrawerSwipeVisual>): void {
		const current = this.visualState.value;
		this.visualState.set({
			swipeProgress:
				next.swipeProgress === undefined ? current.swipeProgress : finiteOrZero(next.swipeProgress),
			frontmostHeight:
				next.frontmostHeight === undefined
					? current.frontmostHeight
					: finiteOrZero(next.frontmostHeight),
		});
	}
}
