/** The event the threads send each other for a hot update, which only a dev server's page has. */
export const HMR = "sohedra:hmr";

export type HmrToMainThread =
	/** Update the main thread to the dev server's next build. */
	| { readonly t: "update" }
	| { readonly t: "loaded"; readonly url: string; readonly text: string }
	| { readonly t: "failed"; readonly url: string; readonly error: string };

export type HmrToBackground =
	| { readonly t: "load"; readonly url: string }
	| { readonly t: "updated"; readonly error?: string };
