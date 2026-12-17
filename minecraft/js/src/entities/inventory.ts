// [NEW] 인벤토리 아이템, 64개 스택, 핫바와 간이 조합 레시피를 관리한다.
import { BlockId } from '../engine/constants'; // [NEW] 블록 아이템 ID와 배치 가능한 블록을 구분한다.

// [NEW] 블록이 아닌 제작 재료도 스택으로 보관할 수 있게 한다.
export enum CraftItemId { // [NEW] 간이 제작으로 얻는 비블록 아이템을 정의한다.
  Stick = 'stick', // [NEW] 판자로 제작하는 막대기 아이템이다.
  CraftingTable = 'crafting_table', // [NEW] 판자로 제작하는 작업대 아이템이다.
  Coal = 'coal',
  RawIron = 'raw_iron',
  Diamond = 'diamond',
  RawMeat = 'raw_meat',
  RottenFlesh = 'rotten_flesh',
} // [NEW] 제작 아이템 ID를 끝낸다.

// [NEW] 블록과 제작 재료를 같은 인벤토리 슬롯에 보관한다.
export type InventoryItemId = BlockId | CraftItemId; // [NEW] 숫자 블록 ID와 문자열 아이템 ID를 함께 표현한다.

// [NEW] UI와 저장 시스템에서 공유할 한 슬롯의 불변 스냅샷이다.
export interface InventorySlotSnapshot { // [NEW] 빈 슬롯 또는 아이템과 수량을 저장한다.
  readonly itemId: InventoryItemId; // [NEW] 슬롯에 든 블록 또는 제작 아이템이다.
  readonly count: number; // [NEW] 1~64 사이의 스택 수량이다.
} // [NEW] 슬롯 스냅샷 타입을 끝낸다.

// [NEW] 36칸 전체를 IndexedDB에 저장하고 복원한다.
export interface InventorySnapshot { // [NEW] 핫바와 보관 칸을 함께 기록한다.
  readonly slots: readonly (InventorySlotSnapshot | null)[]; // [NEW] null은 비어 있는 슬롯이다.
  readonly offhand?: InventorySlotSnapshot | null;
} // [NEW] 인벤토리 스냅샷 타입을 끝낸다.

// [NEW] 핫바 9칸과 보관 칸 27개, 스택 한도를 고정한다.
export const HOTBAR_SLOT_COUNT = 9; // [NEW] 1~9 숫자키에 대응하는 슬롯 수다.
export const INVENTORY_SLOT_COUNT = 36; // [NEW] 4줄 9칸의 전체 인벤토리 슬롯 수다.
export const MAX_STACK_SIZE = 64; // [NEW] 한 슬롯에 보관할 수 있는 최대 수량이다.

// [NEW] 각 블록의 화면 이름과 아이콘 색을 제공한다.
const BLOCK_ITEM_DISPLAY: Readonly<Partial<Record<BlockId, { readonly label: string; readonly color: string }>>> = { // [NEW] 실제 아이템으로 획득 가능한 블록만 목록화한다.
  [BlockId.Grass]: { label: '풀', color: '#58a846' }, // [NEW] 풀 블록 표시 정보다.
  [BlockId.Dirt]: { label: '흙', color: '#805234' }, // [NEW] 흙 블록 표시 정보다.
  [BlockId.Stone]: { label: '돌', color: '#858585' }, // [NEW] 돌 블록 표시 정보다.
  [BlockId.Sand]: { label: '모래', color: '#dfc477' }, // [NEW] 모래 블록 표시 정보다.
  [BlockId.Wood]: { label: '원목', color: '#9c6336' }, // [NEW] 원목 블록 표시 정보다.
  [BlockId.Leaves]: { label: '나뭇잎', color: '#3e8b3e' }, // [NEW] 나뭇잎 블록 표시 정보다.
  [BlockId.Glass]: { label: '유리', color: '#a0e1f5' }, // [NEW] 유리 블록 표시 정보다.
  [BlockId.Water]: { label: '물', color: '#2d7ddc' }, // [NEW] 조준 디버그에 표시할 물 이름과 색이다.
  [BlockId.Bedrock]: { label: '기반암', color: '#363636' }, // [NEW] 기반암 표시 정보지만 파괴 드롭은 생성하지 않는다.
  [BlockId.CoalOre]: { label: '석탄 광석', color: '#444444' }, // [NEW] 석탄 광석 표시 정보다.
  [BlockId.IronOre]: { label: '철 광석', color: '#b77b45' }, // [NEW] 철 광석 표시 정보다.
  [BlockId.DiamondOre]: { label: '다이아몬드 광석', color: '#36d7d0' }, // [NEW] 다이아몬드 광석 표시 정보다.
  [BlockId.Cactus]: { label: '선인장', color: '#348447' }, // [NEW] 선인장 블록 표시 정보다.
  [BlockId.Snow]: { label: '눈', color: '#e8f3f5' }, // [NEW] 눈 블록 표시 정보다.
  [BlockId.Planks]: { label: '판자', color: '#b9854d' }, // [NEW] 제작한 판자 블록 표시 정보다.
}; // [NEW] 블록 표시 정보를 끝낸다.

// [NEW] 알려진 아이템 ID만 저장 데이터와 제작 입력으로 허용한다.
export function isInventoryItemId(value: unknown): value is InventoryItemId { // [NEW] 저장소에서 읽은 런타임 값을 좁힌다.
  if (typeof value === 'string') { // [NEW] 제작 아이템은 문자열 ID로 저장한다.
    return value === CraftItemId.Stick || value === CraftItemId.CraftingTable || value === CraftItemId.RawMeat || value === CraftItemId.RottenFlesh || value === CraftItemId.Coal || value === CraftItemId.RawIron || value === CraftItemId.Diamond; // [NEW] 등록된 제작 아이템만 허용한다.
  } // [NEW] 문자열 ID 검사를 끝낸다.
  return typeof value === 'number' && Number.isInteger(value) && value >= BlockId.Grass && value <= BlockId.Planks && value !== BlockId.Water; // [NEW] 공기와 물을 제외한 유효 블록 아이템만 허용한다.
} // [NEW] 아이템 ID 검증을 끝낸다.

// [NEW] 월드에 놓을 수 있는 블록 아이템인지 수치 ID로 판정한다.
export function isPlaceableBlockItem(itemId: InventoryItemId): itemId is BlockId { // [NEW] 막대기와 작업대 재료가 블록 설치 경로로 들어가지 않게 한다.
  return typeof itemId === 'number' && itemId !== BlockId.Air && itemId !== BlockId.Bedrock && itemId !== BlockId.Water; // [NEW] 공기·기반암·액체와 제작 재료는 플레이어가 놓지 못한다.
} // [NEW] 배치 가능 아이템 판정을 끝낸다.

// [NEW] 블록과 제작 아이템을 UI에 표시할 한국어 이름으로 바꾼다.
export function getInventoryItemLabel(itemId: InventoryItemId): string { // [NEW] 슬롯과 제작 결과에 같은 이름을 사용한다.
  if (itemId === CraftItemId.Stick) { // [NEW] 막대기 이름을 확인한다.
    return '막대기'; // [NEW] 제작 재료의 한국어 이름이다.
  } // [NEW] 막대기 이름 처리를 끝낸다.
  if (itemId === CraftItemId.CraftingTable) { // [NEW] 작업대 이름을 확인한다.
    return '작업대'; // [NEW] 제작 결과의 한국어 이름이다.
  } // [NEW] 작업대 이름 처리를 끝낸다.
  if (itemId === CraftItemId.RawMeat) {
    return '생고기';
  }
  if (itemId === CraftItemId.RottenFlesh) {
    return '썩은 살점';
  }
  if (itemId === CraftItemId.Coal) return '석탄';
  if (itemId === CraftItemId.RawIron) return '철 원석';
  if (itemId === CraftItemId.Diamond) return '다이아몬드';
  const display = BLOCK_ITEM_DISPLAY[itemId]; // [NEW] 블록 이름을 표시 테이블에서 찾는다.
  if (!display) { // [NEW] 테이블 누락을 이름 없는 아이템으로 숨기지 않는다.
    throw new RangeError(`인벤토리 표시 이름이 정의되지 않은 아이템입니다: ${itemId}`); // [NEW] 개발 중 누락된 블록 정보를 알린다.
  } // [NEW] 블록 표시 정보 검사를 끝낸다.
  return display.label; // [NEW] 등록된 한국어 블록 이름을 반환한다.
} // [NEW] 아이템 이름 조회를 끝낸다.

// [NEW] 블록과 제작 아이템의 핫바 픽셀 색상을 제공한다.
export function getInventoryItemColor(itemId: InventoryItemId): string { // [NEW] 외부 이미지 없이 아이템을 구분한다.
  if (itemId === CraftItemId.Stick) { // [NEW] 막대기 색상을 확인한다.
    return '#c99a61'; // [NEW] 막대기의 나무색을 반환한다.
  } // [NEW] 막대기 색상 처리를 끝낸다.
  if (itemId === CraftItemId.CraftingTable) { // [NEW] 작업대 색상을 확인한다.
    return '#8d5b32'; // [NEW] 작업대의 진한 나무색을 반환한다.
  } // [NEW] 작업대 색상 처리를 끝낸다.
  if (itemId === CraftItemId.RawMeat) {
    return '#d87162';
  }
  if (itemId === CraftItemId.RottenFlesh) {
    return '#6d493e';
  }
  if (itemId === CraftItemId.Coal) return '#20252a';
  if (itemId === CraftItemId.RawIron) return '#c38355';
  if (itemId === CraftItemId.Diamond) return '#55e6e2';
  const display = BLOCK_ITEM_DISPLAY[itemId]; // [NEW] 블록 색상을 표시 테이블에서 찾는다.
  if (!display) { // [NEW] 매핑 누락을 임의의 색으로 숨기지 않는다.
    throw new RangeError(`인벤토리 표시 색이 정의되지 않은 아이템입니다: ${itemId}`); // [NEW] 개발 중 매핑 오류를 알린다.
  } // [NEW] 블록 색상 매핑 검사를 끝낸다.
  return display.color; // [NEW] 등록된 아이콘 색을 반환한다.
} // [NEW] 아이템 색상 조회를 끝낸다.

// [NEW] 간이 제작에서 사용할 작은 핵심 레시피 세 가지다.
export const CRAFTING_RECIPES = [ // [NEW] 조합대 없이도 기본 재료를 만들 수 있게 한다.
  { id: 'planks', label: '원목 1개 → 판자 4개', ingredients: [{ itemId: BlockId.Wood, count: 1 }], output: { itemId: BlockId.Planks, count: 4 } }, // [NEW] 원목을 판자로 바꾸는 기본 레시피다.
  { id: 'sticks', label: '판자 2개 → 막대기 4개', ingredients: [{ itemId: BlockId.Planks, count: 2 }], output: { itemId: CraftItemId.Stick, count: 4 } }, // [NEW] 판자를 세로 재료로 조합하는 레시피다.
  { id: 'crafting-table', label: '판자 4개 → 작업대 1개', ingredients: [{ itemId: BlockId.Planks, count: 4 }], output: { itemId: CraftItemId.CraftingTable, count: 1 } }, // [NEW] 네 판자로 작업대 아이템을 만든다.
] as const; // [NEW] 레시피 정의를 불변 상수로 고정한다.

// [NEW] 36개 슬롯을 비우거나 복원하고 스택 변경을 제공한다.
export class Inventory { // [NEW] 게임 아이템의 수량과 제작 소모를 한 곳에서 처리한다.
  private readonly slots: Array<{ itemId: InventoryItemId | null; count: number }> = Array.from({ length: INVENTORY_SLOT_COUNT }, () => ({ itemId: null, count: 0 })); // [NEW] 시작 인벤토리는 빈 36칸이다.
  private readonly offhandSlot: { itemId: InventoryItemId | null; count: number } = { itemId: null, count: 0 };

  // [NEW] 슬롯 정보를 읽기 전용 복사본으로 돌려준다.
  getSlot(index: number): InventorySlotSnapshot | null { // [NEW] UI가 내부 슬롯 객체를 직접 수정하지 않게 한다.
    this.validateSlotIndex(index); // [NEW] 범위 밖 조회를 명확히 거부한다.
    const slot = this.slots[index]; // [NEW] 요청 슬롯을 읽는다.
    if (!slot) { // [NEW] 배열 무결성 오류를 확인한다.
      throw new Error(`인벤토리 슬롯을 찾을 수 없습니다: ${index}`); // [NEW] 잘못된 내부 상태를 알린다.
    } // [NEW] 슬롯 존재 검사를 끝낸다.
    return slot.itemId === null ? null : { itemId: slot.itemId, count: slot.count }; // [NEW] 빈 슬롯은 null, 아이템은 복사본으로 반환한다.
  } // [NEW] 슬롯 조회를 끝낸다.

  // [NEW] 선택된 핫바 스택을 설치와 뷰모델에서 사용한다.
  getHotbarSlot(index: number): InventorySlotSnapshot | null { // [NEW] 0~8 핫바 슬롯만 조회한다.
    if (!Number.isInteger(index) || index < 0 || index >= HOTBAR_SLOT_COUNT) { // [NEW] 잘못된 핫바 인덱스를 검사한다.
      throw new RangeError(`핫바 슬롯 인덱스가 범위를 벗어났습니다: ${index}`); // [NEW] 호출 오류를 구체적으로 표시한다.
    } // [NEW] 핫바 인덱스 검사를 끝낸다.
    return this.getSlot(index); // [NEW] 공통 슬롯 조회 로직을 재사용한다.
  } // [NEW] 핫바 슬롯 조회를 끝낸다.

  getOffhandSlot(): InventorySlotSnapshot | null {
    return this.offhandSlot.itemId === null ? null : { itemId: this.offhandSlot.itemId, count: this.offhandSlot.count };
  }

  // [NEW] 아이템 수량을 기존 스택과 빈 슬롯에 나누어 더한다.
  addItem(itemId: InventoryItemId, count: number): number { // [NEW] 반환값은 인벤토리에 넣지 못한 잔여 수량이다.
    this.validateItemCount(itemId, count); // [NEW] 잘못된 아이템이나 수량이 저장되지 않게 한다.
    let remaining = count; // [NEW] 스택에 넣을 수량을 추적한다.
    for (const slot of this.slots) { // [NEW] 기존 같은 아이템 스택을 먼저 채운다.
      if (slot.itemId === itemId && slot.count < MAX_STACK_SIZE) { // [NEW] 같은 아이템의 여유가 있는지 확인한다.
        const added = Math.min(MAX_STACK_SIZE - slot.count, remaining); // [NEW] 현재 스택에 들어갈 수량을 계산한다.
        slot.count += added; // [NEW] 기존 스택 수량을 갱신한다.
        remaining -= added; // [NEW] 아직 배치하지 못한 수량을 줄인다.
        if (remaining === 0) { // [NEW] 모든 아이템이 들어갔는지 확인한다.
          return 0; // [NEW] 남은 수량 없이 성공을 반환한다.
        } // [NEW] 잔여 수량 검사를 끝낸다.
      } // [NEW] 기존 스택 채우기를 끝낸다.
    } // [NEW] 기존 스택 순회를 끝낸다.
    for (const slot of this.slots) { // [NEW] 남은 아이템을 빈 슬롯에 새 스택으로 배치한다.
      if (slot.itemId === null) { // [NEW] 사용할 수 있는 빈 슬롯인지 확인한다.
        const added = Math.min(MAX_STACK_SIZE, remaining); // [NEW] 새 슬롯에 최대 64개까지 넣는다.
        slot.itemId = itemId; // [NEW] 새 스택의 종류를 설정한다.
        slot.count = added; // [NEW] 새 스택 수량을 설정한다.
        remaining -= added; // [NEW] 처리한 수량을 잔여값에서 뺀다.
        if (remaining === 0) { // [NEW] 전량 보관했는지 확인한다.
          return 0; // [NEW] 성공을 반환한다.
        } // [NEW] 빈 슬롯 할당 완료 검사를 끝낸다.
      } // [NEW] 빈 슬롯 검사를 끝낸다.
    } // [NEW] 빈 슬롯 할당을 끝낸다.
    return remaining; // [NEW] 인벤토리 공간이 부족할 때 미수용 수량을 반환한다.
  } // [NEW] 아이템 추가를 끝낸다.

  // [NEW] 제작 전에 결과 스택을 모두 보관할 수 있는지 검사한다.
  canAddItem(itemId: InventoryItemId, count: number): boolean { // [NEW] 재료를 먼저 소모해 결과를 잃는 상황을 막는다.
    this.validateItemCount(itemId, count); // [NEW] 검사에 사용할 아이템과 수량을 검증한다.
    let capacity = 0; // [NEW] 기존 스택과 빈 슬롯의 총 수용량이다.
    for (const slot of this.slots) { // [NEW] 전체 슬롯의 추가 수용량을 합산한다.
      if (slot.itemId === null) { // [NEW] 빈 슬롯은 새 스택 하나를 수용할 수 있다.
        capacity += MAX_STACK_SIZE; // [NEW] 빈 칸의 용량을 더한다.
      } else if (slot.itemId === itemId) { // [NEW] 같은 아이템 스택에 여유 공간이 있는지 확인한다.
        capacity += MAX_STACK_SIZE - slot.count; // [NEW] 기존 스택의 남은 용량을 더한다.
      } // [NEW] 슬롯 용량 분기를 끝낸다.
      if (capacity >= count) { // [NEW] 필요한 만큼 공간이 확보됐는지 확인한다.
        return true; // [NEW] 결과물을 모두 수용할 수 있다.
      } // [NEW] 수용 공간 조기 판정을 끝낸다.
    } // [NEW] 슬롯 용량 합산을 끝낸다.
    return false; // [NEW] 결과를 넣을 공간이 부족하다.
  } // [NEW] 추가 가능 여부 검사를 끝낸다.

  // [NEW] 지정한 핫바 또는 인벤토리 스택에서 수량을 소모한다.
  consumeItem(itemId: InventoryItemId, count: number, preferredSlot?: number): boolean { // [NEW] 설치는 선택 슬롯에서, 제작은 전체 인벤토리에서 소비한다.
    if (!Number.isInteger(count) || count < 1) { // [NEW] 0 이하나 소수 수량을 소비하지 않는다.
      throw new RangeError(`소모 수량은 양의 정수여야 합니다: ${count}`); // [NEW] 잘못된 호출을 명확히 알린다.
    } // [NEW] 소모 수량 검사를 끝낸다.
    if (preferredSlot !== undefined) { // [NEW] 핫바 특정 슬롯에서 소비하는 요청인지 확인한다.
      this.validateSlotIndex(preferredSlot); // [NEW] 슬롯 범위를 확인한다.
      const slot = this.slots[preferredSlot]; // [NEW] 선택 슬롯을 찾는다.
      if (!slot || slot.itemId !== itemId || slot.count < count) { // [NEW] 아이템 종류와 수량이 모두 맞는지 확인한다.
        return false; // [NEW] 재고가 부족하면 변경 없이 실패한다.
      } // [NEW] 선택 스택 검사를 끝낸다.
      this.removeFromSlot(slot, count); // [NEW] 검증된 슬롯에서 아이템을 차감한다.
      return true; // [NEW] 선택 슬롯 소비를 완료한다.
    } // [NEW] 선호 슬롯 소비 분기를 끝낸다.
    if (this.countItem(itemId) < count) { // [NEW] 전체 재고가 부족한지 먼저 확인한다.
      return false; // [NEW] 여러 슬롯을 부분 차감하지 않고 실패한다.
    } // [NEW] 총 재고 검사를 끝낸다.
    let remaining = count; // [NEW] 소비할 남은 수량을 추적한다.
    for (const slot of this.slots) { // [NEW] 필요한 수량만큼 같은 아이템 스택을 순회한다.
      if (slot.itemId === itemId) { // [NEW] 현재 슬롯이 소비 대상인지 확인한다.
        const consumed = Math.min(slot.count, remaining); // [NEW] 한 슬롯에서 소비할 수량을 계산한다.
        this.removeFromSlot(slot, consumed); // [NEW] 아이템 수량을 차감한다.
        remaining -= consumed; // [NEW] 아직 소비해야 할 양을 줄인다.
        if (remaining === 0) { // [NEW] 전체 수량을 소비했는지 확인한다.
          return true; // [NEW] 조합 재료 소비를 완료한다.
        } // [NEW] 소비 완료 검사를 끝낸다.
      } // [NEW] 대상 스택 처리를 끝낸다.
    } // [NEW] 소비 대상 슬롯 순회를 끝낸다.
    throw new Error(`인벤토리 재고 검사와 소비 결과가 일치하지 않습니다: ${itemId}`); // [NEW] 내부 수량 불일치를 숨기지 않는다.
  } // [NEW] 아이템 소비를 끝낸다.

  consumeOffhandItem(itemId: InventoryItemId, count: number): boolean {
    if (!Number.isInteger(count) || count < 1) {
      throw new RangeError(`소모 수량은 양의 정수여야 합니다: ${count}`);
    }
    if (this.offhandSlot.itemId !== itemId || this.offhandSlot.count < count) {
      return false;
    }
    this.removeFromSlot(this.offhandSlot, count);
    return true;
  }

  // [NEW] 레시피 재료를 검증한 뒤 전부 소비하고 결과를 추가한다.
  craft(recipeId: string): 'crafted' | 'missing' | 'full' { // [NEW] UI가 실패 원인을 사용자에게 구분해 알린다.
    const recipe = CRAFTING_RECIPES.find((candidate) => candidate.id === recipeId); // [NEW] 요청한 레시피가 등록되어 있는지 찾는다.
    if (!recipe) { // [NEW] 잘못된 UI ID를 기본 결과로 처리하지 않는다.
      throw new RangeError(`등록되지 않은 제작 레시피입니다: ${recipeId}`); // [NEW] 레시피 연결 오류를 구체적으로 알린다.
    } // [NEW] 레시피 조회를 끝낸다.
    for (const ingredient of recipe.ingredients) { // [NEW] 모든 재료가 충분히 있는지 확인한다.
      if (this.countItem(ingredient.itemId) < ingredient.count) { // [NEW] 재료 부족 여부를 확인한다.
        return 'missing'; // [NEW] 재료가 부족하면 인벤토리를 변경하지 않는다.
      } // [NEW] 재료 수량 검사를 끝낸다.
    } // [NEW] 레시피 재료 확인을 끝낸다.
    if (!this.canFitOutputAfterConsumption(recipe)) { // [NEW] 재료를 소모한 뒤에도 결과를 넣을 수 있는지 검사한다.
      return 'full'; // [NEW] 가방이 가득 찬 경우 재료를 보존한다.
    } // [NEW] 제작 결과 공간 검사를 끝낸다.
    for (const ingredient of recipe.ingredients) { // [NEW] 모든 재료 검증이 끝난 뒤 실제 수량을 차감한다.
      if (!this.consumeItem(ingredient.itemId, ingredient.count)) { // [NEW] 검증 결과와 실제 소비가 달라지는지 확인한다.
        throw new Error(`제작 재료 소비 중 상태가 바뀌었습니다: ${recipe.id}`); // [NEW] 예상하지 못한 재고 변경을 숨기지 않는다.
      } // [NEW] 재료 소비 결과 검사를 끝낸다.
    } // [NEW] 재료 소비를 끝낸다.
    const remaining = this.addItem(recipe.output.itemId, recipe.output.count); // [NEW] 빈 공간이 확인된 제작 결과를 추가한다.
    if (remaining !== 0) { // [NEW] 사전 공간 검사와 추가 결과가 일치하는지 확인한다.
      throw new Error(`제작 결과를 인벤토리에 넣지 못했습니다: ${recipe.id}`); // [NEW] 결과 손실을 성공으로 처리하지 않는다.
    } // [NEW] 제작 결과 추가 검사를 끝낸다.
    return 'crafted'; // [NEW] 조합 완료 결과를 반환한다.
  } // [NEW] 제작 처리를 끝낸다.

  // [NEW] 모든 슬롯을 검사해 아이템의 총 수량을 계산한다.
  countItem(itemId: InventoryItemId): number { // [NEW] 제작 재료 충분 여부와 UI에서 사용한다.
    let total = 0; // [NEW] 누적 수량을 0부터 센다.
    for (const slot of this.slots) { // [NEW] 핫바와 보관 칸을 모두 살핀다.
      if (slot.itemId === itemId) { // [NEW] 요청한 아이템의 스택만 합산한다.
        total += slot.count; // [NEW] 스택 수량을 총합에 더한다.
      } // [NEW] 현재 슬롯의 합산을 끝낸다.
    } // [NEW] 전체 인벤토리 합산을 끝낸다.
    return total; // [NEW] 보유한 아이템 총 수량을 반환한다.
  } // [NEW] 아이템 수량 조회를 끝낸다.

  // [NEW] 제작 재료가 슬롯을 비우는 효과까지 포함해 결과 수용 공간을 시뮬레이션한다.
  private canFitOutputAfterConsumption(recipe: typeof CRAFTING_RECIPES[number]): boolean { // [NEW] 가방이 가득 차도 소모 재료가 공간을 만들면 조합할 수 있다.
    const simulatedSlots = this.slots.map((slot) => ({ itemId: slot.itemId, count: slot.count })); // [NEW] 실제 인벤토리는 건드리지 않는 임시 슬롯 복사본이다.
    for (const ingredient of recipe.ingredients) { // [NEW] 각 재료를 임시 슬롯에서 먼저 소모한다.
      let remaining = ingredient.count; // [NEW] 해당 재료의 남은 소비량이다.
      for (const slot of simulatedSlots) { // [NEW] 재료가 나뉜 스택을 순서대로 처리한다.
        if (slot.itemId === ingredient.itemId) { // [NEW] 현재 슬롯이 소모 대상인지 확인한다.
          const consumed = Math.min(slot.count, remaining); // [NEW] 이 슬롯에서 소비할 수량을 계산한다.
          slot.count -= consumed; // [NEW] 시뮬레이션 슬롯의 수량만 줄인다.
          remaining -= consumed; // [NEW] 필요한 재료 수량을 줄인다.
          if (slot.count === 0) { // [NEW] 스택이 비었는지 확인한다.
            slot.itemId = null; // [NEW] 이후 결과 수용 공간 계산을 위해 빈 슬롯으로 표시한다.
          } // [NEW] 시뮬레이션 슬롯 비우기를 끝낸다.
          if (remaining === 0) { // [NEW] 해당 재료를 전부 배정했는지 확인한다.
            break; // [NEW] 다음 재료로 이동한다.
          } // [NEW] 재료 배정 완료 검사를 끝낸다.
        } // [NEW] 현재 슬롯의 재료 처리를 끝낸다.
      } // [NEW] 재료 스택 순회를 끝낸다.
    } // [NEW] 임시 재료 소비를 끝낸다.
    let capacity = 0; // [NEW] 출력 아이템이 들어갈 총 여유 공간이다.
    for (const slot of simulatedSlots) { // [NEW] 재료를 소모한 상태에서 모든 슬롯을 확인한다.
      if (slot.itemId === null) { // [NEW] 비어 있는 슬롯은 새 스택을 수용한다.
        capacity += MAX_STACK_SIZE; // [NEW] 빈 슬롯의 전체 용량을 더한다.
      } else if (slot.itemId === recipe.output.itemId) { // [NEW] 같은 결과 스택의 잔여 용량을 계산한다.
        capacity += MAX_STACK_SIZE - slot.count; // [NEW] 결과 스택의 남은 칸 수를 더한다.
      } // [NEW] 출력 용량 누산을 끝낸다.
      if (capacity >= recipe.output.count) { // [NEW] 전체 출력 수량을 받을 수 있는지 확인한다.
        return true; // [NEW] 재료를 소모한 뒤 결과를 수용할 수 있다.
      } // [NEW] 수용 공간 조기 판정을 끝낸다.
    } // [NEW] 시뮬레이션 슬롯 용량 계산을 끝낸다.
    return false; // [NEW] 재료 소모 후에도 결과 공간이 부족하다.
  } // [NEW] 조합 결과 수용 공간 시뮬레이션을 끝낸다.

  // [NEW] 인벤토리 안의 두 슬롯을 교환해 메인 칸에서 핫바로 옮긴다.
  swapSlots(firstIndex: number, secondIndex: number): void { // [NEW] 메뉴에서 클릭한 스택을 선택 핫바 슬롯에 둔다.
    this.validateSlotIndex(firstIndex); // [NEW] 첫 슬롯 인덱스를 검사한다.
    this.validateSlotIndex(secondIndex); // [NEW] 두 번째 슬롯 인덱스를 검사한다.
    const first = this.slots[firstIndex]; // [NEW] 첫 번째 슬롯 참조를 가져온다.
    const second = this.slots[secondIndex]; // [NEW] 두 번째 슬롯 참조를 가져온다.
    if (!first || !second) { // [NEW] 내부 슬롯 배열의 불일치를 검사한다.
      throw new Error('인벤토리 슬롯 교환 중 슬롯을 찾을 수 없습니다.'); // [NEW] 내부 상태 오류를 명확히 알린다.
    } // [NEW] 슬롯 참조 검사를 끝낸다.
    const itemId = first.itemId; // [NEW] 첫 슬롯의 아이템 종류를 임시 보관한다.
    const count = first.count; // [NEW] 첫 슬롯의 수량을 임시 보관한다.
    first.itemId = second.itemId; // [NEW] 두 번째 아이템 종류를 첫 슬롯으로 옮긴다.
    first.count = second.count; // [NEW] 두 번째 수량을 첫 슬롯으로 옮긴다.
    second.itemId = itemId; // [NEW] 첫 번째 아이템 종류를 두 번째 슬롯에 넣는다.
    second.count = count; // [NEW] 첫 번째 수량을 두 번째 슬롯에 넣는다.
  } // [NEW] 슬롯 교환을 끝낸다.

  swapHotbarWithOffhand(hotbarIndex: number): void {
    this.validateSlotIndex(hotbarIndex);
    if (hotbarIndex >= HOTBAR_SLOT_COUNT) {
      throw new RangeError(`보조 손과 교환할 핫바 인덱스가 범위를 벗어났습니다: ${hotbarIndex}`);
    }
    const hotbarSlot = this.slots[hotbarIndex];
    if (!hotbarSlot) {
      throw new Error(`핫바 슬롯을 찾을 수 없습니다: ${hotbarIndex}`);
    }
    const itemId = hotbarSlot.itemId;
    const count = hotbarSlot.count;
    hotbarSlot.itemId = this.offhandSlot.itemId;
    hotbarSlot.count = this.offhandSlot.count;
    this.offhandSlot.itemId = itemId;
    this.offhandSlot.count = count;
  }

  // [NEW] 저장 시점에 모든 인벤토리 슬롯을 복사해 제공한다.
  getSnapshot(): InventorySnapshot { // [NEW] IndexedDB 저장 큐와 내부 변경을 분리한다.
    return { slots: this.slots.map((slot) => slot.itemId === null ? null : { itemId: slot.itemId, count: slot.count }), offhand: this.getOffhandSlot() }; // [NEW] 변경 가능한 내부 슬롯 대신 독립된 복사본을 만든다.
  } // [NEW] 저장 스냅샷 조회를 끝낸다.

  // [NEW] 저장된 슬롯 배열을 검증하고 현재 인벤토리에 적용한다.
  restore(snapshot: InventorySnapshot): void { // [NEW] 검증된 IndexedDB 데이터를 핫바와 보관 칸에 복원한다.
    if (snapshot.slots.length !== INVENTORY_SLOT_COUNT) { // [NEW] 슬롯 수가 현재 UI와 일치하는지 확인한다.
      throw new RangeError(`저장된 인벤토리 슬롯 수가 유효하지 않습니다: ${snapshot.slots.length}`); // [NEW] 다른 스키마의 데이터를 적용하지 않는다.
    } // [NEW] 슬롯 수 검사를 끝낸다.
    for (let index = 0; index < INVENTORY_SLOT_COUNT; index += 1) { // [NEW] 검증한 값을 고정 슬롯에 복사한다.
      const savedSlot = snapshot.slots[index]; // [NEW] 현재 저장 슬롯을 읽는다.
      const target = this.slots[index]; // [NEW] 대응하는 런타임 슬롯을 찾는다.
      if (!target || savedSlot === undefined) { // [NEW] 길이와 내부 배열의 불일치를 확인한다.
        throw new Error(`인벤토리 복원 슬롯이 누락되었습니다: ${index}`); // [NEW] 손상된 저장 상태를 표시한다.
      } // [NEW] 복원 슬롯 존재 확인을 끝낸다.
      if (savedSlot === null) { // [NEW] 비어 있는 슬롯을 복원한다.
        target.itemId = null; // [NEW] 아이템 종류를 지운다.
        target.count = 0; // [NEW] 수량을 0으로 초기화한다.
      } else { // [NEW] 아이템 스택을 복원한다.
        this.validateItemCount(savedSlot.itemId, savedSlot.count); // [NEW] 아이템 ID와 64개 한도를 다시 확인한다.
        target.itemId = savedSlot.itemId; // [NEW] 저장된 아이템을 적용한다.
        target.count = savedSlot.count; // [NEW] 저장된 수량을 적용한다.
      } // [NEW] 현재 슬롯 복원을 끝낸다.
    } // [NEW] 전체 슬롯 복원을 끝낸다.
    const savedOffhand = snapshot.offhand ?? null;
    if (savedOffhand === null) {
      this.offhandSlot.itemId = null;
      this.offhandSlot.count = 0;
    } else {
      this.validateItemCount(savedOffhand.itemId, savedOffhand.count);
      this.offhandSlot.itemId = savedOffhand.itemId;
      this.offhandSlot.count = savedOffhand.count;
    }
  } // [NEW] 인벤토리 복원을 끝낸다.

  // [NEW] 슬롯 인덱스가 실제 36칸 안에 있는지 검증한다.
  private validateSlotIndex(index: number): void { // [NEW] 외부 API가 배열 바깥 상태를 조작하지 않게 한다.
    if (!Number.isInteger(index) || index < 0 || index >= INVENTORY_SLOT_COUNT) { // [NEW] 정수 인덱스와 상한을 확인한다.
      throw new RangeError(`인벤토리 슬롯 인덱스가 범위를 벗어났습니다: ${index}`); // [NEW] 잘못된 슬롯 접근을 알린다.
    } // [NEW] 슬롯 인덱스 검사를 끝낸다.
  } // [NEW] 슬롯 인덱스 검증을 끝낸다.

  // [NEW] 아이템 종류와 1~64개 수량을 공통 규칙으로 검사한다.
  private validateItemCount(itemId: InventoryItemId, count: number): void { // [NEW] 추가·제작 결과·복원에 같은 제약을 적용한다.
    if (!isInventoryItemId(itemId)) { // [NEW] 알려지지 않은 아이템 ID인지 확인한다.
      throw new RangeError(`등록되지 않은 인벤토리 아이템입니다: ${itemId}`); // [NEW] 잘못된 아이템을 저장하지 않는다.
    } // [NEW] 아이템 ID 확인을 끝낸다.
    if (!Number.isInteger(count) || count < 1) { // [NEW] 양의 정수 수량인지 확인한다.
      throw new RangeError(`아이템 수량은 양의 정수여야 합니다: ${count}`); // [NEW] 잘못된 수량을 거부한다.
    } // [NEW] 수량 검사를 끝낸다.
  } // [NEW] 스택 값 검증을 끝낸다.

  // [NEW] 하나의 검증된 스택에서 수량을 줄이고 빈 칸이면 초기화한다.
  private removeFromSlot(slot: { itemId: InventoryItemId | null; count: number }, count: number): void { // [NEW] 설치와 제작 소비가 동일한 정리 규칙을 쓴다.
    slot.count -= count; // [NEW] 사용한 수량을 스택에서 차감한다.
    if (slot.count === 0) { // [NEW] 스택이 비었는지 확인한다.
      slot.itemId = null; // [NEW] 빈 슬롯의 아이템 종류를 지운다.
    } // [NEW] 빈 슬롯 정리를 끝낸다.
  } // [NEW] 슬롯 소비를 끝낸다.
} // [NEW] 인벤토리 시스템을 끝낸다.
