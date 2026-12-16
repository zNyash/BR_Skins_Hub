// One lane of the optimizer's pool: takes one PNG job at a time and sends back the result.
import { runPngJob, type PngJob } from "./png-jobs";

self.onmessage = async ({ data }: MessageEvent<PngJob>) => {
	const out = await runPngJob(data);
	self.postMessage(out, { transfer: out ? [out.buffer] : [] });
};
