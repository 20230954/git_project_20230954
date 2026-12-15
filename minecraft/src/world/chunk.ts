// [NEW] 청크 블록 데이터와 월드·청크·로컬 좌표 변환을 제공한다.
import { BlockId, CHUNK_DEPTH, CHUNK_HEIGHT, CHUNK_VOLUME, CHUNK_WIDTH } from '../engine/constants'; // [NEW] 청크 크기와 빈 칸 ID를 공유한다.

// [NEW] 월드 좌표 하나를 해당 청크 인덱스와 로컬 인덱스로 나눈다.
export interface ChunkCoordinate { // [NEW] 청크 번호와 내부 블록 번호를 함께 표현한다.
  readonly chunk: number; // [NEW] 월드에서의 청크 번호다.
  readonly local: number; // [NEW] 해당 청크 내부의 0부터 시작하는 블록 번호다.
} // [NEW] 청크 좌표 타입을 끝낸다.

// [NEW] x-z 월드 좌표의 청크 위치와 로컬 위치를 함께 반환한다.
export interface LocalBlockPosition { // [NEW] x-z 청크 좌표 변환 결과를 표현한다.
  readonly chunkX: number; // [NEW] 블록이 속한 청크의 x 번호다.
  readonly chunkZ: number; // [NEW] 블록이 속한 청크의 z 번호다.
  readonly localX: number; // [NEW] 청크 내부 x 좌표다.
  readonly localZ: number; // [NEW] 청크 내부 z 좌표다.
} // [NEW] 로컬 블록 위치 타입을 끝낸다.

// [NEW] 음수 좌표에서도 올바른 청크와 로컬 위치를 계산한다.
export function worldToChunkCoordinate(worldCoordinate: number, chunkSize: number): ChunkCoordinate { // [NEW] floor 나눗셈으로 경계 좌표를 정확히 처리한다.
  if (!Number.isInteger(chunkSize) || chunkSize <= 0) { // [NEW] 잘못된 청크 크기가 좌표 계산을 망가뜨리지 않게 검사한다.
    throw new RangeError(`청크 크기는 양의 정수여야 합니다: ${chunkSize}`); // [NEW] 잘못된 설정을 명확히 알린다.
  } // [NEW] 청크 크기 검사를 끝낸다.
  const chunk = Math.floor(worldCoordinate / chunkSize); // [NEW] 음수에서도 아래 방향으로 청크 번호를 구한다.
  return { chunk, local: worldCoordinate - chunk * chunkSize }; // [NEW] 청크 번호와 0부터 시작하는 로컬 좌표를 반환한다.
} // [NEW] 좌표 변환 함수를 끝낸다.

// [NEW] 월드 x-z 좌표를 청크 번호와 청크 내부 좌표로 변환한다.
export function worldToLocalBlockPosition(worldX: number, worldZ: number): LocalBlockPosition { // [NEW] mesher가 인접 청크 데이터를 찾을 때 사용한다.
  const x = worldToChunkCoordinate(worldX, CHUNK_WIDTH); // [NEW] x축 청크와 로컬 좌표를 계산한다.
  const z = worldToChunkCoordinate(worldZ, CHUNK_DEPTH); // [NEW] z축 청크와 로컬 좌표를 계산한다.
  return { chunkX: x.chunk, chunkZ: z.chunk, localX: x.local, localZ: z.local }; // [NEW] 변환 결과를 명시적 속성으로 반환한다.
} // [NEW] x-z 위치 변환 함수를 끝낸다.

// [NEW] 청크 맵에서 일관되게 사용할 좌표 키를 만든다.
export function getChunkKey(chunkX: number, chunkZ: number): string { // [NEW] 같은 청크 좌표가 언제나 같은 문자열을 만든다.
  return `${chunkX},${chunkZ}`; // [NEW] 청크 좌표를 쉼표로 구분해 반환한다.
} // [NEW] 청크 키 생성 함수를 끝낸다.

// [NEW] Uint8Array로 블록을 압축 저장하는 16x64x16 청크 데이터 모델이다.
export class Chunk { // [NEW] 하나의 수직 청크와 x-z 월드 위치를 관리한다.
  readonly data: Uint8Array; // [NEW] 블록 ID를 한 바이트씩 행 우선 방식으로 저장한다.
  dirty = true; // [NEW] 새 청크는 처음 렌더링될 때까지 리메싱 대상으로 표시한다.

  constructor(readonly chunkX: number, readonly chunkZ: number, data: Uint8Array = new Uint8Array(CHUNK_VOLUME)) { // [NEW] 청크 좌표와 선택적 워커 버퍼를 연결한다.
    if (!Number.isInteger(chunkX) || !Number.isInteger(chunkZ)) { // [NEW] 청크 맵 키가 흔들리지 않도록 정수 좌표만 허용한다.
      throw new RangeError('청크 좌표는 정수여야 합니다.'); // [NEW] 잘못된 생성 좌표를 명확히 알린다.
    } // [NEW] 청크 좌표 검사를 끝낸다.
    if (data.length !== CHUNK_VOLUME) {
      throw new RangeError(`청크 데이터 크기가 올바르지 않습니다: ${data.length}`);
    }
    this.data = data;
  } // [NEW] 청크 생성을 끝낸다.

  // [NEW] 로컬 블록 좌표의 ID를 읽고 청크 밖은 빈 공간으로 취급한다.
  getBlock(x: number, y: number, z: number): BlockId { // [NEW] 메셔와 게임 로직이 청크 데이터를 안전하게 읽는다.
    if (!this.isInBounds(x, y, z)) { // [NEW] 청크 범위를 벗어난 요청인지 확인한다.
      return BlockId.Air; // [NEW] 이웃 청크를 조회할 수 없는 범위는 빈 공간으로 돌려준다.
    } // [NEW] 읽기 경계 검사를 끝낸다.
    return this.data[this.getIndex(x, y, z)] as BlockId; // [NEW] 검증한 바이트 값을 블록 ID로 반환한다.
  } // [NEW] 블록 읽기를 끝낸다.

  // [NEW] 블록 ID를 청크 내부에 쓰고 잘못된 좌표는 오류로 알린다.
  setBlock(x: number, y: number, z: number, blockId: BlockId): void { // [NEW] 테스트 지형을 구성하고 이후 편집 기능이 재사용한다.
    if (!this.isInBounds(x, y, z)) { // [NEW] 청크 범위 밖에 쓰려는 상황인지 확인한다.
      throw new RangeError(`청크 로컬 좌표가 범위를 벗어났습니다: (${x}, ${y}, ${z})`); // [NEW] 잘못된 블록 좌표를 명확히 알린다.
    } // [NEW] 쓰기 경계 검사를 끝낸다.
    if (!Number.isInteger(blockId) || blockId < BlockId.Air || blockId > BlockId.Planks) { // [NEW] Uint8Array에 정의되지 않은 ID가 저장되지 않게 한다.
      throw new RangeError(`정의되지 않은 블록 ID입니다: ${blockId}`); // [NEW] 잘못된 블록 ID를 개발자에게 알린다.
    } // [NEW] 블록 ID 검사를 끝낸다.
    this.data[this.getIndex(x, y, z)] = blockId; // [NEW] x가 가장 빠르게 변하는 순서로 블록을 저장한다.
    this.dirty = true; // [NEW] 블록이 바뀐 청크는 다음 메싱 때 갱신한다.
  } // [NEW] 블록 쓰기를 끝낸다.

  // [NEW] 로컬 좌표가 모두 정수이며 청크 크기 안에 있는지 확인한다.
  private isInBounds(x: number, y: number, z: number): boolean { // [NEW] 읽기와 쓰기가 같은 좌표 규칙을 사용하게 한다.
    return Number.isInteger(x) && Number.isInteger(y) && Number.isInteger(z) && x >= 0 && x < CHUNK_WIDTH && y >= 0 && y < CHUNK_HEIGHT && z >= 0 && z < CHUNK_DEPTH; // [NEW] x-y-z 경계를 함께 확인한다.
  } // [NEW] 좌표 검사 함수를 끝낸다.

  // [NEW] x-y-z 로컬 좌표를 연속 배열의 인덱스로 바꾼다.
  private getIndex(x: number, y: number, z: number): number { // [NEW] x 좌표가 배열에서 가장 빠르게 증가한다.
    return y * CHUNK_WIDTH * CHUNK_DEPTH + z * CHUNK_WIDTH + x; // [NEW] 청크 크기에 맞춘 행 우선 인덱스를 반환한다.
  } // [NEW] 배열 인덱스 계산을 끝낸다.
} // [NEW] 청크 저장소 클래스를 끝낸다.
