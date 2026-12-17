// [NEW] 블록 드롭 큐브의 중력·바닥 충돌·자석 픽업과 저장 상태를 관리한다.
import { BoxGeometry, BufferGeometry, CanvasTexture, Color, Mesh, MeshLambertMaterial, Scene, Vector3 } from 'three'; // [NEW] 픽셀 텍스처가 적용된 작은 드롭 큐브를 만든다.
import { BlockId, FIXED_TIME_STEP, GRAVITY, MAX_FRAME_DELTA } from '../engine/constants'; // [NEW] 블록 ID와 안정적인 아이템 물리를 공유한다.
import { getTextureTile, getTileUVBounds, type TextureFace } from '../engine/textureAtlas'; // [NEW] 드롭 큐브에 기존 프로시저럴 텍스처를 적용한다.
import { getInventoryItemColor, type InventoryItemId, isInventoryItemId } from './inventory';
import { World } from '../world/world'; // [NEW] 아이템의 바닥과 벽 충돌 블록을 조회한다.

// [NEW] 저장과 복원에 필요한 드롭 아이템의 완전한 동적 상태다.
export interface ItemEntitySaveState { // [NEW] 탭 종료 뒤에도 월드에 남은 드롭을 보존한다.
  readonly itemId: InventoryItemId;
  readonly x: number; // [NEW] 큐브 중심의 월드 x 좌표다.
  readonly y: number; // [NEW] 큐브 중심의 월드 y 좌표다.
  readonly z: number; // [NEW] 큐브 중심의 월드 z 좌표다.
  readonly velocityX: number; // [NEW] 복원할 x축 속도다.
  readonly velocityY: number; // [NEW] 복원할 y축 속도다.
  readonly velocityZ: number; // [NEW] 복원할 z축 속도다.
} // [NEW] 드롭 저장 타입을 끝낸다.

// [NEW] 실제 블록보다 작게 만들어 아이템 엔티티임을 한눈에 구분한다.
const ITEM_SIZE = 0.28; // [NEW] 미니 큐브의 한 변 길이다.
const ITEM_HALF_SIZE = ITEM_SIZE * 0.5; // [NEW] 충돌 판정에서 사용할 큐브 반 크기다.
const ITEM_GRAVITY = GRAVITY * 0.8; // [NEW] 플레이어보다 조금 가벼운 낙하 느낌을 준다.
const MAGNET_RADIUS = 3.2; // [NEW] 가까운 아이템이 플레이어 쪽으로 끌려오기 시작하는 거리다.
const PICKUP_RADIUS = 0.72; // [NEW] 이 거리 안에 들어오면 아이템을 인벤토리에 넣는다.
const CUBE_FACE_TEXTURES: readonly TextureFace[] = ['side', 'side', 'top', 'bottom', 'side', 'side']; // [NEW] 큐브 여섯 면에 블록의 방향별 텍스처를 연결한다.

// [NEW] 플레이어와 월드 사이에서 살아 있는 아이템 하나의 동적 데이터다.
interface ItemEntity { // [NEW] 렌더 메시와 물리 속도를 함께 보관한다.
  readonly itemId: InventoryItemId;
  readonly mesh: Mesh<BoxGeometry, MeshLambertMaterial>; // [NEW] 장면에 표시되는 미니 큐브다.
  velocityX: number; // [NEW] 현재 x축 이동 속도다.
  velocityY: number; // [NEW] 현재 y축 낙하·반동 속도다.
  velocityZ: number; // [NEW] 현재 z축 이동 속도다.
  grounded: boolean; // [NEW] 바닥에 닿아 수평 마찰을 적용할 상태다.
} // [NEW] 런타임 아이템 타입을 끝낸다.

// [NEW] 블록별 타일을 큐브 UV에 한 번만 매핑해 드롭 메시에서 재사용한다.
function createItemGeometry(itemId: InventoryItemId): BoxGeometry { // [NEW] 매 아이템에 아틀라스의 올바른 한 타일을 보여준다.
  const geometry = new BoxGeometry(ITEM_SIZE, ITEM_SIZE, ITEM_SIZE); // [NEW] 작은 정육면체의 면별 UV를 만든다.
  const uvAttribute = geometry.getAttribute('uv'); // [NEW] BoxGeometry가 만든 24개의 면별 UV를 읽는다.
  for (let faceIndex = 0; faceIndex < CUBE_FACE_TEXTURES.length; faceIndex += 1) { // [NEW] 큐브의 여섯 방향을 순회한다.
    const face = CUBE_FACE_TEXTURES[faceIndex]; // [NEW] 현재 면이 위·아래·옆 중 어디인지 읽는다.
    if (!face) { // [NEW] 고정 면 목록이 잘못됐는지 검사한다.
      throw new Error(`아이템 큐브 면을 찾을 수 없습니다: ${faceIndex}`); // [NEW] 내부 텍스처 매핑 오류를 알린다.
    } // [NEW] 큐브 면 확인을 끝낸다.
    const textureBlockId = typeof itemId === 'number' ? itemId : BlockId.Dirt;
    const bounds = getTileUVBounds(getTextureTile(textureBlockId, face)); // [NEW] 해당 블록 면의 픽셀 타일 경계를 조회한다.
    for (let cornerIndex = 0; cornerIndex < 4; cornerIndex += 1) { // [NEW] 현재 면의 네 정점을 재매핑한다.
      const uvIndex = faceIndex * 4 + cornerIndex; // [NEW] 면별 UV 배열의 정점 인덱스다.
      const localU = uvAttribute.getX(uvIndex); // [NEW] 원본 큐브 면의 가로 UV 좌표다.
      const localV = uvAttribute.getY(uvIndex); // [NEW] 원본 큐브 면의 세로 UV 좌표다.
      uvAttribute.setXY(uvIndex, bounds.uMin + localU * (bounds.uMax - bounds.uMin), bounds.vMin + localV * (bounds.vMax - bounds.vMin)); // [NEW] 타일 바깥의 픽셀이 섞이지 않게 UV를 제한한다.
    } // [NEW] 현재 면 UV 재매핑을 끝낸다.
  } // [NEW] 큐브 여섯 면의 UV 연결을 끝낸다.
  uvAttribute.needsUpdate = true; // [NEW] 수정한 UV 버퍼를 GPU에 반영한다.
  geometry.computeVertexNormals(); // [NEW] 조명으로 큐브의 면 구분을 살린다.
  return geometry; // [NEW] 텍스처가 준비된 미니 큐브를 반환한다.
} // [NEW] 아이템 지오메트리 생성을 끝낸다.

// [NEW] 월드에 튀어나온 드롭 큐브를 갱신하고 수집 결과를 인벤토리에 전달한다.
export class ItemEntityManager { // [NEW] 아이템 렌더·물리·저장 수명을 한 곳에서 관리한다.
  private readonly entities: ItemEntity[] = []; // [NEW] 순회 중 이동이 잦은 활성 아이템 목록이다.
  private readonly geometries = new Map<InventoryItemId, BoxGeometry>();
  private readonly materials = new Map<InventoryItemId, MeshLambertMaterial>();
  private accumulator = 0; // [NEW] 아이템 물리를 고정 1/60초 단계로 맞춘다.

  constructor(private readonly scene: Scene, private readonly world: World, atlas: CanvasTexture, private readonly onPickup: (itemId: InventoryItemId) => boolean, private readonly onItemsChanged: () => void) { // [NEW] 장면·월드·픽업 결과와 저장 알림을 연결한다.
    this.atlas = atlas;
  } // [NEW] 아이템 관리자를 초기화한다.

  private readonly atlas: CanvasTexture;

  // [NEW] 파괴된 블록 중심에서 작은 큐브를 튀어나오게 생성한다.
  spawn(itemId: InventoryItemId, x: number, y: number, z: number): void { // [NEW] 월드 좌표와 원래 블록 ID를 받는다.
    if (!isInventoryItemId(itemId) || itemId === BlockId.Bedrock || itemId === BlockId.Water) { // [NEW] 공기·기반암·액체는 일반 아이템 드롭을 만들지 않는다.
      throw new RangeError(`드롭 아이템을 만들 수 없는 종류입니다: ${itemId}`); // [NEW] 잘못된 블록 파괴 경로를 명확히 드러낸다.
    } // [NEW] 드롭 블록 종류 검사를 끝낸다.
    if (![x, y, z].every(Number.isFinite)) { // [NEW] 잘못된 월드 좌표가 메시를 오염시키지 않게 한다.
      throw new RangeError(`드롭 위치가 유효하지 않습니다: (${x}, ${y}, ${z})`); // [NEW] 잘못된 위치 입력을 알린다.
    } // [NEW] 드롭 좌표 검사를 끝낸다.
    let geometry = this.geometries.get(itemId); // [NEW] 같은 종류의 미니 큐브 지오메트리가 있는지 확인한다.
    if (!geometry) { // [NEW] 첫 드롭에서만 지오메트리를 만든다.
      geometry = createItemGeometry(itemId); // [NEW] 블록 텍스처가 적용된 새 지오메트리를 준비한다.
      this.geometries.set(itemId, geometry); // [NEW] 다음 드롭에서 재사용하도록 캐시한다.
    } // [NEW] 지오메트리 준비를 끝낸다.
    const mesh = new Mesh(geometry, this.getMaterial(itemId)); // [NEW] 재사용 지오메트리로 아이템 메시를 만든다.
    mesh.position.set(x + (Math.random() - 0.5) * 0.22, y + 0.16, z + (Math.random() - 0.5) * 0.22); // [NEW] 블록 안에서 살짝 흔들리며 튀어나오게 한다.
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI); // [NEW] 처음부터 회전된 픽셀 큐브로 보이게 한다.
    mesh.renderOrder = 2; // [NEW] 청크 불투명 메시 뒤에 묻히지 않도록 렌더 순서를 둔다.
    this.scene.add(mesh); // [NEW] 장면에 물리 아이템을 표시한다.
    this.entities.push({ itemId, mesh, velocityX: (Math.random() - 0.5) * 2.4, velocityY: 2.2 + Math.random() * 1.2, velocityZ: (Math.random() - 0.5) * 2.4, grounded: false }); // [NEW] 중력과 자석 이동에 사용할 속도를 초기화한다.
  } // [NEW] 아이템 드롭 생성을 끝낸다.

  // [NEW] 아이템 위치·속도 배열을 복사해 IndexedDB 저장에 제공한다.
  getSaveState(): readonly ItemEntitySaveState[] { // [NEW] 탭을 닫아도 미수집 드롭이 사라지지 않게 한다.
    return this.entities.map((entity) => ({ itemId: entity.itemId, x: entity.mesh.position.x, y: entity.mesh.position.y, z: entity.mesh.position.z, velocityX: entity.velocityX, velocityY: entity.velocityY, velocityZ: entity.velocityZ })); // [NEW] 렌더 메시 참조가 아닌 순수 숫자 상태를 저장한다.
  } // [NEW] 드롭 저장 상태 생성을 끝낸다.

  // [NEW] 저장 데이터에서 검증된 월드 드롭을 장면에 복원한다.
  restore(states: readonly ItemEntitySaveState[]): void { // [NEW] 블록 델타 복원과 플레이어 포즈 복원 뒤 호출한다.
    for (const state of states) { // [NEW] 저장된 드롭을 순서대로 복원한다.
      if (!isInventoryItemId(state.itemId) || state.itemId === BlockId.Bedrock || state.itemId === BlockId.Water || ![state.x, state.y, state.z, state.velocityX, state.velocityY, state.velocityZ].every(Number.isFinite)) { // [NEW] 저장 데이터의 블록 종류와 물리값을 다시 검사한다.
        throw new RangeError('복원할 드롭 아이템 데이터가 유효하지 않습니다.'); // [NEW] 손상된 상태를 빈 아이템으로 숨기지 않는다.
      } // [NEW] 드롭 복원 데이터 검사를 끝낸다.
      let geometry = this.geometries.get(state.itemId); // [NEW] 해당 블록 큐브 지오메트리가 이미 있는지 찾는다.
      if (!geometry) { // [NEW] 캐시에 없으면 복원 메시용으로 생성한다.
        geometry = createItemGeometry(state.itemId); // [NEW] 동일한 텍스처와 지오메트리를 만든다.
        this.geometries.set(state.itemId, geometry); // [NEW] 다른 같은 블록 드롭에서도 재사용한다.
      } // [NEW] 복원 지오메트리를 준비한다.
      const mesh = new Mesh(geometry, this.getMaterial(state.itemId)); // [NEW] 복원할 아이템 메시를 만든다.
      mesh.position.set(state.x, state.y, state.z); // [NEW] 저장된 위치를 적용한다.
      mesh.renderOrder = 2; // [NEW] 새로 생성한 드롭과 같은 렌더 순서를 사용한다.
      this.scene.add(mesh); // [NEW] 복원한 드롭을 장면에 추가한다.
      this.entities.push({ itemId: state.itemId, mesh, velocityX: state.velocityX, velocityY: state.velocityY, velocityZ: state.velocityZ, grounded: false }); // [NEW] 저장된 속도로 물리를 이어간다.
    } // [NEW] 드롭 복원을 끝낸다.
  } // [NEW] 아이템 복원 함수를 끝낸다.

  // [NEW] 제한된 프레임 시간 안에서 고정 스텝 물리와 플레이어 자석 픽업을 진행한다.
  update(frameDeltaSeconds: number, playerPosition: Readonly<Vector3>): void { // [NEW] 렌더 루프에서 재사용 위치를 받아 갱신한다.
    if (!Number.isFinite(frameDeltaSeconds) || frameDeltaSeconds < 0) { // [NEW] 잘못된 렌더 시간이 물리 상태를 망치지 않게 검사한다.
      throw new RangeError(`아이템 프레임 시간이 유효하지 않습니다: ${frameDeltaSeconds}`); // [NEW] 호출 오류를 명확히 알린다.
    } // [NEW] 아이템 시간 입력 검사를 끝낸다.
    this.accumulator += Math.min(frameDeltaSeconds, MAX_FRAME_DELTA); // [NEW] 탭 복귀 시 긴 간격을 제한한다.
    while (this.accumulator >= FIXED_TIME_STEP) { // [NEW] 물리 속도에 독립적인 1/60초 단계를 처리한다.
      this.fixedUpdate(FIXED_TIME_STEP, playerPosition); // [NEW] 아이템 이동·충돌·픽업을 한 단계 실행한다.
      this.accumulator -= FIXED_TIME_STEP; // [NEW] 처리한 물리 시간을 누적값에서 뺀다.
    } // [NEW] 현재 프레임의 아이템 물리를 끝낸다.
  } // [NEW] 아이템 업데이트를 끝낸다.

  // [NEW] 게임 종료 시 드롭 메시와 캐시 지오메트리 및 공유 재질을 해제한다.
  dispose(): void { // [NEW] 장면을 떠날 때 WebGL 자원 누수를 막는다.
    for (const entity of this.entities) { // [NEW] 현재 활성 아이템을 순회한다.
      this.scene.remove(entity.mesh); // [NEW] 장면에서 아이템 메시를 제거한다.
    } // [NEW] 아이템 메시 제거를 끝낸다.
    this.entities.length = 0; // [NEW] 활성 메시 참조를 비운다.
    for (const geometry of this.geometries.values()) { // [NEW] 블록별 공유 지오메트리를 순회한다.
      geometry.dispose(); // [NEW] 캐시된 GPU 지오메트리를 해제한다.
    } // [NEW] 공유 지오메트리 해제를 끝낸다.
    this.geometries.clear(); // [NEW] 지오메트리 캐시를 비운다.
    for (const material of this.materials.values()) {
      material.dispose();
    }
    this.materials.clear();
  } // [NEW] 아이템 리소스 정리를 끝낸다.

  // [NEW] 한 고정 단계에서 중력·벽·바닥·자석·픽업을 처리한다.
  private fixedUpdate(deltaSeconds: number, playerPosition: Readonly<Vector3>): void { // [NEW] 프레임 루프에서 임시 Three.js 벡터를 만들지 않는다.
    let entityIndex = 0; // [NEW] 성공 픽업 시 스왑 제거에 사용할 배열 인덱스다.
    while (entityIndex < this.entities.length) { // [NEW] 현재 활성 아이템만 순회한다.
      const entity = this.entities[entityIndex]; // [NEW] 현재 아이템 엔티티를 읽는다.
      if (!entity) { // [NEW] 배열 무결성 오류를 숨기지 않는다.
        throw new Error(`아이템 엔티티를 찾을 수 없습니다: ${entityIndex}`); // [NEW] 내부 상태 오류를 구체적으로 알린다.
      } // [NEW] 엔티티 존재 검사를 끝낸다.
      const mesh = entity.mesh; // [NEW] 현재 렌더 메시의 재사용 위치를 참조한다.
      const previousX = mesh.position.x; // [NEW] 충돌 시 되돌릴 이전 x 좌표다.
      mesh.position.x += entity.velocityX * deltaSeconds; // [NEW] x축 수평 이동을 먼저 적용한다.
      if (this.isSolidAt(mesh.position.x, mesh.position.y, mesh.position.z)) { // [NEW] x 이동으로 벽에 들어갔는지 검사한다.
        mesh.position.x = previousX; // [NEW] 충돌 전 위치로 되돌린다.
        entity.velocityX *= -0.22; // [NEW] 벽에서 작게 튕기도록 속도를 반전한다.
      } // [NEW] x축 벽 충돌을 끝낸다.
      const previousZ = mesh.position.z; // [NEW] 충돌 시 되돌릴 이전 z 좌표다.
      mesh.position.z += entity.velocityZ * deltaSeconds; // [NEW] z축 수평 이동을 적용한다.
      if (this.isSolidAt(mesh.position.x, mesh.position.y, mesh.position.z)) { // [NEW] z 이동으로 벽에 들어갔는지 검사한다.
        mesh.position.z = previousZ; // [NEW] 충돌 전 위치로 되돌린다.
        entity.velocityZ *= -0.22; // [NEW] 벽에서 작게 튕기도록 속도를 반전한다.
      } // [NEW] z축 벽 충돌을 끝낸다.
      entity.velocityY -= ITEM_GRAVITY * deltaSeconds; // [NEW] 아이템에 아래 방향 중력을 적용한다.
      mesh.position.y += entity.velocityY * deltaSeconds; // [NEW] 수직 속도를 위치에 반영한다.
      entity.grounded = false; // [NEW] 이번 단계에서 바닥 접촉을 다시 판정한다.
      if (entity.velocityY <= 0 && this.isSolidAt(mesh.position.x, mesh.position.y - ITEM_HALF_SIZE, mesh.position.z)) { // [NEW] 아래로 움직이는 아이템이 블록 바닥에 닿았는지 확인한다.
        const floorY = Math.floor(mesh.position.y - ITEM_HALF_SIZE); // [NEW] 충돌한 지지 블록의 윗면을 구한다.
        mesh.position.y = floorY + 1 + ITEM_HALF_SIZE; // [NEW] 미니 큐브를 지면 위에 정확히 놓는다.
        entity.velocityY = Math.abs(entity.velocityY) > 0.8 ? -entity.velocityY * 0.22 : 0; // [NEW] 첫 충돌은 살짝 튀고 작은 속도는 정지시킨다.
        entity.grounded = true; // [NEW] 수평 마찰을 적용할 수 있게 바닥 상태를 기록한다.
      } // [NEW] 아이템 바닥 충돌을 끝낸다.
      if (entity.grounded) { // [NEW] 지면에 놓인 아이템을 확인한다.
        const friction = Math.max(0, 1 - deltaSeconds * 8); // [NEW] 지면 마찰을 시간에 비례해 계산한다.
        entity.velocityX *= friction; // [NEW] 지면 위 x축 미끄러짐을 줄인다.
        entity.velocityZ *= friction; // [NEW] 지면 위 z축 미끄러짐을 줄인다.
      } // [NEW] 지면 마찰 처리를 끝낸다.
      const towardX = playerPosition.x - mesh.position.x; // [NEW] 플레이어까지의 x 거리다.
      const towardY = playerPosition.y + 0.85 - mesh.position.y; // [NEW] 플레이어 몸통 중앙을 향한 y 거리다.
      const towardZ = playerPosition.z - mesh.position.z; // [NEW] 플레이어까지의 z 거리다.
      const distanceSquared = towardX * towardX + towardY * towardY + towardZ * towardZ; // [NEW] 제곱 거리로 제곱근 계산을 불필요하게 반복하지 않는다.
      if (distanceSquared <= PICKUP_RADIUS * PICKUP_RADIUS) { // [NEW] 수집 거리 안에 들어왔는지 확인한다.
        if (this.onPickup(entity.itemId)) { // [NEW] 인벤토리가 한 개를 받을 수 있는지 확인한다.
          this.scene.remove(mesh); // [NEW] 픽업 성공 시 렌더 메시를 장면에서 제거한다.
          const lastIndex = this.entities.length - 1; // [NEW] 활성 배열의 마지막 아이템 위치다.
          if (entityIndex !== lastIndex) { // [NEW] 현재 아이템이 마지막이 아닐 때만 스왑한다.
            const lastEntity = this.entities[lastIndex]; // [NEW] 마지막 아이템을 읽는다.
            if (!lastEntity) { // [NEW] 배열 상태가 손상됐는지 확인한다.
              throw new Error('마지막 아이템 엔티티를 찾을 수 없습니다.'); // [NEW] 내부 상태 오류를 알린다.
            } // [NEW] 마지막 엔티티 검사를 끝낸다.
            this.entities[entityIndex] = lastEntity; // [NEW] 마지막 아이템을 현재 위치로 옮긴다.
          } // [NEW] 스왑 제거를 끝낸다.
          this.entities.pop(); // [NEW] 활성 아이템 배열의 길이를 줄인다.
          this.onItemsChanged(); // [NEW] 제거 완료된 엔티티 목록을 저장한다.
          continue; // [NEW] 교체된 아이템을 같은 인덱스에서 처리한다.
        } // [NEW] 픽업 실패 시 월드에 아이템을 남긴다.
      } else if (distanceSquared <= MAGNET_RADIUS * MAGNET_RADIUS) { // [NEW] 아이템이 가까워지면 플레이어 방향으로 당긴다.
        const distance = Math.sqrt(distanceSquared); // [NEW] 정규화할 실제 거리를 한 번 계산한다.
        if (distance > 0.001) { // [NEW] 플레이어와 거의 같은 좌표에서 나눗셈을 피한다.
          const pull = 10 * deltaSeconds / distance; // [NEW] 거리에 반비례하지 않는 제한된 가속을 계산한다.
          entity.velocityX += towardX * pull; // [NEW] 플레이어 방향으로 x축 속도를 더한다.
          entity.velocityY += towardY * pull; // [NEW] 플레이어 방향으로 y축 속도를 더한다.
          entity.velocityZ += towardZ * pull; // [NEW] 플레이어 방향으로 z축 속도를 더한다.
        } // [NEW] 자석 방향 정규화를 끝낸다.
      } // [NEW] 자석 픽업 거리 처리를 끝낸다.
      mesh.rotation.y += deltaSeconds * 2.1; // [NEW] 정지한 드롭도 천천히 회전하게 한다.
      mesh.rotation.x += deltaSeconds * 0.7; // [NEW] 큐브에 작은 추가 회전을 준다.
      entityIndex += 1; // [NEW] 다음 활성 아이템으로 이동한다.
    } // [NEW] 한 물리 단계의 아이템 갱신을 끝낸다.
  } // [NEW] 고정 아이템 물리 업데이트를 끝낸다.

  // [NEW] 아이템 중심이 고체 복셀 안에 있는지 물과 공기를 제외해 검사한다.
  private isSolidAt(x: number, y: number, z: number): boolean { // [NEW] 바닥·벽 충돌이 동일한 블록 기준을 사용한다.
    const blockId = this.world.getBlockAt(Math.floor(x), Math.floor(y), Math.floor(z)); // [NEW] 월드 좌표를 복셀 좌표로 변환해 조회한다.
    return blockId !== BlockId.Air && blockId !== BlockId.Water; // [NEW] 액체와 빈 공간은 아이템을 막지 않는다.
  } // [NEW] 아이템 충돌 조회를 끝낸다.

  private getMaterial(itemId: InventoryItemId): MeshLambertMaterial {
    let material = this.materials.get(itemId);
    if (!material) {
      material = new MeshLambertMaterial({
        map: this.atlas,
        color: typeof itemId === 'number' ? 0xffffff : new Color(getInventoryItemColor(itemId)),
        transparent: true,
        alphaTest: 0.04,
      });
      this.materials.set(itemId, material);
    }
    return material;
  }
} // [NEW] 드롭 아이템 엔티티 관리자를 끝낸다.
