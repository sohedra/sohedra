/** How a binding hears its event: bubbling, catching, capturing, or from anywhere. */
export type EventBindType =
	| "bindEvent"
	| "catchEvent"
	| "capture-bind"
	| "capture-catch"
	| "global-bindEvent";
