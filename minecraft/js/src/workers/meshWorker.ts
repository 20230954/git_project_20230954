import { World } from '../world/world';
import { Chunk, getChunkKey } from '../world/chunk';
import { meshChunkBuffers } from '../world/mesher';
import type { ChunkMeshBufferData } from '../world/mesher';
import type { ChunkSnapshot, WorkerRequest, WorkerResponse, WorkerScope } from './workerProtocol';

const workerScope = self as unknown as WorkerScope;
const terrainWorlds = new Map<number, World>();

function getTransferBuffer(view: ArrayBufferView): ArrayBuffer {
  if (!(view.buffer instanceof ArrayBuffer)) {
    throw new Error('워커 메시 데이터의 전송 가능한 ArrayBuffer를 찾을 수 없습니다.');
  }
  return view.buffer;
}

function createMesh(chunks: readonly ChunkSnapshot[], targetKey: string): ChunkMeshBufferData {
  const chunkMap = new Map<string, Chunk>();
  for (const snapshot of chunks) {
    const chunk = new Chunk(snapshot.chunkX, snapshot.chunkZ, snapshot.data);
    chunkMap.set(getChunkKey(snapshot.chunkX, snapshot.chunkZ), chunk);
  }
  const target = chunkMap.get(targetKey);
  if (!target) {
    throw new Error(`메시 대상 청크를 찾을 수 없습니다: ${targetKey}`);
  }
  return meshChunkBuffers(target, chunkMap);
}

function processRequest(request: WorkerRequest): WorkerResponse {
  if (request.type === 'generate') {
    let world = terrainWorlds.get(request.seed);
    if (!world) {
      world = new World(request.seed, 0);
      terrainWorlds.set(request.seed, world);
    }
    return {
      requestId: request.requestId,
      type: 'generated',
      data: world.generateChunkDataAt(request.chunkX, request.chunkZ),
    };
  }
  return {
    requestId: request.requestId,
    type: 'meshed',
    data: createMesh(request.chunks, request.targetKey),
  };
}

function getMeshTransferBuffers(data: ChunkMeshBufferData): Transferable[] {
  return [
    data.opaque.position,
    data.opaque.normal,
    data.opaque.color,
    data.opaque.uv,
    data.opaque.index,
    data.transparent.position,
    data.transparent.normal,
    data.transparent.color,
    data.transparent.uv,
    data.transparent.index,
  ].map(getTransferBuffer);
}

workerScope.onmessage = (event) => {
  const request = event.data;
  try {
    const response = processRequest(request);
    const transfer = response.type === 'generated'
      ? [getTransferBuffer(response.data)]
      : response.type === 'meshed'
        ? getMeshTransferBuffers(response.data)
        : [];
    workerScope.postMessage(response, transfer);
  } catch (error) {
    const response: WorkerResponse = {
      requestId: request.requestId,
      type: 'error',
      message: error instanceof Error ? error.message : String(error),
    };
    workerScope.postMessage(response, []);
  }
};
