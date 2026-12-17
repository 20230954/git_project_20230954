// [NEW] 인접 블록을 조회해 보이는 면만 만들고 방향 명암과 정점 AO를 적용한다.
import { BufferAttribute, BufferGeometry, Sphere, Vector3 } from 'three'; // [NEW] 면을 청크 단위 GPU 버퍼로 모은다.
import { BlockId, CHUNK_DEPTH, CHUNK_HEIGHT, CHUNK_WIDTH, TRANSPARENT_BLOCK_IDS } from '../engine/constants'; // [NEW] 블록 종류와 청크 경계를 공유한다.
import { getTextureTile, getTileUVBounds, type TextureFace } from '../engine/textureAtlas'; // [NEW] 방향별 아틀라스 UV 타일을 조회한다.
import { getChunkKey, type Chunk } from './chunk'; // [NEW] 인접 청크 데이터를 월드 좌표로 찾는다.

// [NEW] 한 블록 면의 좌표, 방향, AO 접선과 재질 방향을 함께 정의한다.
type Vector3Tuple = readonly [number, number, number]; // [NEW] 임시 벡터 할당 없이 작은 좌표 튜플을 표현한다.
type CornerSigns = readonly [number, number]; // [NEW] 면 모서리가 두 접선의 어느 쪽인지 표현한다.
interface FaceSpec { // [NEW] 큐브 면 하나를 정점 생성에 필요한 정보로 나타낸다.
  readonly normal: Vector3Tuple; // [NEW] 면의 바깥 방향이다.
  readonly tangentU: Vector3Tuple; // [NEW] AO 이웃 조회의 첫 번째 면 접선이다.
  readonly tangentV: Vector3Tuple; // [NEW] AO 이웃 조회의 두 번째 면 접선이다.
  readonly corners: readonly [CornerSigns, CornerSigns, CornerSigns, CornerSigns]; // [NEW] 네 꼭짓점의 접선 방향 부호다.
  readonly vertices: readonly [Vector3Tuple, Vector3Tuple, Vector3Tuple, Vector3Tuple]; // [NEW] 바깥쪽을 향하는 사각형의 로컬 정점이다.
  readonly textureFace: TextureFace; // [NEW] 상단·측면·하단 중 사용할 타일 방향이다.
  readonly shade: number; // [NEW] 방향별 면 밝기다.
} // [NEW] 면 사양 타입을 끝낸다.

// [NEW] 정점 주변 블록 세 개로 계산할 4단계 AO 밝기다.
export const AO_BRIGHTNESS: readonly number[] = [0.45, 0.63, 0.81, 1]; // [NEW] 막힌 이웃이 많을수록 정점을 어둡게 만든다.

// [NEW] 면 방향 순서와 정점 winding을 고정해 정상 방향 법선을 만든다.
const FACES: readonly FaceSpec[] = [ // [NEW] 큐브의 여섯 면을 정의한다.
  { normal: [0, 1, 0], tangentU: [1, 0, 0], tangentV: [0, 0, 1], corners: [[-1, -1], [-1, 1], [1, 1], [1, -1]], vertices: [[0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], textureFace: 'top', shade: 1 }, // [NEW] 윗면은 가장 밝게 그린다.
  { normal: [0, -1, 0], tangentU: [1, 0, 0], tangentV: [0, 0, 1], corners: [[-1, 1], [-1, -1], [1, -1], [1, 1]], vertices: [[0, 0, 1], [0, 0, 0], [1, 0, 0], [1, 0, 1]], textureFace: 'bottom', shade: 0.55 }, // [NEW] 아랫면은 가장 어둡게 그린다.
  { normal: [1, 0, 0], tangentU: [0, 1, 0], tangentV: [0, 0, 1], corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]], vertices: [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], textureFace: 'side', shade: 0.8 }, // [NEW] 동쪽 면은 중간 밝기로 그린다.
  { normal: [-1, 0, 0], tangentU: [0, 1, 0], tangentV: [0, 0, 1], corners: [[-1, 1], [1, 1], [1, -1], [-1, -1]], vertices: [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]], textureFace: 'side', shade: 0.8 }, // [NEW] 서쪽 면은 중간 밝기로 그린다.
  { normal: [0, 0, 1], tangentU: [1, 0, 0], tangentV: [0, 1, 0], corners: [[-1, -1], [1, -1], [1, 1], [-1, 1]], vertices: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], textureFace: 'side', shade: 0.7 }, // [NEW] 남쪽 면은 동서보다 어둡게 그린다.
  { normal: [0, 0, -1], tangentU: [1, 0, 0], tangentV: [0, 1, 0], corners: [[1, -1], [-1, -1], [-1, 1], [1, 1]], vertices: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], textureFace: 'side', shade: 0.7 }, // [NEW] 북쪽 면은 동서보다 어둡게 그린다.
]; // [NEW] 면 정의를 끝낸다.

// [NEW] 버퍼 배열과 다음 인덱스 위치를 한 재질 그룹에 모은다.
interface FaceAccumulator { // [NEW] 불투명/투명 면 버퍼의 타입을 정의한다.
  readonly positions: number[]; // [NEW] 정점 위치를 보관한다.
  readonly normals: number[]; // [NEW] 평평한 블록 면의 법선을 보관한다.
  readonly uvs: number[]; // [NEW] 텍스처 좌표를 보관한다.
  readonly colors: number[]; // [NEW] 면 밝기와 AO가 합쳐진 색상을 보관한다.
  readonly indices: number[]; // [NEW] 정점을 삼각형으로 연결한다.
  vertexCount: number; // [NEW] 다음 면의 시작 정점 번호를 추적한다.
} // [NEW] 면 누적기 타입을 끝낸다.

// [NEW] 메싱 결과에서 투명 메시와 불투명 메시를 구분한다.
export interface ChunkMeshData { // [NEW] Three.js 렌더링에 전달할 두 지오메트리를 제공한다.
  readonly opaque: BufferGeometry; // [NEW] 풀·흙·돌 등 불투명 면 지오메트리다.
  readonly transparent: BufferGeometry; // [NEW] 잎사귀·유리·물 면 지오메트리다.
} // [NEW] 청크 메싱 결과 타입을 끝낸다.

export interface ChunkMeshBuffers { // [NEW] 워커와 메인 스레드 사이에 전달할 복사 없는 정점 버퍼다.
  readonly position: Float32Array;
  readonly normal: Float32Array;
  readonly color: Float32Array;
  readonly uv: Float32Array;
  readonly index: Uint32Array;
  readonly boundingSphere: { readonly center: readonly [number, number, number]; readonly radius: number };
} // [NEW] 워커 메시 버퍼 타입을 끝낸다.

// [NEW] 빈 면 누적기를 만들어 정점 인덱스를 0부터 시작한다.
function createAccumulator(): FaceAccumulator { // [NEW] 재질별 배열을 독립적으로 준비한다.
  return { positions: [], normals: [], uvs: [], colors: [], indices: [], vertexCount: 0 }; // [NEW] 비어 있는 CPU 측 면 버퍼를 반환한다.
} // [NEW] 누적기 생성 함수를 끝낸다.

// [NEW] 월드 좌표에서 블록을 찾아 x-z 청크 경계를 넘겨 조회한다.
function getBlockAtWorld(worldX: number, worldY: number, worldZ: number, chunks: ReadonlyMap<string, Chunk>, currentChunk: Chunk): BlockId { // [NEW] 청크 내부는 직접 읽고 경계에서만 이웃 맵을 조회한다.
  if (worldY < 0 || worldY >= CHUNK_HEIGHT) { // [NEW] 단일 높이 청크의 위아래 경계를 검사한다.
    return BlockId.Air; // [NEW] 수직 청크 바깥은 비어 있는 공간이다.
  } // [NEW] 수직 경계 처리를 끝낸다.
  const currentOriginX = currentChunk.chunkX * CHUNK_WIDTH; // [NEW] 현재 청크의 월드 x 시작점을 계산한다.
  const currentOriginZ = currentChunk.chunkZ * CHUNK_DEPTH; // [NEW] 현재 청크의 월드 z 시작점을 계산한다.
  if (worldX >= currentOriginX && worldX < currentOriginX + CHUNK_WIDTH && worldZ >= currentOriginZ && worldZ < currentOriginZ + CHUNK_DEPTH) { // [NEW] 이웃 좌표가 현재 청크 안에 있는지 먼저 확인한다.
    return currentChunk.getBlock(worldX - currentOriginX, worldY, worldZ - currentOriginZ); // [NEW] 가장 빈번한 청크 내부 조회는 좌표 객체를 만들지 않는다.
  } // [NEW] 현재 청크 내부 조회 분기를 끝낸다.
  const neighborChunkX = Math.floor(worldX / CHUNK_WIDTH); // [NEW] 경계를 넘은 x 좌표의 청크 번호를 구한다.
  const neighborChunkZ = Math.floor(worldZ / CHUNK_DEPTH); // [NEW] 경계를 넘은 z 좌표의 청크 번호를 구한다.
  const neighborChunk = chunks.get(getChunkKey(neighborChunkX, neighborChunkZ)); // [NEW] 경계를 넘은 경우에만 이웃 청크 맵을 조회한다.
  if (!neighborChunk) { // [NEW] 이웃 청크가 아직 로드되지 않았는지 확인한다.
    return BlockId.Air; // [NEW] 없는 청크를 막힌 면으로 간주하지 않는다.
  } // [NEW] 이웃 청크 확인을 끝낸다.
  const localX = worldX - neighborChunkX * CHUNK_WIDTH; // [NEW] 경계 이웃의 로컬 x 좌표를 계산한다.
  const localZ = worldZ - neighborChunkZ * CHUNK_DEPTH; // [NEW] 경계 이웃의 로컬 z 좌표를 계산한다.
  return neighborChunk.getBlock(localX, worldY, localZ); // [NEW] 인접 청크에서 경계 블록 ID를 읽는다.
} // [NEW] 월드 블록 조회 함수를 끝낸다.

// [NEW] 블록 사이의 내부 면을 숨기되 투명 블록의 외곽 면은 남긴다.
function shouldRenderFace(blockId: BlockId, neighborId: BlockId): boolean { // [NEW] 재질 종류에 따라 면 컬링 규칙을 결정한다.
  if (neighborId === BlockId.Air) { // [NEW] 옆이 비어 있으면 면이 외부에 보인다.
    return true; // [NEW] 노출된 면을 렌더링한다.
  } // [NEW] 빈 공간 이웃 처리를 끝낸다.
  const isCurrentTransparent = TRANSPARENT_BLOCK_IDS.has(blockId); // [NEW] 현재 블록의 렌더 버퍼를 확인한다.
  const isNeighborTransparent = TRANSPARENT_BLOCK_IDS.has(neighborId); // [NEW] 이웃 블록의 렌더 버퍼를 확인한다.
  if (!isCurrentTransparent) { // [NEW] 현재 블록이 불투명한 경우를 처리한다.
    return isNeighborTransparent; // [NEW] 투명 블록 뒤의 불투명 면은 보여 주고 불투명 내부 면은 숨긴다.
  } // [NEW] 불투명 블록 처리를 끝낸다.
  if (!isNeighborTransparent) { // [NEW] 투명 블록이 불투명 블록에 맞닿았는지 확인한다.
    return false; // [NEW] 겹친 투명 면 대신 이웃의 불투명 표면만 렌더링한다.
  } // [NEW] 투명-불투명 경계 처리를 끝낸다.
  return blockId !== neighborId && blockId < neighborId; // [NEW] 같은 투명 블록의 내부 면을 숨기고 다른 재질 경계는 한 번만 그린다.
} // [NEW] 면 표시 판단을 끝낸다.

// [NEW] 불투명 블록 세 이웃을 확인해 4단계 AO 밝기를 계산한다.
function getAoBrightness(worldX: number, worldY: number, worldZ: number, face: FaceSpec, cornerIndex: number, chunks: ReadonlyMap<string, Chunk>, currentChunk: Chunk): number { // [NEW] 각 꼭짓점의 모서리 가림 정도를 정수 단계로 구한다.
  const [signU, signV] = face.corners[cornerIndex]; // [NEW] 현재 꼭짓점이 면 접선의 어느 쪽인지 읽는다.
  const sideU = getBlockAtWorld(worldX + face.normal[0] + face.tangentU[0] * signU, worldY + face.normal[1] + face.tangentU[1] * signU, worldZ + face.normal[2] + face.tangentU[2] * signU, chunks, currentChunk); // [NEW] 면 바깥쪽 첫 번째 옆 블록을 확인한다.
  const sideV = getBlockAtWorld(worldX + face.normal[0] + face.tangentV[0] * signV, worldY + face.normal[1] + face.tangentV[1] * signV, worldZ + face.normal[2] + face.tangentV[2] * signV, chunks, currentChunk); // [NEW] 면 바깥쪽 두 번째 옆 블록을 확인한다.
  const corner = getBlockAtWorld(worldX + face.normal[0] + face.tangentU[0] * signU + face.tangentV[0] * signV, worldY + face.normal[1] + face.tangentU[1] * signU + face.tangentV[1] * signV, worldZ + face.normal[2] + face.tangentU[2] * signU + face.tangentV[2] * signV, chunks, currentChunk); // [NEW] 대각선 모서리 블록을 확인한다.
  const sideUOccludes = sideU !== BlockId.Air && !TRANSPARENT_BLOCK_IDS.has(sideU); // [NEW] 투명 블록은 강한 주변 가림으로 취급하지 않는다.
  const sideVOccludes = sideV !== BlockId.Air && !TRANSPARENT_BLOCK_IDS.has(sideV); // [NEW] 투명 블록은 강한 주변 가림으로 취급하지 않는다.
  const cornerOccludes = corner !== BlockId.Air && !TRANSPARENT_BLOCK_IDS.has(corner); // [NEW] 불투명한 대각선 블록만 AO에 반영한다.
  const occupiedCount = Number(sideUOccludes) + Number(sideVOccludes) + Number(cornerOccludes); // [NEW] 가림에 기여하는 이웃 블록 수를 센다.
  const aoLevel = sideUOccludes && sideVOccludes ? 0 : 3 - occupiedCount; // [NEW] 두 옆 블록이 모두 있으면 가장 어두운 단계로 고정한다.
  return AO_BRIGHTNESS[aoLevel] ?? AO_BRIGHTNESS[3] ?? 1; // [NEW] 네 단계 중 해당 밝기를 반환한다.
} // [NEW] 정점 AO 계산을 끝낸다.

// [NEW] 사각형 면의 위치·UV·정점 밝기를 누적기에 추가한다.
function appendFace(accumulator: FaceAccumulator, worldX: number, worldY: number, worldZ: number, blockId: BlockId, face: FaceSpec, chunks: ReadonlyMap<string, Chunk>, currentChunk: Chunk): void { // [NEW] 면 하나를 GPU 업로드 전 배열에 기록한다.
  const tileIndex = getTextureTile(blockId, face.textureFace); // [NEW] 블록과 면 방향에 맞는 픽셀 타일을 선택한다.
  const uvBounds = getTileUVBounds(tileIndex); // [NEW] 타일 경계 UV를 가져와 다른 타일 색 번짐을 막는다.
  const uvCorners: readonly (readonly [number, number])[] = [[uvBounds.uMin, uvBounds.vMin], [uvBounds.uMin, uvBounds.vMax], [uvBounds.uMax, uvBounds.vMax], [uvBounds.uMax, uvBounds.vMin]]; // [NEW] 네 꼭짓점의 정규화 UV 좌표를 준비한다.
  const aoLevels: number[] = []; // [NEW] 삼각형 대각선을 정할 꼭짓점 AO를 잠시 저장한다.
  for (let vertexIndex = 0; vertexIndex < 4; vertexIndex += 1) { // [NEW] 네 꼭짓점 각각에 AO와 속성을 기록한다.
    const vertex = face.vertices[vertexIndex]; // [NEW] 큐브 내 정점의 로컬 좌표를 가져온다.
    const uv = uvCorners[vertexIndex]; // [NEW] 이 정점에 맞는 타일 UV를 가져온다.
    const aoBrightness = getAoBrightness(worldX, worldY, worldZ, face, vertexIndex, chunks, currentChunk); // [NEW] 정점 주변 블록에서 AO 단계를 계산한다.
    aoLevels.push(aoBrightness); // [NEW] 대각선 선택에 사용할 밝기를 저장한다.
    accumulator.positions.push(worldX + vertex[0], worldY + vertex[1], worldZ + vertex[2]); // [NEW] 정점을 청크 기준 월드 좌표로 변환해 추가한다.
    accumulator.normals.push(face.normal[0], face.normal[1], face.normal[2]); // [NEW] 평면 면의 법선을 정점마다 기록해 메인 스레드 계산을 피한다.
    accumulator.uvs.push(uv[0], uv[1]); // [NEW] 아틀라스에서 읽을 픽셀 좌표를 추가한다.
    const brightness = face.shade * aoBrightness; // [NEW] 면 방향 명암과 정점 AO를 합성한다.
    accumulator.colors.push(brightness, brightness, brightness); // [NEW] 회색 정점색으로 텍스처 밝기에만 곱한다.
  } // [NEW] 면의 정점 속성 입력을 끝낸다.
  const baseVertex = accumulator.vertexCount; // [NEW] 인덱스가 참조할 면의 시작 정점을 기억한다.
  if (aoLevels[0] + (aoLevels[2] ?? 0) > (aoLevels[1] ?? 0) + (aoLevels[3] ?? 0)) { // [NEW] AO가 급격히 달라질 때 대각선을 바꿔 음영 경계를 줄인다.
    accumulator.indices.push(baseVertex, baseVertex + 1, baseVertex + 3, baseVertex + 1, baseVertex + 2, baseVertex + 3); // [NEW] 반대 대각선의 두 삼각형을 추가한다.
  } else { // [NEW] 기본 대각선이 더 자연스러운 면을 처리한다.
    accumulator.indices.push(baseVertex, baseVertex + 1, baseVertex + 2, baseVertex, baseVertex + 2, baseVertex + 3); // [NEW] 기본 대각선의 두 삼각형을 추가한다.
  } // [NEW] AO 기반 삼각형 분할을 끝낸다.
  accumulator.vertexCount += 4; // [NEW] 다음 면의 정점 기준 번호를 갱신한다.
} // [NEW] 면 누적 함수를 끝낸다.

function calculateBoundingSphere(positions: Float32Array): ChunkMeshBuffers['boundingSphere'] {
  if (positions.length === 0) {
    return { center: [0, 0, 0], radius: 0 };
  }
  let minimumX = Number.POSITIVE_INFINITY;
  let minimumY = Number.POSITIVE_INFINITY;
  let minimumZ = Number.POSITIVE_INFINITY;
  let maximumX = Number.NEGATIVE_INFINITY;
  let maximumY = Number.NEGATIVE_INFINITY;
  let maximumZ = Number.NEGATIVE_INFINITY;
  for (let index = 0; index < positions.length; index += 3) {
    const x = positions[index];
    const y = positions[index + 1];
    const z = positions[index + 2];
    if (x === undefined || y === undefined || z === undefined) {
      throw new Error('청크 메시 위치 버퍼가 올바르지 않습니다.');
    }
    minimumX = Math.min(minimumX, x);
    minimumY = Math.min(minimumY, y);
    minimumZ = Math.min(minimumZ, z);
    maximumX = Math.max(maximumX, x);
    maximumY = Math.max(maximumY, y);
    maximumZ = Math.max(maximumZ, z);
  }
  const center: readonly [number, number, number] = [
    (minimumX + maximumX) * 0.5,
    (minimumY + maximumY) * 0.5,
    (minimumZ + maximumZ) * 0.5,
  ];
  let radiusSquared = 0;
  for (let index = 0; index < positions.length; index += 3) {
    const x = positions[index];
    const y = positions[index + 1];
    const z = positions[index + 2];
    if (x === undefined || y === undefined || z === undefined) {
      throw new Error('청크 메시 위치 버퍼가 올바르지 않습니다.');
    }
    const deltaX = x - center[0];
    const deltaY = y - center[1];
    const deltaZ = z - center[2];
    radiusSquared = Math.max(radiusSquared, deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ);
  }
  return { center, radius: Math.sqrt(radiusSquared) };
}

function createBuffers(accumulator: FaceAccumulator): ChunkMeshBuffers {
  const position = new Float32Array(accumulator.positions);
  return {
    position,
    normal: new Float32Array(accumulator.normals),
    color: new Float32Array(accumulator.colors),
    uv: new Float32Array(accumulator.uvs),
    index: new Uint32Array(accumulator.indices),
    boundingSphere: calculateBoundingSphere(position),
  };
}

export function createGeometryFromBuffers(buffers: ChunkMeshBuffers): BufferGeometry {
  const geometry = new BufferGeometry(); // [NEW] 정점 버퍼를 보관할 Three.js 객체를 만든다.
  geometry.setAttribute('position', new BufferAttribute(buffers.position, 3));
  geometry.setAttribute('normal', new BufferAttribute(buffers.normal, 3));
  geometry.setAttribute('uv', new BufferAttribute(buffers.uv, 2));
  geometry.setAttribute('color', new BufferAttribute(buffers.color, 3));
  if (buffers.index.length > 0) {
    geometry.setIndex(new BufferAttribute(buffers.index, 1));
  } // [NEW] 빈 버퍼 처리 조건을 끝낸다.
  geometry.boundingSphere = new Sphere(new Vector3(...buffers.boundingSphere.center), buffers.boundingSphere.radius);
  return geometry; // [NEW] 완성한 지오메트리를 반환한다.
} // [NEW] 지오메트리 변환을 끝낸다.

export interface ChunkMeshBufferData {
  readonly opaque: ChunkMeshBuffers;
  readonly transparent: ChunkMeshBuffers;
}

// [NEW] 한 청크의 노출된 면을 재질별 typed array로 분리한다.
export function meshChunkBuffers(chunk: Chunk, chunks: ReadonlyMap<string, Chunk>): ChunkMeshBufferData {
  const opaque = createAccumulator(); // [NEW] 불투명 블록 면을 모을 버퍼다.
  const transparent = createAccumulator(); // [NEW] 잎사귀·유리·물 면을 모을 별도 버퍼다.
  const worldOffsetX = chunk.chunkX * CHUNK_WIDTH; // [NEW] 청크 로컬 x를 월드 x로 바꿀 오프셋이다.
  const worldOffsetZ = chunk.chunkZ * CHUNK_DEPTH; // [NEW] 청크 로컬 z를 월드 z로 바꿀 오프셋이다.
  for (let y = 0; y < CHUNK_HEIGHT; y += 1) { // [NEW] 청크 높이 전체를 순회한다.
    for (let z = 0; z < CHUNK_DEPTH; z += 1) { // [NEW] 청크 앞뒤 좌표를 순회한다.
      for (let x = 0; x < CHUNK_WIDTH; x += 1) { // [NEW] 청크 좌우 좌표를 순회한다.
        const blockId = chunk.getBlock(x, y, z); // [NEW] 현재 블록 ID를 읽는다.
        if (blockId === BlockId.Air) { // [NEW] 빈 칸에는 표면이 없으므로 건너뛴다.
          continue; // [NEW] 불필요한 여섯 면 검사를 생략한다.
        } // [NEW] 빈 블록 처리를 끝낸다.
        const worldX = worldOffsetX + x; // [NEW] 현재 블록의 월드 x 좌표를 계산한다.
        const worldZ = worldOffsetZ + z; // [NEW] 현재 블록의 월드 z 좌표를 계산한다.
        const accumulator = TRANSPARENT_BLOCK_IDS.has(blockId) ? transparent : opaque; // [NEW] 블록 종류에 따라 분리된 메시에 면을 추가한다.
        for (const face of FACES) { // [NEW] 현재 블록의 여섯 방향 면을 검사한다.
          const neighborId = getBlockAtWorld(worldX + face.normal[0], y + face.normal[1], worldZ + face.normal[2], chunks, chunk); // [NEW] 인접 청크 경계까지 포함해 면 바깥 블록을 읽는다.
          if (!shouldRenderFace(blockId, neighborId)) { // [NEW] 내부 면이나 중복 투명 면인지 확인한다.
            continue; // [NEW] 보이지 않는 면은 버퍼에 기록하지 않는다.
          } // [NEW] 면 컬링 분기를 끝낸다.
          appendFace(accumulator, worldX, y, worldZ, blockId, face, chunks, chunk); // [NEW] 노출된 면의 UV·명암·AO를 기록한다.
        } // [NEW] 현재 블록의 여섯 면 검사를 끝낸다.
      } // [NEW] 현재 x 줄을 끝낸다.
    } // [NEW] 현재 z 줄을 끝낸다.
  } // [NEW] 청크 전체 메싱을 끝낸다.
  return { opaque: createBuffers(opaque), transparent: createBuffers(transparent) };
} // [NEW] 청크 메셔를 끝낸다.

export function meshChunk(chunk: Chunk, chunks: ReadonlyMap<string, Chunk>): ChunkMeshData {
  const buffers = meshChunkBuffers(chunk, chunks);
  return { opaque: createGeometryFromBuffers(buffers.opaque), transparent: createGeometryFromBuffers(buffers.transparent) };
}
