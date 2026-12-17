// [NEW] 시드 지형 생성, 청크 스트리밍, dirty 리메싱 큐를 관리한다.
import { BiomeId, BlockId, BEACH_HEIGHT_RANGE, BIOME_NOISE_SCALE, CACTUS_CHANCE_PER_THOUSAND, CACTUS_MAX_HEIGHT, CAVE_CHAMBER_THRESHOLD, CAVE_MIN_Y, CAVE_SURFACE_CLEARANCE, CAVE_TUNNEL_THRESHOLD, CHUNK_DEPTH, CHUNK_HEIGHT, CHUNK_VOLUME, CHUNK_WIDTH, DESERT_HUMIDITY_LIMIT, DESERT_TEMPERATURE_THRESHOLD, MAX_RENDER_DISTANCE_CHUNKS, MAX_TERRAIN_HEIGHT, MIN_RENDER_DISTANCE_CHUNKS, MIN_TERRAIN_HEIGHT, MOUNTAIN_SNOWLINE, ORE_COAL_MAX_Y, ORE_DIAMOND_MAX_Y, ORE_IRON_MAX_Y, RENDER_DISTANCE_CHUNKS, SEA_LEVEL, TAIGA_HUMIDITY_THRESHOLD, TAIGA_TEMPERATURE_LIMIT, TERRAIN_SOIL_DEPTH, TREE_CANOPY_RADIUS, TREE_CANDIDATE_MARGIN, TREE_CELL_SIZE, TREE_CHANCE_PER_THOUSAND, WORLD_SEED } from '../engine/constants'; // [NEW] 지형·기후·동굴·광맥 생성 설정을 공유한다.
import { PerlinNoise2D, PerlinNoise3D, sampleFbm2D, sampleFbm3D } from '../engine/noise'; // [NEW] 2D 기후와 3D 지하 형상을 결정론적으로 생성한다.
import { Chunk, getChunkKey, worldToLocalBlockPosition } from './chunk'; // [NEW] 청크 데이터를 관리하고 월드 블록 좌표를 변환한다.

// [NEW] 청크 로드 큐의 항목과 거리 정렬값을 타입으로 고정한다.
interface PendingChunk { // [NEW] 아직 생성하지 않은 청크 요청이다.
  readonly chunkX: number; // [NEW] 요청할 청크 x 좌표다.
  readonly chunkZ: number; // [NEW] 요청할 청크 z 좌표다.
  readonly distanceSquared: number; // [NEW] 플레이어로부터의 제곱 거리를 저장한다.
} // [NEW] 대기 청크 타입을 끝낸다.

// [NEW] 바이옴 분류에 사용하는 온도와 습도를 정규화해 보관한다.
export interface BiomeClimate { // [NEW] 월드 좌표에서 계산한 2D 기후 표본이다.
  readonly temperature: number; // [NEW] 0은 한랭, 1은 고온 기후를 나타낸다.
  readonly humidity: number; // [NEW] 0은 건조, 1은 다습한 기후를 나타낸다.
} // [NEW] 기후 타입을 끝낸다.

// [NEW] 변경된 블록만 16비트 인덱스와 8비트 블록 ID로 직렬화한다.
export interface ChunkBlockDeltas { // [NEW] 수정된 청크 하나의 희소 변경 내역이다.
  readonly chunkX: number; // [NEW] 변경 청크의 월드 x 좌표다.
  readonly chunkZ: number; // [NEW] 변경 청크의 월드 z 좌표다.
  readonly indices: Uint16Array; // [NEW] 청크 데이터 배열에서 수정된 블록의 선형 인덱스다.
  readonly blockIds: Uint8Array; // [NEW] 인덱스와 같은 위치에 대응하는 새 블록 ID다.
} // [NEW] 청크 변경 델타 타입을 끝낸다.

export interface ChunkGenerationRequest {
  readonly chunkX: number;
  readonly chunkZ: number;
  readonly epoch: number;
}

// [NEW] 결정론적 격자 해시로 지형 시드와 독립적인 나무 위치를 만든다.
function hash2D(x: number, z: number, seed: number): number { // [NEW] 같은 월드 셀은 언제나 같은 정수 해시를 반환한다.
  let value = Math.imul(x ^ seed, 0x45d9f3b); // [NEW] x좌표와 시드를 섞어 첫 해시를 만든다.
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b); // [NEW] 첫 번째 비트 혼합을 적용한다.
  value = Math.imul(value ^ z, 0x45d9f3b); // [NEW] z좌표를 추가로 섞는다.
  return (value ^ (value >>> 16)) >>> 0; // [NEW] 부호 없는 32비트 해시로 반환한다.
} // [NEW] 월드 해시 함수를 끝낸다.

// [NEW] 지형과 청크의 생성·로드·언로드 및 리메싱 요청을 맡는다.
export class World { // [NEW] 현재 시야 안의 청크와 월드 시드를 관리한다.
  readonly chunks = new Map<string, Chunk>(); // [NEW] mesher가 인접 청크 경계를 조회할 공유 맵이다.
  private readonly modifiedBlocksByChunk = new Map<string, Map<number, BlockId>>(); // [NEW] 절차 생성과 다른 블록값만 청크별로 희소 보관한다.
  private readonly noise: PerlinNoise2D; // [NEW] 모든 청크가 공유하는 결정론적 노이즈 샘플러다.
  private readonly temperatureNoise: PerlinNoise2D; // [NEW] 전역 온도 분포를 생성하는 독립 2D 노이즈다.
  private readonly humidityNoise: PerlinNoise2D; // [NEW] 전역 습도 분포를 생성하는 독립 2D 노이즈다.
  private readonly caveNoise: PerlinNoise3D; // [NEW] 얇은 3D 동굴 터널을 생성하는 필드다.
  private readonly chamberNoise: PerlinNoise3D; // [NEW] 넓은 지하 공동을 분리해 생성하는 필드다.
  private readonly coalNoise: PerlinNoise3D; // [NEW] 석탄 광맥의 전역 3D 분포다.
  private readonly ironNoise: PerlinNoise3D; // [NEW] 철 광맥의 전역 3D 분포다.
  private readonly diamondNoise: PerlinNoise3D; // [NEW] 희귀 다이아몬드 광맥의 전역 3D 분포다.
  private pendingLoads: PendingChunk[] = []; // [NEW] 가까운 청크부터 프레임별로 생성할 요청 목록이다.
  private pendingLoadIndex = 0; // [NEW] 다음에 생성할 대기 청크의 위치다.
  private dirtyQueue: string[] = []; // [NEW] 리메싱이 필요한 청크 키의 FIFO 큐다.
  private dirtyQueueIndex = 0; // [NEW] dirty 큐에서 다음에 확인할 위치다.
  private readonly dirtyChunkKeys = new Set<string>(); // [NEW] 중복 리메싱 요청을 방지한다.
  private unloadedQueue: string[] = []; // [NEW] 장면에서 제거할 언로드 청크 키를 전달한다.
  private unloadedQueueIndex = 0; // [NEW] 언로드 큐에서 다음에 읽을 위치다.
  private centerChunkX: number | null = null; // [NEW] 마지막 스트리밍 중심의 x 좌표다.
  private centerChunkZ: number | null = null; // [NEW] 마지막 스트리밍 중심의 z 좌표다.
  private readonly pendingGenerationEpochs = new Map<string, number>();
  private readonly chunkRevisions = new Map<string, number>();
  private revisionSequence = 0;
  private streamingEpoch = 0;
  renderDistanceChunks: number;

  constructor(readonly seed = WORLD_SEED, renderDistanceChunks = RENDER_DISTANCE_CHUNKS) { // [NEW] 시드와 청크 반경을 설정한다.
    if (!Number.isInteger(renderDistanceChunks) || renderDistanceChunks < 0) { // [NEW] 음수나 실수 청크 반경으로 로드 범위가 깨지지 않게 검사한다.
      throw new RangeError(`렌더 거리는 0 이상의 정수 청크여야 합니다: ${renderDistanceChunks}`); // [NEW] 잘못된 월드 설정을 명확히 알린다.
    } // [NEW] 렌더 거리 검사를 끝낸다.
    this.renderDistanceChunks = renderDistanceChunks;
    this.noise = new PerlinNoise2D(seed); // [NEW] 월드 전체에서 재사용할 시드 노이즈를 한 번만 생성한다.
    this.temperatureNoise = new PerlinNoise2D(seed ^ 0x13a5ba1); // [NEW] 지형 높이와 독립적인 온도장을 만든다.
    this.humidityNoise = new PerlinNoise2D(seed ^ 0x27d4eb2d); // [NEW] 온도장과 독립적인 습도장을 만든다.
    this.caveNoise = new PerlinNoise3D(seed ^ 0x5f356495); // [NEW] 터널 노이즈의 시드를 월드 시드에서 파생한다.
    this.chamberNoise = new PerlinNoise3D(seed ^ 0x1b873593); // [NEW] 큰 공동이 터널과 다른 위치에 생기게 한다.
    this.coalNoise = new PerlinNoise3D(seed ^ 0x6a09e667); // [NEW] 석탄 광맥의 월드 시드를 고정한다.
    this.ironNoise = new PerlinNoise3D(seed ^ 0x3c6ef372); // [NEW] 철 광맥의 월드 시드를 고정한다.
    this.diamondNoise = new PerlinNoise3D(seed ^ 0x510e527f); // [NEW] 희귀 광맥의 월드 시드를 고정한다.
  } // [NEW] 월드 생성자를 끝낸다.

  // [NEW] 호출자가 상태 안내를 갱신할 수 있도록 현재 로드 수를 제공한다.
  get loadedChunkCount(): number { // [NEW] 메모리 안에 존재하는 청크 개수를 반환한다.
    return this.chunks.size; // [NEW] 로드된 청크 맵 크기를 제공한다.
  } // [NEW] 로드 수 조회를 끝낸다.

  // [NEW] 로드 요청 큐가 남아 있는지 확인한다.
  get isStreaming(): boolean { // [NEW] 초기 주변 청크 생성 중임을 HUD에 알릴 때 사용한다.
    return this.pendingLoadIndex < this.pendingLoads.length || this.pendingGenerationEpochs.size > 0;
  } // [NEW] 스트리밍 상태 조회를 끝낸다.

  setRenderDistanceChunks(distance: number): void {
    if (!Number.isInteger(distance) || distance < MIN_RENDER_DISTANCE_CHUNKS || distance > MAX_RENDER_DISTANCE_CHUNKS) {
      throw new RangeError(`렌더 거리는 ${MIN_RENDER_DISTANCE_CHUNKS}~${MAX_RENDER_DISTANCE_CHUNKS}청크 범위의 정수여야 합니다: ${distance}`);
    }
    if (distance === this.renderDistanceChunks) {
      return;
    }
    this.renderDistanceChunks = distance;
    if (this.centerChunkX !== null && this.centerChunkZ !== null) {
      this.rebuildPendingLoads(this.centerChunkX, this.centerChunkZ);
    }
  }

  // [NEW] 월드 좌표의 독립적인 2D 노이즈에서 온도와 습도를 계산한다.
  getClimateAt(worldX: number, worldZ: number): BiomeClimate { // [NEW] 청크 경계에서도 같은 위치에 같은 기후를 반환한다.
    const temperatureField = sampleFbm2D(this.temperatureNoise, worldX * BIOME_NOISE_SCALE, worldZ * BIOME_NOISE_SCALE, 4, 0.55, 2); // [NEW] 넓은 지역 온도를 만드는 2D fBM이다.
    const humidityField = sampleFbm2D(this.humidityNoise, worldX * BIOME_NOISE_SCALE, worldZ * BIOME_NOISE_SCALE, 4, 0.55, 2); // [NEW] 별도 시드로 습도와 온도의 상관을 줄인다.
    return { temperature: this.clampClimate(0.5 + temperatureField * 0.5), humidity: this.clampClimate(0.5 + humidityField * 0.5) }; // [NEW] 두 기후 변수를 0~1 범위로 반환한다.
  } // [NEW] 기후 표본 계산을 끝낸다.

  // [NEW] 온도와 습도 조합을 평원·사막·타이가 바이옴으로 분류한다.
  getBiomeAt(worldX: number, worldZ: number): BiomeId { // [NEW] 같은 월드 위치는 항상 같은 바이옴을 가진다.
    const climate = this.getClimateAt(worldX, worldZ); // [NEW] 분류에 필요한 온도와 습도를 읽는다.
    if (climate.temperature >= DESERT_TEMPERATURE_THRESHOLD && climate.humidity <= DESERT_HUMIDITY_LIMIT) { // [NEW] 덥고 건조한 위치인지 확인한다.
      return BiomeId.Desert; // [NEW] 모래와 선인장이 있는 사막으로 분류한다.
    } // [NEW] 사막 분류를 끝낸다.
    if (climate.temperature <= TAIGA_TEMPERATURE_LIMIT || (climate.temperature < 0.56 && climate.humidity >= TAIGA_HUMIDITY_THRESHOLD)) { // [NEW] 서늘하거나 서늘하고 습한 위치인지 확인한다.
      return BiomeId.Taiga; // [NEW] 침엽수와 산악 지형이 있는 타이가로 분류한다.
    } // [NEW] 타이가 분류를 끝낸다.
    return BiomeId.Plains; // [NEW] 나머지 온난 기후는 초원·평원으로 만든다.
  } // [NEW] 바이옴 조회를 끝낸다.

  // [NEW] 지형 노이즈와 바이옴에 맞춰 월드 표면 높이를 결정한다.
  getSurfaceHeight(worldX: number, worldZ: number): number { // [NEW] 청크 좌표와 무관하게 같은 위치의 고도를 반환한다.
    return this.getSurfaceHeightForBiome(worldX, worldZ, this.getBiomeAt(worldX, worldZ)); // [NEW] 시작 위치 조회와 청크 생성이 같은 프로파일을 쓴다.
  } // [NEW] 지표 높이 조회를 끝낸다.

  // [NEW] 기후 바이옴마다 평탄도와 능선 높이가 다른 표면을 만든다.
  private getSurfaceHeightForBiome(worldX: number, worldZ: number, biome: BiomeId): number { // [NEW] 한 열에서 이미 분류한 바이옴을 재사용한다.
    const continentalNoise = sampleFbm2D(this.noise, worldX * 0.006, worldZ * 0.006, 5, 0.52, 2); // [NEW] 넓은 대륙 형태를 만드는 저주파 노이즈다.
    const hillNoise = sampleFbm2D(this.noise, worldX * 0.018, worldZ * 0.018, 4, 0.5, 2); // [NEW] 중간 크기 언덕과 계곡 노이즈다.
    const detailNoise = sampleFbm2D(this.noise, worldX * 0.055, worldZ * 0.055, 2, 0.5, 2); // [NEW] 지표에 작은 굴곡을 더하는 세부 노이즈다.
    const ridgeNoise = 1 - Math.abs(hillNoise); // [NEW] 노이즈 골짜기 양쪽을 봉우리로 바꾼 능선 신호다.
    let elevation: number; // [NEW] 바이옴별 지형식을 선택할 고도 누산값이다.
    if (biome === BiomeId.Desert) { // [NEW] 사막은 넓고 완만한 모래 평지를 만든다.
      elevation = SEA_LEVEL + 5 + continentalNoise * 8 + hillNoise * 4 + detailNoise * 2; // [NEW] 사막 내륙을 해수면 위로 올려 모래 언덕과 선인장 지대를 만든다.
    } else if (biome === BiomeId.Taiga) { // [NEW] 타이가는 강한 능선과 높은 고도를 가진다.
      elevation = SEA_LEVEL - 8 + continentalNoise * 17 + ridgeNoise * 15 + detailNoise * 2; // [NEW] 산악 능선과 골짜기를 넓은 스케일로 합성한다.
    } else { // [NEW] 평원은 완만한 언덕과 작은 굴곡을 가진다.
      elevation = SEA_LEVEL - 6 + continentalNoise * 14 + ridgeNoise * 7 + detailNoise * 2; // [NEW] 해수면 주변의 초원 높낮이를 만든다.
    } // [NEW] 바이옴 고도 분기를 끝낸다.
    return Math.max(MIN_TERRAIN_HEIGHT, Math.min(MAX_TERRAIN_HEIGHT, Math.round(elevation))); // [NEW] 지층과 청크 높이에 맞춰 지표를 제한한다.
  } // [NEW] 바이옴 표면 높이 계산을 끝낸다.

  // [NEW] 수치 오차나 노이즈 진폭 차이가 바이옴 임계값을 벗어나지 않게 제한한다.
  private clampClimate(value: number): number { // [NEW] 기후 출력 범위를 0~1로 유지한다.
    return Math.max(0, Math.min(1, value)); // [NEW] 온도와 습도를 정규화한다.
  } // [NEW] 기후 제한 함수를 끝낸다.

  // [NEW] 카메라가 이동한 청크를 기준으로 로드 범위를 갱신한다.
  updateStreaming(centerX: number, centerZ: number): void { // [NEW] 매 프레임 호출해도 중심이 그대로면 로드 목록을 다시 만들지 않는다.
    if (!Number.isInteger(centerX) || !Number.isInteger(centerZ)) { // [NEW] 청크 중심이 정수 월드 좌표인지 확인한다.
      throw new RangeError('스트리밍 중심은 정수 청크 좌표여야 합니다.'); // [NEW] 잘못된 호출을 조용히 무시하지 않는다.
    } // [NEW] 중심 좌표 검사를 끝낸다.
    if (centerX !== this.centerChunkX || centerZ !== this.centerChunkZ) { // [NEW] 플레이어가 다른 청크로 이동했는지 확인한다.
      this.centerChunkX = centerX; // [NEW] 새 스트리밍 중심의 x를 저장한다.
      this.centerChunkZ = centerZ; // [NEW] 새 스트리밍 중심의 z를 저장한다.
      this.rebuildPendingLoads(centerX, centerZ); // [NEW] 반경을 벗어난 청크를 내리고 가까운 청크 요청을 다시 만든다.
    } // [NEW] 중심 변경 분기를 끝낸다.
  } // [NEW] 스트리밍 갱신을 끝낸다.

  takePendingChunkRequest(): ChunkGenerationRequest | undefined {
    while (this.pendingLoadIndex < this.pendingLoads.length) {
      const request = this.pendingLoads[this.pendingLoadIndex];
      this.pendingLoadIndex += 1;
      if (!request) {
        throw new Error('대기 청크 큐에서 요청을 찾을 수 없습니다.');
      }
      const key = getChunkKey(request.chunkX, request.chunkZ);
      if (this.chunks.has(key) || this.pendingGenerationEpochs.has(key)) {
        continue;
      }
      this.pendingGenerationEpochs.set(key, this.streamingEpoch);
      if (this.pendingLoadIndex >= this.pendingLoads.length) {
        this.pendingLoads.length = 0;
        this.pendingLoadIndex = 0;
      }
      return { chunkX: request.chunkX, chunkZ: request.chunkZ, epoch: this.streamingEpoch };
    }
    this.pendingLoads.length = 0;
    this.pendingLoadIndex = 0;
    return undefined;
  }

  addGeneratedChunk(request: ChunkGenerationRequest, data: Uint8Array): boolean {
    if (data.length !== CHUNK_VOLUME) {
      throw new RangeError(`생성된 청크 데이터 크기가 올바르지 않습니다: ${data.length}`);
    }
    const key = getChunkKey(request.chunkX, request.chunkZ);
    if (this.pendingGenerationEpochs.get(key) !== request.epoch || request.epoch !== this.streamingEpoch) {
      return false;
    }
    this.pendingGenerationEpochs.delete(key);
    if (this.chunks.has(key) || this.centerChunkX === null || this.centerChunkZ === null) {
      return false;
    }
    const deltaX = request.chunkX - this.centerChunkX;
    const deltaZ = request.chunkZ - this.centerChunkZ;
    if (deltaX * deltaX + deltaZ * deltaZ > this.renderDistanceChunks * this.renderDistanceChunks) {
      return false;
    }
    const chunk = new Chunk(request.chunkX, request.chunkZ, data);
    this.applyStoredDeltas(chunk);
    this.chunks.set(key, chunk);
    this.markChunkAndNeighborsDirty(request.chunkX, request.chunkZ);
    return true;
  }

  failChunkGeneration(request: ChunkGenerationRequest): void {
    const key = getChunkKey(request.chunkX, request.chunkZ);
    if (this.pendingGenerationEpochs.get(key) === request.epoch) {
      this.pendingGenerationEpochs.delete(key);
    }
  }

  isChunkGenerationRequestPending(request: ChunkGenerationRequest): boolean {
    const key = getChunkKey(request.chunkX, request.chunkZ);
    return request.epoch === this.streamingEpoch && this.pendingGenerationEpochs.get(key) === request.epoch;
  }

  generateChunkDataAt(chunkX: number, chunkZ: number): Uint8Array {
    if (!Number.isInteger(chunkX) || !Number.isInteger(chunkZ)) {
      throw new RangeError(`청크 좌표는 정수여야 합니다: (${chunkX}, ${chunkZ})`);
    }
    return this.generateChunk(chunkX, chunkZ).data;
  }

  getChunkRevision(key: string): number | undefined {
    return this.chunkRevisions.get(key);
  }

  // [NEW] 청크 키를 받아 로드된 데이터가 있는지 조회한다.
  getChunk(key: string): Chunk | undefined { // [NEW] main.ts가 dirty 청크를 메싱할 때 사용한다.
    return this.chunks.get(key); // [NEW] 맵의 청크 또는 미로드 상태를 반환한다.
  } // [NEW] 청크 조회를 끝낸다.

  // [NEW] 플레이어 물리가 월드 좌표에서 충돌과 물 블록을 같은 규칙으로 조회한다.
  getBlockAt(worldX: number, worldY: number, worldZ: number): BlockId { // [NEW] 청크 경계와 음수 좌표를 포함한 블록 ID를 돌려준다.
    if (!Number.isFinite(worldX) || !Number.isFinite(worldY) || !Number.isFinite(worldZ)) { // [NEW] 유효하지 않은 좌표가 잘못된 청크 키를 만들지 않게 검사한다.
      throw new RangeError(`월드 블록 좌표가 유효하지 않습니다: (${worldX}, ${worldY}, ${worldZ})`); // [NEW] 호출 오류를 조용히 빈 공간으로 처리하지 않는다.
    } // [NEW] 좌표 유효성 검사를 끝낸다.
    const blockY = Math.floor(worldY); // [NEW] 소수 높이를 포함한 충돌 좌표를 블록 칸으로 바꾼다.
    if (blockY < 0) { // [NEW] 세계 아래쪽 경계를 막는다.
      return BlockId.Bedrock; // [NEW] y=0 기반암 아래로 추락하지 않게 한다.
    } // [NEW] 아래쪽 월드 경계 처리를 끝낸다.
    if (blockY >= CHUNK_HEIGHT) { // [NEW] 단일 수직 청크의 위쪽 경계를 확인한다.
      return BlockId.Air; // [NEW] 월드 위쪽은 막지 않는다.
    } // [NEW] 위쪽 월드 경계 처리를 끝낸다.
    const blockX = Math.floor(worldX); // [NEW] 월드 x를 정수 복셀 좌표로 고정한다.
    const blockZ = Math.floor(worldZ); // [NEW] 월드 z를 정수 복셀 좌표로 고정한다.
    const chunkX = Math.floor(blockX / CHUNK_WIDTH); // [NEW] 음수 좌표도 포함해 x 청크 번호를 계산한다.
    const chunkZ = Math.floor(blockZ / CHUNK_DEPTH); // [NEW] 음수 좌표도 포함해 z 청크 번호를 계산한다.
    const chunk = this.chunks.get(getChunkKey(chunkX, chunkZ)); // [NEW] 객체 좌표 변환을 만들지 않고 해당 청크를 찾는다.
    return chunk?.getBlock(blockX - chunkX * CHUNK_WIDTH, blockY, blockZ - chunkZ * CHUNK_DEPTH) ?? BlockId.Air; // [NEW] 로컬 정수 좌표로 읽고 미로드 청크는 빈 공간으로 취급한다.
  } // [NEW] 월드 블록 조회를 끝낸다.

  // [NEW] 블록을 바꾸고 주변 로드 청크를 즉시 리메싱할 키로 반환한다.
  setBlockAt(worldX: number, worldY: number, worldZ: number, blockId: BlockId): readonly string[] { // [NEW] 설치·파괴를 동일한 월드 좌표 경로로 처리한다.
    if (!Number.isInteger(worldX) || !Number.isInteger(worldY) || !Number.isInteger(worldZ)) { // [NEW] 배열 인덱스가 fractional 좌표로 어긋나지 않게 검사한다.
      throw new RangeError(`블록 편집 좌표는 정수여야 합니다: (${worldX}, ${worldY}, ${worldZ})`); // [NEW] 잘못된 편집 요청을 명확히 알린다.
    } // [NEW] 편집 좌표 검사를 끝낸다.
    if (!Number.isInteger(blockId) || blockId < BlockId.Air || blockId > BlockId.Planks) { // [NEW] 저장소에 정의되지 않은 ID가 기록되지 않게 한다.
      throw new RangeError(`정의되지 않은 블록 ID입니다: ${blockId}`); // [NEW] 잘못된 블록 종류를 조용히 무시하지 않는다.
    } // [NEW] 편집 블록 ID 검사를 끝낸다.
    if (worldY < 0 || worldY >= CHUNK_HEIGHT) { // [NEW] 기반암 아래나 청크 위쪽을 편집하지 않는다.
      return []; // [NEW] 월드 수직 범위 밖에서는 바뀐 청크가 없다.
    } // [NEW] 월드 높이 경계 검사를 끝낸다.
    const position = worldToLocalBlockPosition(worldX, worldZ); // [NEW] 음수 좌표도 올바른 청크·로컬 좌표로 변환한다.
    const chunkKey = getChunkKey(position.chunkX, position.chunkZ); // [NEW] 현재 블록을 가진 청크 키를 계산한다.
    const chunk = this.chunks.get(chunkKey); // [NEW] 편집 대상 청크가 로드됐는지 확인한다.
    if (!chunk || chunk.getBlock(position.localX, worldY, position.localZ) === blockId) { // [NEW] 미로드 청크와 값이 변하지 않는 쓰기를 건너뛴다.
      return []; // [NEW] 실제 변경이 없으면 리메싱 목록도 비어 있다.
    } // [NEW] 청크와 변경값 확인을 끝낸다.
    chunk.setBlock(position.localX, worldY, position.localZ, blockId); // [NEW] 변경 블록을 Uint8Array에 반영한다.
    const linearIndex = worldY * CHUNK_WIDTH * CHUNK_DEPTH + position.localZ * CHUNK_WIDTH + position.localX; // [NEW] 복셀 위치를 청크 데이터 배열의 선형 인덱스로 압축한다.
    let chunkDeltas = this.modifiedBlocksByChunk.get(chunkKey); // [NEW] 해당 청크가 이미 저장 변경 목록을 갖는지 확인한다.
    if (!chunkDeltas) { // [NEW] 첫 편집인 경우에만 희소 변경 맵을 만든다.
      chunkDeltas = new Map<number, BlockId>(); // [NEW] 변경 블록만 저장할 청크별 맵이다.
      this.modifiedBlocksByChunk.set(chunkKey, chunkDeltas); // [NEW] 청크 언로드 뒤에도 변경 내역을 유지한다.
    } // [NEW] 청크 변경 맵 초기화를 끝낸다.
    chunkDeltas.set(linearIndex, blockId); // [NEW] 같은 블록을 재편집하면 마지막 값만 보존한다.
    const affectedChunkKeys: string[] = []; // [NEW] 같은 이벤트에서 직접 다시 만들 로드 청크만 모은다.
    this.markChunkAndNeighborsDirty(position.chunkX, position.chunkZ, affectedChunkKeys); // [NEW] 면 컬링과 모서리 AO에 영향을 받는 이웃까지 표시한다.
    return affectedChunkKeys; // [NEW] 호출자가 편집 직후 주변 메시를 갱신하도록 전달한다.
  } // [NEW] 월드 블록 편집을 끝낸다.

  // [NEW] 저장소에서 읽은 변경분을 적용해 이후 절차 청크 생성에도 유지한다.
  restoreBlockDeltas(deltas: readonly ChunkBlockDeltas[]): void { // [NEW] 저장된 편집을 로드 전에 등록하거나 이미 로드된 청크에 적용한다.
    const restoredChunkKeys: string[] = []; // [NEW] 이미 메모리에 있는 청크의 이웃 메싱 대상을 모은다.
    for (const delta of deltas) { // [NEW] 저장된 수정 청크를 순서대로 검사한다.
      if (!Number.isInteger(delta.chunkX) || !Number.isInteger(delta.chunkZ)) { // [NEW] 손상된 좌표가 잘못된 맵 키를 만들지 않게 검사한다.
        throw new RangeError(`저장 청크 좌표가 유효하지 않습니다: (${delta.chunkX}, ${delta.chunkZ})`); // [NEW] 저장 데이터 오류를 명확히 알린다.
      } // [NEW] 저장 좌표 검사를 끝낸다.
      if (delta.indices.length !== delta.blockIds.length) { // [NEW] 블록 인덱스와 ID 배열이 한 쌍인지 확인한다.
        throw new RangeError(`청크 (${delta.chunkX}, ${delta.chunkZ})의 변경 배열 길이가 다릅니다.`); // [NEW] 잘린 저장 데이터는 적용하지 않는다.
      } // [NEW] 변경 배열 길이 검사를 끝낸다.
      const key = getChunkKey(delta.chunkX, delta.chunkZ); // [NEW] 변경 청크의 공통 맵 키를 만든다.
      let chunkDeltas = this.modifiedBlocksByChunk.get(key); // [NEW] 기존 변경 내역이 있으면 갱신한다.
      if (!chunkDeltas) { // [NEW] 처음 복원하는 청크인지 확인한다.
        chunkDeltas = new Map<number, BlockId>(); // [NEW] 이 청크의 희소 변경 맵을 만든다.
        this.modifiedBlocksByChunk.set(key, chunkDeltas); // [NEW] 생성될 때도 델타를 적용할 수 있도록 등록한다.
      } // [NEW] 복원 맵 초기화를 끝낸다.
      const loadedChunk = this.chunks.get(key); // [NEW] 이미 스트리밍된 청크라면 즉시 블록 배열을 갱신한다.
      for (let deltaIndex = 0; deltaIndex < delta.indices.length; deltaIndex += 1) { // [NEW] 검증한 배열의 각 변경을 적용한다.
        const linearIndex = delta.indices[deltaIndex]; // [NEW] 현재 수정 블록의 선형 인덱스다.
        const blockId = delta.blockIds[deltaIndex]; // [NEW] 해당 인덱스에 복원할 블록 ID다.
        if (linearIndex === undefined || linearIndex >= CHUNK_VOLUME || blockId === undefined || blockId > BlockId.Planks) { // [NEW] 배열 범위와 블록 ID를 검증한다.
          throw new RangeError(`청크 (${delta.chunkX}, ${delta.chunkZ})의 블록 변경 데이터가 유효하지 않습니다.`); // [NEW] 손상된 델타를 조용히 누락하지 않는다.
        } // [NEW] 블록 변경 항목 검사를 끝낸다.
        if (chunkDeltas.has(linearIndex)) { // [NEW] 저장 배열 안의 중복 인덱스는 데이터 오류로 처리한다.
          throw new RangeError(`청크 (${delta.chunkX}, ${delta.chunkZ})에 중복 블록 인덱스가 있습니다: ${linearIndex}`); // [NEW] 중복 상태를 명확히 알린다.
        } // [NEW] 중복 인덱스 검사를 끝낸다.
        chunkDeltas.set(linearIndex, blockId as BlockId); // [NEW] Uint8Array에 저장 가능한 ID를 희소 변경 맵에 등록한다.
        if (loadedChunk) { // [NEW] 청크가 이미 생성된 경우 즉시 화면 데이터에도 반영한다.
          loadedChunk.data[linearIndex] = blockId; // [NEW] 절차 생성 블록 위에 저장된 플레이어 변경을 덮어쓴다.
        } // [NEW] 로드 청크 적용을 끝낸다.
      } // [NEW] 현재 청크 델타 복원을 끝낸다.
      if (loadedChunk) { // [NEW] 이웃 AO와 경계 면도 갱신해야 하는지 확인한다.
        loadedChunk.dirty = true; // [NEW] 복원 청크의 메시를 다시 만들도록 표시한다.
        restoredChunkKeys.push(key); // [NEW] 복원 뒤 이웃을 dirty 처리할 청크 키를 저장한다.
      } // [NEW] 로드 청크 메싱 준비를 끝낸다.
    } // [NEW] 모든 저장 청크 변경을 적용한다.
    for (const key of restoredChunkKeys) { // [NEW] 즉시 메시 이웃 갱신이 필요한 청크를 방문한다.
      const chunk = this.chunks.get(key); // [NEW] 좌표를 직접 파싱하지 않고 실제 청크 메타데이터를 읽는다.
      if (chunk) { // [NEW] 처리 중에도 로드 상태인지 확인한다.
        this.markChunkAndNeighborsDirty(chunk.chunkX, chunk.chunkZ); // [NEW] 블록 면과 정점 AO에 영향받는 주변 청크도 갱신한다.
      } // [NEW] 복원 청크 존재 확인을 끝낸다.
    } // [NEW] 복원 청크 이웃 갱신을 끝낸다.
  } // [NEW] 청크 델타 복원을 끝낸다.

  // [NEW] 수정 청크만 정렬된 고밀도 배열로 복사해 IndexedDB 저장에 전달한다.
  getBlockDeltas(): readonly ChunkBlockDeltas[] { // [NEW] 절차 생성 데이터 전체를 직렬화하지 않는다.
    const result: ChunkBlockDeltas[] = []; // [NEW] 복원 순서가 결정적인 변경 청크 목록을 만든다.
    for (const [key, chunkDeltas] of this.modifiedBlocksByChunk) { // [NEW] 편집된 청크만 순회한다.
      const [chunkXText, chunkZText] = key.split(','); // [NEW] 공통 청크 키에서 정수 좌표를 복구한다.
      const chunkX = Number(chunkXText); // [NEW] 저장 레코드의 x좌표를 숫자로 변환한다.
      const chunkZ = Number(chunkZText); // [NEW] 저장 레코드의 z좌표를 숫자로 변환한다.
      if (!Number.isInteger(chunkX) || !Number.isInteger(chunkZ)) { // [NEW] 내부 맵 키가 손상된 경우 저장 전에 중단한다.
        throw new Error(`월드 변경 맵의 청크 키가 유효하지 않습니다: ${key}`); // [NEW] 내부 상태 오류를 명확히 드러낸다.
      } // [NEW] 청크 키 검사를 끝낸다.
      const entries = [...chunkDeltas.entries()].sort((left, right) => left[0] - right[0]); // [NEW] 같은 월드는 항상 같은 블록 순서로 직렬화한다.
      const indices = new Uint16Array(entries.length); // [NEW] 블록 인덱스에 필요한 2바이트만 할당한다.
      const blockIds = new Uint8Array(entries.length); // [NEW] 블록 ID는 1바이트로 압축한다.
      for (let index = 0; index < entries.length; index += 1) { // [NEW] 정렬된 변경분을 직렬화 버퍼에 복사한다.
        const entry = entries[index]; // [NEW] 현재 인덱스와 블록 ID 쌍을 읽는다.
        if (!entry) { // [NEW] 배열 인덱스 불일치를 숨기지 않는다.
          throw new Error(`청크 ${key}의 변경 항목을 찾을 수 없습니다.`); // [NEW] 직렬화 내부 오류를 명확히 알린다.
        } // [NEW] 변경 항목 확인을 끝낸다.
        indices[index] = entry[0]; // [NEW] 블록의 선형 위치를 저장한다.
        blockIds[index] = entry[1]; // [NEW] 위치에 대응하는 최종 블록 ID를 저장한다.
      } // [NEW] 현재 청크 배열 직렬화를 끝낸다.
      result.push({ chunkX, chunkZ, indices, blockIds }); // [NEW] 압축된 변경 청크만 결과에 추가한다.
    } // [NEW] 수정 청크 직렬화를 끝낸다.
    result.sort((left, right) => left.chunkX - right.chunkX || left.chunkZ - right.chunkZ); // [NEW] 청크 결과 순서도 결정적으로 고정한다.
    return result; // [NEW] IndexedDB 저장이 가능한 compact delta 목록을 반환한다.
  } // [NEW] 변경 델타 내보내기를 끝낸다.

  // [NEW] 즉시 리메싱한 청크의 큐 상태와 dirty 플래그를 함께 정리한다.
  markChunkClean(key: string, expectedRevision?: number): void {
    if (expectedRevision !== undefined && this.chunkRevisions.get(key) !== expectedRevision) {
      return;
    }
    const chunk = this.chunks.get(key); // [NEW] 아직 로드된 청크인지 확인한다.
    if (chunk) { // [NEW] 언로드된 청크에는 플래그를 기록하지 않는다.
      chunk.dirty = false; // [NEW] 현재 청크 메시가 데이터와 일치함을 표시한다.
    } // [NEW] 청크 dirty 플래그 갱신을 끝낸다.
    this.dirtyChunkKeys.delete(key); // [NEW] 대기 dirty 키를 제거해 오래된 큐 항목을 무효화한다.
  } // [NEW] dirty 상태 정리를 끝낸다.

  // [NEW] 다음 dirty 청크를 하나 꺼내고 중복 요청 집합에서 제거한다.
  takeDirtyChunkKey(): string | undefined { // [NEW] 프레임별 메싱 예산에 맞춰 작업을 하나씩 전달한다.
    while (this.dirtyQueueIndex < this.dirtyQueue.length) { // [NEW] 제거되었거나 이미 처리된 오래된 큐 항목은 건너뛴다.
      const key = this.dirtyQueue[this.dirtyQueueIndex]; // [NEW] 다음 큐 키를 읽는다.
      this.dirtyQueueIndex += 1; // [NEW] 다음 호출이 이어서 진행할 위치를 갱신한다.
      if (key !== undefined && this.dirtyChunkKeys.delete(key)) { // [NEW] 현재도 dirty 상태인 청크만 반환한다.
        this.compactDirtyQueue(); // [NEW] 소비된 앞부분이 커지면 가끔 큐를 정리한다.
        return key; // [NEW] 메싱할 청크 키를 반환한다.
      } // [NEW] stale 큐 항목 확인을 끝낸다.
    } // [NEW] 남은 dirty 키 조회를 끝낸다.
    this.dirtyQueue.length = 0; // [NEW] 다 읽은 큐 배열의 참조를 제거한다.
    this.dirtyQueueIndex = 0; // [NEW] 다음 dirty 큐가 처음부터 시작하게 한다.
    return undefined; // [NEW] 처리할 청크가 더 없음을 알린다.
  } // [NEW] dirty 청크 인출을 끝낸다.

  // [NEW] 다음 언로드 청크 키를 전달해 렌더 메시와 GPU 지오메트리를 제거한다.
  takeUnloadedChunkKey(): string | undefined { // [NEW] main.ts가 청크 언로드를 장면에 반영할 때 사용한다.
    if (this.unloadedQueueIndex >= this.unloadedQueue.length) { // [NEW] 큐를 모두 소비했는지 확인한다.
      this.unloadedQueue.length = 0; // [NEW] 다 읽은 언로드 큐의 참조를 제거한다.
      this.unloadedQueueIndex = 0; // [NEW] 다음 언로드 큐가 처음부터 시작하게 한다.
      return undefined; // [NEW] 제거할 청크가 없음을 알린다.
    } // [NEW] 언로드 큐 끝 검사를 마친다.
    const key = this.unloadedQueue[this.unloadedQueueIndex]; // [NEW] 다음에 장면에서 제거할 키를 읽는다.
    this.unloadedQueueIndex += 1; // [NEW] 다음 호출의 큐 위치를 갱신한다.
    this.compactUnloadedQueue(); // [NEW] 소비된 앞부분이 커지면 가끔 큐를 정리한다.
    return key; // [NEW] 제거 대상 청크 키를 반환한다.
  } // [NEW] 언로드 청크 인출을 끝낸다.

  // [NEW] 새 스트리밍 중심에 맞춰 청크 요청을 가까운 순으로 재구성한다.
  private rebuildPendingLoads(centerX: number, centerZ: number): void { // [NEW] 플레이어 이동 시에만 후보 배열을 다시 만든다.
    this.streamingEpoch += 1;
    this.pendingGenerationEpochs.clear();
    const maximumDistanceSquared = this.renderDistanceChunks * this.renderDistanceChunks; // [NEW] 원형 청크 반경 비교값을 미리 계산한다.
    for (const [key, chunk] of this.chunks) { // [NEW] 이미 로드된 청크 중 반경 밖으로 나간 항목을 찾는다.
      const deltaX = chunk.chunkX - centerX; // [NEW] 중심과 청크 사이 x 오프셋이다.
      const deltaZ = chunk.chunkZ - centerZ; // [NEW] 중심과 청크 사이 z 오프셋이다.
      if (deltaX * deltaX + deltaZ * deltaZ > maximumDistanceSquared) { // [NEW] 원형 시야 거리 바깥인지 확인한다.
        this.unloadChunk(key, chunk); // [NEW] 월드에서 빼고 이웃 청크를 dirty 처리한다.
      } // [NEW] 청크 언로드 판정을 끝낸다.
    } // [NEW] 로드된 청크 정리를 끝낸다.

    this.pendingLoads = []; // [NEW] 이전 중심에서 남은 요청을 버린다.
    this.pendingLoadIndex = 0; // [NEW] 새 요청 큐의 시작 위치로 되돌린다.
    for (let deltaZ = -this.renderDistanceChunks; deltaZ <= this.renderDistanceChunks; deltaZ += 1) { // [NEW] 시야 반경의 청크 행을 조사한다.
      for (let deltaX = -this.renderDistanceChunks; deltaX <= this.renderDistanceChunks; deltaX += 1) { // [NEW] 각 행에서 청크 열을 조사한다.
        const distanceSquared = deltaX * deltaX + deltaZ * deltaZ; // [NEW] 중심으로부터의 제곱 거리를 계산한다.
        if (distanceSquared > maximumDistanceSquared) { // [NEW] 원형 시야 반경 밖의 청크는 요청하지 않는다.
          continue; // [NEW] 필요 없는 모서리 좌표를 건너뛴다.
        } // [NEW] 시야 반경 확인을 끝낸다.
        const chunkX = centerX + deltaX; // [NEW] 후보 청크의 x 좌표를 구한다.
        const chunkZ = centerZ + deltaZ; // [NEW] 후보 청크의 z 좌표를 구한다.
        if (this.chunks.has(getChunkKey(chunkX, chunkZ))) { // [NEW] 이미 로드된 청크를 중복 요청하지 않는다.
          continue; // [NEW] 기존 청크 데이터와 메시를 유지한다.
        } // [NEW] 중복 로드 확인을 끝낸다.
        this.pendingLoads.push({ chunkX, chunkZ, distanceSquared }); // [NEW] 누락된 청크를 거리와 함께 후보 큐에 넣는다.
      } // [NEW] 현재 청크 행 조사를 끝낸다.
    } // [NEW] 시야 반경 후보 생성을 끝낸다.
    this.pendingLoads.sort((left, right) => left.distanceSquared - right.distanceSquared || left.chunkX - right.chunkX || left.chunkZ - right.chunkZ); // [NEW] 가까운 청크부터 같은 순서로 생성한다.
  } // [NEW] 대기 요청 재구성을 끝낸다.

  // [NEW] 한 청크의 기반암·돌 지층·해변·물 블록을 만든다.
  private generateChunk(chunkX: number, chunkZ: number): Chunk { // [NEW] 같은 시드와 좌표는 항상 같은 블록 데이터를 만든다.
    const chunk = new Chunk(chunkX, chunkZ); // [NEW] 월드 좌표가 부여된 고정 크기 블록 배열을 만든다.
    const worldOriginX = chunkX * CHUNK_WIDTH; // [NEW] 로컬 x를 월드 좌표로 바꿀 청크 원점이다.
    const worldOriginZ = chunkZ * CHUNK_DEPTH; // [NEW] 로컬 z를 월드 좌표로 바꿀 청크 원점이다.
    const surfaceHeights = new Int16Array(CHUNK_WIDTH * CHUNK_DEPTH); // [NEW] 뒤 단계가 지표를 재계산하지 않도록 열별 높이를 저장한다.
    const biomes = new Array<BiomeId>(CHUNK_WIDTH * CHUNK_DEPTH).fill(BiomeId.Plains); // [NEW] 뒤 단계에서 동일한 열의 바이옴을 재사용한다.
    this.generateTerrain(chunk, worldOriginX, worldOriginZ, surfaceHeights, biomes); // [NEW] 1단계: 월드 좌표 기준의 지형·수면을 만든다.
    this.generateCavesAndOres(chunk, worldOriginX, worldOriginZ, surfaceHeights); // [NEW] 2단계: 지표 아래 동굴을 뚫고 광맥을 채굴한다.
    this.generateStructures(chunk, worldOriginX, worldOriginZ, surfaceHeights, biomes); // [NEW] 3단계: 나무와 사막 선인장을 배치한다.
    chunk.dirty = true; // [NEW] 모든 생성 단계가 끝난 데이터를 첫 메싱 대상으로 표시한다.
    return chunk; // [NEW] 생성된 청크를 반환한다.
  } // [NEW] 단계별 청크 생성을 끝낸다.

  // [NEW] 첫 단계로 기반암·바이옴 표층·흙·돌·물을 생성한다.
  private generateTerrain(chunk: Chunk, worldOriginX: number, worldOriginZ: number, surfaceHeights: Int16Array, biomes: BiomeId[]): void { // [NEW] 월드 절대 좌표를 이용해 경계에 연속적인 지형을 만든다.
    for (let localZ = 0; localZ < CHUNK_DEPTH; localZ += 1) { // [NEW] 각 z 열의 지표를 한 번 계산한다.
      for (let localX = 0; localX < CHUNK_WIDTH; localX += 1) { // [NEW] 각 x 열의 지표를 한 번 계산한다.
        const worldX = worldOriginX + localX; // [NEW] 노이즈 입력으로 사용할 월드 x 좌표다.
        const worldZ = worldOriginZ + localZ; // [NEW] 노이즈 입력으로 사용할 월드 z 좌표다.
        const columnIndex = localZ * CHUNK_WIDTH + localX; // [NEW] 높이와 바이옴 배열의 열별 인덱스다.
        const biome = this.getBiomeAt(worldX, worldZ); // [NEW] 온도·습도로 이 열의 표면 생태계를 결정한다.
        const surfaceY = this.getSurfaceHeightForBiome(worldX, worldZ, biome); // [NEW] 해당 바이옴의 지형 프로파일에서 지표 높이를 구한다.
        const isBeach = surfaceY <= SEA_LEVEL + BEACH_HEIGHT_RANGE; // [NEW] 해수면 주변 열을 해변 또는 얕은 해저로 분류한다.
        const isDesert = biome === BiomeId.Desert; // [NEW] 사막의 표층과 아표층 재료를 선택한다.
        surfaceHeights[columnIndex] = surfaceY; // [NEW] 동굴과 구조물 단계에서 사용할 높이를 저장한다.
        biomes[columnIndex] = biome; // [NEW] 구조물 단계에서 사용할 바이옴 ID를 저장한다.
        chunk.setBlock(localX, 0, localZ, BlockId.Bedrock); // [NEW] 모든 지형의 맨 아래를 기반암으로 고정한다.
        for (let y = 1; y < surfaceY; y += 1) { // [NEW] 기반암 위에서 지표 바로 아래까지 지층을 채운다.
          const depthFromSurface = surfaceY - 1 - y; // [NEW] 표면에서 현재 블록까지의 깊이다.
          let blockId = BlockId.Stone; // [NEW] 기본 지층은 돌로 시작한다.
          if ((isBeach || isDesert) && depthFromSurface < BEACH_HEIGHT_RANGE) { // [NEW] 해변과 사막의 얕은 표층을 모래로 만든다.
            blockId = BlockId.Sand; // [NEW] 지표 근처에 모래층을 놓는다.
          } else if (depthFromSurface === 0 && !isBeach) { // [NEW] 해변이 아닌 지형의 최상단을 선택한다.
            blockId = biome === BiomeId.Taiga && surfaceY >= MOUNTAIN_SNOWLINE ? BlockId.Snow : BlockId.Grass; // [NEW] 높은 타이가 산에는 눈, 나머지 지표에는 풀을 놓는다.
          } else if (depthFromSurface < TERRAIN_SOIL_DEPTH) { // [NEW] 표면 가까운 비모래 지층인지 확인한다.
            blockId = BlockId.Dirt; // [NEW] 풀 아래에 흙 층을 만든다.
          } // [NEW] 깊이에 따른 지층 분기를 끝낸다.
          chunk.setBlock(localX, y, localZ, blockId); // [NEW] 계산한 층 블록을 청크 배열에 기록한다.
        } // [NEW] 현재 열의 지층 생성을 끝낸다.
        if (surfaceY < SEA_LEVEL) { // [NEW] 지표가 해수면 아래인지 확인한다.
          for (let y = surfaceY; y < SEA_LEVEL; y += 1) { // [NEW] 지표 위에서 y=24 수면 아래까지 물을 채운다.
            chunk.setBlock(localX, y, localZ, BlockId.Water); // [NEW] 수면 높이가 월드 어디서나 같도록 물 블록을 둔다.
          } // [NEW] 현재 열의 물 채우기를 끝낸다.
        } // [NEW] 수면 아래 지형 처리를 끝낸다.
      } // [NEW] 현재 z 줄의 지형 생성을 끝낸다.
    } // [NEW] 청크 지표와 지층 생성을 끝낸다.
  } // [NEW] 지형 생성 단계를 끝낸다.

  // [NEW] 둘째 단계로 지표 아래의 동굴을 파고 남은 돌에 광맥을 배치한다.
  private generateCavesAndOres(chunk: Chunk, worldOriginX: number, worldOriginZ: number, surfaceHeights: Int16Array): void { // [NEW] 모든 3D 표본을 월드 좌표로 계산해 청크 경계를 연속시킨다.
    for (let localZ = 0; localZ < CHUNK_DEPTH; localZ += 1) { // [NEW] 청크의 모든 z 열을 스캔한다.
      for (let localX = 0; localX < CHUNK_WIDTH; localX += 1) { // [NEW] 현재 열의 x 좌표를 스캔한다.
        const worldX = worldOriginX + localX; // [NEW] 3D 노이즈의 월드 x 입력이다.
        const worldZ = worldOriginZ + localZ; // [NEW] 3D 노이즈의 월드 z 입력이다.
        const surfaceY = surfaceHeights[localZ * CHUNK_WIDTH + localX]; // [NEW] 표층을 침범하지 않도록 저장된 지표를 읽는다.
        if (surfaceY === undefined) { // [NEW] 내부 높이 배열이 비정상인 경우를 명시적으로 처리한다.
          throw new Error('동굴 생성에 필요한 지표 높이를 찾을 수 없습니다.'); // [NEW] 생성 단계 오류를 조용히 숨기지 않는다.
        } // [NEW] 높이 데이터 검사를 끝낸다.
        const maximumCaveY = surfaceY - CAVE_SURFACE_CLEARANCE; // [NEW] 표면 아래의 안전한 동굴 상한이다.
        for (let y = CAVE_MIN_Y; y < maximumCaveY; y += 1) { // [NEW] 기반암과 표층 보호 구간 사이만 검사한다.
          if (chunk.getBlock(localX, y, localZ) !== BlockId.Stone) { // [NEW] 돌이 아닌 흙·모래·물·기반암은 동굴과 광맥 대상이 아니다.
            continue; // [NEW] 비돌 블록을 보존한다.
          } // [NEW] 돌 블록 여부 확인을 끝낸다.
          const tunnelField = sampleFbm3D(this.caveNoise, worldX * 0.045, y * 0.06, worldZ * 0.045, 3, 0.52, 2); // [NEW] 월드 연속 리지 노이즈로 가느다란 터널을 추출한다.
          const tunnelRidge = 1 - Math.abs(tunnelField); // [NEW] 노이즈 영점 주변을 선형 터널 모양으로 바꾼다.
          const chamberField = sampleFbm3D(this.chamberNoise, worldX * 0.022, y * 0.028, worldZ * 0.022, 3, 0.55, 2); // [NEW] 더 낮은 주파수로 큰 동굴 공동을 만든다.
          if (tunnelRidge >= CAVE_TUNNEL_THRESHOLD || chamberField >= CAVE_CHAMBER_THRESHOLD) { // [NEW] 터널 또는 공동 임계값을 넘는 돌을 제거한다.
            chunk.setBlock(localX, y, localZ, BlockId.Air); // [NEW] 동굴 내부를 비워 지표 아래 통로를 만든다.
            continue; // [NEW] 비어 있는 동굴 칸에 광석을 배치하지 않는다.
          } // [NEW] 동굴 판정을 끝낸다.
          const diamondField = Math.abs(sampleFbm3D(this.diamondNoise, worldX * 0.14, y * 0.16, worldZ * 0.14, 2, 0.5, 2)); // [NEW] 가장 깊은 층에 국한된 희귀 광맥 신호다.
          const ironField = Math.abs(sampleFbm3D(this.ironNoise, worldX * 0.11, y * 0.12, worldZ * 0.11, 2, 0.5, 2)); // [NEW] 중간 깊이의 철 광맥 신호다.
          const coalField = Math.abs(sampleFbm3D(this.coalNoise, worldX * 0.085, y * 0.095, worldZ * 0.085, 2, 0.5, 2)); // [NEW] 넓은 영역에 분포하는 석탄 광맥 신호다.
          if (y <= ORE_DIAMOND_MAX_Y && diamondField >= 0.56) { // [NEW] 깊은 곳에서만 희귀 다이아몬드를 판정한다.
            chunk.setBlock(localX, y, localZ, BlockId.DiamondOre); // [NEW] 돌을 다이아몬드 광석으로 치환한다.
          } else if (y <= ORE_IRON_MAX_Y && ironField >= 0.48) { // [NEW] 중층 이하에서 철 광맥을 판정한다.
            chunk.setBlock(localX, y, localZ, BlockId.IronOre); // [NEW] 돌을 철 광석으로 치환한다.
          } else if (y <= ORE_COAL_MAX_Y && coalField >= 0.42) { // [NEW] 지층 상부까지 석탄 광맥을 판정한다.
            chunk.setBlock(localX, y, localZ, BlockId.CoalOre); // [NEW] 돌을 석탄 광석으로 치환한다.
          } // [NEW] 깊이에 따른 광맥 우선순위를 끝낸다.
        } // [NEW] 현재 열의 동굴과 광맥 생성을 끝낸다.
      } // [NEW] 현재 z 줄의 동굴과 광맥 생성을 끝낸다.
    } // [NEW] 청크 동굴·광맥 단계를 끝낸다.
  } // [NEW] 동굴·광맥 생성 함수를 끝낸다.

  // [NEW] 마지막 단계에서 경계 연속 나무와 바이옴별 선인장을 놓는다.
  private generateStructures(chunk: Chunk, worldOriginX: number, worldOriginZ: number, surfaceHeights: Int16Array, biomes: BiomeId[]): void { // [NEW] 지형과 광맥이 완료된 뒤 구조물을 생성한다.
    this.generateTrees(chunk, worldOriginX, worldOriginZ); // [NEW] 주변 후보를 검사해 경계 양쪽에 동일한 나뭇잎을 만든다.
    this.generateCabins(chunk, worldOriginX, worldOriginZ); // [NEW] 평원에 결정론적인 작은 오두막을 배치해 마을 느낌을 더한다.
    for (let localZ = 0; localZ < CHUNK_DEPTH; localZ += 1) { // [NEW] 사막 선인장 후보의 모든 z 좌표를 검사한다.
      for (let localX = 0; localX < CHUNK_WIDTH; localX += 1) { // [NEW] 현재 줄의 모든 x 좌표를 검사한다.
        const columnIndex = localZ * CHUNK_WIDTH + localX; // [NEW] 지표·바이옴 배열에서 열 정보를 찾는다.
        const surfaceY = surfaceHeights[columnIndex]; // [NEW] 해당 열의 표면 높이를 가져온다.
        const biome = biomes[columnIndex]; // [NEW] 해당 열의 바이옴 ID를 가져온다.
        if (surfaceY === undefined || biome !== BiomeId.Desert || surfaceY <= SEA_LEVEL + BEACH_HEIGHT_RANGE || surfaceY + CACTUS_MAX_HEIGHT >= CHUNK_HEIGHT) { // [NEW] 사막 내륙의 충분한 높이만 선인장 후보로 허용한다.
          continue; // [NEW] 해변·비사막·천장 인접 열에는 선인장을 놓지 않는다.
        } // [NEW] 선인장 위치 조건을 끝낸다.
        const worldX = worldOriginX + localX; // [NEW] 시드 해시 입력용 월드 x 좌표다.
        const worldZ = worldOriginZ + localZ; // [NEW] 시드 해시 입력용 월드 z 좌표다.
        const cactusHash = hash2D(worldX, worldZ, this.seed ^ 0x2c1b3c6d); // [NEW] 동일한 월드 열의 선인장 확률과 높이를 고정한다.
        if (cactusHash % 1000 >= CACTUS_CHANCE_PER_THOUSAND || chunk.getBlock(localX, surfaceY - 1, localZ) !== BlockId.Sand) { // [NEW] 드문 확률로 모래 표면에만 생성한다.
          continue; // [NEW] 선택되지 않았거나 모래가 아닌 열을 건너뛴다.
        } // [NEW] 선인장 배치 확률을 끝낸다.
        const cactusHeight = 2 + ((cactusHash >>> 12) % (CACTUS_MAX_HEIGHT - 1)); // [NEW] 해시에서 2~설정 최대 높이까지의 선인장을 결정한다.
        for (let offsetY = 0; offsetY < cactusHeight; offsetY += 1) { // [NEW] 선인장 줄기를 바닥부터 세운다.
          chunk.setBlock(localX, surfaceY + offsetY, localZ, BlockId.Cactus); // [NEW] 결정된 위치에 선인장 블록을 기록한다.
        } // [NEW] 선인장 줄기 배치를 끝낸다.
      } // [NEW] 현재 행의 선인장 배치를 끝낸다.
    } // [NEW] 청크 선인장 배치를 끝낸다.
  } // [NEW] 구조물 생성 단계를 끝낸다.

  // [NEW] 평원에 작은 목조 오두막을 생성해 탐험 목표와 마인크래프트식 구조물을 제공한다.
  private generateCabins(chunk: Chunk, worldOriginX: number, worldOriginZ: number): void { // [NEW] 청크 경계를 넘어가는 오두막도 각 청크에서 동일하게 재현한다.
    const cellSize = 48; // [NEW] 오두막 후보 사이의 월드 간격이다.
    const structureMargin = 5; // [NEW] 오두막 반경만큼 인접 후보를 함께 검사한다.
    const minimumCellX = Math.floor((worldOriginX - structureMargin) / cellSize); // [NEW] 청크 서쪽에 걸치는 후보 셀을 포함한다.
    const maximumCellX = Math.floor((worldOriginX + CHUNK_WIDTH - 1 + structureMargin) / cellSize); // [NEW] 청크 동쪽에 걸치는 후보 셀을 포함한다.
    const minimumCellZ = Math.floor((worldOriginZ - structureMargin) / cellSize); // [NEW] 청크 북쪽에 걸치는 후보 셀을 포함한다.
    const maximumCellZ = Math.floor((worldOriginZ + CHUNK_DEPTH - 1 + structureMargin) / cellSize); // [NEW] 청크 남쪽에 걸치는 후보 셀을 포함한다.
    for (let cellZ = minimumCellZ; cellZ <= maximumCellZ; cellZ += 1) { // [NEW] 후보 셀의 z축을 순회한다.
      for (let cellX = minimumCellX; cellX <= maximumCellX; cellX += 1) { // [NEW] 후보 셀의 x축을 순회한다.
        const cabinHash = hash2D(cellX, cellZ, this.seed ^ 0x6f3a91c); // [NEW] 시드와 셀 좌표로 구조물 존재 여부를 고정한다.
        if (cabinHash % 1000 >= 180) { // [NEW] 넓은 평원에 드문드문 오두막을 배치한다.
          continue; // [NEW] 이번 셀에는 구조물을 만들지 않는다.
        } // [NEW] 구조물 확률 판정을 끝낸다.
        const rootWorldX = cellX * cellSize + 16 + (cabinHash % 12); // [NEW] 셀 안에서 오두막 중심 x를 결정한다.
        const rootWorldZ = cellZ * cellSize + 16 + ((cabinHash >>> 8) % 12); // [NEW] 셀 안에서 오두막 중심 z를 결정한다.
        if (rootWorldX < worldOriginX - structureMargin || rootWorldX >= worldOriginX + CHUNK_WIDTH + structureMargin || rootWorldZ < worldOriginZ - structureMargin || rootWorldZ >= worldOriginZ + CHUNK_DEPTH + structureMargin) { // [NEW] 현재 청크에 영향을 주는 후보만 남긴다.
          continue; // [NEW] 다른 청크에만 있는 오두막은 생략한다.
        } // [NEW] 후보 영향 범위 검사를 끝낸다.
        if (this.getBiomeAt(rootWorldX, rootWorldZ) !== BiomeId.Plains) { // [NEW] 오두막은 평원 바이옴에만 만든다.
          continue; // [NEW] 사막과 타이가 구조물은 별도 생성을 위해 비워 둔다.
        } // [NEW] 평원 바이옴 검사를 끝낸다.
        const surfaceY = this.getSurfaceHeight(rootWorldX, rootWorldZ); // [NEW] 오두막 바닥 높이를 조회한다.
        if (surfaceY <= SEA_LEVEL + 3 || surfaceY + 7 >= CHUNK_HEIGHT) { // [NEW] 물가와 청크 천장에 구조물을 만들지 않는다.
          continue; // [NEW] 구조물 높이가 안전하지 않으면 건너뛴다.
        } // [NEW] 오두막 높이 검사를 끝낸다.
        let isFlat = true; // [NEW] 오두막 바닥이 지형에 파묻히지 않았는지 확인한다.
        for (let offsetZ = -4; offsetZ <= 4 && isFlat; offsetZ += 1) { // [NEW] 바닥 영역의 z축 높이를 검사한다.
          for (let offsetX = -4; offsetX <= 4; offsetX += 1) { // [NEW] 바닥 영역의 x축 높이를 검사한다.
            const sampleX = rootWorldX + offsetX; // [NEW] 평탄도 검사 x 좌표다.
            const sampleZ = rootWorldZ + offsetZ; // [NEW] 평탄도 검사 z 좌표다.
            if (this.getBiomeAt(sampleX, sampleZ) !== BiomeId.Plains || Math.abs(this.getSurfaceHeight(sampleX, sampleZ) - surfaceY) > 1) { // [NEW] 다른 바이옴이나 급경사를 제외한다.
              isFlat = false; // [NEW] 구조물에 적합하지 않은 지형으로 표시한다.
              break; // [NEW] 현재 행의 검사를 중단한다.
            } // [NEW] 평탄도 조건을 끝낸다.
          } // [NEW] 바닥 x축 검사를 끝낸다.
        } // [NEW] 오두막 바닥 평탄도 검사를 끝낸다.
        if (!isFlat) { // [NEW] 경사진 지형인지 확인한다.
          continue; // [NEW] 지형을 억지로 덮지 않는다.
        } // [NEW] 평탄도 검사 결과를 끝낸다.
        for (let offsetZ = -4; offsetZ <= 4; offsetZ += 1) { // [NEW] 바닥과 벽의 z축을 순회한다.
          for (let offsetX = -4; offsetX <= 4; offsetX += 1) { // [NEW] 바닥과 벽의 x축을 순회한다.
            this.placeStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX + offsetX, surfaceY, rootWorldZ + offsetZ, BlockId.Planks); // [NEW] 오두막 바닥에 판자를 깐다.
            const edge = Math.abs(offsetX) === 4 || Math.abs(offsetZ) === 4; // [NEW] 외벽 테두리 칸인지 판정한다.
            if (!edge) continue; // [NEW] 내부 칸에는 벽을 세우지 않는다.
            for (let wallY = 1; wallY <= 3; wallY += 1) { // [NEW] 3블록 높이의 목재 벽을 만든다.
              this.placeStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX + offsetX, surfaceY + wallY, rootWorldZ + offsetZ, BlockId.Wood); // [NEW] 외벽을 원목으로 세운다.
            } // [NEW] 벽 높이 생성을 끝낸다.
          } // [NEW] 바닥과 벽의 x축 배치를 끝낸다.
        } // [NEW] 오두막 바닥과 벽 배치를 끝낸다.
        this.clearStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX, surfaceY + 1, rootWorldZ - 4); // [NEW] 정면에 1블록 너비의 문 입구를 만든다.
        this.clearStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX, surfaceY + 2, rootWorldZ - 4); // [NEW] 플레이어가 들어갈 수 있도록 문 높이를 비운다.
        this.replaceStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX - 2, surfaceY + 2, rootWorldZ - 4, BlockId.Glass); // [NEW] 정면 창문을 설치한다.
        this.replaceStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX + 2, surfaceY + 2, rootWorldZ - 4, BlockId.Glass); // [NEW] 정면 반대쪽 창문을 설치한다.
        this.replaceStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX - 4, surfaceY + 2, rootWorldZ, BlockId.Glass); // [NEW] 왼쪽 벽 창문을 설치한다.
        this.replaceStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX + 4, surfaceY + 2, rootWorldZ, BlockId.Glass); // [NEW] 오른쪽 벽 창문을 설치한다.
        for (let offsetZ = -4; offsetZ <= 4; offsetZ += 1) { // [NEW] 낮은 지붕의 z축을 순회한다.
          for (let offsetX = -4; offsetX <= 4; offsetX += 1) { // [NEW] 낮은 지붕의 x축을 순회한다.
            this.placeStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX + offsetX, surfaceY + 4, rootWorldZ + offsetZ, BlockId.Planks); // [NEW] 평평한 판자 지붕을 덮는다.
          } // [NEW] 지붕 x축 배치를 끝낸다.
        } // [NEW] 지붕 배치를 끝낸다.
        for (let offsetX = -3; offsetX <= 3; offsetX += 1) { // [NEW] 지붕 위 용마루를 순회한다.
          this.placeStructureBlock(chunk, worldOriginX, worldOriginZ, rootWorldX + offsetX, surfaceY + 5, rootWorldZ, BlockId.Wood); // [NEW] 중앙 용마루로 입체적인 지붕 실루엣을 만든다.
        } // [NEW] 용마루 배치를 끝낸다.
      } // [NEW] 후보 셀 x축 순회를 끝낸다.
    } // [NEW] 오두막 후보 생성을 끝낸다.
  } // [NEW] 오두막 생성 함수를 끝낸다.

  // [NEW] 월드 좌표의 구조물 블록을 현재 청크에 속할 때만 기록한다.
  private placeStructureBlock(chunk: Chunk, originX: number, originZ: number, worldX: number, worldY: number, worldZ: number, blockId: BlockId): void { // [NEW] 청크 경계에서 구조물 생성이 안전하게 분리되게 한다.
    const localX = worldX - originX; // [NEW] 구조물 블록의 청크 로컬 x를 계산한다.
    const localZ = worldZ - originZ; // [NEW] 구조물 블록의 청크 로컬 z를 계산한다.
    if (localX < 0 || localX >= CHUNK_WIDTH || localZ < 0 || localZ >= CHUNK_DEPTH || worldY < 0 || worldY >= CHUNK_HEIGHT) { // [NEW] 현재 청크와 높이 범위를 벗어난 블록을 거부한다.
      return; // [NEW] 인접 청크가 자신의 생성 단계에서 같은 블록을 기록한다.
    } // [NEW] 구조물 좌표 범위 검사를 끝낸다.
    if (chunk.getBlock(localX, worldY, localZ) === BlockId.Air) { // [NEW] 지형과 기존 나무를 구조물이 덮지 않게 한다.
      chunk.setBlock(localX, worldY, localZ, blockId); // [NEW] 비어 있는 칸에 구조물 블록을 기록한다.
    } // [NEW] 구조물 블록 배치 조건을 끝낸다.
  } // [NEW] 구조물 블록 배치 함수를 끝낸다.

  // [NEW] 구조물 내부의 문처럼 기존 구조물 블록을 공기로 비운다.
  private clearStructureBlock(chunk: Chunk, originX: number, originZ: number, worldX: number, worldY: number, worldZ: number): void { // [NEW] 청크 경계에서도 문 입구가 이어지게 한다.
    const localX = worldX - originX; // [NEW] 문 칸의 청크 로컬 x를 계산한다.
    const localZ = worldZ - originZ; // [NEW] 문 칸의 청크 로컬 z를 계산한다.
    if (localX < 0 || localX >= CHUNK_WIDTH || localZ < 0 || localZ >= CHUNK_DEPTH || worldY < 0 || worldY >= CHUNK_HEIGHT) { // [NEW] 현재 청크와 높이 범위를 벗어난 문 칸을 거부한다.
      return; // [NEW] 인접 청크가 자신의 생성 단계에서 같은 칸을 비운다.
    } // [NEW] 문 좌표 범위 검사를 끝낸다.
    chunk.setBlock(localX, worldY, localZ, BlockId.Air); // [NEW] 입구를 공기로 만들어 오두막 안으로 들어가게 한다.
  } // [NEW] 구조물 공기 칸 처리 함수를 끝낸다.

  // [NEW] 벽으로 먼저 채운 칸에 창문 같은 장식 블록을 덮어쓴다.
  private replaceStructureBlock(chunk: Chunk, originX: number, originZ: number, worldX: number, worldY: number, worldZ: number, blockId: BlockId): void { // [NEW] 구조물 장식이 이미 놓인 벽 위에도 표시되게 한다.
    const localX = worldX - originX; // [NEW] 장식 블록의 청크 로컬 x를 계산한다.
    const localZ = worldZ - originZ; // [NEW] 장식 블록의 청크 로컬 z를 계산한다.
    if (localX < 0 || localX >= CHUNK_WIDTH || localZ < 0 || localZ >= CHUNK_DEPTH || worldY < 0 || worldY >= CHUNK_HEIGHT) { // [NEW] 현재 청크와 높이 범위를 벗어난 장식을 거부한다.
      return; // [NEW] 인접 청크가 같은 장식을 자신의 생성 단계에서 기록한다.
    } // [NEW] 장식 좌표 범위 검사를 끝낸다.
    chunk.setBlock(localX, worldY, localZ, blockId); // [NEW] 기존 벽 블록을 창문 재질로 교체한다.
  } // [NEW] 구조물 장식 교체 함수를 끝낸다.

  // [NEW] 스트리밍 청크에 이미 로드된 희소 변경분을 적용한다.
  private applyStoredDeltas(chunk: Chunk): void { // [NEW] 언로드 후 재생성한 청크도 플레이어 편집을 복원한다.
    const chunkDeltas = this.modifiedBlocksByChunk.get(getChunkKey(chunk.chunkX, chunk.chunkZ)); // [NEW] 이 청크에 저장된 편집이 있는지 찾는다.
    if (!chunkDeltas) { // [NEW] 처음 보는 청크는 절차 생성 상태를 그대로 유지한다.
      return; // [NEW] 불필요한 전체 청크 복사를 피한다.
    } // [NEW] 변경 청크 확인을 끝낸다.
    for (const [linearIndex, blockId] of chunkDeltas) { // [NEW] 수정한 블록만 청크 배열에 덮어쓴다.
      chunk.data[linearIndex] = blockId; // [NEW] 이전 세션의 파괴·설치 결과를 반영한다.
    } // [NEW] 저장된 청크 변경 적용을 끝낸다.
  } // [NEW] 단일 청크 델타 적용을 끝낸다.

  // [NEW] 전역 격자 해시로 같은 나무를 청크 경계 양쪽에서 일치시킨다.
  private generateTrees(chunk: Chunk, worldOriginX: number, worldOriginZ: number): void { // [NEW] 나무 뿌리와 수관을 월드 좌표 기준으로 배치한다.
    const minimumCellX = Math.floor((worldOriginX - TREE_CANDIDATE_MARGIN) / TREE_CELL_SIZE); // [NEW] 청크 왼쪽으로 수관이 걸치는 후보 셀을 포함한다.
    const maximumCellX = Math.floor((worldOriginX + CHUNK_WIDTH - 1 + TREE_CANDIDATE_MARGIN) / TREE_CELL_SIZE); // [NEW] 청크 오른쪽으로 수관이 걸치는 후보 셀을 포함한다.
    const minimumCellZ = Math.floor((worldOriginZ - TREE_CANDIDATE_MARGIN) / TREE_CELL_SIZE); // [NEW] 청크 앞쪽으로 수관이 걸치는 후보 셀을 포함한다.
    const maximumCellZ = Math.floor((worldOriginZ + CHUNK_DEPTH - 1 + TREE_CANDIDATE_MARGIN) / TREE_CELL_SIZE); // [NEW] 청크 뒤쪽으로 수관이 걸치는 후보 셀을 포함한다.
    for (let cellZ = minimumCellZ; cellZ <= maximumCellZ; cellZ += 1) { // [NEW] 전역 나무 후보 격자의 z 셀을 순회한다.
      for (let cellX = minimumCellX; cellX <= maximumCellX; cellX += 1) { // [NEW] 전역 나무 후보 격자의 x 셀을 순회한다.
        const treeHash = hash2D(cellX, cellZ, this.seed ^ 0x51ed270b); // [NEW] 위치와 월드 시드로 후보 나무의 모든 속성을 정한다.
        if (treeHash % 1000 >= TREE_CHANCE_PER_THOUSAND) { // [NEW] 모든 격자를 나무로 채우지 않도록 결정론적 확률을 적용한다.
          continue; // [NEW] 이번 격자에 나무가 없으면 다음 후보로 이동한다.
        } // [NEW] 나무 확률 검사를 끝낸다.
        const rootWorldX = cellX * TREE_CELL_SIZE + treeHash % TREE_CELL_SIZE; // [NEW] 격자 안에서 나무 뿌리의 월드 x를 고정한다.
        const rootWorldZ = cellZ * TREE_CELL_SIZE + Math.floor(treeHash / TREE_CELL_SIZE) % TREE_CELL_SIZE; // [NEW] 격자 안에서 나무 뿌리의 월드 z를 고정한다.
        if (rootWorldX < worldOriginX - TREE_CANDIDATE_MARGIN || rootWorldX >= worldOriginX + CHUNK_WIDTH + TREE_CANDIDATE_MARGIN || rootWorldZ < worldOriginZ - TREE_CANDIDATE_MARGIN || rootWorldZ >= worldOriginZ + CHUNK_DEPTH + TREE_CANDIDATE_MARGIN) { // [NEW] 수관 범위와 겹치지 않는 나무 후보를 건너뛴다.
          continue; // [NEW] 현재 청크에 영향을 주지 않는 후보의 작업을 생략한다.
        } // [NEW] 후보 영향 범위 검사를 끝낸다.
        const biome = this.getBiomeAt(rootWorldX, rootWorldZ); // [NEW] 나무 후보 위치의 기후 바이옴을 조회한다.
        if (biome === BiomeId.Desert) { // [NEW] 나무는 평원과 타이가에만 배치한다.
          continue; // [NEW] 사막 후보를 선인장 전용으로 남긴다.
        } // [NEW] 나무 바이옴 검사를 끝낸다.
        const surfaceY = this.getSurfaceHeightForBiome(rootWorldX, rootWorldZ, biome); // [NEW] 나무가 자랄 전역 좌표의 지표 높이를 조회한다.
        if (surfaceY <= SEA_LEVEL + BEACH_HEIGHT_RANGE || surfaceY + 9 >= CHUNK_HEIGHT) { // [NEW] 물·모래 해안과 청크 천장에는 나무를 세우지 않는다.
          continue; // [NEW] 나무가 자라기 부적절한 위치를 건너뛴다.
        } // [NEW] 나무 뿌리 높이 검사를 끝낸다.
        const trunkHeight = 4 + ((treeHash >>> 16) % 3); // [NEW] 시드 해시로 원목 높이를 4~6블록에서 고정한다.
        this.placeTree(chunk, worldOriginX, worldOriginZ, rootWorldX, rootWorldZ, surfaceY, trunkHeight); // [NEW] 현재 청크 안에 들어오는 나무 블록을 기록한다.
      } // [NEW] 현재 셀 행의 나무 후보를 끝낸다.
    } // [NEW] 청크 주변의 나무 후보 배치를 끝낸다.
  } // [NEW] 나무 생성 함수를 끝낸다.

  // [NEW] 한 나무의 수관을 먼저 채우고 원목을 나중에 놓는다.
  private placeTree(chunk: Chunk, originX: number, originZ: number, rootWorldX: number, rootWorldZ: number, surfaceY: number, trunkHeight: number): void { // [NEW] 인접 청크에 걸친 수관도 청크마다 동일하게 생성한다.
    const localRootX = rootWorldX - originX; // [NEW] 나무 중심의 청크 로컬 x 좌표다.
    const localRootZ = rootWorldZ - originZ; // [NEW] 나무 중심의 청크 로컬 z 좌표다.
    const canopyBaseY = surfaceY + trunkHeight - 2; // [NEW] 나뭇잎 수관이 원목 윗부분을 감싸도록 높이를 정한다.
    for (let layer = -1; layer <= 2; layer += 1) { // [NEW] 수관의 아래쪽부터 윗부분까지 잎 층을 만든다.
      const radius = layer === 2 ? 1 : TREE_CANOPY_RADIUS; // [NEW] 수관 꼭대기는 좁히고 아래쪽은 넓게 만든다.
      const y = canopyBaseY + layer; // [NEW] 현재 잎 층의 월드 높이다.
      if (y < 1 || y >= CHUNK_HEIGHT) { // [NEW] 기반암 아래나 청크 위에 잎을 쓰지 않게 한다.
        continue; // [NEW] 높이 범위를 벗어난 잎 층을 건너뛴다.
      } // [NEW] 수관 높이 검사를 끝낸다.
      for (let offsetZ = -radius; offsetZ <= radius; offsetZ += 1) { // [NEW] 수관의 앞뒤 블록을 순회한다.
        for (let offsetX = -radius; offsetX <= radius; offsetX += 1) { // [NEW] 수관의 좌우 블록을 순회한다.
          if (Math.abs(offsetX) === radius && Math.abs(offsetZ) === radius && layer !== -1) { // [NEW] 위쪽 수관의 모서리를 잘라 나무 형태를 만든다.
            continue; // [NEW] 네모난 모서리 잎을 생략한다.
          } // [NEW] 수관 모서리 검사를 끝낸다.
          const localX = localRootX + offsetX; // [NEW] 현재 잎의 청크 로컬 x 좌표다.
          const localZ = localRootZ + offsetZ; // [NEW] 현재 잎의 청크 로컬 z 좌표다.
          if (localX < 0 || localX >= CHUNK_WIDTH || localZ < 0 || localZ >= CHUNK_DEPTH) { // [NEW] 다른 청크에 속하는 잎은 그 청크 생성 시 채우게 한다.
            continue; // [NEW] 현재 청크 배열의 경계를 넘어 쓰지 않는다.
          } // [NEW] 잎 좌표 경계 검사를 끝낸다.
          if (chunk.getBlock(localX, y, localZ) === BlockId.Air) { // [NEW] 원목이나 지형 블록을 잎이 덮지 않도록 확인한다.
            chunk.setBlock(localX, y, localZ, BlockId.Leaves); // [NEW] 비어 있는 수관 칸에 나뭇잎을 놓는다.
          } // [NEW] 잎 배치 조건을 끝낸다.
        } // [NEW] 현재 잎 층의 좌우 배치를 끝낸다.
      } // [NEW] 현재 잎 층의 앞뒤 배치를 끝낸다.
    } // [NEW] 수관 전체 배치를 끝낸다.
    for (let offsetY = 0; offsetY < trunkHeight; offsetY += 1) { // [NEW] 지표부터 수관 안쪽까지 원목 줄기를 쌓는다.
      const y = surfaceY + offsetY; // [NEW] 현재 원목 블록의 월드 높이다.
      if (y >= CHUNK_HEIGHT) { // [NEW] 청크 높이 밖에 원목을 쓰지 않게 한다.
        break; // [NEW] 이후 원목도 모두 청크 밖이므로 줄기 생성을 끝낸다.
      } // [NEW] 원목 높이 검사를 끝낸다.
      if (localRootX >= 0 && localRootX < CHUNK_WIDTH && localRootZ >= 0 && localRootZ < CHUNK_DEPTH) { // [NEW] 뿌리 열이 이 청크 안에 있을 때만 줄기를 기록한다.
        chunk.setBlock(localRootX, y, localRootZ, BlockId.Wood); // [NEW] 나뭇잎 중심을 원목으로 덮어 줄기를 만든다.
      } // [NEW] 청크 내부 줄기 검사를 끝낸다.
    } // [NEW] 원목 줄기 배치를 끝낸다.
  } // [NEW] 나무 배치 함수를 끝낸다.

  // [NEW] 새 청크가 연결될 때 자신과 네 방향의 로드된 이웃을 dirty 큐에 넣는다.
  private markChunkAndNeighborsDirty(chunkX: number, chunkZ: number, affectedChunkKeys?: string[]): void { // [NEW] 경계 내부 면과 AO에 영향받는 주변 청크를 함께 리메싱한다.
    this.markChunkDirty(chunkX, chunkZ, affectedChunkKeys); // [NEW] 변경 청크 자체를 메싱 대상으로 등록한다.
    this.markChunkDirty(chunkX - 1, chunkZ, affectedChunkKeys); // [NEW] 서쪽 이웃의 경계 면을 갱신한다.
    this.markChunkDirty(chunkX + 1, chunkZ, affectedChunkKeys); // [NEW] 동쪽 이웃의 경계 면을 갱신한다.
    this.markChunkDirty(chunkX, chunkZ - 1, affectedChunkKeys); // [NEW] 북쪽 이웃의 경계 면을 갱신한다.
    this.markChunkDirty(chunkX, chunkZ + 1, affectedChunkKeys); // [NEW] 남쪽 이웃의 경계 면을 갱신한다.
    this.markChunkDirty(chunkX - 1, chunkZ - 1, affectedChunkKeys); // [NEW] 북서쪽 모서리의 AO 이웃이 바뀐 청크를 갱신한다.
    this.markChunkDirty(chunkX + 1, chunkZ - 1, affectedChunkKeys); // [NEW] 북동쪽 모서리의 AO 이웃이 바뀐 청크를 갱신한다.
    this.markChunkDirty(chunkX - 1, chunkZ + 1, affectedChunkKeys); // [NEW] 남서쪽 모서리의 AO 이웃이 바뀐 청크를 갱신한다.
    this.markChunkDirty(chunkX + 1, chunkZ + 1, affectedChunkKeys); // [NEW] 남동쪽 모서리의 AO 이웃이 바뀐 청크를 갱신한다.
  } // [NEW] 주변 dirty 등록을 끝낸다.

  // [NEW] 로드된 청크에 중복 없이 dirty 플래그와 큐 항목을 설정한다.
  private markChunkDirty(chunkX: number, chunkZ: number, affectedChunkKeys?: string[]): void { // [NEW] 청크 데이터와 월드 큐의 dirty 상태를 함께 유지한다.
    const key = getChunkKey(chunkX, chunkZ); // [NEW] 이웃 청크의 맵 키를 만든다.
    const chunk = this.chunks.get(key); // [NEW] 해당 이웃이 현재 로드되어 있는지 확인한다.
    if (!chunk) { // [NEW] 아직 없는 청크는 나중에 생성될 때 메싱한다.
      return; // [NEW] 로드되지 않은 청크를 큐에 넣지 않는다.
    } // [NEW] 로드 여부 확인을 끝낸다.
    this.revisionSequence += 1;
    this.chunkRevisions.set(key, this.revisionSequence);
    affectedChunkKeys?.push(key); // [NEW] 블록 편집일 때만 즉시 리메싱 대상 키를 수집한다.
    chunk.dirty = true; // [NEW] 해당 청크가 리메싱 대상임을 표시한다.
    if (!this.dirtyChunkKeys.has(key)) { // [NEW] 이미 큐에 들어간 청크의 중복 항목을 막는다.
      this.dirtyChunkKeys.add(key); // [NEW] 처리 전 키를 집합에 등록한다.
      this.dirtyQueue.push(key); // [NEW] 메인 루프에서 제한적으로 메싱하도록 큐에 넣는다.
    } // [NEW] dirty 큐 중복 방지를 끝낸다.
  } // [NEW] 단일 청크 dirty 등록을 끝낸다.

  // [NEW] 청크를 언로드하고 남아 있는 이웃 메시의 경계를 다시 만든다.
  private unloadChunk(key: string, chunk: Chunk): void { // [NEW] 월드 데이터와 렌더러가 정리할 키를 함께 갱신한다.
    this.chunks.delete(key); // [NEW] 다음 월드 좌표 조회에서 언로드된 청크가 보이지 않게 한다.
    this.dirtyChunkKeys.delete(key); // [NEW] 아직 처리하지 않은 해당 청크의 리메싱 요청을 취소한다.
    this.chunkRevisions.delete(key);
    this.unloadedQueue.push(key); // [NEW] main.ts가 기존 GPU 지오메트리를 해제할 수 있게 키를 전달한다.
    this.markChunkAndNeighborsDirty(chunk.chunkX, chunk.chunkZ); // [NEW] 살아 있는 이웃의 경계 면을 다시 노출시킨다.
  } // [NEW] 청크 언로드를 끝낸다.

  // [NEW] dirty 큐의 소비된 앞부분을 필요할 때만 압축한다.
  private compactDirtyQueue(): void { // [NEW] 청크 이동이 오래 이어져도 stale 키가 계속 쌓이지 않게 한다.
    if (this.dirtyQueueIndex > 128 && this.dirtyQueueIndex * 2 > this.dirtyQueue.length) { // [NEW] 충분히 소비된 경우에만 배열을 새로 만든다.
      this.dirtyQueue = this.dirtyQueue.slice(this.dirtyQueueIndex); // [NEW] 아직 처리할 항목만 남긴다.
      this.dirtyQueueIndex = 0; // [NEW] 압축된 큐의 시작점을 초기화한다.
    } // [NEW] dirty 큐 압축 판단을 끝낸다.
  } // [NEW] dirty 큐 정리를 끝낸다.

  // [NEW] 언로드 큐의 소비된 앞부분을 필요할 때만 압축한다.
  private compactUnloadedQueue(): void { // [NEW] 자주 이동할 때 제거 키가 메모리에 무한히 남지 않게 한다.
    if (this.unloadedQueueIndex > 128 && this.unloadedQueueIndex * 2 > this.unloadedQueue.length) { // [NEW] 큐 앞부분이 충분히 소비됐을 때만 정리한다.
      this.unloadedQueue = this.unloadedQueue.slice(this.unloadedQueueIndex); // [NEW] 아직 제거하지 않은 키만 남긴다.
      this.unloadedQueueIndex = 0; // [NEW] 압축된 큐의 시작점을 초기화한다.
    } // [NEW] 언로드 큐 압축 판단을 끝낸다.
  } // [NEW] 언로드 큐 정리를 끝낸다.
} // [NEW] 월드 관리 클래스를 끝낸다.
