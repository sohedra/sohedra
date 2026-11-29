<!--
  @component
  Provides a default Content Security Policy (CSP) configuration for Sohedra components that
  require inline `<style>` or `<script>` tags. Doesn't render its own HTML element.
-->
<script lang="ts">
	import { CspContext, CspStore } from "../../foundation/kernel/index.js";
	import type { CSPProviderProps } from "./csp-provider-types.js";

	// 1. Props
	let { nonce, disableStyleElements, children }: CSPProviderProps = $props();

	// 2. Store and context
	CspContext.set(new CspStore(() => ({ nonce, disableStyleElements })));
</script>

{@render children?.()}
