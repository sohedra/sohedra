import type { LocaleService, NumberFormatOptions } from "../kernel/index.js";

/**
 * Formats `value` with the platform's number formatter for `locales` (forwarded untouched) and
 * `options`. `null` formats as `""`.
 */
export function formatNumber(
	locale: LocaleService,
	value: number | null,
	locales?: unknown,
	options?: NumberFormatOptions,
): string {
	if (value == null) {
		return "";
	}
	return locale.numberFormat(locales, options).format(value);
}
