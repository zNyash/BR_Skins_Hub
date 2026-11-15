type Nav = { platform?: string; userAgentData?: { platform?: string } };

/**
 * The modifier for shortcuts like Ctrl+Enter: "⌘" on Apple devices, "Ctrl" elsewhere. Pass
 * `navigator` in the browser; without one (on the server) it's "Ctrl".
 */
export function modKey(nav?: Nav): "⌘" | "Ctrl" {
	const platform = nav?.userAgentData?.platform || nav?.platform || "";
	return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘" : "Ctrl";
}
