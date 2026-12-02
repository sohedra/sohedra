import type { SwipeDirection } from "@sohedra/primitives-core/foundation/gesture";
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
import type { Snippet } from "svelte";
import type { HTMLAttributes, HTMLButtonAttributes } from "svelte/elements";

import type { NativeButtonProps, SohedraComponentProps } from "../../foundation/kernel/index.js";
import type { PortalContainer } from "../../foundation/portal/index.js";
import type {
	Align,
	Boundary,
	CollisionAvoidance,
	OffsetFunction,
	Padding,
	Side,
} from "../../foundation/position/index.js";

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
	ref?: { readonly current: HTMLElement | null } | undefined;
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
export type ToastActionButtonProps = Omit<HTMLButtonAttributes, "children"> & {
	children?: ToastContentValue;
};

export interface ToastManagerPositionerProps extends Omit<
	ToastPositionerProps,
	"anchor" | "toast"
> {
	/** An element to position the toast against. */
	anchor?: Element | null | undefined;
}

export interface ToastManagerAddOptions<Data extends object> extends Omit<
	ToastObject<Data>,
	"id" | "animation" | "height" | "ref" | "limited" | "updateKey"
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
	/** The toast while the promise is pending: a description, or its fields. */
	loading: string | ToastManagerUpdateOptions<Data>;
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

type Props<Attributes, State, Element extends HTMLElement> = SohedraComponentProps<
	Attributes,
	State,
	Element
>;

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
	 * When the limit is exceeded, the oldest toasts are marked as `limited` (via the `data-limited`
	 * attribute) rather than removed, so they can be hidden or animated out.
	 * @default 3
	 */
	limit?: number | undefined;
	/** A global manager for toasts to use outside of a component. */
	toastManager?: ToastHandle | undefined;
}

export interface ToastViewportProps extends Props<
	HTMLAttributes<HTMLDivElement>,
	ToastViewportState,
	HTMLDivElement
> {}

export interface ToastRootProps extends Props<
	HTMLAttributes<HTMLDivElement>,
	ToastRootState,
	HTMLDivElement
> {
	/** The toast to render. */
	toast: ToastRootToastObject<AnyToastData>;
	/**
	 * Direction(s) in which the toast can be swiped to dismiss.
	 * @default ['down', 'right']
	 */
	swipeDirection?: SwipeDirection | SwipeDirection[] | undefined;
}

export interface ToastContentProps extends Props<
	HTMLAttributes<HTMLDivElement>,
	ToastContentState,
	HTMLDivElement
> {}

export interface ToastTitleProps extends Props<
	HTMLAttributes<HTMLHeadingElement>,
	ToastTitleState,
	HTMLHeadingElement
> {}

export interface ToastDescriptionProps extends Props<
	HTMLAttributes<HTMLParagraphElement>,
	ToastDescriptionState,
	HTMLParagraphElement
> {}

export interface ToastCloseProps
	extends NativeButtonProps, Props<HTMLButtonAttributes, ToastCloseState, HTMLButtonElement> {}

export interface ToastActionProps
	extends NativeButtonProps, Props<HTMLButtonAttributes, ToastActionState, HTMLButtonElement> {}

export interface ToastPortalProps extends Props<
	HTMLAttributes<HTMLDivElement>,
	ToastPortalState,
	HTMLDivElement
> {
	/** A parent element to render the portal element into. */
	container?: PortalContainer;
}

export interface ToastPositionerProps extends Props<
	HTMLAttributes<HTMLDivElement>,
	ToastPositionerState,
	HTMLDivElement
> {
	/** The toast object associated with the positioner. */
	toast: ToastObject<AnyToastData>;
	/** An element to position the toast against. */
	anchor?: Element | null | undefined;
	/**
	 * Determines which CSS `position` property to use.
	 * @default 'absolute'
	 */
	positionMethod?: "absolute" | "fixed" | undefined;
	/**
	 * Which side of the anchor element to align the toast against.
	 * May automatically change to avoid collisions.
	 * @default 'top'
	 */
	side?: Side | undefined;
	/**
	 * Distance between the anchor and the popup in pixels.
	 * Also accepts a function that returns the distance to read the dimensions of the anchor
	 * and positioner elements, along with its side and alignment.
	 * @default 0
	 */
	sideOffset?: number | OffsetFunction | undefined;
	/**
	 * How to align the popup relative to the specified side.
	 * @default 'center'
	 */
	align?: Align | undefined;
	/**
	 * Additional offset along the alignment axis in pixels.
	 * @default 0
	 */
	alignOffset?: number | OffsetFunction | undefined;
	/**
	 * An element or a rectangle that delimits the area that the popup is confined to.
	 * @default 'clipping-ancestors'
	 */
	collisionBoundary?: Boundary | undefined;
	/**
	 * Additional space to maintain from the edge of the collision boundary.
	 * @default 5
	 */
	collisionPadding?: Padding | undefined;
	/**
	 * Whether to maintain the popup in the viewport after the anchor element was scrolled out of
	 * view.
	 * @default false
	 */
	sticky?: boolean | undefined;
	/**
	 * Minimum distance to maintain between the arrow and the edges of the popup.
	 * @default 5
	 */
	arrowPadding?: number | undefined;
	/**
	 * Whether to disable the popup from tracking any layout shift of its positioning anchor.
	 * @default false
	 */
	disableAnchorTracking?: boolean | undefined;
	/** Determines how to handle collisions when positioning the popup. */
	collisionAvoidance?: CollisionAvoidance | undefined;
}

export interface ToastArrowProps extends Props<
	HTMLAttributes<HTMLDivElement>,
	ToastArrowState,
	HTMLDivElement
> {}

export type { ToastHandle as ToastManager };
