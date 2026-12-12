import satori from "satori";
import { initWasm, Resvg } from "@resvg/resvg-wasm";
// Inlined as data URLs so the server bundle carries them, with no file paths to resolve on Vercel.
import resvgWasm from "@resvg/resvg-wasm/index_bg.wasm?inline";
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff?inline";
import inter600 from "@fontsource/inter/files/inter-latin-600-normal.woff?inline";
import inter800 from "@fontsource/inter/files/inter-latin-800-normal.woff?inline";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

type Child = OgNode | string | null | false;
export type OgNode = {
	type: string;
	props: { style?: Record<string, unknown>; children?: Child | Child[]; [key: string]: unknown };
};

export function h(type: string, props: OgNode["props"]): OgNode {
	return { type, props };
}

const decode = (dataUrl: string) => Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");

const fonts = [
	{ name: "Inter", data: decode(inter400), weight: 400 as const, style: "normal" as const },
	{ name: "Inter", data: decode(inter600), weight: 600 as const, style: "normal" as const },
	{ name: "Inter", data: decode(inter800), weight: 800 as const, style: "normal" as const }
];

let ready: Promise<void> | null = null;

export async function renderPng(node: OgNode): Promise<Uint8Array> {
	ready ??= initWasm(decode(resvgWasm));
	await ready;
	// Satori's types expect React elements; plain { type, props } objects are what it reads.
	const svg = await satori(node as never, { width: OG_WIDTH, height: OG_HEIGHT, fonts });
	return new Resvg(svg).render().asPng();
}

export function pngResponse(png: Uint8Array, maxAge: number): Response {
	return new Response(png as BodyInit, {
		headers: {
			"content-type": "image/png",
			"cache-control": `public, max-age=${maxAge}, s-maxage=${maxAge}`
		}
	});
}
