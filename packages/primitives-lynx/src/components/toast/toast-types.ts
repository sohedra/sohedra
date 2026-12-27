import type { SwipeDirection } from "@sohedra/primitives-core/foundation/gesture";
import type { CollisionAvoidance, Side } from "@sohedra/primitives-core/foundation/position";
import type {
	ToastActionState,
	ToastArrowState,
	ToastCloseState,
	ToastContentState,
	ToastDescriptionState,
	ToastHandle as PlatformToastHandle,
	ToastManagerEvent,
	ToastPortalState,
	ToastPositionerState,
	ToastProviderState,
	ToastRootState,
	ToastTitleState,
	ToastViewportState,
} from "@sohedra/primitives-core/toast";
import type { LynxElement, LynxElements } from "@sohedra/svelte-lynx";
import type { Snippet } from "svelte";

import type { PressableAttributes } from "../../foundation/button/index.js";
import type { Props, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type { AnchoredPositionerProps } from "../../foundation/position/index.js";

export type {
	ToastActionState,
	ToastArrowState,
	ToastCloseState,
	ToastContentState,
	ToastDescriptionState,
	ToastManagerEvent,
	ToastPortalState,
	ToastPositionerState,
	ToastProviderState,
	ToastRootState,
	ToastTitleState,
	ToastViewportState,
};

/** Text, or a snippet, a toast shows as its title or description. */
export type ToastContentValue = string | number | Snippet | null | undefined;

export interface ToastObject<Data extends object> {
	/** The unique identifier for the toast. */
	id: string;
	/** The ref for the toast. */
	ref?: { readonly current: LynxElement | null } | undefined;
	/** The title of the toast. */
	title?: ToastContentValue;
	/**
	 * The type of the toast. Used to conditionally style the toast,
	 * including conditionally rendering elements based on the type.
	 */
	type?: string | undefined;
	/** The description of the toast. */
	description?: ToastContentValue;
	/**
	 * The amount of time (in ms) before the toast is auto dismissed.
	 * A value of `0` will prevent the toast from being dismissed automatically.
	 * @default 5000
	 */
	timeout?: number | undefined;
	/**
	 * The priority of the toast.
	 * - `low` - The toast will be announced politely.
	 * - `high` - The toast will be announced urgently.
	 * @default 'low'
	 */
	priority?: "low" | "high" | undefined;
	/** The transition status of the toast. */
	transitionStatus?: "starting" | "ending" | undefined;
	/** A counter that increments whenever the toast is updated or upserted. */
	updateKey?: number | undefined;
	/** Determines if the toast was limited because the toast limit was exceeded. */
	limited?: boolean | undefined;
	/** The height of the toast. */
	height?: number | undefined;
	/** Callback function to be called when the toast is closed. */
	onClose?: (() => void) | undefined;
	/**
	 * Callback function to be called when the toast is removed from the list after any animations
	 * are complete when closed.
	 */
	onRemove?: (() => void) | undefined;
	/** The props for the action button; `children` (text or a snippet) is its content. */
	actionProps?: ToastActionButtonProps | undefined;
	/** The props forwarded to the toast positioner element when rendering anchored toasts. */
	positionerProps?: ToastManagerPositionerProps | undefined;
	/** Custom data for the toast. */
	data?: Data | undefined;
}

/** The props a toast gives its action button. */
export type ToastActionButtonProps = Omit<PressableAttributes<LynxElements["view"]>, "children"> & {
	children?: ToastContentValue;
};

export interface ToastManagerPositionerProps extends Omit<
	ToastPositionerProps,
	"anchor" | "toast"
> {
	/** An element to position the toast against. */
	anchor?: LynxElement | null | undefined;
}

export interface ToastManagerAddOptions<Data extends object> extends Omit<
	ToastObject<Data>,
	"id" | "transitionStatus" | "height" | "ref" | "limited" | "updateKey"
> {
	/**
	 * The unique identifier for the toast. Adding a toast with an existing ID
	 * updates it in place and refreshes its auto-dismiss timer.
	 */
	id?: string | undefined;
}

export interface ToastManagerUpdateOptions<Data extends object> extends Partial<
	Omit<ToastObject<Data>, "id" | "ref" | "height" | "transitionStatus" | "limited" | "updateKey">
> {}

export interface ToastManagerPromiseOptions<Value, Data extends object> {
	/** The toast while the promise is pending: a description, or its fields (an `id` too). */
	loading: string | ToastManagerAddOptions<Data>;
	/** The toast once the promise resolves, or a function of the result giving it. */
	success:
		| string
		| ToastManagerUpdateOptions<Data>
		| ((result: Value) => string | ToastManagerUpdateOptions<Data>);
	/** The toast once the promise rejects, or a function of the error giving it. */
	error:
		| string
		| ToastManagerUpdateOptions<Data>
		// oxlint-disable-next-line typescript/no-explicit-any -- any data, unless a type is given
		| ((error: any) => string | ToastManagerUpdateOptions<Data>);
}

// oxlint-disable-next-line typescript/no-explicit-any -- any data, unless a type is given
export interface UseToastManagerReturnValue<Data extends object = any> {
	toasts: ToastObject<Data>[];
	add: <T extends Data = Data>(options: ToastManagerAddOptions<T>) => string;
	close: (toastId?: string) => void;
	update: <T extends Data = Data>(
		toastId: string,
		options:
			| ToastManagerUpdateOptions<T>
			| ((prevToast: ToastObject<T>) => ToastManagerUpdateOptions<T>),
	) => void;
	promise: <Value, T extends Data = Data>(
		promise: Promise<Value>,
		options: ToastManagerPromiseOptions<Value, T>,
	) => Promise<Value>;
}

/** A toast manager for use outside components: the providers given it carry out its calls. */
// oxlint-disable-next-line typescript/no-explicit-any -- any data, unless a type is given
interface ToastHandle<Data extends object = any> {
	/** Private apart from Toast.Provider, which subscribes to carry out the calls. */
	" subscribe": PlatformToastHandle[" subscribe"];
	add: <T extends Data = Data>(options: ToastManagerAddOptions<T>) => string;
	close: (id?: string) => void;
	update: <T extends Data = Data>(
		id: string,
		updates:
			| ToastManagerUpdateOptions<T>
			| ((prevToast: ToastObject<T>) => ToastManagerUpdateOptions<T>),
	) => void;
	promise: <Value, T extends Data = Data>(
		promiseValue: Promise<Value>,
		options: ToastManagerPromiseOptions<Value, T>,
	) => Promise<Value>;
}

// oxlint-disable-next-line typescript/no-explicit-any -- any data, unless a type is given
export type ToastRootToastObject<Data extends object = any> = ToastObject<Data>;

/** A toast whose data the caller doesn't type. */
// oxlint-disable-next-line typescript/no-explicit-any -- any data, unless a type is given
type AnyToastData = any;

/** A part on a view: its attributes and the part's state. */
type ToastPartProps<State> = SohedraComponentProps<LynxElements["view"], State>;

/** A part whose content is words. */
type ToastTextProps<State> = SohedraComponentProps<LynxElements["text"], State>;

/** A part that a press works. */
type ToastButtonProps<State> = SohedraComponentProps<
	PressableAttributes<LynxElements["view"]>,
	State
> & {
	/**
	 * Whether the button should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
};

export interface ToastProviderProps {
	/** The content the toasts are managed for. */
	children?: Snippet | undefined;
	/**
	 * The default amount of time (in ms) before a toast is auto dismissed.
	 * A value of `0` will prevent the toast from being dismissed automatically.
	 * @default 5000
	 */
	timeout?: number | undefined;
	/**
	 * The maximum number of toasts that can be displayed at once.
	 * When the limit is exceeded, the oldest toasts are marked as `limited` (the class
	 * `ui-limited`) rather than removed, so they can be hidden or animated out.
	 * @default 3
	 */
	limit?: number | undefined;
	/** A global manager for toasts to use outside of a component. */
	toastManager?: ToastHandle | undefined;
}

/**
 * The props of Toast.Viewport. In a Toast.Portal it lies over the page: place it with `position:
 * absolute` and its distance from an edge.
 */
export interface ToastViewportProps extends ToastPartProps<ToastViewportState> {}

/**
 * The props of Toast.Root. Swiping a toast away (`swipeDirection`) is still to come on Lynx: render a
 * Toast.Close.
 */
export interface ToastRootProps extends ToastPartProps<ToastRootState> {
	/** The toast to render. */
	toast: ToastRootToastObject<AnyToastData>;
	/**
	 * Direction(s) in which the toast can be swiped to dismiss.
	 * @default ['down', 'right']
	 */
	swipeDirection?: SwipeDirection | SwipeDirection[] | undefined;
}

export interface ToastContentProps extends ToastPartProps<ToastContentState> {}

export interface ToastTitleProps extends ToastTextProps<ToastTitleState> {}

export interface ToastDescriptionProps extends ToastTextProps<ToastDescriptionState> {}

export interface ToastCloseProps extends ToastButtonProps<ToastCloseState> {}

export interface ToastActionProps extends ToastButtonProps<ToastActionState> {}

export interface ToastPortalProps extends ToastPartProps<ToastPortalState> {}

/**
 * The props of Toast.Positioner. Put it right in the Toast.Viewport, whose place on the screen it is
 * placed from.
 */
export interface ToastPositionerProps extends Omit<
	AnchoredPositionerProps<ToastPositionerState>,
	"anchor" | "side" | "collisionAvoidance"
> {
	/** The toast object associated with the positioner. */
	toast: ToastObject<AnyToastData>;
	/** An element to position the toast against. */
	anchor?: LynxElement | null | undefined;
	/**
	 * Which side of the anchor element to align the toast against.
	 * May automatically change to avoid collisions.
	 * @default 'top'
	 */
	side?: Side | undefined;
	/** Determines how to handle collisions when positioning the popup. */
	collisionAvoidance?: CollisionAvoidance | undefined;
}

export interface ToastArrowProps extends ToastPartProps<ToastArrowState> {}

export type { ToastHandle as ToastManager };

/** What hears a toast's natural height. */
export interface ToastRootMeasureView {
	/** The toast's content is `height` high. */
	contentMeasured(height: number): void;
	/** The toast has a Content part, whose height counts, until the returned release. */
	claimContent(): () => void;
}

/** What `useToastSwipe` returns, for Toast.Root and the buttons in it. */
export interface ToastSwipe {
	/** For the root element: what a finger does on it. */
	readonly props: Props;
	/** The CSS variables of the swipe, and no transition while it lasts. */
	readonly style: string;
	/** Keeps a finger on `button` from swiping, until the returned function is called. */
	ignore(button: LynxElement): () => void;
	/** Returns the toast to rest, for a new lifecycle. */
	reset(): void;
}
