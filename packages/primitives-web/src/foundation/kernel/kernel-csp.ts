// The Content Security Policy settings a CSPProvider gives the parts inside it that render inline
// `<style>` or `<script>` elements.

import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

/** What a CSPProvider passes to `CspStore`. */
export interface CspStoreProps {
	/** The nonce for inline `<style>` and `<script>` elements. */
	readonly nonce?: string | undefined;
	/** Whether parts leave their inline `<style>` elements out. */
	readonly disableStyleElements?: boolean | undefined;
}

/** Holds the Content Security Policy settings a CSPProvider sets for its descendants. */
export class CspStore {
	#props: () => CspStoreProps;

	constructor(props: () => CspStoreProps) {
		this.#props = props;
	}

	/** The nonce for inline `<style>` and `<script>` elements. */
	get nonce(): string | undefined {
		return this.#props().nonce;
	}

	/** Whether parts leave their inline `<style>` elements out. */
	get disableStyleElements(): boolean {
		return this.#props().disableStyleElements ?? false;
	}
}

/**
 * The Content Security Policy settings a part sits in: a CSPProvider sets its store. Outside one:
 * no nonce, style elements rendered.
 */
export const CspContext = defineContext<CspStore>("CSPProvider", {
	fallback: /* @__PURE__ */ new CspStore(() => ({})),
});
