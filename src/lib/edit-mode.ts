/**
 * The profile's Edit toggle. One setting per browser, for every profile it can edit, kept in a
 * cookie so the server already renders the right view (no flash of edit controls).
 */
export const EDIT_MODE_COOKIE = "profile_editing";

export function rememberEditMode(on: boolean) {
	document.cookie = `${EDIT_MODE_COOKIE}=${on ? "1" : "0"}; path=/; max-age=31536000; samesite=lax`;
}
