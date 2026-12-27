<!-- The toasts, the newest in front, so drawn last: a finger on them spreads them. -->
<script lang="ts">
	import { Toast } from "@sohedra/primitives-lynx/toast";

	const manager = Toast.useToastManager();
</script>

{#each [...manager.toasts].reverse() as toast (toast.id)}
	<Toast.Root {toast} class="toast">
		<Toast.Content class="toast-content">
			<view style="flex: 1">
				<Toast.Title style="font-weight: bold; color: #ffffff" />
				<Toast.Description style="color: #d4d4d4" />
			</view>
			<Toast.Action class="toast-button" />
			<Toast.Close class="toast-button" accessibility-label="Close"
				><text style="color: #ffffff">×</text></Toast.Close
			>
		</Toast.Content>
	</Toast.Root>
{/each}

<style>
	:global(.toast) {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		border-radius: 12px;
		background-color: #262626;
		opacity: 1;
		transform: translateX(var(--toast-swipe-movement-x))
			translateY(calc(var(--toast-swipe-movement-y) + var(--toast-index) * -10px));
		transition:
			transform 250ms ease-out,
			opacity 250ms ease-out;
	}
	:global(.toast.ui-expanded) {
		transform: translateX(var(--toast-swipe-movement-x))
			translateY(
				calc(var(--toast-swipe-movement-y) - var(--toast-offset-y) - var(--toast-index) * 8px)
			);
	}
	:global(.toast.ui-limited) {
		opacity: 0;
	}
	:global(.toast.ui-starting-style),
	:global(.toast.ui-ending-style) {
		opacity: 0;
		transform: translateY(100px);
	}
	:global(.toast.ui-ending-style.ui-swipe-direction-right) {
		transform: translateX(400px);
	}
	:global(.toast-content) {
		display: flex;
		flex-direction: row;
		align-items: center;
		padding: 16px;
	}
	:global(.toast-button) {
		padding: 10px;
	}
	:global(.toast-button text) {
		color: #ffffff;
	}
</style>
