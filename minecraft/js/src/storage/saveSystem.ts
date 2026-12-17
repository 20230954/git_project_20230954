// [NEW] IndexedDB에 플레이어 상태와 희소 청크 변경분만 저장한다.
import type { ChunkBlockDeltas } from '../world/world'; // [NEW] 월드의 compact delta 직렬화 형식을 공유한다.
import { BlockId } from '../engine/constants'; // [NEW] 저장 드롭 블록 ID를 검증한다. // [NEW]
import { INVENTORY_SLOT_COUNT, isInventoryItemId } from '../entities/inventory'; // [NEW] 인벤토리 스키마와 아이템 ID 검증을 재사용한다. // [NEW]
import type { InventorySnapshot, InventorySlotSnapshot } from '../entities/inventory'; // [NEW] 플레이어 인벤토리의 엄격한 저장 타입이다. // [NEW]
import type { ItemEntitySaveState } from '../entities/itemEntity'; // [NEW] 월드에 남은 물리 드롭을 저장한다. // [NEW]

const DATABASE_NAME = 'voxel-world-saves'; // [NEW] 이 게임의 저장소를 다른 IndexedDB 앱과 분리한다.
const DATABASE_VERSION = 1; // [NEW] 기존 object store 구조를 유지해 다른 탭을 막는 불필요한 DB 업그레이드를 피한다. // [NEW]
const WORLD_STORE = 'worlds'; // [NEW] 시드별 월드 스냅샷을 보관하는 object store다.
const SETTINGS_STORE = 'settings'; // [NEW] 마지막으로 플레이한 시드를 기억하는 object store다.
const ACTIVE_WORLD_KEY = 'active-world'; // [NEW] 이어하기 대상 월드 시드를 가리키는 키다.

// [NEW] 저장할 플레이어 위치·시선·선택 핫바 슬롯이다.
export interface PlayerSaveState { // [NEW] IndexedDB에 저장하는 플레이어 상태다.
  readonly x: number; // [NEW] 발 기준 월드 x 위치다.
  readonly y: number; // [NEW] 발 기준 월드 y 위치다.
  readonly z: number; // [NEW] 발 기준 월드 z 위치다.
  readonly yaw: number; // [NEW] 좌우 시선 회전 라디안이다.
  readonly pitch: number; // [NEW] 상하 시선 회전 라디안이다.
  readonly hotbarIndex: number; // [NEW] 선택된 0~8 핫바 슬롯이다.
  readonly inventory: InventorySnapshot; // [NEW] 핫바와 보관 칸의 아이템 스택이다. // [NEW]
} // [NEW] 플레이어 저장 상태 타입을 끝낸다.

// [NEW] 저장할 월드 스냅샷은 수정 청크의 delta만 포함한다.
export interface WorldSaveSnapshot { // [NEW] 게임에서 저장 시스템으로 전달하는 원본 상태다.
  readonly seed: string; // [NEW] 입력한 정규화 시드 문자열을 월드 저장 키로 사용한다.
  readonly player: PlayerSaveState; // [NEW] 위치·시선·핫바 선택을 함께 복원한다.
  readonly chunks: readonly ChunkBlockDeltas[]; // [NEW] 절차 생성 청크는 제외하고 수정분만 저장한다.
  readonly items: readonly ItemEntitySaveState[]; // [NEW] 아직 수집되지 않은 물리 드롭도 보존한다. // [NEW]
} // [NEW] 저장 스냅샷 타입을 끝낸다.

// [NEW] 버전 필드를 추가해 향후 저장 스키마를 안전하게 확장한다.
export interface LoadedWorldSave extends WorldSaveSnapshot { // [NEW] IndexedDB world store에서 복원하는 레코드다.
  readonly version: number; // [NEW] 현재 레코드의 데이터 형식 버전이다.
  readonly updatedAt: number; // [NEW] 가장 최근 저장 시각의 epoch milliseconds다.
} // [NEW] IndexedDB 월드 레코드 타입을 끝낸다.

// [NEW] 이어하기 레코드는 별도 store에서 마지막 시드를 가리킨다.
interface ActiveWorldRecord { // [NEW] 현재 게임을 이어갈 월드 식별자다.
  readonly key: string; // [NEW] object store의 고정 키다.
  readonly seed: string; // [NEW] 마지막으로 저장된 월드 시드다.
} // [NEW] 이어하기 레코드 타입을 끝낸다.

// [NEW] Phase 7 저장 데이터에 인벤토리 필드가 없을 때 빈 36칸을 제공한다.
function createEmptyInventorySnapshot(): InventorySnapshot { // [NEW] 기존 월드의 플레이어 데이터를 호환한다.
  return { slots: Array.from({ length: INVENTORY_SLOT_COUNT }, () => null), offhand: null }; // [NEW] 새로 추가된 슬롯은 비어 있는 상태로 시작한다.
} // [NEW] 기본 인벤토리 스냅샷 생성을 끝낸다.

// [NEW] IndexedDB 입력에서 인벤토리 슬롯과 스택 상한을 검증한다.
function validateInventory(value: unknown, seed: string): InventorySnapshot { // [NEW] 저장 손상을 빈 아이템으로 조용히 바꾸지 않는다.
  if (typeof value !== 'object' || value === null || !Array.isArray((value as Record<string, unknown>)['slots'])) { // [NEW] 스냅샷 객체와 슬롯 배열을 확인한다.
    throw new Error(`시드 "${seed}" 저장 데이터의 인벤토리 형식이 손상되었습니다.`); // [NEW] 필수 인벤토리 누락을 알린다.
  } // [NEW] 인벤토리 컨테이너 검사를 끝낸다.
  const rawSlots = (value as Record<string, unknown>)['slots'] as unknown[]; // [NEW] 이후 요소를 unknown으로 검증한다.
  if (rawSlots.length !== INVENTORY_SLOT_COUNT) { // [NEW] 현재 36칸 인벤토리와 길이가 일치하는지 확인한다.
    throw new Error(`시드 "${seed}" 저장 데이터의 인벤토리 슬롯 수가 올바르지 않습니다.`); // [NEW] 호환되지 않는 배열을 거부한다.
  } // [NEW] 슬롯 길이 검사를 끝낸다.
  const slots: Array<InventorySlotSnapshot | null> = rawSlots.map((rawSlot: unknown, index: number) => { // [NEW] 각 슬롯을 타입과 수량 기준으로 검증한다.
    if (rawSlot === null) { // [NEW] 빈 슬롯은 null로 직렬화한다.
      return null; // [NEW] 빈 스택으로 복원한다.
    } // [NEW] 빈 슬롯 분기를 끝낸다.
    if (typeof rawSlot !== 'object') { // [NEW] 스택이 객체 형태인지 확인한다.
      throw new Error(`시드 "${seed}" 저장 데이터의 ${index + 1}번 인벤토리 슬롯이 손상되었습니다.`); // [NEW] 잘못된 슬롯을 건너뛰지 않는다.
    } // [NEW] 슬롯 객체 확인을 끝낸다.
    const rawStack = rawSlot as Record<string, unknown>; // [NEW] 아이템 ID와 수량을 안전하게 읽는다.
    const itemId = rawStack['itemId']; // [NEW] 아이템 종류를 가져온다.
    const count = rawStack['count']; // [NEW] 스택 수량을 가져온다.
    if (!isInventoryItemId(itemId) || typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > 64) { // [NEW] 아이템 등록 여부와 64개 상한을 검사한다.
      throw new Error(`시드 "${seed}" 저장 데이터의 ${index + 1}번 스택이 유효하지 않습니다.`); // [NEW] 잘못된 스택을 복원하지 않는다.
    } // [NEW] 스택 값 검증을 끝낸다.
    return { itemId, count }; // [NEW] 확인된 스택을 공개 인벤토리 타입으로 반환한다.
  }); // [NEW] 모든 슬롯 검증을 끝낸다.
  const rawOffhand = (value as Record<string, unknown>)['offhand'];
  let offhand: InventorySlotSnapshot | null = null;
  if (rawOffhand !== undefined && rawOffhand !== null) {
    if (typeof rawOffhand !== 'object') {
      throw new Error(`시드 "${seed}" 저장 데이터의 보조 손 슬롯이 손상되었습니다.`);
    }
    const rawStack = rawOffhand as Record<string, unknown>;
    const itemId = rawStack['itemId'];
    const count = rawStack['count'];
    if (!isInventoryItemId(itemId) || typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > 64) {
      throw new Error(`시드 "${seed}" 저장 데이터의 보조 손 스택이 유효하지 않습니다.`);
    }
    offhand = { itemId, count };
  }
  return { slots, offhand }; // [NEW] 검증된 슬롯 배열과 보조 손 상태를 인벤토리 스냅샷으로 묶는다.
} // [NEW] 저장 인벤토리 검증을 끝낸다.

// [NEW] IndexedDB에서 읽은 드롭 배열의 종류와 위치·속도를 검증한다.
function validateItemEntities(value: unknown, seed: string): readonly ItemEntitySaveState[] { // [NEW] 유한하지 않은 위치가 게임 물리를 오염시키지 않게 한다.
  if (!Array.isArray(value)) { // [NEW] 저장 버전 2에서 드롭 목록이 배열인지 확인한다.
    throw new Error(`시드 "${seed}" 저장 데이터의 드롭 목록이 손상되었습니다.`); // [NEW] 잘못된 엔티티 컨테이너를 알린다.
  } // [NEW] 드롭 목록 컨테이너 검사를 끝낸다.
  return (value as unknown[]).map((rawItem: unknown, index: number) => { // [NEW] 각 엔티티의 수치와 블록 ID를 검증한다.
    if (typeof rawItem !== 'object' || rawItem === null) { // [NEW] 드롭 레코드가 객체인지 확인한다.
      throw new Error(`시드 "${seed}" 저장 데이터의 ${index + 1}번째 드롭이 손상되었습니다.`); // [NEW] 잘못된 아이템을 무시하지 않는다.
    } // [NEW] 드롭 레코드 객체 검사를 끝낸다.
    const item = rawItem as Record<string, unknown>; // [NEW] 검증할 속성을 unknown으로 읽는다.
    const itemId = item['itemId'] ?? item['blockId']; // [NEW] 구버전 블록 드롭과 신규 몹 전리품을 모두 읽는다.
    const x = item['x']; // [NEW] 드롭 x 좌표를 읽는다.
    const y = item['y']; // [NEW] 드롭 y 좌표를 읽는다.
    const z = item['z']; // [NEW] 드롭 z 좌표를 읽는다.
    const velocityX = item['velocityX']; // [NEW] 드롭 x축 속도를 읽는다.
    const velocityY = item['velocityY']; // [NEW] 드롭 y축 속도를 읽는다.
    const velocityZ = item['velocityZ']; // [NEW] 드롭 z축 속도를 읽는다.
    if (!isInventoryItemId(itemId) || itemId === BlockId.Bedrock || itemId === BlockId.Water || ![x, y, z, velocityX, velocityY, velocityZ].every((coordinate) => typeof coordinate === 'number' && Number.isFinite(coordinate))) { // [NEW] 파괴 불가 블록과 비유한 물리값을 거부한다.
      throw new Error(`시드 "${seed}" 저장 데이터의 ${index + 1}번째 드롭 값이 유효하지 않습니다.`); // [NEW] 저장된 드롭 손상을 명확히 표시한다.
    } // [NEW] 드롭 레코드 필드 검증을 끝낸다.
    return { itemId, x: x as number, y: y as number, z: z as number, velocityX: velocityX as number, velocityY: velocityY as number, velocityZ: velocityZ as number }; // [NEW] 유효한 숫자만 아이템 복원 타입으로 반환한다.
  }); // [NEW] 모든 드롭 레코드 검증을 끝낸다.
} // [NEW] 드롭 엔티티 저장 검증을 끝낸다.

// [NEW] IndexedDB request 결과를 이벤트 리스너 방식에서 Promise로 바꾼다.
function requestResult<T>(request: IDBRequest<T>): Promise<T> { // [NEW] 성공 결과와 오류를 호출자에 전달한다.
  return new Promise((resolve, reject) => { // [NEW] IndexedDB 이벤트를 한 번만 완료되는 비동기 결과로 만든다.
    request.onsuccess = () => resolve(request.result); // [NEW] 완료된 요청의 타입 있는 결과를 돌려준다.
    request.onerror = () => reject(request.error ?? new Error('IndexedDB 요청에 실패했습니다.')); // [NEW] 요청 실패 원인을 숨기지 않는다.
  }); // [NEW] IDB 요청 Promise를 반환한다.
} // [NEW] 요청 변환 함수를 끝낸다.

// [NEW] 트랜잭션 완료까지 기다려 중간 요청 성공을 저장 성공으로 오인하지 않는다.
function transactionCompletion(transaction: IDBTransaction): Promise<void> { // [NEW] commit 또는 abort 결과를 호출자에 알린다.
  return new Promise((resolve, reject) => { // [NEW] IndexedDB 트랜잭션 이벤트를 Promise로 묶는다.
    transaction.oncomplete = () => resolve(); // [NEW] commit된 경우에만 저장 완료를 확인한다.
    transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB 트랜잭션에 실패했습니다.')); // [NEW] 오류 이벤트를 명시적으로 전달한다.
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB 트랜잭션이 중단되었습니다.')); // [NEW] 중단된 저장을 성공으로 처리하지 않는다.
  }); // [NEW] 완료 Promise를 반환한다.
} // [NEW] 트랜잭션 대기 함수를 끝낸다.

// [NEW] IndexedDB를 열고 필요한 object store를 최초 생성한다.
function openDatabase(): Promise<IDBDatabase> { // [NEW] 브라우저 저장소 연결을 공유할 Promise를 만든다.
  return new Promise((resolve, reject) => { // [NEW] IndexedDB 초기화 이벤트를 비동기로 기다린다.
    if (typeof indexedDB === 'undefined') { // [NEW] 비지원 브라우저에서 메모리 저장처럼 가장하지 않는다.
      reject(new Error('이 브라우저는 IndexedDB 저장을 지원하지 않습니다.')); // [NEW] 저장 기능을 시작할 수 없음을 알린다.
      return; // [NEW] 사용할 수 없는 API에 요청하지 않는다.
    } // [NEW] IndexedDB 지원 확인을 끝낸다.
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION); // [NEW] 앱 전용 DB를 요청한다.
    let wasBlocked = false; // [NEW] 요청이 거부된 뒤 늦게 열리면 연결을 닫을 수 있게 기억한다.
    request.onupgradeneeded = () => { // [NEW] 첫 실행 또는 버전 업그레이드 때만 스키마를 준비한다.
      const database = request.result; // [NEW] 업그레이드 중인 데이터베이스를 가져온다.
      if (!database.objectStoreNames.contains(WORLD_STORE)) { // [NEW] 기존 월드 데이터가 있으면 보존한다.
        database.createObjectStore(WORLD_STORE, { keyPath: 'seed' }); // [NEW] 월드 레코드를 시드로 직접 조회한다.
      } // [NEW] 월드 store 생성을 끝낸다.
      if (!database.objectStoreNames.contains(SETTINGS_STORE)) { // [NEW] 기존 설정 store가 없는 경우에만 만든다.
        database.createObjectStore(SETTINGS_STORE, { keyPath: 'key' }); // [NEW] 이어하기 시드 메타데이터를 보관한다.
      } // [NEW] 설정 store 생성을 끝낸다.
    }; // [NEW] 스키마 업그레이드 핸들러를 끝낸다.
    request.onsuccess = () => { // [NEW] 준비된 연결을 공개하거나 실패한 요청의 뒤늦은 연결을 닫는다.
      if (wasBlocked) { // [NEW] Promise가 이미 blocked 오류로 끝났는지 확인한다.
        request.result.close(); // [NEW] 사용하지 않는 데이터베이스 연결을 해제한다.
        return; // [NEW] 실패한 Promise를 다시 성공으로 바꾸지 않는다.
      } // [NEW] blocked 뒤 연결 정리를 끝낸다.
      resolve(request.result); // [NEW] 정상적으로 준비된 연결을 공개한다.
    }; // [NEW] 연결 성공 핸들러를 끝낸다.
    request.onerror = () => reject(request.error ?? new Error('IndexedDB 데이터베이스를 열지 못했습니다.')); // [NEW] 열기 오류를 명시한다.
    request.onblocked = () => { // [NEW] 다른 탭 때문에 업그레이드가 멈춘 상태를 보고한다.
      wasBlocked = true; // [NEW] 이후 늦은 onsuccess가 오면 열린 연결을 닫게 한다.
      reject(new Error('다른 탭이 저장소 업그레이드를 막고 있습니다. 다른 게임 탭을 닫고 다시 시도해 주세요.')); // [NEW] 다른 탭 때문에 대기하는 상태를 안내한다.
    }; // [NEW] blocked 처리 핸들러를 끝낸다.
  }); // [NEW] DB 연결 Promise를 반환한다.
} // [NEW] DB 열기 함수를 끝낸다.

// [NEW] IndexedDB에서 읽은 레코드의 구조와 플레이어 숫자를 검증한다.
function validateWorldRecord(value: unknown, expectedSeed: string): LoadedWorldSave | null { // [NEW] 손상되거나 다른 월드의 상태를 조용히 적용하지 않는다.
  if (value === undefined) { // [NEW] 해당 시드로 저장된 월드가 없는 정상 상태인지 확인한다.
    return null; // [NEW] 새 월드 시작을 위해 빈 상태를 반환한다.
  } // [NEW] 새 월드 검사 분기를 끝낸다.
  if (typeof value !== 'object' || value === null) { // [NEW] 레코드가 객체 형태인지 검사한다.
    throw new Error(`시드 "${expectedSeed}" 저장 데이터가 올바른 레코드가 아닙니다.`); // [NEW] 저장 손상을 명확히 표시한다.
  } // [NEW] 레코드 객체 검사를 끝낸다.
  const record = value as Record<string, unknown>; // [NEW] DB 데이터를 안전한 unknown 프로퍼티 접근으로 검사한다.
  const playerValue = record['player']; // [NEW] 플레이어 상태를 분리해 검사한다.
  if (typeof playerValue !== 'object' || playerValue === null) { // [NEW] 플레이어 데이터가 객체인지 확인한다.
    throw new Error(`시드 "${expectedSeed}" 저장 데이터에 플레이어 상태가 없습니다.`); // [NEW] 필수 데이터 누락을 알린다.
  } // [NEW] 플레이어 객체 확인을 끝낸다.
  const player = playerValue as Record<string, unknown>; // [NEW] 입력된 플레이어 필드를 하나씩 검증한다.
  const x = player['x']; // [NEW] 플레이어 발의 월드 x 좌표를 읽는다.
  const y = player['y']; // [NEW] 플레이어 발의 월드 y 좌표를 읽는다.
  const z = player['z']; // [NEW] 플레이어 발의 월드 z 좌표를 읽는다.
  const yaw = player['yaw']; // [NEW] 플레이어 좌우 시선 각도를 읽는다.
  const pitch = player['pitch']; // [NEW] 플레이어 상하 시선 각도를 읽는다.
  if (typeof x !== 'number' || !Number.isFinite(x) || typeof y !== 'number' || !Number.isFinite(y) || typeof z !== 'number' || !Number.isFinite(z) || typeof yaw !== 'number' || !Number.isFinite(yaw) || typeof pitch !== 'number' || !Number.isFinite(pitch)) { // [NEW] NaN과 Infinity가 컨트롤러에 들어가지 않게 한다.
    throw new Error(`시드 "${expectedSeed}" 저장 데이터의 플레이어 좌표 또는 시선이 손상되었습니다.`); // [NEW] 잘못된 플레이어 상태를 알린다.
  } // [NEW] 숫자 필드 검증을 끝낸다.
  const hotbarIndex = player['hotbarIndex']; // [NEW] 선택 핫바 인덱스를 검사한다.
  const chunksValue = record['chunks']; // [NEW] 저장 청크 델타 배열을 검사한다.
  if (typeof hotbarIndex !== 'number' || !Number.isInteger(hotbarIndex) || hotbarIndex < 0 || hotbarIndex > 8 || !Array.isArray(chunksValue)) { // [NEW] 핫바 범위와 델타 컨테이너를 검증한다.
    throw new Error(`시드 "${expectedSeed}" 저장 데이터의 핫바 또는 청크 목록이 손상되었습니다.`); // [NEW] 잘못된 저장 상태를 표시한다.
  } // [NEW] 핫바와 청크 배열 검증을 끝낸다.
  const rawChunks = chunksValue as unknown[]; // [NEW] Array.isArray가 확인한 값을 any 없이 unknown 요소 배열로 다룬다.
  const chunks: ChunkBlockDeltas[] = rawChunks.map((chunkValue: unknown, index: number) => { // [NEW] 모든 수정 청크 레코드의 좌표와 압축 버퍼를 검사한다.
    if (typeof chunkValue !== 'object' || chunkValue === null) { // [NEW] 각 델타가 객체인지 확인한다.
      throw new Error(`시드 "${expectedSeed}" 저장 데이터의 ${index}번째 청크가 손상되었습니다.`); // [NEW] 손상된 청크를 건너뛰지 않는다.
    } // [NEW] 청크 객체 검사를 끝낸다.
    const chunk = chunkValue as Record<string, unknown>; // [NEW] 청크 델타 필드를 검사한다.
    const chunkX = chunk['chunkX']; // [NEW] 변경 청크의 x좌표를 읽는다.
    const chunkZ = chunk['chunkZ']; // [NEW] 변경 청크의 z좌표를 읽는다.
    const indices = chunk['indices']; // [NEW] 16비트 블록 인덱스를 읽는다.
    const blockIds = chunk['blockIds']; // [NEW] 8비트 블록 ID를 읽는다.
    if (typeof chunkX !== 'number' || !Number.isInteger(chunkX) || typeof chunkZ !== 'number' || !Number.isInteger(chunkZ) || !(indices instanceof Uint16Array) || !(blockIds instanceof Uint8Array)) { // [NEW] typed array가 원래 저장 포맷대로 복원됐는지 확인한다.
      throw new Error(`시드 "${expectedSeed}" 저장 데이터의 ${index}번째 청크 형식이 손상되었습니다.`); // [NEW] 잘못된 직렬화 형식을 표시한다.
    } // [NEW] 청크 좌표와 typed array 검사를 끝낸다.
    if (indices.length !== blockIds.length) { // [NEW] 인덱스와 블록 ID 배열이 쌍으로 보존됐는지 확인한다.
      throw new Error(`시드 "${expectedSeed}" 저장 데이터의 ${index}번째 청크 배열 길이가 다릅니다.`); // [NEW] 잘린 델타를 복원하지 않는다.
    } // [NEW] 델타 배열 길이 검사를 끝낸다.
    const delta: ChunkBlockDeltas = { chunkX, chunkZ, indices, blockIds }; // [NEW] 검증된 필드를 월드 복원 타입에 맞춘다.
    return delta; // [NEW] 검증된 변경 청크 하나를 반환한다.
  }); // [NEW] 모든 저장 청크의 검증을 끝낸다.
  const version = record['version']; // [NEW] 저장 스키마 버전을 읽는다.
  const seed = record['seed']; // [NEW] 저장 월드 식별자를 읽는다.
  const updatedAt = record['updatedAt']; // [NEW] 마지막 저장 시각을 읽는다.
  if ((version !== 1 && version !== 2 && version !== 3) || seed !== expectedSeed || typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) { // [NEW] 기존 월드와 새 저장 버전의 키·시각을 검증한다.
    throw new Error(`시드 "${expectedSeed}" 저장 데이터 버전 또는 식별자가 유효하지 않습니다.`); // [NEW] 호환되지 않는 데이터를 조용히 덮지 않는다.
  } // [NEW] 레코드 메타데이터 검증을 끝낸다.
  const inventory = version === 1 ? createEmptyInventorySnapshot() : validateInventory(player['inventory'], expectedSeed); // [NEW] Phase 7 저장은 빈 인벤토리로, 새 저장은 검증 후 복원한다.
  const items = version === 1 ? [] : validateItemEntities(record['items'], expectedSeed); // [NEW] 기존 저장에는 없던 드롭 목록을 빈 배열로 복원한다.
  const validatedPlayer: PlayerSaveState = { x, y, z, yaw, pitch, hotbarIndex, inventory }; // [NEW] 검증한 플레이어와 인벤토리 상태를 묶는다.
  return { version: 3, seed: expectedSeed, updatedAt, player: validatedPlayer, chunks, items }; // [NEW] 현재 저장 형태로 정규화한 월드 결과를 반환한다.
} // [NEW] IndexedDB 레코드 검증을 끝낸다.

// [NEW] 월드 편집 델타와 플레이어 상태의 IndexedDB 저장·복원을 담당한다.
export class SaveSystem { // [NEW] compact save 데이터의 수명과 직렬화 순서를 관리한다.
  private readonly databasePromise = openDatabase(); // [NEW] 모든 읽기·쓰기 작업에서 같은 DB 연결을 사용한다.
  private writeTail: Promise<void> = Promise.resolve(); // [NEW] 저장 트랜잭션 순서를 유지하는 큐다.

  // [NEW] 마지막 저장 월드 키를 읽어 이어하기 버튼을 구성한다.
  async loadLastSeed(): Promise<string | null> { // [NEW] 새로고침 뒤 최근 월드의 시드를 찾는다.
    const database = await this.databasePromise; // [NEW] 데이터베이스 초기화를 기다린다.
    const transaction = database.transaction(SETTINGS_STORE, 'readonly'); // [NEW] 메타데이터만 읽는 트랜잭션을 연다.
    const completion = transactionCompletion(transaction); // [NEW] 실제 트랜잭션 완료까지 기다릴 Promise를 만든다.
    const request = transaction.objectStore(SETTINGS_STORE).get(ACTIVE_WORLD_KEY) as IDBRequest<ActiveWorldRecord | undefined>; // [NEW] 마지막 활성 시드 레코드를 조회한다.
    const [result] = await Promise.all([requestResult(request), completion]); // [NEW] 요청 결과와 트랜잭션 완료를 모두 기다린다.
    if (!result) { // [NEW] 아직 시작한 적이 없는 브라우저인지 확인한다.
      return null; // [NEW] 새 월드 메뉴를 기본으로 보여준다.
    } // [NEW] 기존 활성 시드 확인을 끝낸다.
    if (typeof result.seed !== 'string' || result.seed.trim().length === 0) { // [NEW] 손상된 마지막 시드가 입력 필드에 들어가지 않게 한다.
      throw new Error('마지막으로 사용한 월드 시드가 손상되었습니다. 새 시드를 입력해 주세요.'); // [NEW] 이어하기 메타데이터 오류를 알린다.
    } // [NEW] 마지막 시드 검증을 끝낸다.
    return result.seed; // [NEW] 이어하기용 월드 식별자를 반환한다.
  } // [NEW] 마지막 시드 조회를 끝낸다.

  // [NEW] 입력 시드와 일치하는 월드 저장 데이터를 읽는다.
  async loadWorld(seed: string): Promise<LoadedWorldSave | null> { // [NEW] 새 월드와 저장된 월드를 같은 진입 경로로 처리한다.
    this.validateSeed(seed); // [NEW] 빈 키 조회를 방지한다.
    const database = await this.databasePromise; // [NEW] 데이터베이스 초기화를 기다린다.
    const transaction = database.transaction(WORLD_STORE, 'readonly'); // [NEW] 해당 월드 하나만 읽는 트랜잭션을 연다.
    const completion = transactionCompletion(transaction); // [NEW] 트랜잭션 완료 상태를 함께 기다린다.
    const request = transaction.objectStore(WORLD_STORE).get(seed) as IDBRequest<unknown>; // [NEW] 시드 키에 해당하는 레코드를 조회한다.
    const [rawRecord] = await Promise.all([requestResult(request), completion]); // [NEW] 데이터와 트랜잭션 성공을 함께 확인한다.
    return validateWorldRecord(rawRecord, seed); // [NEW] 구조를 검증한 레코드만 월드에 넘긴다.
  } // [NEW] 월드 로드를 끝낸다.

  // [NEW] 직렬화된 델타와 플레이어 상태를 한 트랜잭션으로 원자적으로 저장한다.
  save(snapshot: WorldSaveSnapshot): Promise<void> { // [NEW] 주기 저장과 편집 직후 저장이 호출하는 공통 API다.
    this.validateSeed(snapshot.seed); // [NEW] 잘못된 월드 키를 DB에 기록하지 않는다.
    this.validatePlayerState(snapshot.player); // [NEW] 유효하지 않은 좌표나 핫바 값이 기존 저장을 덮지 않게 한다.
    validateItemEntities(snapshot.items, snapshot.seed); // [NEW] 잘못된 드롭 좌표가 저장 데이터를 오염시키지 않게 한다. // [NEW]
    const write = this.writeTail.then(() => this.writeSnapshot(snapshot)); // [NEW] 저장 순서를 보존해 오래된 요청이 최신 상태를 덮지 않게 한다.
    this.writeTail = write.then(() => undefined, () => undefined); // [NEW] 실패를 호출자에게 돌려주면서 이후 저장 요청은 이어서 처리한다.
    return write; // [NEW] 호출자가 저장 실패를 UI에 명시할 수 있게 Promise를 반환한다.
  } // [NEW] 월드 저장 요청을 끝낸다.

  // [NEW] 저장 트랜잭션을 만들고 compact typed array를 구조화 복제한다.
  private async writeSnapshot(snapshot: WorldSaveSnapshot): Promise<void> { // [NEW] 변경 청크와 플레이어 상태를 함께 commit한다.
    const database = await this.databasePromise; // [NEW] DB 연결이 준비될 때까지 기다린다.
    const transaction = database.transaction([WORLD_STORE, SETTINGS_STORE], 'readwrite'); // [NEW] 월드와 이어하기 키를 원자적으로 갱신한다.
    const completion = transactionCompletion(transaction); // [NEW] 성공 여부를 commit 완료로 판정한다.
    const record: LoadedWorldSave = { version: 3, seed: snapshot.seed, updatedAt: Date.now(), player: { ...snapshot.player, inventory: { slots: snapshot.player.inventory.slots.map((slot) => slot ? { itemId: slot.itemId, count: slot.count } : null), offhand: snapshot.player.inventory.offhand ? { ...snapshot.player.inventory.offhand } : null } }, chunks: snapshot.chunks.map((chunk) => ({ chunkX: chunk.chunkX, chunkZ: chunk.chunkZ, indices: chunk.indices.slice(), blockIds: chunk.blockIds.slice() })), items: snapshot.items.map((item) => ({ ...item })) }; // [NEW] 인벤토리·드롭·델타를 복사해 비동기 저장과 게임 변화를 분리한다.
    transaction.objectStore(WORLD_STORE).put(record); // [NEW] 전체 청크가 아닌 변경 목록만 해당 시드에 기록한다.
    transaction.objectStore(SETTINGS_STORE).put({ key: ACTIVE_WORLD_KEY, seed: snapshot.seed } satisfies ActiveWorldRecord); // [NEW] 새로고침 뒤 이 월드를 이어갈 수 있게 표시한다.
    await completion; // [NEW] 두 레코드가 함께 commit된 뒤에만 성공을 알린다.
  } // [NEW] 저장 트랜잭션을 끝낸다.

  // [NEW] 시드 키의 빈 값과 공백 문자열을 거부한다.
  private validateSeed(seed: string): void { // [NEW] 월드 저장 식별자를 안정적으로 유지한다.
    if (seed.trim().length === 0) { // [NEW] 빈 키가 여러 월드를 덮지 않게 한다.
      throw new RangeError('월드 시드는 비어 있을 수 없습니다.'); // [NEW] 입력 오류를 호출자에 전달한다.
    } // [NEW] 시드 검증을 끝낸다.
  } // [NEW] 시드 검사 함수를 끝낸다.

  // [NEW] 저장하기 전에 플레이어 좌표와 핫바 인덱스를 검증한다.
  private validatePlayerState(player: PlayerSaveState): void { // [NEW] 손상된 런타임 상태가 저장 데이터를 오염시키지 않게 한다.
    if (![player.x, player.y, player.z, player.yaw, player.pitch].every(Number.isFinite)) { // [NEW] 모든 좌표와 회전값이 유한한지 검사한다.
      throw new RangeError('저장할 플레이어 좌표와 시선은 유한한 숫자여야 합니다.'); // [NEW] 내부 상태 오류를 명확히 알린다.
    } // [NEW] 플레이어 수치 검사를 끝낸다.
    if (!Number.isInteger(player.hotbarIndex) || player.hotbarIndex < 0 || player.hotbarIndex > 8) { // [NEW] 슬롯 선택이 핫바 범위 안인지 확인한다.
      throw new RangeError(`저장할 핫바 인덱스가 범위를 벗어났습니다: ${player.hotbarIndex}`); // [NEW] 잘못된 선택을 저장하지 않는다.
    } // [NEW] 핫바 인덱스 검사를 끝낸다.
    validateInventory(player.inventory, '현재 월드'); // [NEW] 런타임 인벤토리도 저장 전에 스택 한도와 슬롯 수를 검증한다. // [NEW]
  } // [NEW] 플레이어 저장 검증을 끝낸다.
} // [NEW] IndexedDB 저장 시스템을 끝낸다.
