<!-- Adds `toasts` in a pre-effect once `active`. -->
<script lang="ts">
	import { Toast, type ToastManagerAddOptions } from "#lib/components/toast/index.js";

	let { active, toasts }: { active: boolean; toasts: ToastManagerAddOptions<object>[] } = $props();

	const { add } = Toast.useToastManager();

	$effect.pre(() => {
		if (active) {
			toasts.forEach((toast) => add(toast));
		}
	});
</script>
