type Nav = { platform?: string; userAgentData?: { platform?: string } };

export function modKey(nav?: Nav): "⌘" | "Ctrl" {
	const platform = nav?.userAgentData?.platform || nav?.platform || "";
	return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘" : "Ctrl";
}
