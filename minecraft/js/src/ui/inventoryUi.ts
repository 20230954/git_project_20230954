// [NEW] E 키 인벤토리와 클릭 한 번으로 만드는 간이 조합 UI를 관리한다.
import { HOTBAR_SLOT_COUNT, INVENTORY_SLOT_COUNT, CRAFTING_RECIPES, getInventoryItemColor, getInventoryItemLabel, Inventory } from '../entities/inventory'; // [NEW] 슬롯 수량과 제작 레시피를 화면에 연결한다.

// [NEW] 필수 인벤토리 UI 요소가 빠졌을 때 초기화 중 명확히 실패한다.
function requireElement(elementId: string): HTMLElement { // [NEW] UI ID와 타입을 검증해 반환한다.
  const element = document.getElementById(elementId); // [NEW] 현재 문서에서 요소를 찾는다.
  if (!(element instanceof HTMLElement)) { // [NEW] 오타나 잘못된 요소 연결을 확인한다.
    throw new Error(`필수 인벤토리 UI 요소를 찾을 수 없습니다: #${elementId}`); // [NEW] 누락된 마크업을 구체적으로 알린다.
  } // [NEW] UI 요소 검증을 끝낸다.
  return element; // [NEW] 확인된 요소를 반환한다.
} // [NEW] 필수 UI 조회를 끝낸다.

// [NEW] 버튼으로 표시할 슬롯의 요소 참조를 기록한다.
interface InventorySlotElements { // [NEW] 화면 업데이트 시 필요한 하위 요소를 보관한다.
  readonly button: HTMLButtonElement; // [NEW] 클릭으로 슬롯을 선택하거나 이동한다.
  readonly icon: HTMLSpanElement; // [NEW] 아이템 종류를 색상으로 표현한다.
  readonly count: HTMLSpanElement; // [NEW] 스택 수량을 표시한다.
} // [NEW] 슬롯 요소 참조 타입을 끝낸다.

// [NEW] 인벤토리 표시, 핫바 이동, 제작 레시피 버튼을 연결한다.
export class InventoryUi { // [NEW] E 키로 열고 닫는 인벤토리 메뉴 수명을 관리한다.
  private readonly panel: HTMLElement; // [NEW] 화면을 덮는 인벤토리 오버레이 요소다.
  private readonly slotGrid: HTMLElement; // [NEW] 36개 스택 슬롯을 넣을 그리드다.
  private readonly recipeList: HTMLElement; // [NEW] 제작 가능한 핵심 레시피 버튼을 담는다.
  private readonly message: HTMLElement; // [NEW] 재료 부족과 제작 결과를 안내한다.
  private readonly slotElements: InventorySlotElements[] = []; // [NEW] 36개 슬롯의 DOM 참조를 한 번만 만든다.
  private readonly onInventoryChanged: () => void; // [NEW] 제작이나 스택 이동 뒤 HUD와 저장을 갱신한다.
  private readonly getSelectedHotbarIndex: () => number; // [NEW] 보관 슬롯을 현재 선택 핫바와 교환한다.
  private readonly selectHotbarSlot: (index: number) => void; // [NEW] 인벤토리 안에서 핫바를 선택한다.
  private readonly onOpen: () => void; // [NEW] 메뉴가 열릴 때 플레이어 입력을 잠근다.
  private readonly onClose: () => void; // [NEW] 메뉴가 닫힐 때 이동 입력을 다시 허용한다.

  constructor(
    private readonly inventory: Inventory, // [NEW] 슬롯과 제작 결과를 실제 모델에 적용한다.
    getSelectedHotbarIndex: () => number, // [NEW] 선택 핫바 슬롯 번호를 제공한다.
    selectHotbarSlot: (index: number) => void, // [NEW] 선택 핫바 변경을 HUD에 전달한다.
    onInventoryChanged: () => void, // [NEW] 아이템 변화 직후 화면과 저장을 갱신한다.
    onOpen: () => void, // [NEW] 인벤토리 진입 시 PointerLock과 이동을 정리한다.
    onClose: () => void, // [NEW] 메뉴 종료 시 플레이어 입력을 다시 켠다.
  ) { // [NEW] HTML UI와 인벤토리 모델을 연결한다.
    this.panel = requireElement('inventory-panel'); // [NEW] 전체 메뉴 오버레이를 찾는다.
    this.slotGrid = requireElement('inventory-grid'); // [NEW] 슬롯 버튼을 배치할 그리드를 찾는다.
    this.recipeList = requireElement('recipe-list'); // [NEW] 제작 버튼 영역을 찾는다.
    this.message = requireElement('inventory-message'); // [NEW] 작업 결과 메시지 영역을 찾는다.
    this.getSelectedHotbarIndex = getSelectedHotbarIndex; // [NEW] 현재 선택 핫바 조회 함수를 보관한다.
    this.selectHotbarSlot = selectHotbarSlot; // [NEW] 핫바 선택 처리 함수를 보관한다.
    this.onInventoryChanged = onInventoryChanged; // [NEW] 변경 후 갱신 콜백을 보관한다.
    this.onOpen = onOpen; // [NEW] 열기 시 입력 차단 콜백을 보관한다.
    this.onClose = onClose; // [NEW] 닫기 시 입력 복귀 콜백을 보관한다.
    this.createSlots(); // [NEW] 36개 슬롯 버튼을 한 번 생성한다.
    this.createRecipeButtons(); // [NEW] 등록된 레시피를 클릭 버튼으로 만든다.
    const closeButton = requireElement('inventory-close'); // [NEW] 닫기 버튼을 가져온다.
    closeButton.addEventListener('click', this.close); // [NEW] 마우스 클릭으로 인벤토리를 닫는다.
    document.addEventListener('keydown', this.handleKeyDown); // [NEW] E와 Escape로 메뉴를 조작한다.
    this.refresh(); // [NEW] 시작 인벤토리 상태를 표시한다.
  } // [NEW] 인벤토리 UI 초기화를 끝낸다.

  // [NEW] 메뉴가 열려 있는지 컨트롤과 핫바에서 확인할 수 있다.
  get isOpen(): boolean { // [NEW] 입력 게이트에서 현재 표시 여부를 읽는다.
    return !this.panel.hidden; // [NEW] hidden 속성의 반대가 열린 상태다.
  } // [NEW] 메뉴 상태 조회를 끝낸다.

  // [NEW] 추가된 아이템이나 제작 결과를 슬롯 수량에 반영한다.
  refresh(): void { // [NEW] 이벤트가 발생한 때만 DOM 내용을 갱신한다.
    for (let index = 0; index < this.slotElements.length; index += 1) { // [NEW] 36개 고정 슬롯을 순회한다.
      const elements = this.slotElements[index]; // [NEW] 현재 슬롯 DOM 참조를 읽는다.
      if (!elements) { // [NEW] 버튼 배열이 생성 도중 손상됐는지 검사한다.
        throw new Error(`인벤토리 UI 슬롯 요소를 찾을 수 없습니다: ${index}`); // [NEW] UI 연결 오류를 숨기지 않는다.
      } // [NEW] 슬롯 요소 확인을 끝낸다.
      const slot = this.inventory.getSlot(index); // [NEW] 최신 아이템 스택 복사본을 가져온다.
      if (!slot) { // [NEW] 빈 슬롯을 표시한다.
        elements.icon.style.backgroundColor = 'transparent'; // [NEW] 빈 슬롯에는 블록 색을 그리지 않는다.
        elements.icon.textContent = ''; // [NEW] 아이콘 문자를 지운다.
        elements.count.textContent = ''; // [NEW] 수량 표시를 지운다.
        elements.button.setAttribute('aria-label', `${index < HOTBAR_SLOT_COUNT ? index + 1 : index + 1}번 빈 슬롯`); // [NEW] 보조 기술에 빈 칸을 알린다.
        elements.button.title = '빈 슬롯'; // [NEW] 마우스 포인터 설명을 비운 상태로 둔다.
      } else { // [NEW] 아이템 종류와 수량을 표시한다.
        const label = getInventoryItemLabel(slot.itemId); // [NEW] 화면에 표시할 한국어 아이템 이름을 구한다.
        elements.icon.style.backgroundColor = getInventoryItemColor(slot.itemId); // [NEW] 아이템별 색상 견본을 적용한다.
        elements.icon.textContent = label.slice(0, 1); // [NEW] 작은 슬롯에도 종류를 문자로 구분한다.
        elements.count.textContent = slot.count > 1 ? String(slot.count) : ''; // [NEW] 스택이 두 개 이상이면 수량을 보여준다.
        elements.button.setAttribute('aria-label', `${index + 1}번 ${label} ${slot.count}개`); // [NEW] 아이템과 수량을 함께 읽게 한다.
        elements.button.title = `${label} × ${slot.count}`; // [NEW] 포인터를 올리면 정확한 스택 정보를 표시한다.
      } // [NEW] 현재 슬롯 표시 갱신을 끝낸다.
      elements.button.classList.toggle('is-hotbar-slot', index < HOTBAR_SLOT_COUNT); // [NEW] 처음 9칸을 핫바 전용 색으로 구분한다.
    } // [NEW] 슬롯 표시 갱신을 끝낸다.
  } // [NEW] 인벤토리 UI 갱신을 끝낸다.

  // [NEW] 메뉴를 열어 조작 입력을 막고 기존 포인터 잠금을 해제한다.
  open(): void { // [NEW] E 키로 메뉴 진입 시 호출한다.
    if (this.isOpen) { // [NEW] 중복 열기로 콜백을 반복하지 않는다.
      return; // [NEW] 이미 열린 상태를 유지한다.
    } // [NEW] 메뉴 중복 열기 검사를 끝낸다.
    this.refresh(); // [NEW] 열기 직전 최신 인벤토리 상태를 표시한다.
    this.panel.hidden = false; // [NEW] 화면에 인벤토리 오버레이를 보인다.
    this.onOpen(); // [NEW] 플레이어 입력과 PointerLock을 잠근다.
    this.message.textContent = '보관 슬롯을 클릭하면 선택 핫바와 아이템을 교환합니다.'; // [NEW] 슬롯 이동 방법을 안내한다.
  } // [NEW] 인벤토리 메뉴 열기를 끝낸다.

  // [NEW] 메뉴를 닫고 게임 플레이 입력을 복구한다.
  close = (): void => { // [NEW] Escape·E·닫기 버튼에서 공유한다.
    if (!this.isOpen) { // [NEW] 닫힌 상태에서 입력 복귀 콜백을 중복 호출하지 않는다.
      return; // [NEW] 이미 닫힌 메뉴 상태를 유지한다.
    } // [NEW] 닫힘 상태 검사를 끝낸다.
    this.panel.hidden = true; // [NEW] 화면에서 오버레이를 숨긴다.
    this.onClose(); // [NEW] WASD와 마우스 시점 입력을 다시 허용한다.
  }; // [NEW] 인벤토리 메뉴 닫기를 끝낸다.

  // [NEW] 전역 키 이벤트를 종료할 때 정리한다.
  dispose(): void { // [NEW] 메뉴 핸들러가 페이지 이동 뒤 남지 않게 한다.
    document.removeEventListener('keydown', this.handleKeyDown); // [NEW] E와 Escape 입력 리스너를 해제한다.
    const closeButton = document.getElementById('inventory-close'); // [NEW] 닫기 버튼 참조를 다시 찾는다.
    closeButton?.removeEventListener('click', this.close); // [NEW] 닫기 버튼 이벤트를 해제한다.
  } // [NEW] 인벤토리 UI 이벤트 정리를 끝낸다.

  // [NEW] 인벤토리 키와 메뉴 내부 키가 게임 이동으로 전달되지 않게 처리한다.
  private readonly handleKeyDown = (event: KeyboardEvent): void => { // [NEW] 메뉴 상태에 맞춰 E와 Escape를 토글한다.
    if (!this.isOpen && event.code === 'KeyE' && !event.repeat) { // [NEW] 플레이 중 E를 누른 경우에만 메뉴를 연다.
      event.preventDefault(); // [NEW] 브라우저 기본 기능과 충돌하지 않게 한다.
      this.open(); // [NEW] 인벤토리 메뉴를 표시한다.
      return; // [NEW] 이 입력을 메뉴 닫기 분기로 보내지 않는다.
    } // [NEW] E 열기 처리를 끝낸다.
    if (this.isOpen && (event.code === 'KeyE' || event.code === 'Escape')) { // [NEW] 메뉴 중 E 또는 Escape를 닫기로 사용한다.
      event.preventDefault(); // [NEW] 브라우저 기본 동작을 막는다.
      this.close(); // [NEW] 인벤토리 메뉴를 닫는다.
    } // [NEW] 메뉴 닫기 입력 처리를 끝낸다.
  }; // [NEW] 인벤토리 키 핸들러를 끝낸다.

  // [NEW] 핫바와 보관 칸 36개를 클릭 가능한 버튼으로 한 번 만든다.
  private createSlots(): void { // [NEW] 매 프레임 요소 생성 없이 슬롯 DOM을 재사용한다.
    this.slotGrid.replaceChildren(); // [NEW] 같은 UI를 재초기화할 때 버튼이 중복되지 않게 한다.
    for (let index = 0; index < INVENTORY_SLOT_COUNT; index += 1) { // [NEW] 고정된 36칸을 순서대로 생성한다.
      const button = document.createElement('button'); // [NEW] 슬롯 교환을 위한 버튼을 만든다.
      button.type = 'button'; // [NEW] 폼 제출 동작을 막는다.
      button.className = 'inventory-slot'; // [NEW] 복셀 인벤토리 슬롯 스타일을 적용한다.
      button.dataset['slotIndex'] = String(index); // [NEW] 디버깅과 UI 구조 확인에 슬롯 번호를 둔다.
      const icon = document.createElement('span'); // [NEW] 아이템 색상과 짧은 이름을 표시한다.
      icon.className = 'inventory-icon'; // [NEW] 아이콘 공통 스타일을 연결한다.
      const count = document.createElement('span'); // [NEW] 한 슬롯의 수량을 표시한다.
      count.className = 'inventory-count'; // [NEW] 수량을 오른쪽 아래에 고정한다.
      button.append(icon, count); // [NEW] 아이콘과 스택 수량을 버튼 안에 배치한다.
      button.addEventListener('click', () => this.handleSlotClick(index)); // [NEW] 클릭으로 핫바 선택 또는 슬롯 교환을 한다.
      this.slotGrid.appendChild(button); // [NEW] 그리드에 버튼을 추가한다.
      this.slotElements.push({ button, icon, count }); // [NEW] 화면 갱신에서 재사용할 요소 참조를 저장한다.
    } // [NEW] 인벤토리 슬롯 생성 루프를 끝낸다.
  } // [NEW] 슬롯 버튼 생성을 끝낸다.

  // [NEW] 각 제작 레시피를 필요한 재료와 결과가 적힌 버튼으로 구성한다.
  private createRecipeButtons(): void { // [NEW] 레시피 추가 시 데이터 테이블만 확장하면 된다.
    this.recipeList.replaceChildren(); // [NEW] 초기화가 중복돼도 버튼이 복제되지 않게 한다.
    for (const recipe of CRAFTING_RECIPES) { // [NEW] 등록된 제작법을 순서대로 표시한다.
      const button = document.createElement('button'); // [NEW] 제작 실행 버튼을 만든다.
      button.type = 'button'; // [NEW] 메뉴가 폼 제출을 하지 않게 한다.
      button.className = 'recipe-button'; // [NEW] 제작 버튼 전용 스타일을 연결한다.
      button.textContent = recipe.label; // [NEW] 필요한 재료와 출력 수량을 보여준다.
      button.addEventListener('click', () => this.craftRecipe(recipe.id)); // [NEW] 클릭하면 재료 확인과 조합을 실행한다.
      this.recipeList.appendChild(button); // [NEW] 레시피 목록에 버튼을 추가한다.
    } // [NEW] 제작 버튼 생성을 끝낸다.
  } // [NEW] 레시피 버튼 구성을 끝낸다.

  // [NEW] 핫바 슬롯은 선택하고 보관 칸은 현재 핫바와 서로 교환한다.
  private handleSlotClick(index: number): void { // [NEW] 선택이나 이동 뒤 화면과 저장 콜백을 갱신한다.
    if (index < HOTBAR_SLOT_COUNT) { // [NEW] 처음 아홉 칸의 핫바 슬롯인지 확인한다.
      this.selectHotbarSlot(index); // [NEW] 해당 핫바 아이템을 설치 대상으로 선택한다.
      this.message.textContent = `핫바 ${index + 1}번 슬롯을 선택했습니다.`; // [NEW] 현재 선택 상태를 안내한다.
      return; // [NEW] 보관 슬롯 교환 경로로 넘어가지 않는다.
    } // [NEW] 핫바 슬롯 처리를 끝낸다.
    const selectedIndex = this.getSelectedHotbarIndex(); // [NEW] 현재 선택된 핫바 칸을 조회한다.
    this.inventory.swapSlots(index, selectedIndex); // [NEW] 보관 슬롯과 선택 핫바 슬롯을 교환한다.
    this.refresh(); // [NEW] 바뀐 두 스택을 메뉴에 반영한다.
    this.onInventoryChanged(); // [NEW] 핫바 HUD와 저장 스냅샷을 갱신한다.
    this.message.textContent = `인벤토리 ${index + 1}번을 핫바 ${selectedIndex + 1}번과 교환했습니다.`; // [NEW] 슬롯 이동 결과를 안내한다.
  } // [NEW] 슬롯 클릭 처리를 끝낸다.

  // [NEW] 선택한 제작법의 재료와 빈 공간을 확인해 원자적으로 조합한다.
  private craftRecipe(recipeId: string): void { // [NEW] 성공·재료 부족·공간 부족을 따로 안내한다.
    const result = this.inventory.craft(recipeId); // [NEW] 인벤토리 모델에서 레시피를 실행한다.
    this.refresh(); // [NEW] 조합 전후의 모든 슬롯 표시를 갱신한다.
    if (result === 'crafted') { // [NEW] 제작에 성공한 경우를 처리한다.
      const recipe = CRAFTING_RECIPES.find((candidate) => candidate.id === recipeId); // [NEW] 성공한 결과 이름을 찾는다.
      if (!recipe) { // [NEW] 고정 레시피 배열과 요청 ID의 불일치를 확인한다.
        throw new Error(`제작 완료 레시피를 찾을 수 없습니다: ${recipeId}`); // [NEW] 결과 표시 오류를 숨기지 않는다.
      } // [NEW] 성공 레시피 조회를 끝낸다.
      this.message.textContent = `${getInventoryItemLabel(recipe.output.itemId)} ${recipe.output.count}개를 만들었습니다.`; // [NEW] 제작 결과를 이름과 수량으로 알린다.
      this.onInventoryChanged(); // [NEW] 결과와 재료 변화를 저장한다.
    } else if (result === 'missing') { // [NEW] 재료가 부족한 경우를 처리한다.
      this.message.textContent = '재료가 부족합니다. 필요한 블록을 먼저 모아 주세요.'; // [NEW] 사용자에게 필요한 다음 행동을 안내한다.
    } else { // [NEW] 결과를 넣을 슬롯이 부족한 경우다.
      this.message.textContent = '인벤토리에 빈 공간이 부족합니다.'; // [NEW] 아이템 손실 없이 공간 확보를 안내한다.
    } // [NEW] 제작 결과 안내를 끝낸다.
  } // [NEW] 레시피 제작 처리를 끝낸다.
} // [NEW] 인벤토리 UI를 끝낸다.
