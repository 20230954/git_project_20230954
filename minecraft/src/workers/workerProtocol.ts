import type { ChunkMeshBufferData } from '../world/mesher';

export interface ChunkSnapshot {
  readonly chunkX: number;
  readonly chunkZ: number;
  readonly data: Uint8Array;
}

interface WorkerRequestBase {
  readonly requestId: number;
}

export type WorkerRequest =
  | (WorkerRequestBase & { readonly type: 'generate'; readonly seed: number; readonly chunkX: number; readonly chunkZ: number })
  | (WorkerRequestBase & { readonly type: 'mesh'; readonly chunks: readonly ChunkSnapshot[]; readonly targetKey: string });

export type WorkerRequestPayload =
  | { readonly type: 'generate'; readonly seed: number; readonly chunkX: number; readonly chunkZ: number }
  | { readonly type: 'mesh'; readonly chunks: readonly ChunkSnapshot[]; readonly targetKey: string };

export type WorkerResponse =
  | (WorkerRequestBase & { readonly type: 'generated'; readonly data: Uint8Array })
  | (WorkerRequestBase & { readonly type: 'meshed'; readonly data: ChunkMeshBufferData })
  | (WorkerRequestBase & { readonly type: 'error'; readonly message: string });

export interface WorkerScope {
  onmessage: ((event: MessageEvent<WorkerRequest>) => void) | null;
  postMessage(message: WorkerResponse, transfer: Transferable[]): void;
}
