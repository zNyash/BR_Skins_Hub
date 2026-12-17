import { describe, expect, it, vi } from "vitest";
import { createDrive, directDownloadUrl, getDriveFileId } from "./drive";

vi.mock("$lib/i18n/server", () => ({ tRequest: () => (key: string) => key }));

const config = { clientId: "cid", clientSecret: "secret", refreshToken: "rt", folderId: "SKINS" };

type Call = { url: string; init: RequestInit };

function fakeGoogle({
	folders = [] as { id: string }[],
	status = 200,
	meta = {} as Record<string, { mimeType: string; parents: string[] }>
} = {}) {
	const calls: Call[] = [];
	const fetchFn = vi.fn(async (input: string | URL | Request, init: RequestInit = {}) => {
		const url = String(input);
		calls.push({ url, init });
		if (status !== 200) return new Response("nope", { status });
		if (url.startsWith("https://oauth2.googleapis.com/token")) {
			return Response.json({ access_token: "AT", expires_in: 3600 });
		}
		if (url.includes("/upload/drive/v3/files")) {
			return new Response(null, { headers: { Location: "https://upload.example/session" } });
		}
		if (url.includes("/permissions")) return Response.json({ id: "perm" });
		if (url.startsWith("https://www.googleapis.com/drive/v3/files?q=")) {
			return Response.json({ files: folders });
		}
		const metaId = /\/files\/([^/?]+)\?fields=mimeType/.exec(url)?.[1];
		if (metaId && (!init.method || init.method === "GET")) {
			return meta[metaId] ? Response.json(meta[metaId]) : new Response("", { status: 404 });
		}
		if (url.startsWith("https://www.googleapis.com/drive/v3/files")) {
			return Response.json({ id: init.method === "POST" ? "NEW" : "x" });
		}
		throw new Error(`unexpected request ${url}`);
	});
	const find = (part: string) => calls.filter((c) => c.url.includes(part));
	return { fetchFn: fetchFn as unknown as typeof fetch, calls, find };
}

describe("getDriveFileId", () => {
	it("returns null for other hosts, look-alikes and junk", () => {
		expect(getDriveFileId("https://abc.ufs.sh/f/key")).toBeNull();
		expect(getDriveFileId("https://drive.google.com.evil.com/uc?id=abc")).toBeNull();
		expect(getDriveFileId("not a url")).toBeNull();
		expect(getDriveFileId("https://drive.google.com/drive/folders/xyz")).toBeNull();
	});
});

describe("directDownloadUrl", () => {
	it("turns any Drive file link into a usercontent link that skips the virus-scan page", () => {
		const direct = "https://drive.usercontent.google.com/download?id=abc&export=download&confirm=t";
		expect(directDownloadUrl("https://drive.google.com/uc?export=download&id=abc")).toBe(direct);
		expect(directDownloadUrl("https://drive.google.com/file/d/abc/view?usp=sharing")).toBe(direct);
	});

	it("leaves links with a resourcekey alone, since the usercontent link would drop it", () => {
		expect(
			directDownloadUrl("https://drive.google.com/file/d/abc/view?resourcekey=0-xyz")
		).toBeNull();
	});
});

describe("createDrive", () => {
	it("publishes a file inside a letter folder with anyone/reader and returns the uc link", async () => {
		const google = fakeGoogle({
			meta: {
				f1: { mimeType: "application/octet-stream", parents: ["A1"] },
				A1: { mimeType: "application/vnd.google-apps.folder", parents: ["SKINS"] }
			}
		});
		const link = await createDrive(config, google.fetchFn).publish("f1");
		expect(link).toBe("https://drive.google.com/uc?export=download&id=f1");
		const perm = google.find("/files/f1/permissions")[0];
		expect(JSON.parse(String(perm.init.body))).toEqual({ role: "reader", type: "anyone" });
	});

	it("refuses to publish a file outside the skins folder", async () => {
		const google = fakeGoogle({
			meta: {
				f1: { mimeType: "application/octet-stream", parents: ["OTHER"] },
				OTHER: { mimeType: "application/vnd.google-apps.folder", parents: ["ROOT"] }
			}
		});
		await expect(createDrive(config, google.fetchFn).publish("f1")).rejects.toMatchObject({
			status: 403
		});
		expect(google.find("/permissions")).toHaveLength(0);
	});

	const OSK = "application/octet-stream";
	const trashed = (google: ReturnType<typeof fakeGoogle>) =>
		google.calls.filter((c) => c.init.method === "PATCH");

	it("trashes a file in a letter folder inside skins", async () => {
		const google = fakeGoogle({
			meta: {
				f9: { mimeType: OSK, parents: ["A1"] },
				A1: { mimeType: "application/vnd.google-apps.folder", parents: ["SKINS"] }
			}
		});
		await createDrive(config, google.fetchFn).trash("https://drive.google.com/file/d/f9/view");
		const [patch] = trashed(google);
		expect(patch?.url).toBe("https://www.googleapis.com/drive/v3/files/f9");
		expect(JSON.parse(String(patch?.init.body))).toEqual({ trashed: true });
	});

	it("never trashes folders", async () => {
		const google = fakeGoogle({
			meta: { A1: { mimeType: "application/vnd.google-apps.folder", parents: ["SKINS"] } }
		});
		await createDrive(config, google.fetchFn).trash("https://drive.google.com/open?id=A1");
		expect(trashed(google)).toHaveLength(0);
	});

	it("leaves files outside the skins folder alone", async () => {
		const google = fakeGoogle({
			meta: {
				f9: { mimeType: OSK, parents: ["OTHER"] },
				OTHER: { mimeType: "application/vnd.google-apps.folder", parents: ["root"] }
			}
		});
		await createDrive(config, google.fetchFn).trash("https://drive.google.com/uc?id=f9");
		expect(trashed(google)).toHaveLength(0);
	});

	it("keeps a file that a kept link still points to, in any link form", async () => {
		const google = fakeGoogle({ meta: { f9: { mimeType: OSK, parents: ["SKINS"] } } });
		await createDrive(config, google.fetchFn).trash("https://drive.google.com/file/d/f9/view", [
			"https://example.com/other.osk",
			"https://drive.google.com/uc?export=download&id=f9"
		]);
		expect(google.calls).toHaveLength(0);
	});
});
