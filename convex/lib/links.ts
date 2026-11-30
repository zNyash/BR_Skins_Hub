// Only `/file/d/<id>` links are converted: `open?id=` links can be folders.
export function directDriveLink(url: string): string {
	if (!URL.canParse(url)) return url;
	const { hostname, pathname } = new URL(url);
	if (hostname !== "drive.google.com") return url;

	const id = /^\/file\/d\/([^/]+)/.exec(pathname)?.[1];
	return id ? `https://drive.google.com/uc?export=download&id=${id}` : url;
}
