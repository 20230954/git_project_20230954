// [NEW] PointerLock 시점, 고정 타임스텝 이동, 블록 충돌과 물속 물리를 담당한다.
import { PerspectiveCamera, Vector3 } from 'three'; // [NEW] 카메라와 재사용할 플레이어 위치를 연결한다.
import { BlockId, DOUBLE_TAP_SPRINT_WINDOW_MS, FIXED_TIME_STEP, GRAVITY, JUMP_VELOCITY, MAX_FRAME_DELTA, PLAYER_COLLISION_EPSILON, PLAYER_CROUCH_EYE_HEIGHT, PLAYER_CROUCH_HEIGHT, PLAYER_CROUCH_SPEED, PLAYER_EYE_HEIGHT, PLAYER_GROUND_ACCELERATION, PLAYER_HEIGHT, PLAYER_MAX_PITCH, PLAYER_MOUSE_SENSITIVITY, PLAYER_SPRINT_MULTIPLIER, PLAYER_SWEEP_STEP, PLAYER_WALK_SPEED, PLAYER_WATER_ACCELERATION, PLAYER_WATER_SPEED_MULTIPLIER, PLAYER_WATER_VERTICAL_DRAG, PLAYER_WIDTH, WATER_BUOYANCY } from '../engine/constants'; // [NEW] 물리 설정을 공통 상수에서 가져온다.
import { World } from '../world/world'; // [NEW] 월드 좌표에서 충돌 블록을 조회한다.

type MovementAxis = 'x' | 'y' | 'z'; // [NEW] 축별 스윕에서 허용할 좌표를 제한한다.
type FootstepListener = (worldX: number, worldY: number, worldZ: number) => void; // [NEW] 물리 이동이 발소리가 필요한 위치를 오디오 계층에 알린다.
type FallDamageListener = (fallDistance: number) => void;
const FOOTSTEP_DISTANCE = 1.65; // [NEW] 일정한 이동 거리마다 한 번 발소리를 낸다.

// [NEW] 저장과 복원에 필요한 플레이어 발 위치와 시선 각도다.
export interface PlayerPose { // [NEW] 카메라와 월드 사이에 공유하는 최소 플레이어 상태다.
  readonly x: number; // [NEW] 플레이어 발의 월드 x 좌표다.
  readonly y: number; // [NEW] 플레이어 발의 월드 y 좌표다.
  readonly z: number; // [NEW] 플레이어 발의 월드 z 좌표다.
  readonly yaw: number; // [NEW] 좌우 시선 회전 라디안이다.
  readonly pitch: number; // [NEW] 상하 시선 회전 라디안이다.
} // [NEW] 플레이어 자세 타입을 끝낸다.

// [NEW] 1인칭 카메라를 플레이어 발 위치와 함께 고정 타임스텝으로 갱신한다.
export class PlayerController { // [NEW] 입력·중력·충돌·시점 회전을 한 곳에서 관리한다.
  private readonly playerPosition: Vector3; // [NEW] 플레이어 발 위치를 프레임마다 재사용한다.
  private readonly pressedKeys = new Set<string>(); // [NEW] 현재 눌린 이동 키만 기억해 프레임별 객체 할당을 피한다.
  private readonly onFootstep: FootstepListener | undefined; // [NEW] 메인 조립부가 연결한 발소리 수신기다.
  private accumulator = 0; // [NEW] 고정 물리 스텝에 모자란 프레임 시간을 보관한다.
  private stepDistance = 0; // [NEW] 실제 지상 이동 거리를 발소리 간격으로 누적한다.
  private velocityX = 0; // [NEW] x축 수평 속도다.
  private velocityY = 0; // [NEW] y축 점프·중력·부력 속도다.
  private velocityZ = 0; // [NEW] z축 수평 속도다.
  private yaw = 0; // [NEW] 좌우 시점 회전 라디안이다.
  private pitch = 0; // [NEW] 상하 시점 회전 라디안이다.
  private lastWPressedAt: number | null = null;
  private doubleTapSprinting = false;
  private thirdPerson = false;
  private sprinting = false;
  private grounded = false; // [NEW] 직전 물리 스텝에서 지면에 닿았는지 기록한다.
  private crouched = false; // [NEW] 몸체와 시점이 웅크린 상태인지 기록한다.
  private inWater = false; // [NEW] 현재 플레이어 몸체가 물에 잠겼는지 기록한다.
  private pointerLocked = false; // [NEW] 브라우저 포인터 잠금 상태를 보관한다.
  private inputEnabled = true; // [NEW] 인벤토리 UI가 열린 동안 이동과 시점 입력을 잠근다. // [NEW]
  private jumpRequested = false; // [NEW] 지면 접촉 시 한 번만 소비할 점프 입력이다.
  private fallPeakY = 0;
  private readonly onFallDamage: FallDamageListener | undefined;

  constructor(
    private readonly camera: PerspectiveCamera, // [NEW] 시점 위치와 회전을 갱신할 카메라다.
    private readonly canvas: HTMLCanvasElement, // [NEW] 클릭 시 포인터 잠금을 요청할 캔버스다.
    private readonly world: World, // [NEW] 지형 블록과 물을 조회할 월드다.
    spawnX: number, // [NEW] 시작할 플레이어 발의 월드 x 좌표다.
    spawnY: number, // [NEW] 시작할 플레이어 발의 월드 y 좌표다.
    spawnZ: number, // [NEW] 시작할 플레이어 발의 월드 z 좌표다.
    onFootstep?: FootstepListener, // [NEW] 실제 발판 이동을 오디오 효과음에 연결한다.
    onFallDamage?: FallDamageListener,
  ) { // [NEW] 입력 이벤트를 연결하고 시작 위치를 설정한다.
    this.playerPosition = new Vector3(spawnX, spawnY, spawnZ); // [NEW] 플레이어 위치를 한 번만 할당한다.
    this.onFootstep = onFootstep; // [NEW] 발소리 수신기를 저장한다.
    this.onFallDamage = onFallDamage;
    this.fallPeakY = spawnY;
    this.camera.rotation.order = 'YXZ'; // [NEW] 좌우 회전 후 상하 회전하는 1인칭 축 순서를 고정한다.
    this.syncCameraPose(); // [NEW] 첫 프레임부터 눈높이에 카메라를 둔다.
    this.canvas.addEventListener('click', this.handleCanvasClick); // [NEW] 캔버스 클릭으로 PointerLock을 시작한다.
    document.addEventListener('pointerlockchange', this.handlePointerLockChange); // [NEW] 잠금 진입과 해제를 추적한다.
    document.addEventListener('pointerlockerror', this.handlePointerLockError); // [NEW] 브라우저가 잠금을 거부하면 오류를 알린다.
    document.addEventListener('mousemove', this.handleMouseMove); // [NEW] 잠금 중 마우스 이동을 시점 회전에 사용한다.
    document.addEventListener('keydown', this.handleKeyDown); // [NEW] WASD·점프·웅크리기 입력을 받는다.
    document.addEventListener('keyup', this.handleKeyUp); // [NEW] 키를 놓을 때 입력 상태를 해제한다.
  } // [NEW] 컨트롤러 초기화를 끝낸다.

  // [NEW] 월드 스트리밍 중심 계산에 플레이어 위치를 읽기 전용으로 제공한다.
  get position(): Readonly<Vector3> { // [NEW] 카메라가 아닌 플레이어 발 위치를 반환한다.
    return this.playerPosition; // [NEW] 프레임마다 새 벡터를 만들지 않고 기존 위치를 공유한다.
  } // [NEW] 플레이어 위치 조회를 끝낸다.

  // [NEW] IndexedDB 저장용으로 위치와 카메라 회전값을 복사해 제공한다.
  getSavePose(): PlayerPose { // [NEW] 저장 때만 작은 상태 객체를 생성한다.
    return { x: this.playerPosition.x, y: this.playerPosition.y, z: this.playerPosition.z, yaw: this.yaw, pitch: this.pitch }; // [NEW] 웅크림 높이와 속도는 제외하고 요청된 포즈를 반환한다.
  } // [NEW] 저장 자세 조회를 끝낸다.

  // [NEW] 월드 저장에서 읽은 포즈를 물리와 카메라에 적용한다.
  restorePose(pose: PlayerPose): void { // [NEW] 저장 위치와 시선을 이어서 플레이한다.
    if (![pose.x, pose.y, pose.z, pose.yaw, pose.pitch].every(Number.isFinite)) { // [NEW] 손상된 저장값이 물리 상태를 오염시키지 않게 검사한다.
      throw new RangeError('복원할 플레이어 위치와 시선은 유한한 숫자여야 합니다.'); // [NEW] 잘못된 저장 상태를 명확히 알린다.
    } // [NEW] 플레이어 포즈 검사를 끝낸다.
    this.playerPosition.set(pose.x, pose.y, pose.z); // [NEW] 발 위치를 재사용 벡터에 적용한다.
    this.yaw = pose.yaw; // [NEW] 좌우 시선을 그대로 복구한다.
    this.pitch = Math.max(-PLAYER_MAX_PITCH, Math.min(PLAYER_MAX_PITCH, pose.pitch)); // [NEW] 상하 시선은 기존 플레이어 제한 안으로 고정한다.
    this.velocityX = 0; // [NEW] 이전 세션의 이동 속도를 복원하지 않는다.
    this.velocityY = 0; // [NEW] 복원 직후 중력으로 자연스럽게 지면을 확인한다.
    this.velocityZ = 0; // [NEW] 이전 세션의 이동 속도를 복원하지 않는다.
    this.accumulator = 0; // [NEW] 이전 세션의 미완료 물리 스텝을 버린다.
    this.grounded = false; // [NEW] 첫 물리 스텝에서 실제 지면 접촉을 다시 판정한다.
    this.fallPeakY = pose.y;
    this.jumpRequested = false; // [NEW] 세션 사이에 예약된 점프를 넘기지 않는다.
    this.syncCameraPose(); // [NEW] 화면 첫 프레임부터 저장된 시선을 반영한다.
  } // [NEW] 플레이어 포즈 복원을 끝낸다.

  // [NEW] 지상 이동과 점프 처리를 구분할 수 있도록 현재 접촉 상태를 공개한다.
  get isGrounded(): boolean { // [NEW] 점프 입력과 디버그 표시에서 사용한다.
    return this.grounded; // [NEW] 최신 물리 스텝의 지면 접촉 상태를 반환한다.
  } // [NEW] 지면 상태 조회를 끝낸다.

  // [NEW] 1인칭 손 보빙이 현재 이동 속도와 같은 상태를 사용하도록 제공한다.
  get horizontalSpeed(): number { // [NEW] 시각 효과에 필요한 수평 속도만 읽는다.
    return Math.hypot(this.velocityX, this.velocityZ); // [NEW] 할당 없이 현재 이동 속도의 크기를 계산한다.
  } // [NEW] 수평 속도 조회를 끝낸다.

  get isSprinting(): boolean {
    return this.sprinting;
  }

  get isThirdPerson(): boolean {
    return this.thirdPerson;
  }

  get yawRadians(): number {
    return this.yaw;
  }

  get pitchRadians(): number {
    return this.pitch;
  }

  togglePerspective(): void {
    this.thirdPerson = !this.thirdPerson;
    this.syncCameraPose();
  }

  // [NEW] 웅크리기 시점과 HUD 안내가 같은 상태를 사용하게 한다.
  get isCrouched(): boolean { // [NEW] 현재 낮은 몸체 높이가 적용됐는지 반환한다.
    return this.crouched; // [NEW] 웅크림 상태를 반환한다.
  } // [NEW] 웅크림 상태 조회를 끝낸다.

  // [NEW] 물속 감속과 부력 상태를 다른 시스템에서도 확인할 수 있다.
  get isInWater(): boolean { // [NEW] 플레이어가 물에 잠겼는지 반환한다.
    return this.inWater; // [NEW] 현재 수중 상태를 반환한다.
  } // [NEW] 수중 상태 조회를 끝낸다.

  // [NEW] HUD가 포인터 잠금 안내의 표시 여부를 결정하도록 상태를 공개한다.
  get isPointerLocked(): boolean { // [NEW] 실제 브라우저 잠금 이벤트에 기반한 상태다.
    return this.pointerLocked; // [NEW] PointerLock 상태를 반환한다.
  } // [NEW] 포인터 잠금 상태 조회를 끝낸다.

  // [NEW] 인벤토리 메뉴 열림 동안 플레이어 이동과 마우스 시점 입력을 잠근다.
  setInputEnabled(enabled: boolean): void { // [NEW] 메뉴가 열리고 닫힐 때 main.ts가 호출한다.
    this.inputEnabled = enabled; // [NEW] 키·마우스 입력 게이트 상태를 적용한다.
    if (!enabled) { // [NEW] 메뉴 진입 때 이동 입력이 남아 있는지 확인한다.
      this.pressedKeys.clear(); // [NEW] 눌린 이동 키 상태를 모두 초기화한다.
      this.jumpRequested = false; // [NEW] 메뉴 중 예약된 점프가 나중에 실행되지 않게 한다.
      this.doubleTapSprinting = false;
      this.sprinting = false;
      this.lastWPressedAt = null;
    } // [NEW] 입력 잠금 상태 처리를 끝낸다.
  } // [NEW] 플레이어 입력 게이트를 끝낸다.

  teleport(x: number, y: number, z: number): void {
    if (![x, y, z].every(Number.isFinite)) {
      throw new RangeError('이동할 플레이어 좌표는 유한한 숫자여야 합니다.');
    }
    this.playerPosition.set(x, y, z);
    this.velocityX = 0;
    this.velocityY = 0;
    this.velocityZ = 0;
    this.grounded = false;
    this.fallPeakY = y;
    this.accumulator = 0;
    this.jumpRequested = false;
    this.syncCameraPose();
  }

  applyKnockback(directionX: number, directionZ: number, strength: number, upwardVelocity = 3.2): void {
    if (![directionX, directionZ, strength, upwardVelocity].every(Number.isFinite) || strength < 0 || upwardVelocity < 0) {
      throw new RangeError('넉백 방향과 세기는 유효한 숫자여야 합니다.');
    }
    const directionLength = Math.hypot(directionX, directionZ);
    if (directionLength === 0) {
      return;
    }
    this.velocityX = directionX / directionLength * strength;
    this.velocityZ = directionZ / directionLength * strength;
    this.velocityY = upwardVelocity;
    this.grounded = false;
    this.fallPeakY = this.playerPosition.y;
  }

  // [NEW] 새 블록이 플레이어 몸체와 겹쳐 끼이게 되는 배치를 차단한다.
  intersectsBlock(blockX: number, blockY: number, blockZ: number): boolean { // [NEW] 현재 웅크림 높이를 포함한 플레이어 AABB를 사용한다.
    const halfWidth = PLAYER_WIDTH * 0.5; // [NEW] 플레이어 좌우 폭을 중심 기준 거리로 바꾼다.
    const playerMinX = this.playerPosition.x - halfWidth; // [NEW] 플레이어 AABB의 서쪽 면이다.
    const playerMaxX = this.playerPosition.x + halfWidth; // [NEW] 플레이어 AABB의 동쪽 면이다.
    const playerMinY = this.playerPosition.y; // [NEW] 플레이어 AABB의 발 위치다.
    const playerMaxY = this.playerPosition.y + this.currentPlayerHeight; // [NEW] 플레이어 AABB의 머리 위치다.
    const playerMinZ = this.playerPosition.z - halfWidth; // [NEW] 플레이어 AABB의 북쪽 면이다.
    const playerMaxZ = this.playerPosition.z + halfWidth; // [NEW] 플레이어 AABB의 남쪽 면이다.
    return playerMaxX > blockX + PLAYER_COLLISION_EPSILON && playerMinX < blockX + 1 - PLAYER_COLLISION_EPSILON && playerMaxY > blockY + PLAYER_COLLISION_EPSILON && playerMinY < blockY + 1 - PLAYER_COLLISION_EPSILON && playerMaxZ > blockZ + PLAYER_COLLISION_EPSILON && playerMinZ < blockZ + 1 - PLAYER_COLLISION_EPSILON; // [NEW] 면에 단순 접촉한 경우는 겹침으로 보지 않는다.
  } // [NEW] 블록 배치 충돌 검사를 끝낸다.

  // [NEW] 렌더 프레임 간격을 제한하고 1/60초 단위로만 물리를 갱신한다.
  update(frameDeltaSeconds: number): void { // [NEW] 렌더 프레임 속도와 무관한 이동을 제공한다.
    if (!Number.isFinite(frameDeltaSeconds) || frameDeltaSeconds < 0) { // [NEW] 잘못된 시간값이 물리 상태를 오염시키지 않게 검사한다.
      throw new RangeError(`플레이어 프레임 시간이 유효하지 않습니다: ${frameDeltaSeconds}`); // [NEW] 호출 오류를 명확히 알린다.
    } // [NEW] 프레임 시간 검사를 끝낸다.
    this.accumulator += Math.min(frameDeltaSeconds, MAX_FRAME_DELTA); // [NEW] 복귀 직후 큰 시간 간격은 최대값까지만 반영한다.
    while (this.accumulator >= FIXED_TIME_STEP) { // [NEW] 누적 시간에 해당하는 고정 스텝을 실행한다.
      this.fixedUpdate(FIXED_TIME_STEP); // [NEW] 충돌 판정의 일관성을 위해 고정 dt만 전달한다.
      this.accumulator -= FIXED_TIME_STEP; // [NEW] 완료한 물리 시간을 누적값에서 뺀다.
    } // [NEW] 현재 렌더 프레임의 물리 스텝을 끝낸다.
    this.syncCameraPose(); // [NEW] 렌더링 직전에 눈높이와 시선 방향을 반영한다.
  } // [NEW] 프레임 갱신을 끝낸다.

  // [NEW] 이벤트 리스너와 잠금 상태를 정리할 수 있도록 수명 종료 함수를 제공한다.
  dispose(): void { // [NEW] 장면을 다시 만들거나 종료할 때 입력 핸들러를 제거한다.
    this.canvas.removeEventListener('click', this.handleCanvasClick); // [NEW] 캔버스 클릭 참조를 해제한다.
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange); // [NEW] 잠금 변경 리스너를 해제한다.
    document.removeEventListener('pointerlockerror', this.handlePointerLockError); // [NEW] 잠금 오류 리스너를 해제한다.
    document.removeEventListener('mousemove', this.handleMouseMove); // [NEW] 마우스 회전 리스너를 해제한다.
    document.removeEventListener('keydown', this.handleKeyDown); // [NEW] 키 입력 리스너를 해제한다.
    document.removeEventListener('keyup', this.handleKeyUp); // [NEW] 키 해제 리스너를 해제한다.
    if (this.pointerLocked) { // [NEW] 컨트롤러를 정리할 때 브라우저 커서를 복구한다.
      document.exitPointerLock(); // [NEW] 현재 페이지의 포인터 잠금을 정상 해제한다.
    } // [NEW] 포인터 잠금 정리를 끝낸다.
  } // [NEW] 컨트롤러 정리를 끝낸다.

  // [NEW] 캔버스 클릭에서만 잠금을 요청해 브라우저 사용자 동작 요건을 만족한다.
  private readonly handleCanvasClick = (): void => { // [NEW] 게임 화면을 클릭했을 때 PointerLock을 진입한다.
    if (this.inputEnabled && !this.pointerLocked) { // [NEW] 인벤토리 메뉴가 열렸을 때는 포인터 잠금을 막는다.
      this.canvas.requestPointerLock(); // [NEW] Escape로 해제한 뒤 다시 클릭해 재진입할 수 있다.
    } // [NEW] 클릭 잠금 요청을 끝낸다.
  }; // [NEW] 클릭 이벤트 핸들러를 끝낸다.

  // [NEW] 실제 브라우저 잠금 상태를 입력과 점프 상태에 동기화한다.
  private readonly handlePointerLockChange = (): void => { // [NEW] 잠금 진입과 Escape 해제를 모두 처리한다.
    this.pointerLocked = document.pointerLockElement === this.canvas; // [NEW] 다른 요소의 잠금은 플레이어 조작으로 간주하지 않는다.
    this.pressedKeys.clear(); // [NEW] 잠금 전후에 눌린 키가 고착되지 않게 초기화한다.
    this.jumpRequested = false; // [NEW] 잠금이 풀릴 때 예약된 점프를 취소한다.
    this.doubleTapSprinting = false;
    this.sprinting = false;
    this.lastWPressedAt = null;
  }; // [NEW] 잠금 변경 핸들러를 끝낸다.

  // [NEW] 잠금 거부를 콘솔에 명시해 무반응처럼 보이는 실패를 피한다.
  private readonly handlePointerLockError = (): void => { // [NEW] 브라우저 정책이나 포커스로 잠금이 실패한 경우다.
    console.error('포인터 잠금에 실패했습니다. 게임 화면을 다시 클릭해 주세요.'); // [NEW] 사용자가 재시도할 수 있도록 원인을 안내한다.
  }; // [NEW] 잠금 오류 핸들러를 끝낸다.

  // [NEW] 잠금 중의 상대 마우스 이동량을 yaw와 pitch로 누적한다.
  private readonly handleMouseMove = (event: MouseEvent): void => { // [NEW] 화면 가장자리에서도 끊김 없는 1인칭 회전을 제공한다.
    if (!this.pointerLocked || !this.inputEnabled) { // [NEW] 메뉴 열림 중에는 시점을 돌리지 않는다.
      return; // [NEW] 게임 시점 회전을 건너뛴다.
    } // [NEW] 잠금 상태 확인을 끝낸다.
    this.yaw -= event.movementX * PLAYER_MOUSE_SENSITIVITY; // [NEW] 마우스 오른쪽 이동은 시점을 오른쪽으로 돌린다.
    this.pitch = Math.max(-PLAYER_MAX_PITCH, Math.min(PLAYER_MAX_PITCH, this.pitch - event.movementY * PLAYER_MOUSE_SENSITIVITY)); // [NEW] 상하 회전을 수직 직전까지로 제한한다.
  }; // [NEW] 마우스 이동 핸들러를 끝낸다.

  // [NEW] 포인터 잠금 상태에서 이동·점프·웅크림 키만 게임 입력으로 처리한다.
  private readonly handleKeyDown = (event: KeyboardEvent): void => { // [NEW] 키보드 입력을 고정 스텝이 읽을 집합에 반영한다.
    if (!this.pointerLocked || !this.inputEnabled) { // [NEW] 게임 밖이나 인벤토리 메뉴에서 이동 키를 받지 않는다.
      return; // [NEW] 포커스된 다른 UI를 방해하지 않는다.
    } // [NEW] 잠금 전 키 입력 처리를 끝낸다.
    if (event.code === 'F5' && !event.repeat) {
      event.preventDefault();
      this.togglePerspective();
      return;
    }
    if (event.code === 'Space' || event.code === 'ShiftLeft' || event.code === 'ShiftRight' || event.code === 'ControlLeft' || event.code === 'ControlRight' || (event.code === 'KeyW' && (this.pressedKeys.has('ControlLeft') || this.pressedKeys.has('ControlRight')))) { // [NEW] 게임 조작 키와 Ctrl+W의 브라우저 기본 동작을 막는다.
      event.preventDefault(); // [NEW] Space 스크롤과 Shift 기본 동작을 방지한다.
    } // [NEW] 기본 키 동작 방지를 끝낸다.
    if (event.code === 'KeyW' && !event.repeat) {
      const now = performance.now();
      this.doubleTapSprinting = this.lastWPressedAt !== null && now - this.lastWPressedAt <= DOUBLE_TAP_SPRINT_WINDOW_MS;
      this.lastWPressedAt = now;
    }
    if (event.code === 'Space' && !event.repeat) { // [NEW] 키를 누르고 있는 동안 연속 점프가 쌓이지 않게 한다.
      this.jumpRequested = true; // [NEW] 다음 물리 스텝에서 지면 접촉을 확인한다.
    } // [NEW] 점프 입력 처리를 끝낸다.
    this.pressedKeys.add(event.code); // [NEW] WASD와 Shift의 현재 눌림 상태를 저장한다.
  }; // [NEW] 키 눌림 핸들러를 끝낸다.

  // [NEW] 키를 놓는 즉시 이동 입력과 웅크림 상태를 해제한다.
  private readonly handleKeyUp = (event: KeyboardEvent): void => { // [NEW] 브라우저 포커스 전환 후 키가 고착되지 않도록 한다.
    this.pressedKeys.delete(event.code); // [NEW] 해당 키를 입력 집합에서 제거한다.
    if (event.code === 'KeyW') {
      this.doubleTapSprinting = false;
    }
  }; // [NEW] 키 해제 핸들러를 끝낸다.

  // [NEW] 한 고정 스텝에서 입력·수중 효과·X-Y-Z 충돌 이동을 차례로 적용한다.
  private fixedUpdate(deltaSeconds: number): void { // [NEW] 물리 갱신 순서를 고정해 모서리 떨림을 줄인다.
    const wasGrounded = this.grounded; // [NEW] 이번 스텝의 점프 허용 여부를 이전 접촉 상태로 판단한다.
    if (wasGrounded) {
      this.fallPeakY = this.playerPosition.y;
    }
    const previousX = this.playerPosition.x; // [NEW] 발소리 간격을 실제 수평 이동 거리로 계산할 기준이다.
    const previousZ = this.playerPosition.z; // [NEW] 발소리 간격을 실제 수평 이동 거리로 계산할 기준이다.
    this.updateCrouchStance(); // [NEW] 천장 충돌을 확인하면서 웅크리기 높이를 바꾼다.
    const submergedFraction = this.getSubmergedFraction(); // [NEW] 몸체가 물에 잠긴 비율을 계산한다.
    this.inWater = submergedFraction > 0; // [NEW] 수중 여부를 이동 속도와 외부 상태에 반영한다.
    this.updateHorizontalVelocity(deltaSeconds, this.inWater); // [NEW] WASD 방향과 물속 감속을 수평 속도에 반영한다.
    if (this.jumpRequested && wasGrounded) { // [NEW] 직전 스텝에서 바닥에 닿은 경우에만 점프한다.
      this.velocityY = JUMP_VELOCITY; // [NEW] 지면에서만 수직 점프 속도를 준다.
    } // [NEW] 점프 조건 처리를 끝낸다.
    this.jumpRequested = false; // [NEW] 공중에서 누른 점프가 착지 후 자동 실행되지 않게 소비한다.
    if (this.inWater) { // [NEW] 물속에서는 잠긴 비율만큼 부력과 수직 감쇠를 적용한다.
      this.velocityY += (WATER_BUOYANCY * submergedFraction - GRAVITY) * deltaSeconds; // [NEW] 깊이 잠길수록 위쪽 힘이 커진다.
      this.velocityY *= Math.exp(-PLAYER_WATER_VERTICAL_DRAG * deltaSeconds); // [NEW] 물속 낙하와 상승 속도를 부드럽게 줄인다.
    } else { // [NEW] 물 밖에서는 기본 중력을 적용한다.
      this.velocityY -= GRAVITY * deltaSeconds; // [NEW] 지면 접촉 전까지 일정한 중력으로 낙하한다.
    } // [NEW] 수중 수직 물리 분기를 끝낸다.
    this.grounded = false; // [NEW] 이번 Y축 스윕에서 새 지면 접촉을 확인한다.
    this.sweepAxis('x', this.velocityX * deltaSeconds, wasGrounded && this.crouched); // [NEW] X 이동을 먼저 충돌 처리하고 웅크린 가장자리를 지킨다.
    this.sweepAxis('y', this.velocityY * deltaSeconds, false); // [NEW] Y축 점프·낙하를 두 번째로 처리한다.
    this.sweepAxis('z', this.velocityZ * deltaSeconds, wasGrounded && this.crouched); // [NEW] Z 이동을 마지막으로 처리해 대각선 모서리 충돌을 분리한다.
    if (!this.grounded) {
      this.fallPeakY = Math.max(this.fallPeakY, this.playerPosition.y);
    } else if (!wasGrounded) {
      const fallDistance = this.fallPeakY - this.playerPosition.y;
      if (fallDistance > 3.5) {
        this.onFallDamage?.(fallDistance);
      }
      this.fallPeakY = this.playerPosition.y;
    }
    this.inWater = this.getSubmergedFraction() > 0; // [NEW] 이동 후 실제 위치의 수중 상태를 갱신한다.
    const horizontalDistance = Math.hypot(this.playerPosition.x - previousX, this.playerPosition.z - previousZ); // [NEW] 충돌이 반영된 실제 이동 거리만 계산한다.
    if (!this.grounded || this.inWater) { // [NEW] 공중과 물속 이동은 지상 발소리 간격에서 제외한다.
      this.stepDistance = 0; // [NEW] 다음 지상 보폭을 새로 시작한다.
    } else if (horizontalDistance > 0) { // [NEW] 지면에서 실제로 움직였는지 확인한다.
      this.stepDistance += horizontalDistance; // [NEW] 이동 거리를 누적해 프레임률과 무관한 박자를 만든다.
      if (this.stepDistance >= FOOTSTEP_DISTANCE) { // [NEW] 정해진 보폭을 채웠는지 확인한다.
        this.stepDistance %= FOOTSTEP_DISTANCE; // [NEW] 남은 거리를 다음 발걸음까지 보존한다.
        this.onFootstep?.(this.playerPosition.x, this.playerPosition.y, this.playerPosition.z); // [NEW] 현재 발판 재질을 조회할 좌표를 메인에 전달한다.
      } // [NEW] 발소리 보폭 검사를 끝낸다.
    } // [NEW] 지상 이동 발소리 처리를 끝낸다.
  } // [NEW] 고정 물리 스텝을 끝낸다.

  // [NEW] PointerLock WASD 입력을 yaw 기준 이동 속도로 바꾼다.
  private updateHorizontalVelocity(deltaSeconds: number, underwater: boolean): void { // [NEW] 대각 이동 속도를 정규화해 방향별 속도를 같게 한다.
    let forwardInput = this.pointerLocked ? Number(this.pressedKeys.has('KeyW')) - Number(this.pressedKeys.has('KeyS')) : 0; // [NEW] W와 S의 상쇄 입력을 계산한다.
    let strafeInput = this.pointerLocked ? Number(this.pressedKeys.has('KeyD')) - Number(this.pressedKeys.has('KeyA')) : 0; // [NEW] D와 A의 상쇄 입력을 계산한다.
    const inputLength = Math.hypot(forwardInput, strafeInput); // [NEW] 대각 입력이 더 빨라지지 않도록 길이를 구한다.
    if (inputLength > 1) { // [NEW] 두 축을 동시에 누른 입력만 정규화한다.
      forwardInput /= inputLength; // [NEW] 전진 성분을 단위 방향으로 맞춘다.
      strafeInput /= inputLength; // [NEW] 좌우 성분을 단위 방향으로 맞춘다.
    } // [NEW] 입력 방향 정규화를 끝낸다.
    const crouchInput = this.pointerLocked && (this.pressedKeys.has('ShiftLeft') || this.pressedKeys.has('ShiftRight')); // [NEW] 두 Shift 키를 같은 웅크림 입력으로 취급한다.
    const sprintInput = this.pointerLocked && !underwater && !crouchInput && forwardInput > 0 && (this.pressedKeys.has('ControlLeft') || this.pressedKeys.has('ControlRight') || this.doubleTapSprinting);
    this.sprinting = sprintInput;
    const baseSpeed = crouchInput ? PLAYER_CROUCH_SPEED : sprintInput ? PLAYER_WALK_SPEED * PLAYER_SPRINT_MULTIPLIER : PLAYER_WALK_SPEED; // [NEW] 웅크림과 달리기를 걷기 속도에 반영한다.
    const speed = underwater ? baseSpeed * PLAYER_WATER_SPEED_MULTIPLIER : baseSpeed; // [NEW] 수중에서는 걷기와 웅크림 모두 감속한다.
    const sineYaw = Math.sin(this.yaw); // [NEW] 현재 시점 방향을 재사용해 전후좌우를 계산한다.
    const cosineYaw = Math.cos(this.yaw); // [NEW] 현재 시점 방향을 재사용해 전후좌우를 계산한다.
    const targetVelocityX = (-sineYaw * forwardInput + cosineYaw * strafeInput) * speed; // [NEW] yaw에 맞춘 월드 x축 목표 속도다.
    const targetVelocityZ = (-cosineYaw * forwardInput - sineYaw * strafeInput) * speed; // [NEW] yaw에 맞춘 월드 z축 목표 속도다.
    const acceleration = underwater ? PLAYER_WATER_ACCELERATION : PLAYER_GROUND_ACCELERATION; // [NEW] 물속은 천천히, 지상은 즉시 반응하게 한다.
    this.velocityX = this.approach(this.velocityX, targetVelocityX, acceleration * deltaSeconds); // [NEW] x축 가속과 감속을 프레임 독립적으로 적용한다.
    this.velocityZ = this.approach(this.velocityZ, targetVelocityZ, acceleration * deltaSeconds); // [NEW] z축 가속과 감속을 프레임 독립적으로 적용한다.
  } // [NEW] 수평 속도 갱신을 끝낸다.

  // [NEW] Shift를 놓아도 머리 위가 막혀 있으면 서지 않도록 자세를 갱신한다.
  private updateCrouchStance(): void { // [NEW] 플레이어 발 위치를 유지한 채 몸체 높이만 바꾼다.
    const wantsToCrouch = this.pointerLocked && (this.pressedKeys.has('ShiftLeft') || this.pressedKeys.has('ShiftRight')); // [NEW] 잠금 중 Shift를 누른 상태인지 확인한다.
    if (wantsToCrouch) { // [NEW] 웅크리기 입력이 있으면 즉시 낮은 몸체를 적용한다.
      this.crouched = true; // [NEW] 발 위치는 그대로 두고 눈높이와 충돌 높이를 낮춘다.
      return; // [NEW] 서기 검사 없이 자세 갱신을 마친다.
    } // [NEW] 웅크리기 입력 처리를 끝낸다.
    if (this.crouched && !this.collidesAt(this.playerPosition.x, this.playerPosition.y, this.playerPosition.z, PLAYER_HEIGHT)) { // [NEW] 서 있는 높이 전체가 비어 있을 때만 웅크림을 푼다.
      this.crouched = false; // [NEW] 머리 위 공간이 충분하면 기본 자세로 돌아간다.
    } // [NEW] 서기 가능 여부 확인을 끝낸다.
  } // [NEW] 웅크림 자세 갱신을 끝낸다.

  // [NEW] 한 축을 짧은 구간씩 쓸고 충돌 구간은 이분 탐색해 경계에 정착시킨다.
  private sweepAxis(axis: MovementAxis, displacement: number, clampAtEdge: boolean): void { // [NEW] 긴 프레임 이동도 블록을 건너뛰지 않도록 단계별 AABB를 검사한다.
    if (displacement === 0) { // [NEW] 이동량이 없으면 반복과 충돌 조회를 생략한다.
      return; // [NEW] 해당 축의 스윕을 끝낸다.
    } // [NEW] 0 이동 검사를 끝낸다.
    const stepCount = Math.max(1, Math.ceil(Math.abs(displacement) / PLAYER_SWEEP_STEP)); // [NEW] 한 검사 구간을 설정한 최대 블록 간격 이하로 나눈다.
    const step = displacement / stepCount; // [NEW] 동일한 크기의 축 이동 구간을 계산한다.
    for (let stepIndex = 0; stepIndex < stepCount; stepIndex += 1) { // [NEW] 현재 축 이동을 시작부터 끝까지 쓸어 간다.
      const currentCoordinate = this.playerPosition[axis]; // [NEW] 이 구간의 시작 위치를 저장한다.
      const candidateCoordinate = currentCoordinate + step; // [NEW] 충돌 여부를 확인할 다음 위치다.
      if (clampAtEdge && !this.hasSupportAt(this.getCandidateX(axis, candidateCoordinate), this.getCandidateZ(axis, candidateCoordinate), this.playerPosition.y)) { // [NEW] 웅크린 채 발판을 벗어나려는 구간을 막는다.
        this.setAxisVelocity(axis, 0); // [NEW] 잔여 수평 속도가 발판 밖으로 밀지 않게 제거한다.
        return; // [NEW] 현재 발판 끝에서 해당 축 이동을 멈춘다.
      } // [NEW] 웅크림 발판 클램프 검사를 끝낸다.
      if (this.collidesAt(this.getCandidateX(axis, candidateCoordinate), this.getCandidateY(axis, candidateCoordinate), this.getCandidateZ(axis, candidateCoordinate), this.currentPlayerHeight)) { // [NEW] 이동 후 전체 AABB가 불투명 블록과 겹치는지 확인한다.
        let safeDistance = 0; // [NEW] 겹치지 않는 최대 이동량의 하한이다.
        let blockedDistance = Math.abs(step); // [NEW] 블록과 겹치는 이동량의 상한이다.
        const direction = Math.sign(step); // [NEW] 양·음 이동 모두 같은 탐색을 사용한다.
        for (let searchIndex = 0; searchIndex < 9; searchIndex += 1) { // [NEW] 9회 이분 탐색으로 접촉 오차를 약 1mm 이하로 줄인다.
          const middleDistance = (safeDistance + blockedDistance) * 0.5; // [NEW] 안전과 충돌 구간의 중간 이동량이다.
          const testCoordinate = currentCoordinate + direction * middleDistance; // [NEW] 충돌 여부를 확인할 후보 좌표다.
          if (this.collidesAt(this.getCandidateX(axis, testCoordinate), this.getCandidateY(axis, testCoordinate), this.getCandidateZ(axis, testCoordinate), this.currentPlayerHeight)) { // [NEW] 후보 위치에서 같은 AABB 충돌을 판정한다.
            blockedDistance = middleDistance; // [NEW] 충돌한 구간을 탐색 상한으로 좁힌다.
          } else { // [NEW] 후보 위치가 비어 있는 경우를 처리한다.
            safeDistance = middleDistance; // [NEW] 이동 가능한 구간을 탐색 하한으로 넓힌다.
          } // [NEW] 이분 탐색 분기를 끝낸다.
        } // [NEW] 충돌 접촉점 탐색을 끝낸다.
        this.playerPosition[axis] = currentCoordinate + direction * safeDistance; // [NEW] 벽이나 바닥에 거의 닿는 위치까지만 이동한다.
        this.setAxisVelocity(axis, 0); // [NEW] 충돌 축 속도를 제거해 벽 끼임과 떨림을 막는다.
        if (axis === 'y' && step < 0) { // [NEW] 아래 방향으로 블록에 닿은 경우만 지면으로 인정한다.
          this.grounded = true; // [NEW] 착지 상태를 저장해 다음 점프를 허용한다.
        } // [NEW] 착지 판정을 끝낸다.
        return; // [NEW] 충돌한 뒤 같은 축의 나머지 이동을 취소한다.
      } // [NEW] 후보 AABB 충돌 검사를 끝낸다.
      this.playerPosition[axis] = candidateCoordinate; // [NEW] 해당 구간이 안전하면 이동을 확정한다.
    } // [NEW] 축별 스윕 반복을 끝낸다.
  } // [NEW] 축 이동 스윕을 끝낸다.

  // [NEW] 후보 좌표를 축 이름에 맞는 x값으로 합성한다.
  private getCandidateX(axis: MovementAxis, coordinate: number): number { // [NEW] 스윕 중 불필요한 Vector3 생성을 없앤다.
    return axis === 'x' ? coordinate : this.playerPosition.x; // [NEW] x축일 때만 후보 x를 사용한다.
  } // [NEW] 후보 x 계산을 끝낸다.

  // [NEW] 후보 좌표를 축 이름에 맞는 y값으로 합성한다.
  private getCandidateY(axis: MovementAxis, coordinate: number): number { // [NEW] 스윕 중 불필요한 Vector3 생성을 없앤다.
    return axis === 'y' ? coordinate : this.playerPosition.y; // [NEW] y축일 때만 후보 y를 사용한다.
  } // [NEW] 후보 y 계산을 끝낸다.

  // [NEW] 후보 좌표를 축 이름에 맞는 z값으로 합성한다.
  private getCandidateZ(axis: MovementAxis, coordinate: number): number { // [NEW] 스윕 중 불필요한 Vector3 생성을 없앤다.
    return axis === 'z' ? coordinate : this.playerPosition.z; // [NEW] z축일 때만 후보 z를 사용한다.
  } // [NEW] 후보 z 계산을 끝낸다.

  // [NEW] 플레이어 AABB가 차지하는 모든 블록을 검사한다.
  private collidesAt(centerX: number, feetY: number, centerZ: number, playerHeight: number): boolean { // [NEW] 벽·천장·바닥을 동일한 충돌 규칙으로 확인한다.
    const minimumX = Math.floor(centerX - PLAYER_WIDTH * 0.5 + PLAYER_COLLISION_EPSILON); // [NEW] 경계에 정확히 닿은 옆 블록은 겹침에서 제외한다.
    const maximumX = Math.floor(centerX + PLAYER_WIDTH * 0.5 - PLAYER_COLLISION_EPSILON); // [NEW] 플레이어 폭의 반대쪽 경계를 계산한다.
    const minimumY = Math.floor(feetY + PLAYER_COLLISION_EPSILON); // [NEW] 발 아래 블록이 몸통 충돌에 포함되지 않게 한다.
    const maximumY = Math.floor(feetY + playerHeight - PLAYER_COLLISION_EPSILON); // [NEW] 머리가 천장 블록에 닿는지 확인한다.
    const minimumZ = Math.floor(centerZ - PLAYER_WIDTH * 0.5 + PLAYER_COLLISION_EPSILON); // [NEW] 앞뒤 발 폭의 시작 블록을 계산한다.
    const maximumZ = Math.floor(centerZ + PLAYER_WIDTH * 0.5 - PLAYER_COLLISION_EPSILON); // [NEW] 앞뒤 발 폭의 끝 블록을 계산한다.
    for (let blockY = minimumY; blockY <= maximumY; blockY += 1) { // [NEW] 몸체 높이에 걸치는 블록 층을 확인한다.
      for (let blockZ = minimumZ; blockZ <= maximumZ; blockZ += 1) { // [NEW] AABB의 앞뒤 폭을 확인한다.
        for (let blockX = minimumX; blockX <= maximumX; blockX += 1) { // [NEW] AABB의 좌우 폭을 확인한다.
          const blockId = this.world.getBlockAt(blockX, blockY, blockZ); // [NEW] 청크 경계를 포함해 월드 블록 ID를 읽는다.
          if (blockId !== BlockId.Air && blockId !== BlockId.Water) { // [NEW] 물은 통과하지만 나머지 블록은 몸체를 막는다.
            return true; // [NEW] 하나라도 겹치면 현재 위치는 충돌 상태다.
          } // [NEW] 단일 블록 충돌 검사를 끝낸다.
        } // [NEW] x축 충돌 조회를 끝낸다.
      } // [NEW] z축 충돌 조회를 끝낸다.
    } // [NEW] y축 충돌 조회를 끝낸다.
    return false; // [NEW] AABB 전체가 비어 있으면 이동할 수 있다.
  } // [NEW] AABB 충돌 판정을 끝낸다.

  // [NEW] 웅크린 플레이어 발의 네 모서리가 모두 지지되는지 확인한다.
  private hasSupportAt(centerX: number, centerZ: number, feetY: number): boolean { // [NEW] 한 모서리라도 공중이면 Shift 이동을 제한한다.
    const supportY = Math.floor(feetY - PLAYER_COLLISION_EPSILON); // [NEW] 발 바로 아래의 블록 층만 지지면으로 검사한다.
    const halfWidth = PLAYER_WIDTH * 0.5 - PLAYER_COLLISION_EPSILON; // [NEW] AABB와 같은 가장자리 여유를 사용한다.
    const minimumX = Math.floor(centerX - halfWidth); // [NEW] 왼쪽 모서리의 지지 블록 x다.
    const maximumX = Math.floor(centerX + halfWidth); // [NEW] 오른쪽 모서리의 지지 블록 x다.
    const minimumZ = Math.floor(centerZ - halfWidth); // [NEW] 앞쪽 모서리의 지지 블록 z다.
    const maximumZ = Math.floor(centerZ + halfWidth); // [NEW] 뒤쪽 모서리의 지지 블록 z다.
    if (!this.isSolidBlock(this.world.getBlockAt(minimumX, supportY, minimumZ))) { // [NEW] 첫 번째 모서리 아래가 비었는지 검사한다.
      return false; // [NEW] 발판이 아닌 공간으로 나가지 않게 한다.
    } // [NEW] 첫 번째 모서리 검사를 끝낸다.
    if (!this.isSolidBlock(this.world.getBlockAt(maximumX, supportY, minimumZ))) { // [NEW] 두 번째 모서리 아래가 비었는지 검사한다.
      return false; // [NEW] 발판이 아닌 공간으로 나가지 않게 한다.
    } // [NEW] 두 번째 모서리 검사를 끝낸다.
    if (!this.isSolidBlock(this.world.getBlockAt(minimumX, supportY, maximumZ))) { // [NEW] 세 번째 모서리 아래가 비었는지 검사한다.
      return false; // [NEW] 발판이 아닌 공간으로 나가지 않게 한다.
    } // [NEW] 세 번째 모서리 검사를 끝낸다.
    return this.isSolidBlock(this.world.getBlockAt(maximumX, supportY, maximumZ)); // [NEW] 네 번째 모서리까지 받쳐질 때만 이동을 허용한다.
  } // [NEW] 웅크림 발판 검사를 끝낸다.

  // [NEW] 물에 잠긴 플레이어 몸체의 높이 비율을 계산해 부력 크기로 사용한다.
  private getSubmergedFraction(): number { // [NEW] 일부만 잠긴 상태와 완전히 잠긴 상태를 구분한다.
    const minimumX = Math.floor(this.playerPosition.x - PLAYER_WIDTH * 0.5 + PLAYER_COLLISION_EPSILON); // [NEW] 플레이어 폭 안의 물 기둥을 찾는다.
    const maximumX = Math.floor(this.playerPosition.x + PLAYER_WIDTH * 0.5 - PLAYER_COLLISION_EPSILON); // [NEW] 플레이어 폭의 오른쪽 경계를 구한다.
    const minimumZ = Math.floor(this.playerPosition.z - PLAYER_WIDTH * 0.5 + PLAYER_COLLISION_EPSILON); // [NEW] 플레이어 앞뒤의 물 기둥 범위를 구한다.
    const maximumZ = Math.floor(this.playerPosition.z + PLAYER_WIDTH * 0.5 - PLAYER_COLLISION_EPSILON); // [NEW] 플레이어 뒤쪽 경계를 구한다.
    const minimumY = Math.floor(this.playerPosition.y + PLAYER_COLLISION_EPSILON); // [NEW] 몸체가 실제로 겹칠 수 있는 아래 층이다.
    const maximumY = Math.floor(this.playerPosition.y + this.currentPlayerHeight - PLAYER_COLLISION_EPSILON); // [NEW] 몸체가 실제로 겹칠 수 있는 위 층이다.
    let waterSurfaceY = Number.NEGATIVE_INFINITY; // [NEW] 플레이어 몸체 안에서 가장 높은 물 표면을 찾는다.
    for (let blockY = minimumY; blockY <= maximumY; blockY += 1) { // [NEW] 플레이어 몸체 높이에 겹치는 물 층을 순회한다.
      for (let blockZ = minimumZ; blockZ <= maximumZ; blockZ += 1) { // [NEW] AABB의 z 폭 안에서 물을 확인한다.
        for (let blockX = minimumX; blockX <= maximumX; blockX += 1) { // [NEW] AABB의 x 폭 안에서 물을 확인한다.
          if (this.world.getBlockAt(blockX, blockY, blockZ) === BlockId.Water) { // [NEW] 물 블록이 몸체와 겹치는지 확인한다.
            waterSurfaceY = Math.max(waterSurfaceY, blockY + 1); // [NEW] 물 블록 윗면을 부력 계산에 사용한다.
          } // [NEW] 단일 물 블록 확인을 끝낸다.
        } // [NEW] x축 수중 조회를 끝낸다.
      } // [NEW] z축 수중 조회를 끝낸다.
    } // [NEW] 몸체 내부 물 검색을 끝낸다.
    if (!Number.isFinite(waterSurfaceY)) { // [NEW] 몸체와 겹치는 물이 없는지 확인한다.
      return 0; // [NEW] 물 밖에서는 부력을 적용하지 않는다.
    } // [NEW] 수중 여부 검사를 끝낸다.
    const fraction = (waterSurfaceY - this.playerPosition.y) / this.currentPlayerHeight; // [NEW] 발부터 물 표면까지 잠긴 높이 비율이다.
    return Math.max(0, Math.min(1, fraction)); // [NEW] 부분 잠김은 0~1 사이로 제한한다.
  } // [NEW] 잠김 비율 계산을 끝낸다.

  // [NEW] 공통 물리 규칙으로 블록 ID가 발판 역할을 하는지 판정한다.
  private isSolidBlock(blockId: BlockId): boolean { // [NEW] 물과 빈 공간만 지지 불가로 취급한다.
    return blockId !== BlockId.Air && blockId !== BlockId.Water; // [NEW] 기반암·지형·나무·유리는 지지 블록이다.
  } // [NEW] 발판 블록 판정을 끝낸다.

  // [NEW] 카메라에 플레이어 눈높이와 시점 회전을 반영한다.
  private syncCameraPose(): void { // [NEW] 모든 물리 스텝 뒤 같은 위치를 1인칭 시점으로 보여준다.
    const eyeHeight = this.crouched ? PLAYER_CROUCH_EYE_HEIGHT : PLAYER_EYE_HEIGHT; // [NEW] Shift 자세 변화가 화면 높이에 직접 반영된다.
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ'); // [NEW] yaw와 제한된 pitch로 시선을 갱신한다.
    const eyeX = this.playerPosition.x;
    const eyeY = this.playerPosition.y + eyeHeight;
    const eyeZ = this.playerPosition.z;
    if (!this.thirdPerson) {
      this.camera.position.set(eyeX, eyeY, eyeZ);
      return;
    }
    const backX = Math.sin(this.yaw) * Math.cos(this.pitch);
    const backY = -Math.sin(this.pitch);
    const backZ = Math.cos(this.yaw) * Math.cos(this.pitch);
    let cameraDistance = 3.6;
    for (let distance = 0.2; distance <= cameraDistance; distance += 0.12) {
      const blockId = this.world.getBlockAt(Math.floor(eyeX + backX * distance), Math.floor(eyeY + backY * distance), Math.floor(eyeZ + backZ * distance));
      if (blockId !== BlockId.Air && blockId !== BlockId.Water) {
        cameraDistance = Math.max(0.35, distance - 0.12);
        break;
      }
    }
    this.camera.position.set(eyeX + backX * cameraDistance, eyeY + backY * cameraDistance, eyeZ + backZ * cameraDistance);
  } // [NEW] 카메라 동기화를 끝낸다.

  // [NEW] 현재 자세의 충돌 높이를 한 곳에서 선택한다.
  private get currentPlayerHeight(): number { // [NEW] 충돌·수중 계산이 같은 몸체 높이를 공유한다.
    return this.crouched ? PLAYER_CROUCH_HEIGHT : PLAYER_HEIGHT; // [NEW] 웅크림 중에는 통과 가능한 공간이 낮아진다.
  } // [NEW] 몸체 높이 조회를 끝낸다.

  // [NEW] 수평 속도를 한 고정 스텝에서 목표값 쪽으로 제한 이동한다.
  private approach(current: number, target: number, maximumChange: number): number { // [NEW] 물속에서는 느린 가감속을, 지상에서는 빠른 반응을 만든다.
    if (current < target) { // [NEW] 목표가 현재보다 양수 방향인지 확인한다.
      return Math.min(current + maximumChange, target); // [NEW] 이번 스텝의 가속 한도를 넘지 않는다.
    } // [NEW] 양의 방향 가속 분기를 끝낸다.
    return Math.max(current - maximumChange, target); // [NEW] 음의 방향 또는 감속도 같은 한도로 처리한다.
  } // [NEW] 속도 접근 함수를 끝낸다.

  // [NEW] 충돌이나 발판 끝에서 해당 축 잔여 속도를 제거한다.
  private setAxisVelocity(axis: MovementAxis, velocity: number): void { // [NEW] 축 분리 충돌로 다른 축의 미끄러짐은 보존한다.
    if (axis === 'x') { // [NEW] x축 충돌 속도를 처리한다.
      this.velocityX = velocity; // [NEW] 벽을 향한 수평 속도를 제거한다.
    } else if (axis === 'y') { // [NEW] y축 충돌 속도를 처리한다.
      this.velocityY = velocity; // [NEW] 바닥·천장 접촉 속도를 제거한다.
    } else { // [NEW] z축 충돌 속도를 처리한다.
      this.velocityZ = velocity; // [NEW] 앞뒤 벽을 향한 속도를 제거한다.
    } // [NEW] 축별 속도 처리를 끝낸다.
  } // [NEW] 충돌 속도 갱신을 끝낸다.
} // [NEW] 플레이어 컨트롤러를 끝낸다.
