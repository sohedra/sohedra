/** What a popup's layer reads of its popup. */
export interface PortalPopupView {
	/** Whether the popup is mounted: its layer shows only then. */
	readonly mounted: boolean;
	/** Whether the popup is open: only then is a close request its layer gets passed on. */
	readonly open: boolean;
}
