import type { CSPProviderProps, CSPProviderState } from "./csp-provider-types.js";
import CSPProviderComponent from "./csp-provider.svelte";

/**
 * Provides a default Content Security Policy (CSP) configuration for Sohedra components that
 * require inline `<style>` or `<script>` tags. Doesn't render its own HTML element.
 */
export const CSPProvider = CSPProviderComponent;
export declare namespace CSPProvider {
	export type State = CSPProviderState;
	export type Props = CSPProviderProps;
}
