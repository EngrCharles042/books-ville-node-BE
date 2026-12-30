import { deflateSync, inflateSync } from 'node:zlib';

export const compressBookData = (data: Buffer): Buffer => deflateSync(data, { level: 9 });
export const decompressBookData = (data: Buffer): Buffer => inflateSync(data);
