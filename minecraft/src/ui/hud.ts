// [NEW] 중앙 조준점·인벤토리 기반 핫바·F3 디버그 정보를 관리한다.
import { BlockId, CHUNK_DEPTH, CHUNK_WIDTH } from '../engine/constants'; // [NEW] 블록 종류와 청크 좌표 변환에 사용한다.
import { getInventoryItemLabel, HOTBAR_SLOT_COUNT, Inventory, isPlaceableBlockItem, type InventoryItemId } from '../entities/inventory'; // [NEW] 실제 보유 스택과 수량을 핫바에 표시한다.
import type { VoxelRayHit } from '../physics/raycast'; // [NEW] 조준 중인 블록 정보를 타입으로 전달받는다.
import { drawHeartIcon, drawHungerIcon, drawInventoryItemIcon, drawOxygenIcon } from './pixelIcons';

// [NEW] 숫자열과 숫자 패드 입력을 같은 슬롯으로 처리한다.
const HOTBAR_KEY_INDEX = new Map<string, number>([ // [NEW] 숫자키 단축키를 0 기반 슬롯과 연결한다.
  ['Digit1', 0], ['Numpad1', 0], ['Digit2', 1], ['Numpad2', 1], ['Digit3', 2], ['Numpad3', 2], // [NEW] 1~3 키 입력을 연결한다.
  ['Digit4', 3], ['Numpad4', 3], ['Digit5', 4], ['Numpad5', 4], ['Digit6', 5], ['Numpad6', 5], // [NEW] 4~6 키 입력을 연결한다.
  ['Digit7', 6], ['Numpad7', 6], ['Digit8', 7], ['Numpad8', 7], ['Digit9', 8], ['Numpad9', 8], // [NEW] 7~9 키 입력을 연결한다.
]); // [NEW] 핫바 숫자키 표를 끝낸다.

// [NEW] 필수 HUD 마크업 누락을 조용히 넘기지 않도록 요소를 검증한다.
function requireHtmlElement(elementId: string): HTMLElement { // [NEW] 선택자 오타가 있으면 즉시 구체적인 오류를 낸다.
  const element = document.getElementById(elementId); // [NEW] HTML 문서에서 요소를 찾는다.
  if (!(element instanceof HTMLElement)) { // [NEW] 요소가 없거나 다른 노드 타입인지 확인한다.
    throw new Error(`필수 HUD 요소를 찾을 수 없습니다: #${elementId}`); // [NEW] 잘못된 UI 연결을 구체적으로 알린다.
  } // [NEW] 요소 타입 검사를 끝낸다.
  return element; // [NEW] 확인된 HTML 요소를 반환한다.
} // [NEW] 필수 요소 조회를 끝낸다.

// [NEW] 게임 입력과 조준 상태에 맞춰 HUD를 갱신한다.
export class Hud { // [NEW] 선택 아이템·조준점·디버그 표시를 캡슐화한다.
  private readonly crosshair: HTMLElement; // [NEW] 중앙 조준점 표시를 제어한다.
  private readonly pointerLockStatus: HTMLElement; // [NEW] 시작과 잠금 해제 안내를 제어한다.
  private readonly pauseMenu: HTMLElement;
  private readonly resumeButton: HTMLButtonElement;
  private readonly hotbarElement: HTMLElement; // [NEW] 아홉 핫바 칸의 부모 요소다.
  private readonly offhandElement: HTMLElement;
  private readonly offhandIcon: HTMLCanvasElement;
  private readonly offhandCount: HTMLSpanElement;
  private readonly debugOverlay: HTMLPreElement; // [NEW] F3 성능·좌표 정보를 표시한다.
  private readonly healthIconsElement: HTMLElement;
  private readonly hungerIconsElement: HTMLElement;
  private readonly oxygenIconsElement: HTMLElement;
  private readonly healthIcons: HTMLCanvasElement[] = [];
  private readonly hungerIcons: HTMLCanvasElement[] = [];
  private readonly oxygenIcons: HTMLCanvasElement[] = [];
  private readonly damageOverlay: HTMLElement;
  private readonly deathOverlay: HTMLElement;
  private readonly hotbarSlots: HTMLButtonElement[] = []; // [NEW] 선택 상태를 갱신할 버튼 참조를 재사용한다.
  private readonly hotbarIcons: HTMLCanvasElement[] = [];
  private readonly hotbarCounts: HTMLSpanElement[] = []; // [NEW] 각 아이템 수량을 표시할 요소다.
  private readonly onHotbarSelectionChanged: ((index: number) => void) | undefined; // [NEW] 핫바 선택 변경을 저장 시스템에 알린다.
  private readonly isInputBlocked: (() => boolean) | undefined; // [NEW] 인벤토리가 열리면 숫자키와 휠 선택을 막는다.
  private selectedIndex = 0; // [NEW] 시작 핫바 선택은 첫 번째 슬롯이다.
  private debugVisible = false; // [NEW] 디버그 정보는 F3 입력 전까지 숨긴다.
  private gameStarted = false;
  private gameIsDead = false;

  constructor(
    private readonly gameContainer: HTMLElement, // [NEW] 디버그 패널을 넣을 게임 컨테이너다.
    private readonly canvas: HTMLCanvasElement, // [NEW] 휠 입력으로 핫바를 바꿀 캔버스다.
    private readonly inventory: Inventory, // [NEW] 슬롯의 아이템과 수량을 읽는다.
    onHotbarSelectionChanged?: (index: number) => void, // [NEW] 선택 변경을 저장 요청에 연결한다.
    isInputBlocked?: () => boolean, // [NEW] 인벤토리 열린 동안 핫바 키 입력을 막는다.
  ) { // [NEW] 기존 HTML과 캔버스 입력을 연결한다.
    this.onHotbarSelectionChanged = onHotbarSelectionChanged; // [NEW] 선택 변경 콜백을 저장한다.
    this.isInputBlocked = isInputBlocked; // [NEW] 입력 차단 상태 조회 함수를 저장한다.
    this.crosshair = requireHtmlElement('crosshair'); // [NEW] 화면 중앙 조준점을 찾는다.
    this.pointerLockStatus = requireHtmlElement('pointer-lock-status'); // [NEW] 시작 안내 요소를 찾는다.
    this.pauseMenu = requireHtmlElement('pause-menu');
    const resumeButton = requireHtmlElement('resume-game');
    if (!(resumeButton instanceof HTMLButtonElement)) {
      throw new Error('게임 재개 버튼 #resume-game을 찾을 수 없습니다.');
    }
    this.resumeButton = resumeButton;
    this.hotbarElement = requireHtmlElement('hotbar'); // [NEW] 화면 아래 핫바 컨테이너를 찾는다.
    this.offhandElement = requireHtmlElement('offhand-slot');
    const offhandIcon = requireHtmlElement('offhand-icon');
    const offhandCount = requireHtmlElement('offhand-count');
    if (!(offhandIcon instanceof HTMLCanvasElement) || !(offhandCount instanceof HTMLSpanElement)) {
      throw new Error('보조 손 슬롯 아이콘이나 수량 표시를 찾을 수 없습니다.');
    }
    this.offhandIcon = offhandIcon;
    this.offhandCount = offhandCount;
    this.debugOverlay = document.createElement('pre'); // [NEW] F3 전용 정보 패널을 생성한다.
    this.debugOverlay.className = 'debug-overlay'; // [NEW] 고정폭 디버그 패널 스타일을 연결한다.
    this.debugOverlay.setAttribute('aria-label', '디버그 정보'); // [NEW] 보조 기술에 패널 용도를 알린다.
    this.debugOverlay.hidden = true; // [NEW] 기본 화면을 가리지 않도록 처음에는 숨긴다.
    this.gameContainer.appendChild(this.debugOverlay); // [NEW] 디버그 패널을 게임 화면에 추가한다.
    this.healthIconsElement = requireHtmlElement('health-icons');
    this.hungerIconsElement = requireHtmlElement('hunger-icons');
    this.oxygenIconsElement = requireHtmlElement('oxygen-icons');
    this.damageOverlay = requireHtmlElement('damage-overlay');
    this.deathOverlay = requireHtmlElement('death-overlay');
    this.createVitalIcons();
    this.createHotbarSlots(); // [NEW] 실제 인벤토리 기반 아홉 칸을 만든다.
    this.resumeButton.addEventListener('click', this.handleResumeClick);
    document.addEventListener('keydown', this.handleKeyDown); // [NEW] 숫자키와 F3 입력을 받는다.
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: false }); // [NEW] 휠 입력으로 선택 슬롯을 순환한다.
  } // [NEW] HUD 초기화를 끝낸다.

  // [NEW] 선택한 핫바 슬롯의 배치 가능한 블록을 읽는다.
  get selectedBlockId(): BlockId | null { // [NEW] 비블록 아이템과 빈 슬롯은 설치할 수 없음을 알린다.
    const stack = this.inventory.getHotbarSlot(this.selectedIndex); // [NEW] 실제 선택 슬롯의 스택을 조회한다.
    return stack && isPlaceableBlockItem(stack.itemId) ? stack.itemId : null; // [NEW] 배치 가능한 블록만 반환한다.
  } // [NEW] 선택 블록 조회를 끝낸다.

  get selectedItemId(): InventoryItemId | null {
    return this.inventory.getHotbarSlot(this.selectedIndex)?.itemId ?? null;
  }

  // [NEW] 저장할 핫바 선택 슬롯 번호를 제공한다.
  get selectedHotbarIndex(): number { // [NEW] IndexedDB 저장에 0 기반 슬롯 인덱스를 사용한다.
    return this.selectedIndex; // [NEW] 현재 선택 위치를 반환한다.
  } // [NEW] 핫바 인덱스 조회를 끝낸다.

  // [NEW] 저장에서 복원한 핫바 인덱스를 UI 상태에 적용한다.
  setSelectedHotbarIndex(index: number): void { // [NEW] 저장값도 사용자 선택과 같은 범위 검사를 거친다.
    this.selectHotbarSlot(index, false); // [NEW] 초기 복원은 재저장 콜백을 발생시키지 않는다.
  } // [NEW] 핫바 슬롯 복원을 끝낸다.

  // [NEW] 인벤토리 UI에서 선택한 핫바 슬롯도 저장 콜백과 함께 변경한다.
  selectHotbarIndex(index: number): void { // [NEW] 슬롯 선택 동작을 외부 UI에 제공한다.
    this.selectHotbarSlot(index); // [NEW] 숫자키와 동일한 선택·저장 경로를 재사용한다.
  } // [NEW] 외부 핫바 선택 처리를 끝낸다.

  // [NEW] 인벤토리 모델이 바뀐 뒤 아홉 핫바 아이콘과 수량을 갱신한다.
  refreshHotbar(): void { // [NEW] 드롭 픽업·제작·설치 뒤 호출한다.
    for (let index = 0; index < HOTBAR_SLOT_COUNT; index += 1) { // [NEW] 모든 핫바 버튼을 순회한다.
      const slot = this.hotbarSlots[index]; // [NEW] 현재 슬롯 버튼을 찾는다.
      const icon = this.hotbarIcons[index]; // [NEW] 아이콘 요소를 찾는다.
      const count = this.hotbarCounts[index]; // [NEW] 수량 요소를 찾는다.
      if (!slot || !icon || !count) { // [NEW] 고정 UI 요소의 무결성을 확인한다.
        throw new Error(`핫바 UI 슬롯을 찾을 수 없습니다: ${index}`); // [NEW] 누락된 슬롯 상태를 명확히 알린다.
      } // [NEW] 핫바 참조 검사를 끝낸다.
      const stack = this.inventory.getHotbarSlot(index); // [NEW] 현재 아이템 스택을 읽는다.
      if (!stack) { // [NEW] 빈 슬롯을 표시한다.
        const context = icon.getContext('2d');
        if (!context) {
          throw new Error(`핫바 아이콘 Canvas를 읽을 수 없습니다: ${index + 1}`);
        }
        context.clearRect(0, 0, icon.width, icon.height);
        count.textContent = ''; // [NEW] 수량 표시를 지운다.
        slot.title = `${index + 1} · 빈 슬롯`; // [NEW] 슬롯이 비어 있음을 툴팁으로 알린다.
        slot.setAttribute('aria-label', `${index + 1}번 빈 슬롯`); // [NEW] 보조 기술에 빈 상태를 알린다.
        slot.classList.add('is-empty'); // [NEW] 빈 슬롯 스타일을 적용한다.
      } else { // [NEW] 아이템 종류와 수량을 표시한다.
        const label = getInventoryItemLabel(stack.itemId); // [NEW] 한국어 아이템 이름을 가져온다.
        drawInventoryItemIcon(icon, stack.itemId);
        count.textContent = stack.count > 1 ? String(stack.count) : ''; // [NEW] 복수 수량만 작은 숫자로 표시한다.
        slot.title = `${index + 1} · ${label} × ${stack.count}`; // [NEW] 정확한 스택 정보를 툴팁으로 보여준다.
        slot.setAttribute('aria-label', `${index + 1}번 ${label} ${stack.count}개`); // [NEW] 아이템과 수량을 함께 읽게 한다.
        slot.classList.remove('is-empty'); // [NEW] 빈 슬롯 스타일을 해제한다.
      } // [NEW] 현재 핫바 슬롯 표시를 끝낸다.
    } // [NEW] 핫바 표시 갱신을 끝낸다.
    const offhand = this.inventory.getOffhandSlot();
    if (!offhand) {
      const context = this.offhandIcon.getContext('2d');
      if (!context) {
        throw new Error('보조 손 아이콘 Canvas를 읽을 수 없습니다.');
      }
      context.clearRect(0, 0, this.offhandIcon.width, this.offhandIcon.height);
      this.offhandCount.textContent = '';
      this.offhandElement.setAttribute('aria-label', '보조 손 빈 슬롯');
      this.offhandElement.title = '보조 손 · 비어 있음';
    } else {
      drawInventoryItemIcon(this.offhandIcon, offhand.itemId);
      const label = getInventoryItemLabel(offhand.itemId);
      this.offhandCount.textContent = offhand.count > 1 ? String(offhand.count) : '';
      this.offhandElement.setAttribute('aria-label', `보조 손 ${label} ${offhand.count}개`);
      this.offhandElement.title = `보조 손 · ${label} × ${offhand.count}`;
    }
  } // [NEW] 핫바 UI 갱신을 끝낸다.

  // [NEW] F3 갱신 작업을 숨겨진 상태에서 생략할 수 있게 한다.
  get isDebugVisible(): boolean { // [NEW] 렌더 루프가 불필요한 문자열을 만들지 않게 한다.
    return this.debugVisible; // [NEW] 현재 디버그 패널 상태를 반환한다.
  } // [NEW] 디버그 상태 조회를 끝낸다.

  get isPauseMenuOpen(): boolean {
    return !this.pauseMenu.hidden;
  }

  // [NEW] 실제 PointerLock 상태에 맞춰 조준점과 시작 안내를 함께 전환한다.
  setPointerLocked(isLocked: boolean): void { // [NEW] 화면 클릭과 Escape 상태를 UI에 반영한다.
    this.pointerLockStatus.hidden = isLocked; // [NEW] 잠금 중에는 시작 안내를 숨긴다.
    this.crosshair.classList.toggle('is-visible', isLocked); // [NEW] 잠금 중에만 중앙 조준점을 표시한다.
    if (isLocked) {
      this.gameStarted = true;
      this.pauseMenu.hidden = true;
    } else if (this.gameStarted && !this.gameIsDead && !this.isInputBlocked?.()) {
      this.pauseMenu.hidden = false;
      this.resumeButton.focus();
    }
  } // [NEW] 포인터 잠금 HUD 갱신을 끝낸다.

  updateVitals(health: number, hunger: number): void {
    if (![health, hunger].every((value) => Number.isInteger(value) && value >= 0 && value <= 20)) {
      throw new RangeError('체력과 허기 표시는 0~20 사이의 유한한 값이어야 합니다.');
    }
    this.healthIcons.forEach((icon, index) => drawHeartIcon(icon, Math.max(0, Math.min(2, health - index * 2))));
    this.hungerIcons.forEach((icon, index) => drawHungerIcon(icon, Math.max(0, Math.min(2, hunger - index * 2))));
    this.healthIconsElement.setAttribute('aria-valuenow', String(health));
    this.healthIconsElement.setAttribute('aria-label', `체력 ${health}/20`);
    this.hungerIconsElement.setAttribute('aria-valuenow', String(hunger));
    this.hungerIconsElement.setAttribute('aria-label', `허기 ${hunger}/20`);
  }

  setUnderwater(isUnderwater: boolean): void {
    this.oxygenIconsElement.hidden = !isUnderwater;
  }

  setDamageFlash(isFlashing: boolean): void {
    this.damageOverlay.classList.toggle('is-flashing', isFlashing);
  }

  setDead(isDead: boolean): void {
    this.gameIsDead = isDead;
    this.deathOverlay.hidden = !isDead;
    if (isDead) {
      this.pauseMenu.hidden = true;
    }
  }

  // [NEW] F3 패널에 FPS·플레이어 좌표·청크·조준 블록을 표시한다.
  updateDebug(fps: number, x: number, y: number, z: number, target: VoxelRayHit | null): void { // [NEW] 디버그가 켜졌을 때만 짧은 문자열을 갱신한다.
    if (!this.debugVisible) { // [NEW] 평상시에는 매 프레임 텍스트를 생성하지 않는다.
      return; // [NEW] 숨겨진 디버그 업데이트를 생략한다.
    } // [NEW] 디버그 표시 상태 확인을 끝낸다.
    const chunkX = Math.floor(x / CHUNK_WIDTH); // [NEW] 플레이어 월드 x의 청크 좌표를 구한다.
    const chunkZ = Math.floor(z / CHUNK_DEPTH); // [NEW] 플레이어 월드 z의 청크 좌표를 구한다.
    const targetLine = target ? `${getInventoryItemLabel(target.blockId)} (${target.blockPosition.x}, ${target.blockPosition.y}, ${target.blockPosition.z})` : '없음'; // [NEW] 조준 블록이 없을 때도 상태를 분명히 표시한다.
    this.debugOverlay.textContent = `FPS: ${fps.toFixed(1)}\nXYZ: ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}\nChunk: ${chunkX}, ${chunkZ}\n조준 블록: ${targetLine}`; // [NEW] 요청된 디버그 항목을 한 번에 갱신한다.
  } // [NEW] 디버그 텍스트 갱신을 끝낸다.

  // [NEW] 게임 수명 종료 시 키보드와 휠 이벤트를 제거한다.
  dispose(): void { // [NEW] 화면을 재조립할 때 핸들러 참조가 누적되지 않게 한다.
    document.removeEventListener('keydown', this.handleKeyDown); // [NEW] 숫자키와 F3 리스너를 해제한다.
    this.canvas.removeEventListener('wheel', this.handleWheel); // [NEW] 휠 리스너를 해제한다.
    this.resumeButton.removeEventListener('click', this.handleResumeClick);
  } // [NEW] HUD 이벤트 정리를 끝낸다.

  // [NEW] 아홉 칸에 번호·아이콘·수량을 담는 버튼을 만든다.
  private createHotbarSlots(): void { // [NEW] 외부 이미지 없이 실제 인벤토리를 표시한다.
    this.hotbarElement.replaceChildren(); // [NEW] 재초기화 시 버튼이 복제되지 않게 한다.
    for (let index = 0; index < HOTBAR_SLOT_COUNT; index += 1) { // [NEW] 숫자키 순서대로 아홉 칸을 만든다.
      const slot = document.createElement('button'); // [NEW] 마우스나 보조 기술로도 선택 가능한 슬롯이다.
      slot.type = 'button'; // [NEW] 폼 제출을 방지한다.
      slot.className = 'hotbar-slot is-empty'; // [NEW] 선택과 빈 상태 스타일을 연결한다.
      slot.setAttribute('aria-label', `${index + 1}번 빈 슬롯`); // [NEW] 빈 슬롯 이름을 초기 접근성 레이블로 둔다.
      const number = document.createElement('span'); // [NEW] 숫자키 안내 요소다.
      number.className = 'hotbar-number'; // [NEW] 슬롯 모서리에 숫자를 배치한다.
      number.textContent = String(index + 1); // [NEW] 1~9 단축키를 표시한다.
      const icon = document.createElement('canvas');
      icon.className = 'hotbar-icon'; // [NEW] 블록 색상 견본 스타일을 연결한다.
      icon.setAttribute('aria-hidden', 'true');
      const count = document.createElement('span'); // [NEW] 아이템 수량을 담는다.
      count.className = 'hotbar-count'; // [NEW] 슬롯 오른쪽 아래에 수량을 배치한다.
      slot.append(number, icon, count); // [NEW] 번호·아이콘·수량을 하나의 버튼에 배치한다.
      slot.addEventListener('click', () => this.selectHotbarSlot(index)); // [NEW] 클릭 선택을 키보드 선택과 동일하게 처리한다.
      this.hotbarElement.appendChild(slot); // [NEW] 완성한 슬롯을 화면에 추가한다.
      this.hotbarSlots.push(slot); // [NEW] 선택 상태 갱신에 사용할 참조를 보관한다.
      this.hotbarIcons.push(icon); // [NEW] 아이콘 갱신 참조를 보관한다.
      this.hotbarCounts.push(count); // [NEW] 수량 갱신 참조를 보관한다.
    } // [NEW] 핫바 버튼 생성을 끝낸다.
    this.refreshHotbar(); // [NEW] 실제 초기 스택을 버튼에 표시한다.
    this.updateHotbarSelection(); // [NEW] 첫 슬롯을 선택된 상태로 표시한다.
  } // [NEW] 핫바 생성 함수를 끝낸다.

  private createVitalIcons(): void {
    for (let index = 0; index < 10; index += 1) {
      const heart = document.createElement('canvas');
      heart.className = 'vital-icon';
      heart.setAttribute('aria-hidden', 'true');
      this.healthIconsElement.appendChild(heart);
      this.healthIcons.push(heart);

      const hunger = document.createElement('canvas');
      hunger.className = 'vital-icon';
      hunger.setAttribute('aria-hidden', 'true');
      this.hungerIconsElement.appendChild(hunger);
      this.hungerIcons.push(hunger);

      const oxygen = document.createElement('canvas');
      oxygen.className = 'vital-icon';
      oxygen.setAttribute('aria-hidden', 'true');
      drawOxygenIcon(oxygen);
      this.oxygenIconsElement.appendChild(oxygen);
      this.oxygenIcons.push(oxygen);
    }
  }

  private readonly handleResumeClick = (): void => {
    const requestResult: unknown = this.canvas.requestPointerLock();
    if (requestResult instanceof Promise) {
      void requestResult.catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        this.pauseMenu.hidden = false;
        this.pointerLockStatus.textContent = `포인터 잠금을 시작하지 못했습니다: ${message}`;
        console.error('게임 재개 중 포인터 잠금에 실패했습니다.', error);
      });
    }
  };

  // [NEW] 숫자키·마우스 휠·슬롯 클릭이 공유하는 선택 갱신 경로다.
  private selectHotbarSlot(index: number, notify = true): void { // [NEW] 0~8 사이 슬롯을 선택하고 접근성 상태도 갱신한다.
    if (!Number.isInteger(index) || index < 0 || index >= HOTBAR_SLOT_COUNT) { // [NEW] 잘못된 내부 인덱스는 숨기지 않고 오류로 알린다.
      throw new RangeError(`핫바 슬롯 인덱스가 범위를 벗어났습니다: ${index}`); // [NEW] 개발 중 호출 오류를 구체적으로 표시한다.
    } // [NEW] 슬롯 범위 검사를 끝낸다.
    if (this.selectedIndex === index) { // [NEW] 같은 슬롯을 재선택하면 저장 요청과 DOM 갱신을 생략한다.
      return; // [NEW] 상태가 바뀌지 않은 입력을 끝낸다.
    } // [NEW] 중복 선택 검사를 끝낸다.
    this.selectedIndex = index; // [NEW] 설치 대상 아이템 슬롯을 변경한다.
    this.updateHotbarSelection(); // [NEW] 선택 테두리와 보조 기술 상태를 갱신한다.
    if (notify) { // [NEW] 실제 사용자 입력으로 바뀐 선택만 저장한다.
      this.onHotbarSelectionChanged?.(index); // [NEW] 변경 즉시 IndexedDB 저장을 요청한다.
    } // [NEW] 핫바 저장 알림을 끝낸다.
  } // [NEW] 핫바 선택 처리를 끝낸다.

  // [NEW] 선택 슬롯을 양방향으로 순환한다.
  private cycleHotbar(direction: number): void { // [NEW] 마우스 휠 한 칸을 한 슬롯 이동으로 처리한다.
    const nextIndex = (this.selectedIndex + direction + HOTBAR_SLOT_COUNT) % HOTBAR_SLOT_COUNT; // [NEW] 첫 칸과 마지막 칸을 양방향으로 이어준다.
    this.selectHotbarSlot(nextIndex); // [NEW] 동일한 슬롯 선택 경로를 재사용한다.
  } // [NEW] 핫바 순환을 끝낸다.

  // [NEW] 숫자키와 F3 디버그 토글을 처리한다.
  private readonly handleKeyDown = (event: KeyboardEvent): void => { // [NEW] 인벤토리 메뉴 여부에 따라 핫바 키를 게이트한다.
    if (event.code === 'F3' && !event.repeat) { // [NEW] 디버그 키는 인벤토리 상태와 무관하게 동작한다.
      event.preventDefault(); // [NEW] 브라우저 기본 기능과 게임 디버그 키의 충돌을 막는다.
      this.debugVisible = !this.debugVisible; // [NEW] 디버그 표시 상태를 반전한다.
      this.debugOverlay.hidden = !this.debugVisible; // [NEW] 패널 가시성을 상태에 맞춘다.
      return; // [NEW] F3을 숫자키 로직으로 보내지 않는다.
    } // [NEW] F3 처리 분기를 끝낸다.
    if (this.isInputBlocked?.()) { // [NEW] 인벤토리 열림 중 숫자키로 핫바가 바뀌지 않게 한다.
      return; // [NEW] UI 조작 중 핫바 단축키를 무시한다.
    } // [NEW] 핫바 키 입력 차단을 끝낸다.
    const hotbarIndex = HOTBAR_KEY_INDEX.get(event.code); // [NEW] 숫자열 또는 숫자 패드 키 인덱스를 조회한다.
    if (hotbarIndex !== undefined && !event.repeat) { // [NEW] 숫자키 반복 이벤트가 불필요한 UI 갱신을 만들지 않게 한다.
      event.preventDefault(); // [NEW] 숫자키를 게임 슬롯 선택에 사용한다.
      this.selectHotbarSlot(hotbarIndex); // [NEW] 해당 번호의 아이템을 선택한다.
    } // [NEW] 숫자키 선택을 끝낸다.
  }; // [NEW] 키보드 HUD 핸들러를 끝낸다.

  // [NEW] 휠 한 칸으로 핫바를 순환하고 페이지 스크롤을 막는다.
  private readonly handleWheel = (event: WheelEvent): void => { // [NEW] 마우스 휠 방향에 맞춰 선택 아이템을 바꾼다.
    if (event.deltaY === 0 || this.isInputBlocked?.()) { // [NEW] 수직 이동이 없거나 인벤토리 메뉴가 열렸는지 확인한다.
      return; // [NEW] 메뉴를 조작하는 동안 월드 핫바를 건드리지 않는다.
    } // [NEW] 휠 입력 조건을 끝낸다.
    event.preventDefault(); // [NEW] 게임 조작 중 브라우저 페이지 스크롤을 방지한다.
    this.cycleHotbar(Math.sign(event.deltaY)); // [NEW] 아래 휠은 다음 칸, 위 휠은 이전 칸으로 이동한다.
  }; // [NEW] 휠 핸들러를 끝낸다.

  // [NEW] 선택 슬롯의 시각 강조와 접근성 상태를 동기화한다.
  private updateHotbarSelection(): void { // [NEW] 선택 슬롯만 활성 상태로 표시한다.
    this.hotbarSlots.forEach((slot, index) => { // [NEW] 아홉 슬롯의 선택 상태를 갱신한다.
      const isSelected = index === this.selectedIndex; // [NEW] 현재 인덱스가 선택 칸인지 확인한다.
      slot.classList.toggle('is-selected', isSelected); // [NEW] 선택 칸에 강조 테두리를 적용한다.
      slot.setAttribute('aria-pressed', String(isSelected)); // [NEW] 보조 기술에 현재 선택 상태를 알린다.
    }); // [NEW] 선택 슬롯 표시를 끝낸다.
  } // [NEW] 선택 표시 갱신을 끝낸다.
} // [NEW] HUD 모듈을 끝낸다.
