import type { Snippet } from "svelte";

/** The state of CSPProvider, which renders no element. */
interface CspProviderState {}

export type { CspProviderState as CSPProviderState };

/** The props of CSPProvider. */
export interface CSPProviderProps {
	/** The content the settings apply to. */
	children?: Snippet | undefined;
	/** The nonce value to apply to inline `<style>` and `<script>` tags. */
	nonce?: string | undefined;
	/**
	 * Whether inline `<style>` elements created by Sohedra components should not be rendered.
	 * Instead, components must specify the CSS styles via custom class names or other methods.
	 * @default false
	 */
	disableStyleElements?: boolean | undefined;
}
