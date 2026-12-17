import type { ChunkMeshBufferData } from '../world/mesher';
import type { ChunkSnapshot, WorkerRequest, WorkerRequestPayload, WorkerResponse } from './workerProtocol';

interface PendingRequest {
  readonly resolve: (response: WorkerResponse) => void;
  readonly reject: (error: Error) => void;
}

interface WorkerSlot {
  readonly worker: Worker;
  busy: boolean;
}

interface QueuedRequest {
  readonly request: WorkerRequest;
  readonly transfer: Transferable[];
}

export class MeshWorkerPool {
  private readonly slots: WorkerSlot[] = [];
  private readonly pending = new Map<number, PendingRequest>();
  private readonly queue: QueuedRequest[] = [];
  private nextRequestId = 0;
  private closed = false;

  get pendingRequestCount(): number {
    return this.pending.size;
  }

  get isAvailable(): boolean {
    return !this.closed;
  }

  constructor(workerCount: number) {
    if (!Number.isInteger(workerCount) || workerCount < 1) {
      throw new RangeError(`워커 수는 양의 정수여야 합니다: ${workerCount}`);
    }
    try {
      for (let index = 0; index < workerCount; index += 1) {
        const worker = new Worker(new URL('./meshWorker.ts', import.meta.url), { type: 'module' });
        const slot = { worker, busy: false };
        this.slots.push(slot);
        worker.onmessage = (event: MessageEvent<WorkerResponse>) => this.handleMessage(slot, event.data);
        worker.onerror = (event: ErrorEvent) => this.failAll(new Error(event.message || '청크 워커가 예기치 않게 종료되었습니다.'));
        worker.onmessageerror = () => this.failAll(new Error('청크 워커 응답을 읽을 수 없습니다.'));
      }
    } catch (error) {
      this.failAll(error instanceof Error ? error : new Error(String(error)));
    }
  }

  generate(seed: number, chunkX: number, chunkZ: number): Promise<Uint8Array> {
    return this.enqueue({ type: 'generate', seed, chunkX, chunkZ }, []).then((response) => {
      if (response.type !== 'generated') {
        throw new Error(`지형 생성 워커의 잘못된 응답입니다: ${response.type}`);
      }
      return response.data;
    });
  }

  mesh(targetKey: string, chunks: readonly ChunkSnapshot[]): Promise<ChunkMeshBufferData> {
    const copies = chunks.map((snapshot) => ({
      chunkX: snapshot.chunkX,
      chunkZ: snapshot.chunkZ,
      data: snapshot.data.slice(),
    }));
    const transfer = copies.map((snapshot) => {
      if (!(snapshot.data.buffer instanceof ArrayBuffer)) {
        throw new Error('청크 스냅샷의 전송 가능한 ArrayBuffer를 찾을 수 없습니다.');
      }
      return snapshot.data.buffer;
    });
    return this.enqueue({ type: 'mesh', targetKey, chunks: copies }, transfer).then((response) => {
      if (response.type !== 'meshed') {
        throw new Error(`메시 워커의 잘못된 응답입니다: ${response.type}`);
      }
      return response.data;
    });
  }

  dispose(): void {
    if (this.closed) {
      return;
    }
    this.failAll(new Error('청크 워커 풀이 종료되었습니다.'));
  }

  private enqueue(
    payload: WorkerRequestPayload,
    transfer: Transferable[],
  ): Promise<WorkerResponse> {
    if (this.closed) {
      return Promise.reject(new Error('청크 워커 풀이 사용할 수 없습니다.'));
    }
    const requestId = this.nextRequestId;
    this.nextRequestId += 1;
    const request = { ...payload, requestId } as WorkerRequest;
    return new Promise<WorkerResponse>((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject });
      this.queue.push({ request, transfer });
      this.pump();
    });
  }

  private pump(): void {
    for (const slot of this.slots) {
      if (slot.busy) {
        continue;
      }
      const queued = this.queue.shift();
      if (!queued) {
        return;
      }
      slot.busy = true;
      try {
        slot.worker.postMessage(queued.request, queued.transfer);
      } catch (error) {
        this.failAll(error instanceof Error ? error : new Error(String(error)));
        return;
      }
    }
  }

  private handleMessage(slot: WorkerSlot, response: WorkerResponse): void {
    const pending = this.pending.get(response.requestId);
    if (!pending) {
      this.failAll(new Error(`요청하지 않은 워커 응답을 받았습니다: ${response.requestId}`));
      return;
    }
    this.pending.delete(response.requestId);
    slot.busy = false;
    if (response.type === 'error') {
      pending.reject(new Error(response.message));
    } else {
      pending.resolve(response);
    }
    this.pump();
  }

  private failAll(error: Error): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    for (const slot of this.slots) {
      slot.worker.terminate();
    }
    this.slots.length = 0;
    this.queue.length = 0;
    for (const pending of this.pending.values()) {
      pending.reject(error);
    }
    this.pending.clear();
  }
}
