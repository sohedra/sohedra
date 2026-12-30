<script lang="ts" module>
	import { setLocale } from "../../../../src/index.js";

	// Lynx has no Intl, so an app brings its own, on both threads.
	setLocale({
		locale: "en-US",
		numberFormat: (locales, options) => new Intl.NumberFormat(locales, options),
	});
</script>

<script lang="ts">
	import NumberFieldPage, { type NumberPageProps } from "./number-field-page.svelte";

	let props: NumberPageProps = $props();
</script>

<NumberFieldPage {...props} />
