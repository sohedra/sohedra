declare module "svelte/internal/client";
declare module "svelte/internal/server";
declare module "*/svelte/src/index-server.js";
declare module "*/svelte/src/internal/flags/index.js" {
	export function enable_async_mode_flag(): void;
	export function disable_async_mode_flag(): void;
}
