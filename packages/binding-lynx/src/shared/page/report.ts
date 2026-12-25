import type { CommonLynx } from "../lynx/lynx.ts";

type ReportLynx = Pick<CommonLynx, "reportError">;

export function reportTo(lynx: ReportLynx, error: unknown): void {
	lynx.reportError(error instanceof Error ? error : String(error));
}

/** Runs `step`; what it throws is reported. */
export function guard(lynx: ReportLynx, step: () => void): void {
	try {
		step();
	} catch (error) {
		reportTo(lynx, error);
	}
}
