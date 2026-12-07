import { decodePage, type GpuPage } from './ktx.js';

const scope = self as unknown as DedicatedWorkerGlobalScope;
scope.onmessage = async ({ data }: { data: { buffer: ArrayBuffer; page: GpuPage } }): Promise<void> => {
	try {
		const blocks = await decodePage(data.buffer, data.page);
		scope.postMessage(blocks, [blocks.buffer]);
	} catch (error) {
		scope.postMessage(String(error));
	}
};
