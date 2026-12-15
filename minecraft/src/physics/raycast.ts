// [NEW] Amanatides & Woo DDA로 월드 블록을 일정 거리까지 순회한다.
import { Vector3 } from 'three'; // [NEW] 재사용 가능한 시작점·방향·히트 법선을 표현한다.
import { BlockId, REACH_DISTANCE } from '../engine/constants'; // [NEW] 빈 블록과 기본 도달 거리를 공유한다.
import { World } from '../world/world'; // [NEW] 청크 경계를 포함한 월드 블록을 조회한다.

// [NEW] 레이 히트를 호출자가 재사용할 수 있도록 벡터와 블록 정보를 한 번 저장한다.
export interface VoxelRayHit { // [NEW] 조준 블록 좌표·진입 법선·거리 정보를 담는다.
  readonly blockPosition: Vector3; // [NEW] 맞은 복셀의 정수 월드 좌표다.
  readonly normal: Vector3; // [NEW] 맞은 면에서 바깥을 향하는 정수 법선이다.
  blockId: BlockId; // [NEW] 편집 대상의 현재 블록 ID다.
  distance: number; // [NEW] 레이 시작점부터 복셀 진입점까지 거리다.
} // [NEW] 레이 히트 타입을 끝낸다.

// [NEW] 매 프레임 새 벡터를 만들지 않도록 재사용할 결과 저장소를 만든다.
export function createVoxelRayHit(): VoxelRayHit { // [NEW] main.ts가 한 번만 할당해 계속 갱신한다.
  return { blockPosition: new Vector3(), normal: new Vector3(), blockId: BlockId.Air, distance: 0 }; // [NEW] 초기 상태의 재사용 가능한 히트 객체를 반환한다.
} // [NEW] 히트 저장소 생성을 끝낸다.

// [NEW] Amanatides & Woo DDA로 광선을 따라 복셀 격자 경계를 순서대로 통과한다.
export function raycastVoxels(origin: Readonly<Vector3>, direction: Readonly<Vector3>, world: World, hit: VoxelRayHit, maxDistance = REACH_DISTANCE): boolean { // [NEW] 첫 번째 비어 있지 않은 블록을 히트 결과에 기록한다.
  if (!Number.isFinite(maxDistance) || maxDistance < 0) { // [NEW] 잘못된 도달 거리가 무한 탐색을 만들지 않게 검사한다.
    throw new RangeError(`레이 도달 거리는 0 이상의 유한값이어야 합니다: ${maxDistance}`); // [NEW] 잘못된 설정을 명확히 알린다.
  } // [NEW] 도달 거리 검사를 끝낸다.
  if (!Number.isFinite(origin.x) || !Number.isFinite(origin.y) || !Number.isFinite(origin.z) || !Number.isFinite(direction.x) || !Number.isFinite(direction.y) || !Number.isFinite(direction.z)) { // [NEW] 비정상 카메라 벡터가 잘못된 청크 조회로 이어지지 않게 한다.
    throw new RangeError('복셀 레이의 시작점과 방향은 유한한 좌표여야 합니다.'); // [NEW] 호출자에게 원인을 명확히 전달한다.
  } // [NEW] 레이 벡터 검사를 끝낸다.
  const directionLengthSquared = direction.x * direction.x + direction.y * direction.y + direction.z * direction.z; // [NEW] 방향 길이를 직접 구해 임시 벡터 생성을 피한다.
  if (directionLengthSquared === 0 || maxDistance === 0) { // [NEW] 진행 방향이 없거나 도달 거리가 0이면 히트가 없다.
    return false; // [NEW] 탐색할 복셀이 없음을 알린다.
  } // [NEW] 무효한 레이 검사를 끝낸다.
  const inverseDirectionLength = 1 / Math.sqrt(directionLengthSquared); // [NEW] 최대 거리를 월드 단위로 유지하도록 방향을 정규화한다.
  const directionX = direction.x * inverseDirectionLength; // [NEW] 단위 방향의 x 성분을 저장한다.
  const directionY = direction.y * inverseDirectionLength; // [NEW] 단위 방향의 y 성분을 저장한다.
  const directionZ = direction.z * inverseDirectionLength; // [NEW] 단위 방향의 z 성분을 저장한다.
  let cellX = Math.floor(origin.x); // [NEW] 레이가 시작한 첫 복셀의 x 좌표다.
  let cellY = Math.floor(origin.y); // [NEW] 레이가 시작한 첫 복셀의 y 좌표다.
  let cellZ = Math.floor(origin.z); // [NEW] 레이가 시작한 첫 복셀의 z 좌표다.
  const startingBlock = world.getBlockAt(cellX, cellY, cellZ); // [NEW] 시작점이 블록 내부인지 먼저 확인한다.
  if (startingBlock !== BlockId.Air) { // [NEW] 시작 복셀도 조준 가능한 블록이다.
    hit.blockPosition.set(cellX, cellY, cellZ); // [NEW] 시작 복셀 좌표를 결과에 기록한다.
    hit.normal.set(0, 0, 0); // [NEW] 내부 시작에는 특정 면 법선이 없음을 표시한다.
    hit.blockId = startingBlock; // [NEW] 편집할 블록 ID를 저장한다.
    hit.distance = 0; // [NEW] 시작점과 복셀 사이 거리는 0이다.
    return true; // [NEW] 첫 복셀 히트를 반환한다.
  } // [NEW] 시작 복셀 검사를 끝낸다.

  const stepX = Math.sign(directionX); // [NEW] x축 복셀 순회 방향을 -1·0·1로 정한다.
  const stepY = Math.sign(directionY); // [NEW] y축 복셀 순회 방향을 -1·0·1로 정한다.
  const stepZ = Math.sign(directionZ); // [NEW] z축 복셀 순회 방향을 -1·0·1로 정한다.
  const deltaX = stepX === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / directionX); // [NEW] x축 복셀 하나를 지나는 파라미터 간격이다.
  const deltaY = stepY === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / directionY); // [NEW] y축 복셀 하나를 지나는 파라미터 간격이다.
  const deltaZ = stepZ === 0 ? Number.POSITIVE_INFINITY : Math.abs(1 / directionZ); // [NEW] z축 복셀 하나를 지나는 파라미터 간격이다.
  let maximumX = stepX > 0 ? (cellX + 1 - origin.x) / directionX : stepX < 0 ? (origin.x - cellX) / -directionX : Number.POSITIVE_INFINITY; // [NEW] x축 다음 경계까지의 레이 거리를 구한다.
  let maximumY = stepY > 0 ? (cellY + 1 - origin.y) / directionY : stepY < 0 ? (origin.y - cellY) / -directionY : Number.POSITIVE_INFINITY; // [NEW] y축 다음 경계까지의 레이 거리를 구한다.
  let maximumZ = stepZ > 0 ? (cellZ + 1 - origin.z) / directionZ : stepZ < 0 ? (origin.z - cellZ) / -directionZ : Number.POSITIVE_INFINITY; // [NEW] z축 다음 경계까지의 레이 거리를 구한다.
  let distance = 0; // [NEW] 첫 복셀 경계를 통과하기 전까지의 거리를 저장한다.
  let normalX = 0; // [NEW] 다음 진입 면 법선의 x 성분이다.
  let normalY = 0; // [NEW] 다음 진입 면 법선의 y 성분이다.
  let normalZ = 0; // [NEW] 다음 진입 면 법선의 z 성분이다.

  while (distance <= maxDistance) { // [NEW] 최대 도달 거리까지 가장 가까운 축 경계를 따라간다.
    if (maximumX <= maximumY && maximumX <= maximumZ) { // [NEW] 다음 경계가 x축이면 x 복셀 하나를 통과한다.
      distance = maximumX; // [NEW] x축 복셀 경계까지 누적 거리를 갱신한다.
      maximumX += deltaX; // [NEW] x축 다음 복셀 경계의 거리를 예약한다.
      cellX += stepX; // [NEW] x축 이웃 복셀로 이동한다.
      normalX = -stepX; // [NEW] 진입한 면에서 바깥으로 향하는 x 법선을 만든다.
      normalY = 0; // [NEW] 이전 축의 법선 성분을 지운다.
      normalZ = 0; // [NEW] 이전 축의 법선 성분을 지운다.
    } else if (maximumY <= maximumZ) { // [NEW] 다음 경계가 y축이면 y 복셀 하나를 통과한다.
      distance = maximumY; // [NEW] y축 복셀 경계까지 누적 거리를 갱신한다.
      maximumY += deltaY; // [NEW] y축 다음 복셀 경계의 거리를 예약한다.
      cellY += stepY; // [NEW] y축 이웃 복셀로 이동한다.
      normalX = 0; // [NEW] 이전 축의 법선 성분을 지운다.
      normalY = -stepY; // [NEW] 진입한 면에서 바깥으로 향하는 y 법선을 만든다.
      normalZ = 0; // [NEW] 이전 축의 법선 성분을 지운다.
    } else { // [NEW] 다음 경계가 z축이면 z 복셀 하나를 통과한다.
      distance = maximumZ; // [NEW] z축 복셀 경계까지 누적 거리를 갱신한다.
      maximumZ += deltaZ; // [NEW] z축 다음 복셀 경계의 거리를 예약한다.
      cellZ += stepZ; // [NEW] z축 이웃 복셀로 이동한다.
      normalX = 0; // [NEW] 이전 축의 법선 성분을 지운다.
      normalY = 0; // [NEW] 이전 축의 법선 성분을 지운다.
      normalZ = -stepZ; // [NEW] 진입한 면에서 바깥으로 향하는 z 법선을 만든다.
    } // [NEW] 다음 축 경계 선택을 끝낸다.
    if (distance > maxDistance) { // [NEW] 경계를 지난 거리가 도달 한계를 넘었는지 확인한다.
      return false; // [NEW] 범위 밖 블록을 히트로 반환하지 않는다.
    } // [NEW] 도달 한계 검사를 끝낸다.
    const blockId = world.getBlockAt(cellX, cellY, cellZ); // [NEW] 현재 복셀의 블록을 읽는다.
    if (blockId !== BlockId.Air) { // [NEW] 물·유리·잎을 포함한 첫 블록에서 멈춘다.
      hit.blockPosition.set(cellX, cellY, cellZ); // [NEW] 정수 월드 좌표를 재사용 결과에 기록한다.
      hit.normal.set(normalX, normalY, normalZ); // [NEW] 설치 방향에 쓸 면 법선을 기록한다.
      hit.blockId = blockId; // [NEW] 파괴·디버그에 사용할 블록 ID를 기록한다.
      hit.distance = distance; // [NEW] 실제 광선 도달 거리를 기록한다.
      return true; // [NEW] 가장 가까운 복셀 히트를 반환한다.
    } // [NEW] 현재 복셀 히트 검사를 끝낸다.
  } // [NEW] DDA 복셀 순회를 끝낸다.
  return false; // [NEW] 도달 거리 내 블록이 없음을 알린다.
} // [NEW] 복셀 DDA 레이캐스트를 끝낸다.
