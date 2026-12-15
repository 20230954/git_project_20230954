// [NEW] 파괴된 복셀 위치에서 작은 정사각 픽셀 파편을 재사용해 방출한다.
import { BufferAttribute, BufferGeometry, DynamicDrawUsage, Points, PointsMaterial, Scene } from 'three'; // [NEW] 고정 길이 CPU 버퍼를 GPU 포인트로 렌더링한다.
import { BlockId } from '../engine/constants'; // [NEW] 파편 색을 부서진 블록 재질에 맞춘다.

// [NEW] 짧은 블록 파괴가 겹쳐도 프레임 버퍼를 재할당하지 않도록 용량을 고정한다.
const PARTICLE_CAPACITY = 180; // [NEW] 동시에 유지할 최대 픽셀 파편 수다.
const PARTICLES_PER_BURST = 14; // [NEW] 블록 하나가 부서질 때 내보낼 파편 수다.
const PARTICLE_LIFETIME = 0.62; // [NEW] 파편이 사라질 때까지의 기본 시간이다.

// [NEW] 블록별 파편 팔레트를 RGB 정규화 값으로 미리 보관한다.
const BLOCK_PARTICLE_COLORS: Readonly<Record<BlockId, readonly [number, number, number]>> = { // [NEW] 각 블록의 픽셀 파편에 고유한 색을 지정한다.
  [BlockId.Air]: [1, 1, 1], // [NEW] 공기 기본색은 파괴 이벤트에서 사용하지 않는다.
  [BlockId.Grass]: [0.34, 0.66, 0.25], // [NEW] 풀 파편은 잔디 녹색으로 빛난다.
  [BlockId.Dirt]: [0.51, 0.32, 0.19], // [NEW] 흙 파편은 갈색으로 표현한다.
  [BlockId.Stone]: [0.54, 0.54, 0.54], // [NEW] 돌 파편은 회색으로 표현한다.
  [BlockId.Sand]: [0.86, 0.75, 0.48], // [NEW] 모래 파편은 황금빛으로 표현한다.
  [BlockId.Wood]: [0.58, 0.36, 0.2], // [NEW] 원목 파편은 나무색으로 표현한다.
  [BlockId.Leaves]: [0.25, 0.55, 0.24], // [NEW] 잎사귀 파편은 짙은 초록으로 표현한다.
  [BlockId.Glass]: [0.55, 0.84, 0.96], // [NEW] 유리 파편은 옅은 하늘색으로 표현한다.
  [BlockId.Water]: [0.2, 0.48, 0.88], // [NEW] 물 파편은 파란색으로 표현한다.
  [BlockId.Bedrock]: [0.28, 0.28, 0.28], // [NEW] 기반암 파편 색은 보호 블록 검증을 위해 둔다.
  [BlockId.CoalOre]: [0.28, 0.28, 0.28], // [NEW] 석탄 광석 파편은 어두운 회색으로 표현한다.
  [BlockId.IronOre]: [0.67, 0.43, 0.25], // [NEW] 철 광석 파편은 황갈색 픽셀로 표현한다.
  [BlockId.DiamondOre]: [0.2, 0.78, 0.78], // [NEW] 다이아몬드 파편은 청록색 픽셀로 표현한다.
  [BlockId.Cactus]: [0.2, 0.48, 0.25], // [NEW] 선인장 파편은 짙은 초록으로 표현한다.
  [BlockId.Snow]: [0.83, 0.92, 0.95], // [NEW] 눈 파편은 차가운 청백색으로 표현한다.
  [BlockId.Planks]: [0.72, 0.5, 0.29], // [NEW] 판자 파편은 밝은 나무색으로 표현한다. // [NEW]
}; // [NEW] 파편 색상표를 끝낸다.

// [NEW] 파괴 파편을 고정된 배열과 단일 Points draw call로 관리한다.
export class BlockParticles { // [NEW] 파티클 버스트·물리 갱신·GPU 정리를 캡슐화한다.
  private readonly positions = new Float32Array(PARTICLE_CAPACITY * 3); // [NEW] 파편 위치를 프레임마다 같은 배열에 쓴다.
  private readonly velocities = new Float32Array(PARTICLE_CAPACITY * 3); // [NEW] 파편 속도도 재사용 버퍼에 보관한다.
  private readonly colors = new Float32Array(PARTICLE_CAPACITY * 3); // [NEW] 정점 색상 버퍼를 재사용한다.
  private readonly lifetimes = new Float32Array(PARTICLE_CAPACITY); // [NEW] 파편별 남은 생존 시간을 기록한다.
  private readonly geometry = new BufferGeometry(); // [NEW] 고정 버퍼를 GPU에 전달할 지오메트리다.
  private readonly material = new PointsMaterial({ size: 0.11, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false }); // [NEW] 멀리서 작아지는 사각 픽셀 파편 재질이다.
  private readonly points: Points; // [NEW] 모든 활성 파편을 한 번에 그리는 장면 객체다.
  private activeCount = 0; // [NEW] 현재 살아 있는 파편의 앞쪽 연속 개수다.

  constructor(private readonly scene: Scene) { // [NEW] 기존 월드 장면에 파티클 렌더러를 붙인다.
    const positionAttribute = new BufferAttribute(this.positions, 3); // [NEW] 위치 TypedArray를 정점 속성으로 연결한다.
    positionAttribute.setUsage(DynamicDrawUsage); // [NEW] 자주 바뀌는 데이터임을 Three.js에 알린다.
    const colorAttribute = new BufferAttribute(this.colors, 3); // [NEW] 블록별 색 TypedArray를 정점 속성으로 연결한다.
    colorAttribute.setUsage(DynamicDrawUsage); // [NEW] 색상 변경도 동적 버퍼로 처리한다.
    this.geometry.setAttribute('position', positionAttribute); // [NEW] 파편 위치 속성을 지오메트리에 추가한다.
    this.geometry.setAttribute('color', colorAttribute); // [NEW] 파편 색상 속성을 지오메트리에 추가한다.
    this.geometry.setDrawRange(0, 0); // [NEW] 파편이 생기기 전에는 빈 포인트를 렌더링한다.
    this.points = new Points(this.geometry, this.material); // [NEW] 정사각 점 파편을 단일 GPU 오브젝트로 만든다.
    this.points.renderOrder = 2; // [NEW] 파편을 불투명 메시 뒤에서 표시한다.
    this.scene.add(this.points); // [NEW] 파편 렌더 오브젝트를 월드 장면에 추가한다.
  } // [NEW] 파티클 시스템 초기화를 끝낸다.

  // [NEW] 부서진 블록 중심에서 작은 재질색 파편을 방사한다.
  burst(x: number, y: number, z: number, blockId: BlockId): void { // [NEW] 파괴 시점의 위치와 블록 ID를 받는다.
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) { // [NEW] 파티클 위치가 GPU 버퍼를 오염시키지 않게 검사한다.
      throw new RangeError(`파편 생성 좌표가 유효하지 않습니다: (${x}, ${y}, ${z})`); // [NEW] 잘못된 위치 입력을 명확히 알린다.
    } // [NEW] 파티클 좌표 검사를 끝낸다.
    if (blockId === BlockId.Air) { // [NEW] 빈 공간 파괴 요청인지 확인한다.
      throw new RangeError('공기 블록에서는 파괴 파편을 만들 수 없습니다.'); // [NEW] 불가능한 효과 요청을 명확히 알린다.
    } // [NEW] 블록 ID 검사를 끝낸다.
    const color = BLOCK_PARTICLE_COLORS[blockId]; // [NEW] 파괴된 블록의 픽셀 색상 팔레트를 가져온다.
    for (let particleIndex = 0; particleIndex < PARTICLES_PER_BURST && this.activeCount < PARTICLE_CAPACITY; particleIndex += 1) { // [NEW] 용량 안에서 고정 개수 파편을 추가한다.
      const index = this.activeCount; // [NEW] 새 파편이 들어갈 연속 배열 위치다.
      const offset = index * 3; // [NEW] 위치·속도·색상 벡터의 시작 인덱스다.
      this.positions[offset] = x + (Math.random() - 0.5) * 0.42; // [NEW] 블록 부피 안에서 초기 x 위치를 조금 흩뜨린다.
      this.positions[offset + 1] = y + (Math.random() - 0.5) * 0.42; // [NEW] 블록 부피 안에서 초기 y 위치를 조금 흩뜨린다.
      this.positions[offset + 2] = z + (Math.random() - 0.5) * 0.42; // [NEW] 블록 부피 안에서 초기 z 위치를 조금 흩뜨린다.
      this.velocities[offset] = (Math.random() - 0.5) * 3.4; // [NEW] 좌우 방향 속도를 무작위로 분산한다.
      this.velocities[offset + 1] = 1.1 + Math.random() * 2.8; // [NEW] 위쪽으로 튀는 속도를 부여한다.
      this.velocities[offset + 2] = (Math.random() - 0.5) * 3.4; // [NEW] 앞뒤 방향 속도를 무작위로 분산한다.
      this.colors[offset] = color[0] * (0.82 + Math.random() * 0.34); // [NEW] 파편마다 조금 다른 빨강 밝기를 만든다.
      this.colors[offset + 1] = color[1] * (0.82 + Math.random() * 0.34); // [NEW] 파편마다 조금 다른 초록 밝기를 만든다.
      this.colors[offset + 2] = color[2] * (0.82 + Math.random() * 0.34); // [NEW] 파편마다 조금 다른 파랑 밝기를 만든다.
      this.lifetimes[index] = PARTICLE_LIFETIME * (0.78 + Math.random() * 0.44); // [NEW] 파편별 수명을 약간 다르게 만든다.
      this.activeCount += 1; // [NEW] 활성 파편 구간을 한 칸 확장한다.
    } // [NEW] 파편 버스트 생성을 끝낸다.
    this.geometry.setDrawRange(0, this.activeCount); // [NEW] 새 파편 수만큼 GPU 렌더 범위를 확장한다.
    this.geometry.attributes['position'].needsUpdate = true; // [NEW] 위치 버퍼를 GPU에 다시 업로드하도록 표시한다.
    this.geometry.attributes['color'].needsUpdate = true; // [NEW] 색상 버퍼를 GPU에 다시 업로드하도록 표시한다.
  } // [NEW] 파편 버스트 함수를 끝낸다.

  // [NEW] 중력과 감쇠를 적용하고 만료 파편은 끝 원소와 교환해 제거한다.
  update(deltaSeconds: number): void { // [NEW] 매 프레임 재할당 없이 파편 상태를 갱신한다.
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0) { // [NEW] 잘못된 프레임 시간이 파편 물리를 망치지 않게 한다.
      throw new RangeError(`파편 프레임 시간이 유효하지 않습니다: ${deltaSeconds}`); // [NEW] 호출 오류를 명확히 알린다.
    } // [NEW] 파편 시간 검사를 끝낸다.
    let particleIndex = 0; // [NEW] 스왑 제거 중에도 현재 연속 배열 위치를 추적한다.
    while (particleIndex < this.activeCount) { // [NEW] 활성 파편만 순회한다.
      const offset = particleIndex * 3; // [NEW] 현재 위치·속도 배열 인덱스를 계산한다.
      const remainingLife = (this.lifetimes[particleIndex] ?? 0) - deltaSeconds; // [NEW] 남은 생존 시간을 줄인다.
      if (remainingLife <= 0) { // [NEW] 만료된 파편을 빠르게 배열에서 제거한다.
        const lastIndex = this.activeCount - 1; // [NEW] 활성 구간의 마지막 파편 인덱스다.
        const lastOffset = lastIndex * 3; // [NEW] 마지막 파편의 벡터 시작 인덱스다.
        if (particleIndex !== lastIndex) { // [NEW] 현재 원소가 마지막이 아니면 교체가 필요하다.
          this.positions[offset] = this.positions[lastOffset] ?? 0; // [NEW] 마지막 파편 x 위치를 만료 위치로 옮긴다.
          this.positions[offset + 1] = this.positions[lastOffset + 1] ?? 0; // [NEW] 마지막 파편 y 위치를 옮긴다.
          this.positions[offset + 2] = this.positions[lastOffset + 2] ?? 0; // [NEW] 마지막 파편 z 위치를 옮긴다.
          this.velocities[offset] = this.velocities[lastOffset] ?? 0; // [NEW] 마지막 파편 x 속도를 옮긴다.
          this.velocities[offset + 1] = this.velocities[lastOffset + 1] ?? 0; // [NEW] 마지막 파편 y 속도를 옮긴다.
          this.velocities[offset + 2] = this.velocities[lastOffset + 2] ?? 0; // [NEW] 마지막 파편 z 속도를 옮긴다.
          this.colors[offset] = this.colors[lastOffset] ?? 0; // [NEW] 마지막 파편 빨강을 옮긴다.
          this.colors[offset + 1] = this.colors[lastOffset + 1] ?? 0; // [NEW] 마지막 파편 초록을 옮긴다.
          this.colors[offset + 2] = this.colors[lastOffset + 2] ?? 0; // [NEW] 마지막 파편 파랑을 옮긴다.
          this.lifetimes[particleIndex] = this.lifetimes[lastIndex] ?? 0; // [NEW] 마지막 파편 수명도 옮긴다.
        } // [NEW] 마지막 원소 스왑을 끝낸다.
        this.activeCount -= 1; // [NEW] 활성 구간을 한 칸 줄인다.
        continue; // [NEW] 교체된 파편을 같은 인덱스에서 바로 처리한다.
      } // [NEW] 파편 생존 여부 확인을 끝낸다.
      this.lifetimes[particleIndex] = remainingLife; // [NEW] 갱신된 수명을 저장한다.
      const velocityX = this.velocities[offset] ?? 0; // [NEW] 현재 x 속도를 읽는다.
      const velocityY = this.velocities[offset + 1] ?? 0; // [NEW] 현재 y 속도를 읽는다.
      const velocityZ = this.velocities[offset + 2] ?? 0; // [NEW] 현재 z 속도를 읽는다.
      this.positions[offset] = (this.positions[offset] ?? 0) + velocityX * deltaSeconds; // [NEW] x축 속도로 파편을 이동한다.
      this.positions[offset + 1] = (this.positions[offset + 1] ?? 0) + velocityY * deltaSeconds; // [NEW] y축 속도로 파편을 이동한다.
      this.positions[offset + 2] = (this.positions[offset + 2] ?? 0) + velocityZ * deltaSeconds; // [NEW] z축 속도로 파편을 이동한다.
      this.velocities[offset] = velocityX * Math.max(0, 1 - deltaSeconds * 1.8); // [NEW] 공기 저항으로 수평 이동을 감쇠한다.
      this.velocities[offset + 1] = velocityY - 8 * deltaSeconds; // [NEW] 아래 방향 중력을 적용한다.
      this.velocities[offset + 2] = velocityZ * Math.max(0, 1 - deltaSeconds * 1.8); // [NEW] 앞뒤 이동에도 공기 저항을 적용한다.
      particleIndex += 1; // [NEW] 현재 파편을 처리하고 다음으로 이동한다.
    } // [NEW] 활성 파편 물리 갱신을 끝낸다.
    this.geometry.setDrawRange(0, this.activeCount); // [NEW] 살아 있는 파편만 GPU 렌더 대상에 둔다.
    if (this.activeCount > 0) { // [NEW] 파편이 있을 때만 동적 위치를 GPU에 업로드한다.
      this.geometry.attributes['position'].needsUpdate = true; // [NEW] 최신 좌표를 렌더 버퍼에 반영한다.
    } // [NEW] 위치 버퍼 갱신을 끝낸다.
  } // [NEW] 파티클 프레임 업데이트를 끝낸다.

  // [NEW] 장면을 종료할 때 GPU 버퍼와 공유 재질을 해제한다.
  dispose(): void { // [NEW] 파티클 오브젝트와 자원을 정리한다.
    this.scene.remove(this.points); // [NEW] 장면에서 포인트 렌더러를 제거한다.
    this.geometry.dispose(); // [NEW] 고정 위치·색 버퍼를 해제한다.
    this.material.dispose(); // [NEW] 포인트 셰이더 재질을 해제한다.
  } // [NEW] 파티클 리소스 정리를 끝낸다.
} // [NEW] 파괴 파티클 시스템을 끝낸다.
