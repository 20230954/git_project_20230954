// [NEW] 시작점은 월드 스트리밍·청크 리메싱·렌더링 모듈만 연결한다.
import { BoxGeometry, Color, DirectionalLight, EdgesGeometry, Fog, Group, HemisphereLight, LineBasicMaterial, LineSegments, Mesh, MeshLambertMaterial, PCFSoftShadowMap, PerspectiveCamera, Scene, SRGBColorSpace, Vector3, WebGLRenderer } from 'three'; // [NEW] 장면·타겟 외곽선·청크 메시를 렌더링한다.
import { BlockId, CHUNK_DEPTH, CHUNK_HEIGHT, CHUNK_LOADS_PER_FRAME, CHUNK_MESHES_PER_FRAME, CHUNK_UNLOADS_PER_FRAME, CHUNK_WIDTH, FOG_END_CHUNKS, FOG_START_CHUNKS, MAX_FRAME_DELTA, PLAYER_COLLISION_EPSILON, PLAYER_WIDTH, RENDER_DISTANCE_CHUNKS, SEA_LEVEL, SKY_COLOR, WORLD_SEED } from './engine/constants'; // [NEW] 렌더링·블록·월드 설정을 공유한다.
import { SoundEffects } from './audio/soundEffects'; // [NEW] Web Audio 합성 효과음을 메인 조립부에 연결한다.
import { createTextureAtlas } from './engine/textureAtlas'; // [NEW] 프로시저럴 픽셀 아틀라스를 만든다.
import { PlayerController } from './physics/controller'; // [NEW] PointerLock 1인칭 이동과 복셀 충돌을 연결한다.
import type { PlayerPose } from './physics/controller'; // [NEW] 저장 포즈를 컨트롤러에 전달한다.
import { createVoxelRayHit, raycastVoxels } from './physics/raycast'; // [NEW] 조준한 복셀과 편집 면 법선을 찾는다.
import { BlockParticles } from './render/blockParticles'; // [NEW] 파괴된 블록 위치에 재질색 픽셀 파편을 만든다.
import { DayNightCycle } from './render/dayNightCycle'; // [NEW] 시간에 따른 하늘과 태양광 변화를 관리한다.
import { FirstPersonViewModel } from './render/firstPersonViewModel'; // [NEW] 화면 우하단 블록과 손 애니메이션을 표시한다.
import { Hud } from './ui/hud'; // [NEW] 핫바·크로스헤어·F3 디버그를 연결한다.
import { Inventory, isPlaceableBlockItem } from './entities/inventory'; // [NEW] 블록 스택과 제작 재료를 저장한다. // [NEW]
import { CraftItemId } from './entities/inventory';
import { CloudSystem } from './render/cloudSystem';
import { ItemEntityManager } from './entities/itemEntity'; // [NEW] 블록 파괴 드롭의 월드 물리와 픽업을 연결한다. // [NEW]
import { CreatureSystem } from './entities/creatureSystem';
import { PlayerVitals } from './entities/playerVitals';
import { InventoryUi } from './ui/inventoryUi'; // [NEW] E 키 인벤토리와 간이 조합 UI를 연결한다. // [NEW]
import { createGeometryFromBuffers, meshChunkBuffers, type ChunkMeshBufferData } from './world/mesher';
import { getChunkKey } from './world/chunk';
import { World, type ChunkGenerationRequest } from './world/world'; // [NEW] 월드 좌표 지형과 청크 스트리밍을 관리한다.
import { MeshWorkerPool } from './workers/meshWorkerPool';
import type { ChunkSnapshot } from './workers/workerProtocol';
import { SaveSystem } from './storage/saveSystem'; // [NEW] 시드별 IndexedDB 저장과 복원을 연결한다.
import type { LoadedWorldSave, PlayerSaveState } from './storage/saveSystem'; // [NEW] 저장 레코드와 플레이어 상태를 타입으로 공유한다.

// [NEW] HTML id가 빠졌을 때 원인을 숨기지 않고 바로 알린다.
function requireHtmlElement(elementId: string): HTMLElement { // [NEW] 존재가 보장된 HTML 요소만 모듈에서 사용하게 한다.
  const element = document.getElementById(elementId); // [NEW] 전달된 id의 요소를 찾는다.
  if (!(element instanceof HTMLElement)) { // [NEW] id가 없거나 HTML 요소가 아닌 상황을 검사한다.
    throw new Error(`필수 HTML 요소를 찾을 수 없습니다: #${elementId}`); // [NEW] 누락된 id를 개발자에게 구체적으로 알린다.
  } // [NEW] 요소 확인을 끝낸다.
  return element; // [NEW] 타입이 확인된 요소를 반환한다.
} // [NEW] 필수 요소 조회 함수를 끝낸다.

// [NEW] 시드 화면의 폼 요소가 빠졌거나 타입이 다르면 시작 전에 알린다.
function requireFormElement(elementId: string): HTMLFormElement { // [NEW] 제출 이벤트를 연결할 폼 타입을 확인한다.
  const element = requireHtmlElement(elementId); // [NEW] 공통 조회로 요소 누락을 먼저 검사한다.
  if (!(element instanceof HTMLFormElement)) { // [NEW] 같은 ID의 다른 요소가 오연결되지 않게 한다.
    throw new Error(`필수 HTML 폼을 찾을 수 없습니다: #${elementId}`); // [NEW] 마크업 타입 오류를 구체적으로 알린다.
  } // [NEW] 폼 타입 검사를 끝낸다.
  return element; // [NEW] 검증된 폼을 반환한다.
} // [NEW] 필수 폼 조회를 끝낸다.

// [NEW] 시작 화면 입력 필드가 실제 input인지 확인한다.
function requireInputElement(elementId: string): HTMLInputElement { // [NEW] 시드 값을 읽고 쓸 수 있는 요소만 반환한다.
  const element = requireHtmlElement(elementId); // [NEW] 공통 조회로 요소 누락을 먼저 검사한다.
  if (!(element instanceof HTMLInputElement)) { // [NEW] value 속성이 없는 요소를 막는다.
    throw new Error(`필수 HTML 입력 필드를 찾을 수 없습니다: #${elementId}`); // [NEW] 잘못된 입력 연결을 표시한다.
  } // [NEW] 입력 필드 타입 검사를 끝낸다.
  return element; // [NEW] 검증된 입력 필드를 반환한다.
} // [NEW] 필수 입력 조회를 끝낸다.

// [NEW] 시작 화면 버튼을 타입 검증해 비활성화 상태를 안전하게 조절한다.
function requireButtonElement(elementId: string): HTMLButtonElement { // [NEW] 버튼 동작과 disabled 속성을 사용한다.
  const element = requireHtmlElement(elementId); // [NEW] 공통 조회로 요소 누락을 먼저 검사한다.
  if (!(element instanceof HTMLButtonElement)) { // [NEW] 잘못된 ID 연결을 검사한다.
    throw new Error(`필수 HTML 버튼을 찾을 수 없습니다: #${elementId}`); // [NEW] UI 타입 오류를 명확히 표시한다.
  } // [NEW] 버튼 타입 검사를 끝낸다.
  return element; // [NEW] 검증된 버튼을 반환한다.
} // [NEW] 필수 버튼 조회를 끝낸다.

const gameContainer = requireHtmlElement('game-container'); // [NEW] Three.js 캔버스를 추가할 컨테이너를 찾는다.
const chunkStatusElement = requireHtmlElement('chunk-status'); // [NEW] 현재 청크 로드 상태를 보여줄 안내 요소를 찾는다.
const gameUiElement = requireHtmlElement('game-ui'); // [NEW] 월드가 시작된 뒤 HUD와 핫바를 함께 표시한다.
const startMenuElement = requireHtmlElement('start-menu'); // [NEW] 시드 선택 화면을 표시하고 숨긴다.
const startStatusElement = requireHtmlElement('start-status'); // [NEW] IndexedDB 초기화와 시작 오류를 알린다.
const saveStatusElement = requireHtmlElement('save-status'); // [NEW] 게임 중 자동 저장 상태를 표시한다.
const startFormElement = requireFormElement('world-start-form'); // [NEW] 시드 제출 이벤트를 연결한다.
const seedInputElement = requireInputElement('world-seed'); // [NEW] 문자열 또는 숫자 월드 시드를 읽는다.
const startButtonElement = requireButtonElement('start-world'); // [NEW] 월드 시작 버튼의 활성 상태를 제어한다.
const continueButtonElement = requireButtonElement('continue-world'); // [NEW] 마지막 저장 월드 이어하기를 제어한다.
const randomSeedButtonElement = requireButtonElement('random-seed'); // [NEW] 랜덤 시드 생성 동작을 제어한다.
const renderDistanceInput = requireInputElement('render-distance');
const renderDistanceValue = requireHtmlElement('render-distance-value');

// [NEW] 사용자 시드의 저장 키와 결정론적 32비트 월드 시드를 함께 만든다.
interface SeedIdentity { // [NEW] 저장 키와 지형 생성 숫자 시드를 묶는다.
  readonly key: string; // [NEW] IndexedDB에서 사용할 정규화 문자열 키다.
  readonly numericSeed: number; // [NEW] Perlin 노이즈에 전달할 32비트 숫자 시드다.
} // [NEW] 시드 식별자 타입을 끝낸다.

// [NEW] 게임 시작 메뉴에서 선택한 월드와 저장 스냅샷을 전달한다.
interface StartSelection { // [NEW] 시작 후 사용할 시드와 선택적인 기존 저장이다.
  readonly identity: SeedIdentity; // [NEW] 현재 월드의 저장 및 생성 시드다.
  readonly savedWorld: LoadedWorldSave | null; // [NEW] 새 월드면 null, 기존 월드면 저장 레코드다.
} // [NEW] 시작 선택 타입을 끝낸다.

// [NEW] 숫자 시드는 기존 값으로, 문자열 시드는 FNV-1a로 재현 가능한 숫자로 바꾼다.
function normalizeSeed(value: string): SeedIdentity { // [NEW] 동일한 입력은 항상 같은 지형과 저장 키를 선택한다.
  const trimmedSeed = value.trim(); // [NEW] 앞뒤 공백이 실수로 별도 월드를 만들지 않게 정리한다.
  if (trimmedSeed.length === 0) { // [NEW] 빈 문자열이 유효한 시드로 취급되지 않게 한다.
    throw new RangeError('월드 시드를 입력하거나 랜덤 시드를 생성해 주세요.'); // [NEW] 사용자 입력 오류를 표시할 수 있게 전달한다.
  } // [NEW] 빈 시드 검사를 끝낸다.
  if (/^[+-]?\d+$/.test(trimmedSeed)) { // [NEW] 정수 입력은 기존 숫자 시드 호환 경로로 처리한다.
    const numericValue = Number(trimmedSeed); // [NEW] 정수 문자열을 JavaScript 숫자로 변환한다.
    if (!Number.isSafeInteger(numericValue)) { // [NEW] 정밀도가 손실되는 큰 정수는 문자열 시드로 처리한다.
      return { key: trimmedSeed, numericSeed: hashSeedString(trimmedSeed) }; // [NEW] 큰 정수 입력도 안정적인 해시 시드가 된다.
    } // [NEW] 안전한 정수 범위 검사를 끝낸다.
    return { key: String(numericValue), numericSeed: numericValue }; // [NEW] 같은 숫자는 같은 월드 저장 키로 정규화한다.
  } // [NEW] 숫자 시드 처리를 끝낸다.
  return { key: trimmedSeed, numericSeed: hashSeedString(trimmedSeed) }; // [NEW] 임의 문자열을 결정론적 월드 시드로 변환한다.
} // [NEW] 시드 정규화 함수를 끝낸다.

// [NEW] 임의의 문자열 시드에서 안정적인 부호 없는 32비트 값을 계산한다.
function hashSeedString(value: string): number { // [NEW] 환경이나 실행 순서와 무관한 FNV-1a 해시를 사용한다.
  let hash = 0x811c9dc5; // [NEW] FNV-1a 32비트 오프셋 기준값이다.
  for (let index = 0; index < value.length; index += 1) { // [NEW] 문자열을 UTF-16 코드 단위로 순회한다.
    hash ^= value.charCodeAt(index); // [NEW] 현재 문자 코드를 해시에 섞는다.
    hash = Math.imul(hash, 0x01000193); // [NEW] 32비트 정수 곱셈으로 다음 해시를 만든다.
  } // [NEW] 문자열 시드 해싱을 끝낸다.
  return hash >>> 0; // [NEW] 항상 양수 범위의 32비트 숫자로 반환한다.
} // [NEW] 문자열 해시 함수를 끝낸다.

// [NEW] IndexedDB 저장 시스템을 초기화하고 시작 메뉴의 이어하기 상태를 준비한다.
const saveSystem = new SaveSystem(); // [NEW] 같은 IndexedDB 연결을 저장·불러오기에 공유한다.
let resolveStartSelection: ((selection: StartSelection) => void) | undefined; // [NEW] 사용자가 월드를 고를 때까지 앱 초기화를 대기시킨다.
const startSelectionPromise = new Promise<StartSelection>((resolve) => { // [NEW] 월드 선택 이후 렌더러를 만드는 비동기 게이트다.
  resolveStartSelection = resolve; // [NEW] 시작 메뉴 이벤트에서 선택 결과를 전달한다.
}); // [NEW] 월드 선택 Promise를 준비한다.
let lastActiveSeed: string | null = null; // [NEW] 저장된 마지막 시드를 이어하기 버튼에 연결한다.
let lastWorldAvailable = false; // [NEW] 이어하기 버튼이 실제 저장 데이터가 있을 때만 활성화된다.
let startRequestPending = false; // [NEW] 저장 조회 중 중복 시작 요청이 월드 초기화를 두 번 실행하지 않게 한다.

// [NEW] 시작 화면 아래의 상태 문구와 오류 스타일을 한 곳에서 갱신한다.
function setStartStatus(message: string, isError = false): void { // [NEW] IndexedDB와 사용자 입력 상태를 명확히 전달한다.
  startStatusElement.textContent = message; // [NEW] 상태 문구를 접근성 영역에 표시한다.
  startStatusElement.classList.toggle('is-error', isError); // [NEW] 오류는 색상으로도 구분한다.
} // [NEW] 시작 상태 표시를 끝낸다.

// [NEW] 시드 저장 레코드를 읽은 뒤 선택 결과를 메인 월드 초기화에 넘긴다.
async function requestWorldStart(seedText: string): Promise<void> { // [NEW] 신규 시드와 기존 시드의 시작 경로를 통합한다.
  if (startRequestPending) { // [NEW] 폼 Enter와 버튼 입력이 겹치는 상황을 막는다.
    return; // [NEW] 첫 시작 요청만 처리한다.
  } // [NEW] 중복 요청 검사를 끝낸다.
  startRequestPending = true; // [NEW] IndexedDB 조회 동안 추가 요청을 잠근다.
  startButtonElement.disabled = true; // [NEW] 비동기 로드 중 중복 클릭을 방지한다.
  continueButtonElement.disabled = true; // [NEW] 이어하기 중복 요청을 방지한다.
  setStartStatus('월드 저장 데이터를 확인 중...'); // [NEW] 읽기 진행 상태를 표시한다.
  try { // [NEW] 저장 데이터 오류를 화면과 콘솔에 모두 보고한다.
    const identity = normalizeSeed(seedText); // [NEW] 문자열 입력과 지형 시드를 정규화한다.
    const savedWorld = await saveSystem.loadWorld(identity.key); // [NEW] 동일한 시드의 수정 청크와 플레이어 상태를 가져온다.
    if (!resolveStartSelection) { // [NEW] 시작 Promise의 내부 초기화가 완료됐는지 검사한다.
      throw new Error('월드 시작 요청을 처리할 준비가 되지 않았습니다.'); // [NEW] 잘못된 초기화 상태를 드러낸다.
    } // [NEW] 시작 Promise 검사를 끝낸다.
    resolveStartSelection({ identity, savedWorld }); // [NEW] 저장 상태가 검증된 뒤에만 게임 초기화를 진행한다.
  } catch (error) { // [NEW] 손상된 저장이나 잘못된 시드의 원인을 표시한다.
    const message = error instanceof Error ? error.message : String(error); // [NEW] Error가 아닌 실패값도 읽을 수 있게 변환한다.
    setStartStatus(message, true); // [NEW] 사용자가 해결할 수 있도록 시작 화면에 오류를 표시한다.
    console.error('월드를 불러오지 못했습니다.', error); // [NEW] 개발자 콘솔에도 원래 오류를 남긴다.
    startRequestPending = false; // [NEW] 수정한 시드로 다시 시도할 수 있게 한다.
    startButtonElement.disabled = false; // [NEW] 입력을 고치거나 다른 시드로 다시 시도할 수 있게 한다.
    continueButtonElement.disabled = !lastWorldAvailable; // [NEW] 유효한 마지막 저장이 있는 경우에만 이어하기를 허용한다.
  } // [NEW] 월드 시작 요청 처리를 끝낸다.
} // [NEW] 월드 선택 요청 함수를 끝낸다.

// [NEW] 첫 방문은 기본 시드를 보여주고 저장된 시드가 있으면 이어하기를 활성화한다.
async function prepareStartMenu(): Promise<void> { // [NEW] IndexedDB 준비 결과를 시작 화면에 반영한다.
  const activeSeed = await saveSystem.loadLastSeed(); // [NEW] 마지막으로 저장한 월드 키를 읽는다.
  lastActiveSeed = activeSeed; // [NEW] 이어하기 동작에서 재사용할 시드를 보관한다.
  if (activeSeed) { // [NEW] 이전 세션이 있는지 확인한다.
    seedInputElement.value = activeSeed; // [NEW] 저장된 시드를 입력 필드에 미리 표시한다.
    try { // [NEW] 마지막 저장이 손상되어도 새 시드 월드 시작은 허용한다.
      const savedWorld = await saveSystem.loadWorld(activeSeed); // [NEW] 마지막 월드 데이터의 존재와 무결성을 확인한다.
      lastWorldAvailable = savedWorld !== null; // [NEW] 실제 월드 데이터가 있을 때만 이어하기 버튼을 켠다.
      continueButtonElement.disabled = !lastWorldAvailable; // [NEW] 저장 결과에 맞춰 버튼을 활성화한다.
      setStartStatus(lastWorldAvailable ? `저장된 월드 "${activeSeed}"를 찾았습니다.` : '저장된 월드가 없습니다. 시드를 입력해 시작하세요.'); // [NEW] 이어하기 상태를 알린다.
    } catch (error) { // [NEW] 저장 파일 오류를 보고하되 새 월드 진입은 계속 허용한다.
      const message = error instanceof Error ? error.message : String(error); // [NEW] 저장 오류를 읽을 수 있는 문구로 변환한다.
      lastWorldAvailable = false; // [NEW] 손상된 저장을 이어하기 대상으로 제시하지 않는다.
      continueButtonElement.disabled = true; // [NEW] 복원할 수 없는 월드 재시작을 막는다.
      setStartStatus(`마지막 저장을 읽지 못했습니다: ${message} 새 시드를 입력해 시작할 수 있습니다.`, true); // [NEW] 오류와 복구 방법을 동시에 안내한다.
      console.error('마지막 저장 월드를 확인하지 못했습니다.', error); // [NEW] 저장 손상의 세부 정보를 콘솔에 남긴다.
    } // [NEW] 마지막 저장 검사를 끝낸다.
  } else { // [NEW] 이전 저장이 없는 첫 실행이다.
    seedInputElement.value = String(WORLD_SEED); // [NEW] 기존 기본 지형 시드를 시작값으로 제공한다.
    setStartStatus('시드를 입력하거나 랜덤 시드를 생성해 시작하세요.'); // [NEW] 새 월드 시작 방법을 안내한다.
  } // [NEW] 이전 저장 확인을 끝낸다.
  startButtonElement.disabled = false; // [NEW] IndexedDB가 준비된 뒤 월드 시작을 허용한다.
} // [NEW] 시작 메뉴 준비를 끝낸다.

// [NEW] 사용자가 입력한 시드로 저장 데이터를 불러오거나 새 월드 선택을 전달한다.
startFormElement.addEventListener('submit', (event: SubmitEvent) => { // [NEW] Enter 키와 시작 버튼에 같은 동작을 연결한다.
  event.preventDefault(); // [NEW] 폼 제출로 페이지가 새로고침되지 않게 한다.
  void requestWorldStart(seedInputElement.value); // [NEW] 비동기 IndexedDB 조회를 시작한다.
}); // [NEW] 월드 시작 폼 연결을 끝낸다.

// [NEW] 저장된 마지막 시드를 입력해 두고 같은 로드 경로를 사용한다.
continueButtonElement.addEventListener('click', () => { // [NEW] 한 번의 클릭으로 마지막 월드를 이어간다.
  if (lastActiveSeed) { // [NEW] 유효한 마지막 시드가 있는지 확인한다.
    seedInputElement.value = lastActiveSeed; // [NEW] 저장된 시드를 폼에도 반영한다.
    void requestWorldStart(lastActiveSeed); // [NEW] 저장 스냅샷을 조회한 뒤 월드를 시작한다.
  } // [NEW] 마지막 시드 확인을 끝낸다.
}); // [NEW] 이어하기 버튼 연결을 끝낸다.

// [NEW] 브라우저 난수로 새 숫자 시드를 안전하게 입력한다.
randomSeedButtonElement.addEventListener('click', () => { // [NEW] 랜덤 버튼을 눌러 새 월드 시드를 만든다.
  try { // [NEW] 난수 API 실패를 조용히 무시하지 않는다.
    const randomValue = new Uint32Array(1); // [NEW] 부호 없는 32비트 시드 한 개를 담는다.
    crypto.getRandomValues(randomValue); // [NEW] 브라우저 암호학적 난수 생성기를 사용한다.
    const generatedSeed = randomValue[0]; // [NEW] 생성된 숫자 시드를 읽는다.
    if (generatedSeed === undefined) { // [NEW] 예기치 않은 빈 TypedArray 결과를 검사한다.
      throw new Error('랜덤 시드를 생성하지 못했습니다.'); // [NEW] 사용자가 재시도할 수 있게 오류를 만든다.
    } // [NEW] 난수 결과 검사를 끝낸다.
    seedInputElement.value = String(generatedSeed); // [NEW] 숫자 시드를 입력 필드에 채운다.
    setStartStatus(`랜덤 시드 ${generatedSeed}가 준비되었습니다.`); // [NEW] 생성된 월드 식별자를 보여준다.
  } catch (error) { // [NEW] 브라우저 난수 생성 실패를 보고한다.
    const message = error instanceof Error ? error.message : String(error); // [NEW] 원인을 상태 문구로 변환한다.
    setStartStatus(message, true); // [NEW] 랜덤 시드 버튼 아래에 실패를 표시한다.
    console.error('랜덤 시드 생성에 실패했습니다.', error); // [NEW] 콘솔에도 오류 세부 정보를 남긴다.
  } // [NEW] 랜덤 시드 생성 처리를 끝낸다.
}); // [NEW] 랜덤 시드 버튼 연결을 끝낸다.

// [NEW] 저장소 연결 실패는 게임 시작을 허용하지 않고 원인을 안내한다.
void prepareStartMenu().catch((error: unknown) => { // [NEW] IndexedDB 초기화 오류를 시작 화면에 표시한다.
  const message = error instanceof Error ? error.message : String(error); // [NEW] 비표준 오류값도 읽을 수 있게 변환한다.
  setStartStatus(`저장소를 준비하지 못했습니다: ${message}`, true); // [NEW] 저장이 보장되지 않는 상태임을 분명히 알린다.
  startButtonElement.disabled = true; // [NEW] 저장 없이 정상 저장처럼 시작하지 않게 한다.
  continueButtonElement.disabled = true; // [NEW] 불러올 수 없는 상태에서 이어하기를 막는다.
  console.error('IndexedDB 초기화에 실패했습니다.', error); // [NEW] 원래 예외를 개발자 콘솔에도 기록한다.
}); // [NEW] 시작 화면 저장소 준비 오류 처리를 끝낸다.

const startSelection = await startSelectionPromise; // [NEW] 월드가 선택될 때까지 장면과 플레이어 생성을 기다린다.
startMenuElement.hidden = true; // [NEW] 월드 선택 뒤 시작 오버레이를 닫는다.
gameUiElement.hidden = false; // [NEW] 플레이어가 시작한 뒤 게임 HUD와 핫바를 표시한다.
saveStatusElement.hidden = false; // [NEW] 플레이 중 자동 저장 상태를 보여준다.

// [NEW] 장면 배경과 원거리 안개를 같은 하늘색으로 맞춘다.
const scene = new Scene(); // [NEW] 청크 메시와 조명을 담을 월드 장면을 만든다.
scene.background = new Color(SKY_COLOR); // [NEW] 낮밤 시스템 초기 전까지 기본 하늘색을 유지한다.
const worldFog = new Fog(SKY_COLOR, CHUNK_WIDTH * FOG_START_CHUNKS, CHUNK_WIDTH * FOG_END_CHUNKS); // [NEW] 시야 끝에서 청크 경계가 드러나지 않도록 안개를 만든다.
scene.fog = worldFog; // [NEW] 월드 안개를 장면에 연결한다.

// [NEW] 지형 표면의 픽셀 텍스처와 방향 명암이 보이도록 조명을 준비한다.
const hemisphereLight = new HemisphereLight(0x9ed7f2, 0x35402d, 0.86); // [NEW] 하늘빛은 절제하고 지면 반사광은 어둡게 유지해 블록 대비를 살린다.
scene.add(hemisphereLight); // [NEW] 환경 조명을 장면에 추가한다.
const sunLight = new DirectionalLight(0xffffff, 2.0); // [NEW] 블록 면의 방향 차이를 드러내는 빛을 만든다.
sunLight.position.set(-80, 120, 70); // [NEW] 큰 월드에서도 일정한 방향으로 햇빛을 비춘다.
sunLight.castShadow = true; // [NEW] 지형과 나무가 서로 그림자를 드리워 복셀 깊이감을 만든다.
sunLight.shadow.mapSize.set(1024, 1024); // [NEW] 그림자 해상도를 픽셀 월드에 맞춘다.
sunLight.shadow.camera.near = 1; // [NEW] 가까운 그림자 클리핑을 방지한다.
sunLight.shadow.camera.far = 260; // [NEW] 플레이어 주변의 충분한 지형을 그림자에 포함한다.
sunLight.shadow.camera.left = -96; // [NEW] 그림자 카메라의 서쪽 범위를 지정한다.
sunLight.shadow.camera.right = 96; // [NEW] 그림자 카메라의 동쪽 범위를 지정한다.
sunLight.shadow.camera.top = 96; // [NEW] 그림자 카메라의 북쪽 범위를 지정한다.
sunLight.shadow.camera.bottom = -96; // [NEW] 그림자 카메라의 남쪽 범위를 지정한다.
sunLight.shadow.bias = -0.0002; // [NEW] 복셀 표면의 그림자 아티팩트를 줄인다.
scene.add(sunLight); // [NEW] 방향성 빛을 장면에 추가한다.
scene.add(sunLight.target); // [NEW] 태양 그림자 중심이 플레이어를 따라가도록 광원 타겟을 장면에 포함한다.
const dayNightCycle = new DayNightCycle(scene, worldFog, hemisphereLight, sunLight); // [NEW] 시간에 따라 하늘색과 두 조명 밝기를 순환시킨다.
const cloudSystem = new CloudSystem(scene);

// [NEW] 청크 하나당 공유할 불투명·투명 재질을 만든다.
const atlas = createTextureAtlas(); // [NEW] 외부 이미지 없이 모든 블록 픽셀 무늬를 준비한다.
const opaqueMaterial = new MeshLambertMaterial({ map: atlas, vertexColors: true }); // [NEW] 불투명 표면에 아틀라스와 AO 정점색을 적용한다.
const transparentMaterial = new MeshLambertMaterial({ map: atlas, vertexColors: true, transparent: true, opacity: 0.82, depthWrite: false, alphaTest: 0.04 }); // [NEW] 물·유리·잎을 별도 알파 혼합 버퍼로 렌더링한다.
const waterTimeUniform = { value: 0 }; // [NEW] 물결 애니메이션 시간을 청크 재질 사이에서 공유한다.
transparentMaterial.onBeforeCompile = (shader) => {
  const vertexCommon = '#include <common>';
  const vertexProject = '#include <project_vertex>';
  const fragmentCommon = '#include <common>';
  const fragmentMap = '#include <map_fragment>';
  if (!shader.vertexShader.includes(vertexCommon) || !shader.vertexShader.includes(vertexProject) || !shader.fragmentShader.includes(fragmentCommon) || !shader.fragmentShader.includes(fragmentMap)) {
    throw new Error('물결 셰이더에 필요한 Three.js 셰이더 청크를 찾을 수 없습니다.');
  }
  shader.uniforms.uWaterTime = waterTimeUniform;
  shader.vertexShader = shader.vertexShader
    .replace(vertexCommon, `${vertexCommon}\nvarying vec3 vWaterWorldPosition;`)
    .replace(vertexProject, `${vertexProject}\nvWaterWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
  shader.fragmentShader = shader.fragmentShader
    .replace(fragmentCommon, `${fragmentCommon}\nvarying vec3 vWaterWorldPosition;\nuniform float uWaterTime;`)
    .replace(fragmentMap, `${fragmentMap}
    if (vMapUv.x > 0.25 && vMapUv.x < 0.5 && vMapUv.y > 0.25 && vMapUv.y < 0.5) {
      float waveA = sin((vWaterWorldPosition.x + vWaterWorldPosition.z * 0.37) * 0.9 - uWaterTime * 1.1);
      float waveB = sin((vWaterWorldPosition.z - vWaterWorldPosition.x * 0.29) * 0.72 + uWaterTime * 0.72);
      float wave = 0.5 + 0.25 * (waveA + waveB);
      float ripple = smoothstep(0.68, 0.92, wave);
      diffuseColor.rgb *= 0.94 + ripple * 0.12;
      diffuseColor.a = 0.88;
    }`);
};
transparentMaterial.customProgramCacheKey = () => 'voxel-water-ripple-v1';
const outlineBoxGeometry = new BoxGeometry(1.015, 1.015, 1.015); // [NEW] 블록 외곽보다 아주 조금 크게 타겟선을 만든다.
const targetOutline = new LineSegments(new EdgesGeometry(outlineBoxGeometry), new LineBasicMaterial({ color: 0x111111, depthWrite: false })); // [NEW] 표면을 가리지 않는 얇은 검은 외곽선이다.
outlineBoxGeometry.dispose(); // [NEW] 선 지오메트리 생성에만 쓴 원본 박스 버퍼를 해제한다.
targetOutline.visible = false; // [NEW] 조준할 블록이 없으면 외곽선을 숨긴다.
targetOutline.renderOrder = 2; // [NEW] 블록 표면을 그린 뒤 외곽선을 렌더링한다.
scene.add(targetOutline); // [NEW] 조준 타겟 외곽선을 장면에 한 번만 추가한다.

// [NEW] 16x64x16 청크 데이터와 메시 오브젝트를 월드 좌표 키로 관리한다.
const world = new World(startSelection.identity.numericSeed, RENDER_DISTANCE_CHUNKS); // [NEW] 선택한 사용자 시드의 지형과 6청크 시야 반경을 준비한다.
world.restoreBlockDeltas(startSelection.savedWorld?.chunks ?? []); // [NEW] 절차 청크가 생성되기 전에 저장된 블록 편집을 등록한다.
const workerCount = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
const chunkWorkers = new MeshWorkerPool(workerCount);
let workerFallbackMode = !chunkWorkers.isAvailable;
let workerFallbackMessage: string | null = workerFallbackMode ? 'Web Worker를 사용할 수 없습니다.' : null;
let chunkProcessingError: string | null = null;
const fallbackGenerationRequests: ChunkGenerationRequest[] = [];
const fallbackMeshKeys = new Set<string>();
if (workerFallbackMode) {
  console.warn(workerFallbackMessage);
}
interface ChunkRenderObjects { // [NEW] 생성된 청크의 GPU 메시 참조를 기록한다.
  opaque?: Mesh; // [NEW] 불투명 표면 메시가 있을 때 참조한다.
  transparent?: Mesh; // [NEW] 투명 표면 메시가 있을 때 참조한다.
} // [NEW] 청크 메시 참조 타입을 끝낸다.
const renderObjectsByChunkKey = new Map<string, ChunkRenderObjects>(); // [NEW] 청크 리메싱과 언로드 시 기존 메시를 찾는다.

// [NEW] 카메라와 플레이어를 지표 또는 수면 위에 배치한다.
const spawnX = CHUNK_WIDTH / 2 + 0.5; // [NEW] 시작 청크 중앙의 블록 중심에 플레이어를 둔다.
const spawnZ = CHUNK_DEPTH / 2 + 0.5; // [NEW] 시작 청크 중앙의 블록 중심에 플레이어를 둔다.
const startSurfaceY = world.getSurfaceHeight(Math.floor(spawnX), Math.floor(spawnZ)); // [NEW] 플레이어가 서 있을 지표 높이를 월드 시드로 조회한다.
const spawnY = Math.max(SEA_LEVEL, startSurfaceY) + 0.01; // [NEW] 물속 시작을 피하고 지면과 겹치지 않게 발을 놓는다.
const savedPlayer = startSelection.savedWorld?.player; // [NEW] 저장 월드의 플레이어 포즈와 핫바 상태를 읽는다.
const hasValidSavedPosition = savedPlayer !== undefined && savedPlayer.y >= 0 && savedPlayer.y < CHUNK_HEIGHT;
const initialPlayerX = hasValidSavedPosition && savedPlayer ? savedPlayer.x : spawnX;
const initialPlayerY = hasValidSavedPosition && savedPlayer ? savedPlayer.y : spawnY;
const initialPlayerZ = hasValidSavedPosition && savedPlayer ? savedPlayer.z : spawnZ;
const camera = new PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, CHUNK_WIDTH * RENDER_DISTANCE_CHUNKS * 2); // [NEW] 청크 시야 거리에 맞춘 원근 카메라를 만든다.
renderDistanceInput.value = String(world.renderDistanceChunks);
renderDistanceValue.textContent = String(world.renderDistanceChunks);
function handleRenderDistanceInput(): void {
  const distance = Number(renderDistanceInput.value);
  world.setRenderDistanceChunks(distance);
  camera.far = CHUNK_WIDTH * distance * 2;
  camera.updateProjectionMatrix();
  worldFog.near = CHUNK_WIDTH * Math.min(FOG_START_CHUNKS, distance * 0.6);
  worldFog.far = CHUNK_WIDTH * distance;
  renderDistanceValue.textContent = String(distance);
}
renderDistanceInput.addEventListener('input', handleRenderDistanceInput);

// [NEW] 브라우저 화면 크기에 맞춘 GPU 렌더러를 만든다.
const renderer = new WebGLRenderer({ antialias: false }); // [NEW] 픽셀 월드의 또렷한 블록 경계를 유지한다.
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // [NEW] 고해상도 화면의 과도한 픽셀 비용을 제한한다.
renderer.setSize(window.innerWidth, window.innerHeight); // [NEW] 초기 캔버스 크기를 창에 맞춘다.
renderer.outputColorSpace = SRGBColorSpace; // [NEW] 텍스처 색상을 브라우저에 자연스럽게 표시한다.
renderer.shadowMap.enabled = true; // [NEW] 태양광 그림자 버퍼를 켠다.
renderer.shadowMap.type = PCFSoftShadowMap; // [NEW] 픽셀 가장자리는 유지하면서 그림자만 자연스럽게 완화한다.
gameContainer.appendChild(renderer.domElement); // [NEW] WebGL 캔버스를 게임 화면에 추가한다.

// [NEW] 플레이어 발 AABB의 어느 모서리가 받치고 있어도 실제 지면 재질을 찾는다.
function getFootstepBlock(worldX: number, worldY: number, worldZ: number): BlockId { // [NEW] 발소리용 지지 블록을 월드 좌표에서 찾는다.
  const supportY = Math.floor(worldY - 0.05); // [NEW] 발 위치 바로 아래의 복셀 층을 검사한다.
  const halfWidth = PLAYER_WIDTH * 0.5 - PLAYER_COLLISION_EPSILON; // [NEW] 물리 AABB와 같은 폭 경계를 사용한다.
  const minimumX = Math.floor(worldX - halfWidth); // [NEW] 발 AABB 서쪽 모서리의 블록 좌표다.
  const maximumX = Math.floor(worldX + halfWidth); // [NEW] 발 AABB 동쪽 모서리의 블록 좌표다.
  const minimumZ = Math.floor(worldZ - halfWidth); // [NEW] 발 AABB 북쪽 모서리의 블록 좌표다.
  const maximumZ = Math.floor(worldZ + halfWidth); // [NEW] 발 AABB 남쪽 모서리의 블록 좌표다.
  for (let blockZ = minimumZ; blockZ <= maximumZ; blockZ += 1) { // [NEW] 발 폭에 걸치는 앞뒤 블록을 확인한다.
    for (let blockX = minimumX; blockX <= maximumX; blockX += 1) { // [NEW] 발 폭에 걸치는 좌우 블록을 확인한다.
      const blockId = world.getBlockAt(blockX, supportY, blockZ); // [NEW] 각 발 모서리 아래 블록 ID를 읽는다.
      if (blockId !== BlockId.Air && blockId !== BlockId.Water) { // [NEW] 실제 발판이 되는 고체 재질만 선택한다.
        return blockId; // [NEW] 첫 번째 유효한 지지 블록의 재질을 반환한다.
      } // [NEW] 고체 발판 검사를 끝낸다.
    } // [NEW] x축 발판 검색을 끝낸다.
  } // [NEW] z축 발판 검색을 끝낸다.
  throw new Error(`발소리 위치에서 지지 블록을 찾을 수 없습니다: (${worldX}, ${worldY}, ${worldZ})`); // [NEW] 물리 접촉과 지형 데이터가 불일치하면 오류를 드러낸다.
} // [NEW] 발판 재질 조회를 끝낸다.

// [NEW] PointerLock 입력을 시작 청크 중심의 플레이어 몸체에 연결한다.
const sounds = new SoundEffects(); // [NEW] 블록 상호작용과 지상 발걸음 효과음을 준비한다.
const vitals = new PlayerVitals();
const controller = new PlayerController(camera, renderer.domElement, world, initialPlayerX, initialPlayerY, initialPlayerZ, (worldX, worldY, worldZ) => { // [NEW] 실제 이동 발걸음을 블록 재질 음향에 연결한다.
  const groundBlock = getFootstepBlock(worldX, worldY, worldZ); // [NEW] 발 AABB를 받치는 실제 블록 재질을 조회한다.
  sounds.playFootstep(groundBlock); // [NEW] 재질별 지상 발소리를 합성한다.
}, (fallDistance) => { // [NEW] 긴 낙하가 착지한 뒤에만 생존 피해를 적용한다.
  applyPlayerDamage(Math.max(1, Math.floor((fallDistance - 3) * 2)));
}); // [NEW] 플레이어 이동과 낙하 피해를 연결한다.
if (savedPlayer && hasValidSavedPosition) { // [NEW] 저장 위치가 월드 높이 안에 있을 때 시선 각도까지 복원한다.
  controller.restorePose({ x: savedPlayer.x, y: savedPlayer.y, z: savedPlayer.z, yaw: savedPlayer.yaw, pitch: savedPlayer.pitch }); // [NEW] 저장된 위치와 yaw·pitch를 플레이어에 반영한다.
} // [NEW] 저장 시선 복원을 끝낸다.
const inventory = new Inventory(); // [NEW] 시작 또는 복원한 36칸 아이템 인벤토리를 준비한다. // [NEW]
if (savedPlayer) { // [NEW] 저장된 월드에 인벤토리 상태가 있는지 확인한다. // [NEW]
  inventory.restore(savedPlayer.inventory); // [NEW] 플레이어가 모은 블록과 핫바 스택을 이어서 불러온다. // [NEW]
} // [NEW] 인벤토리 복원을 끝낸다. // [NEW]
let inventoryUi: InventoryUi | null = null; // [NEW] HUD 입력 차단이 생성 뒤 UI 상태를 조회하도록 둔다. // [NEW]
const hud = new Hud(gameContainer, renderer.domElement, inventory, () => requestSave(), () => inventoryUi?.isOpen ?? false); // [NEW] 실제 아이템 핫바와 저장·메뉴 입력 상태를 연결한다.
hud.updateVitals(vitals.healthPoints, vitals.hungerPoints);
if (savedPlayer) { // [NEW] 저장된 핫바 슬롯이 있는지 확인한다.
  hud.setSelectedHotbarIndex(savedPlayer.hotbarIndex); // [NEW] 선택한 블록 슬롯을 이어서 사용한다.
} // [NEW] 핫바 복원을 끝낸다.
inventoryUi = new InventoryUi(inventory, () => hud.selectedHotbarIndex, (index) => hud.selectHotbarIndex(index), () => { // [NEW] 슬롯 교환과 제작 결과를 핫바·저장에 반영한다. // [NEW]
  hud.refreshHotbar(); // [NEW] 바뀐 아이템 스택을 핫바에 표시한다. // [NEW]
  inventoryUi?.refresh(); // [NEW] 인벤토리 패널의 수량도 최신 상태로 갱신한다. // [NEW]
  requestSave(); // [NEW] 아이템 이동과 제작 결과를 IndexedDB에 저장한다. // [NEW]
}, () => { // [NEW] 인벤토리를 여는 동안 마우스와 이동 입력을 잠근다. // [NEW]
  controller.setInputEnabled(false); // [NEW] UI 조작 중 WASD 이동을 막는다. // [NEW]
  if (document.pointerLockElement === renderer.domElement) { // [NEW] 잠금된 포인터를 UI에서 사용할 수 있게 해제한다. // [NEW]
    document.exitPointerLock(); // [NEW] 브라우저 커서를 복구한다. // [NEW]
  } // [NEW] 포인터 잠금 해제를 끝낸다. // [NEW]
}, () => {
  controller.setInputEnabled(true);
  hud.setPointerLocked(controller.isPointerLocked);
}); // [NEW] 메뉴를 닫은 뒤 재개 메뉴에서 플레이를 이어가게 한다.
const viewModel = new FirstPersonViewModel(camera, atlas); // [NEW] 카메라 오른쪽 아래에 손과 블록 모델을 붙인다.
scene.add(camera); // [NEW] 카메라 자식인 1인칭 모델을 장면 렌더 순회에 포함한다.
let displayedViewModelItem = hud.selectedItemId;
let displayedOffhandItem = inventory.getOffhandSlot()?.itemId ?? null;
viewModel.setSelectedItems(displayedViewModelItem, displayedOffhandItem);
const playerAvatar = new Group();
const avatarSkinMaterial = new MeshLambertMaterial({ color: 0xd2ad8b });
const avatarShirtMaterial = new MeshLambertMaterial({ color: 0x397d9b });
const avatarPantsMaterial = new MeshLambertMaterial({ color: 0x354c73 });
const avatarMaterials = [avatarSkinMaterial, avatarShirtMaterial, avatarPantsMaterial];
const avatarParts: Mesh[] = [];
const playerAvatarHead = new Mesh(new BoxGeometry(0.32, 0.32, 0.32), avatarSkinMaterial);
playerAvatarHead.position.set(0, 1.62, 0);
const avatarTorso = new Mesh(new BoxGeometry(0.4, 0.62, 0.22), avatarShirtMaterial);
avatarTorso.position.set(0, 1.12, 0);
const avatarLeftArm = new Mesh(new BoxGeometry(0.14, 0.62, 0.14), avatarShirtMaterial);
avatarLeftArm.position.set(-0.27, 1.1, 0);
const avatarRightArm = new Mesh(new BoxGeometry(0.14, 0.62, 0.14), avatarShirtMaterial);
avatarRightArm.position.set(0.27, 1.1, 0);
const avatarLeftLeg = new Mesh(new BoxGeometry(0.18, 0.56, 0.19), avatarPantsMaterial);
avatarLeftLeg.position.set(-0.105, 0.28, 0);
const avatarRightLeg = new Mesh(new BoxGeometry(0.18, 0.56, 0.19), avatarPantsMaterial);
avatarRightLeg.position.set(0.105, 0.28, 0);
avatarParts.push(playerAvatarHead, avatarTorso, avatarLeftArm, avatarRightArm, avatarLeftLeg, avatarRightLeg);
playerAvatar.add(...avatarParts);
playerAvatar.visible = false;
scene.add(playerAvatar);
const itemEntities = new ItemEntityManager(scene, world, atlas, (itemId) => { // [NEW] 월드 드롭이 닿았을 때 실제 인벤토리로 픽업한다. // [NEW]
  if (inventory.addItem(itemId, 1) !== 0) { // [NEW] 인벤토리 공간이 없으면 드롭을 월드에 남긴다. // [NEW]
    return false; // [NEW] 미수용 아이템을 삭제하지 않는다. // [NEW]
  } // [NEW] 픽업 수용 여부를 끝낸다. // [NEW]
  hud.refreshHotbar(); // [NEW] 핫바 아이콘과 수량을 즉시 갱신한다. // [NEW]
  inventoryUi?.refresh(); // [NEW] 메뉴가 열려 있으면 보관 칸도 갱신한다. // [NEW]
  return true; // [NEW] 아이템 엔티티에 픽업 성공을 알린다. // [NEW]
}, () => requestSave()); // [NEW] 픽업된 아이템과 제거된 드롭을 함께 저장한다. // [NEW]
itemEntities.restore(startSelection.savedWorld?.items ?? []); // [NEW] 저장된 드롭 엔티티의 위치와 속도를 복원한다. // [NEW]
let deathCountdownSeconds = 0;
let deathSequenceActive = false;
let gameplayStarted = false;
const mobEntities = new CreatureSystem(scene, world, (directionX, directionZ, damage) => {
  applyPlayerDamage(damage, directionX, directionZ);
}, (dropId, x, y, z) => {
  itemEntities.spawn(dropId, x, y, z);
  requestSave();
}, (chunkKeys) => {
  rebuildEditedChunks(chunkKeys);
  requestSave();
});
function beginDeathSequence(): void {
  if (deathSequenceActive) {
    return;
  }
  deathSequenceActive = true;
  deathCountdownSeconds = 2.5;
  controller.setInputEnabled(false);
  if (document.pointerLockElement === renderer.domElement) {
    document.exitPointerLock();
  }
  hud.setDead(true);
}
function applyPlayerDamage(damage: number, directionX = 0, directionZ = 0): void {
  if (!vitals.takeDamage(damage)) {
    return;
  }
  hud.updateVitals(vitals.healthPoints, vitals.hungerPoints);
  if (vitals.isDead) {
    beginDeathSequence();
    return;
  }
  if (directionX !== 0 || directionZ !== 0) {
    controller.applyKnockback(directionX, directionZ, 5, 3.8);
  }
}
function refreshHeldItemModels(): void {
  const mainHandItem = hud.selectedItemId;
  const offhandItem = inventory.getOffhandSlot()?.itemId ?? null;
  if (displayedViewModelItem === mainHandItem && displayedOffhandItem === offhandItem) {
    return;
  }
  displayedViewModelItem = mainHandItem;
  displayedOffhandItem = offhandItem;
  viewModel.setSelectedItems(mainHandItem, offhandItem);
}

function eatSelectedFood(): boolean {
  const mainHandSlot = inventory.getHotbarSlot(hud.selectedHotbarIndex);
  const offhandSlot = inventory.getOffhandSlot();
  const isFood = (itemId: number | CraftItemId): itemId is CraftItemId.RawMeat | CraftItemId.RottenFlesh => itemId === CraftItemId.RawMeat || itemId === CraftItemId.RottenFlesh;
  const usingOffhand = !(mainHandSlot && isFood(mainHandSlot.itemId)) && Boolean(offhandSlot && isFood(offhandSlot.itemId));
  const slot = usingOffhand ? offhandSlot : mainHandSlot;
  if (!slot || !isFood(slot.itemId)) {
    return false;
  }
  const consumed = usingOffhand ? inventory.consumeOffhandItem(slot.itemId, 1) : inventory.consumeItem(slot.itemId, 1, hud.selectedHotbarIndex);
  if (!consumed) {
    throw new Error('선택한 음식 아이템을 허기 회복에 사용하지 못했습니다.');
  }
  vitals.eat(slot.itemId === CraftItemId.RawMeat ? 6 : 3);
  hud.refreshHotbar();
  inventoryUi?.refresh();
  refreshHeldItemModels();
  hud.updateVitals(vitals.healthPoints, vitals.hungerPoints);
  requestSave();
  return true;
}

const handleGameplayHotkeys = (event: KeyboardEvent): void => {
  if ((event.code !== 'KeyQ' && event.code !== 'KeyF') || event.repeat || !controller.isPointerLocked || inventoryUi?.isOpen || vitals.isDead) {
    return;
  }
  event.preventDefault();
  if (event.code === 'KeyF') {
    inventory.swapHotbarWithOffhand(hud.selectedHotbarIndex);
    hud.refreshHotbar();
    inventoryUi?.refresh();
    refreshHeldItemModels();
    requestSave();
    return;
  }
  const slot = inventory.getHotbarSlot(hud.selectedHotbarIndex);
  if (!slot) {
    return;
  }
  const playerPosition = controller.position;
  const forwardX = -Math.sin(controller.yawRadians) * Math.cos(controller.pitchRadians);
  const forwardY = Math.sin(controller.pitchRadians);
  const forwardZ = -Math.cos(controller.yawRadians) * Math.cos(controller.pitchRadians);
  if (!inventory.consumeItem(slot.itemId, 1, hud.selectedHotbarIndex)) {
    throw new Error('선택한 아이템을 버릴 때 인벤토리 수량을 차감하지 못했습니다.');
  }
  itemEntities.spawn(slot.itemId, playerPosition.x + forwardX * 0.8, playerPosition.y + 1.1 + forwardY * 0.8, playerPosition.z + forwardZ * 0.8);
  hud.refreshHotbar();
  inventoryUi?.refresh();
  refreshHeldItemModels();
  requestSave();
};
document.addEventListener('keydown', handleGameplayHotkeys);
const blockParticles = new BlockParticles(scene); // [NEW] 파괴 시 재사용 버퍼로 픽셀 파편을 방출한다.
const handleContextMenu = (event: MouseEvent): void => event.preventDefault(); // [NEW] 우클릭 브라우저 메뉴를 차단할 핸들러를 보관한다.
window.addEventListener('contextmenu', handleContextMenu); // [NEW] 게임 화면에서 우클릭 브라우저 메뉴가 조작을 가리지 않게 한다.

// [NEW] 자동 저장은 플레이어 상태와 수정 청크 델타만 2초 간격으로 기록한다.
const autosaveTimer = window.setInterval(requestSave, 2000); // [NEW] 탭이 갑자기 닫혀도 최근 위치와 블록 변경을 보존한다.

// [NEW] 화면이 백그라운드로 가거나 탭이 닫힐 때 마지막 스냅샷을 요청한다.
function handleDocumentVisibilityChange(): void { // [NEW] 브라우저가 페이지를 숨기기 직전에 상태를 저장한다.
  if (document.visibilityState === 'hidden') { // [NEW] 활성 상태 변경은 저장하지 않고 숨김 상태만 처리한다.
    requestSave(); // [NEW] 주기 저장 사이의 최신 위치·시선·선택을 기록한다.
  } // [NEW] 페이지 가시성 검사를 끝낸다.
} // [NEW] 가시성 변경 핸들러를 끝낸다.
document.addEventListener('visibilitychange', handleDocumentVisibilityChange); // [NEW] 탭 전환 직전 저장 이벤트를 연결한다.

// [NEW] 플레이어 상태와 수정 청크만 복사해 IndexedDB 저장 요청을 만든다.
function createSaveSnapshot(): { seed: string; player: PlayerSaveState; chunks: ReturnType<World['getBlockDeltas']>; items: ReturnType<ItemEntityManager['getSaveState']> } { // [NEW] 인벤토리·드롭·수정 델타만 저장한다. // [NEW]
  const pose: PlayerPose = controller.getSavePose(); // [NEW] 위치와 yaw·pitch를 읽는다.
  const player: PlayerSaveState = { ...pose, hotbarIndex: hud.selectedHotbarIndex, inventory: inventory.getSnapshot() }; // [NEW] 선택 핫바와 전체 아이템 스택을 저장한다. // [NEW]
  return { seed: startSelection.identity.key, player, chunks: world.getBlockDeltas(), items: itemEntities.getSaveState() }; // [NEW] 현재 월드 키·희소 델타·물리 드롭을 반환한다. // [NEW]
} // [NEW] 저장 스냅샷 생성을 끝낸다.

// [NEW] 저장 성공은 표시하고 실패는 사용자와 개발자에게 분명히 보고한다.
function requestSave(): void { // [NEW] 주기·페이지 숨김·월드 편집·핫바 변경이 공유하는 저장 경로다.
  const snapshot = createSaveSnapshot(); // [NEW] 비동기 큐에 넣기 전에 현재 상태를 복사한다.
  saveStatusElement.classList.remove('is-error'); // [NEW] 새 요청이 시작되면 지난 오류 강조를 지운다.
  saveStatusElement.textContent = '저장 중...'; // [NEW] 현재 저장 상태를 표시한다.
  void saveSystem.save(snapshot).then(() => { // [NEW] IndexedDB commit이 완료된 뒤 성공을 표시한다.
    saveStatusElement.textContent = `저장됨 · ${new Date().toLocaleTimeString()}`; // [NEW] 마지막 저장 시각을 사용자에게 보여준다.
  }).catch((error: unknown) => { // [NEW] 실패를 숨기지 않고 상태 UI에 보고한다.
    const message = error instanceof Error ? error.message : String(error); // [NEW] 비표준 오류도 문구로 변환한다.
    saveStatusElement.textContent = `저장 실패: ${message}`; // [NEW] 저장되지 않은 상태임을 분명히 알린다.
    saveStatusElement.classList.add('is-error'); // [NEW] 오류 강조 스타일을 적용한다.
    console.error('월드 저장에 실패했습니다.', error); // [NEW] 디버깅 가능한 원본 오류를 남긴다.
  }); // [NEW] IndexedDB 요청 완료 처리를 끝낸다.
} // [NEW] 저장 요청 함수를 끝낸다.

requestSave(); // [NEW] 새 월드 시작 위치나 복원된 상태를 즉시 저장한다.

// [NEW] 이전 청크 메시를 장면과 GPU에서 제거한다.
function removeChunkRenderObjects(chunkKey: string): void { // [NEW] 리메싱과 청크 언로드에 같은 정리 경로를 사용한다.
  const renderObjects = renderObjectsByChunkKey.get(chunkKey); // [NEW] 청크 키에 해당하는 메시 참조를 찾는다.
  if (!renderObjects) { // [NEW] 아직 메시가 없는 청크인지 확인한다.
    return; // [NEW] 제거할 객체가 없으면 작업을 끝낸다.
  } // [NEW] 메시 참조 검사를 끝낸다.
  if (renderObjects.opaque) { // [NEW] 불투명 메시가 만들어졌는지 확인한다.
    scene.remove(renderObjects.opaque); // [NEW] 오래된 불투명 메시를 장면에서 제거한다.
    renderObjects.opaque.geometry.dispose(); // [NEW] 더 이상 쓰지 않는 GPU 지오메트리를 해제한다.
  } // [NEW] 불투명 메시 정리를 끝낸다.
  if (renderObjects.transparent) { // [NEW] 투명 메시가 만들어졌는지 확인한다.
    scene.remove(renderObjects.transparent); // [NEW] 오래된 투명 메시를 장면에서 제거한다.
    renderObjects.transparent.geometry.dispose(); // [NEW] 더 이상 쓰지 않는 GPU 지오메트리를 해제한다.
  } // [NEW] 투명 메시 정리를 끝낸다.
  renderObjectsByChunkKey.delete(chunkKey); // [NEW] 제거한 메시의 맵 참조를 없앤다.
} // [NEW] 청크 메시 정리 함수를 끝낸다.

let gameDisposed = false;
const pendingMeshKeys = new Set<string>();

function reportChunkWorkerFailure(operation: string, error: unknown): void {
  if (gameDisposed) {
    return;
  }
  if (!workerFallbackMode) {
    const message = error instanceof Error ? error.message : String(error);
    workerFallbackMode = true;
    workerFallbackMessage = `${operation}: ${message}`;
    console.warn(`${workerFallbackMessage} 메인 스레드 복구 모드로 전환합니다.`, error);
    chunkWorkers.dispose();
  }
}

function reportChunkProcessingError(operation: string, error: unknown): void {
  const message = error instanceof Error ? error.message : String(error);
  chunkProcessingError = `${operation}: ${message}`;
  console.error(chunkProcessingError, error);
}

function installChunkMesh(chunkKey: string, meshData: ChunkMeshBufferData): void {
  const opaqueGeometry = createGeometryFromBuffers(meshData.opaque);
  const transparentGeometry = createGeometryFromBuffers(meshData.transparent);
  const renderObjects: ChunkRenderObjects = {};
  if (opaqueGeometry.getAttribute('position').count > 0) {
    const opaqueMesh = new Mesh(opaqueGeometry, opaqueMaterial);
    opaqueMesh.renderOrder = 0;
    opaqueMesh.castShadow = true;
    opaqueMesh.receiveShadow = true;
    renderObjects.opaque = opaqueMesh;
  } else {
    opaqueGeometry.dispose();
  }
  if (transparentGeometry.getAttribute('position').count > 0) {
    const transparentMesh = new Mesh(transparentGeometry, transparentMaterial);
    transparentMesh.renderOrder = 1;
    transparentMesh.castShadow = true;
    transparentMesh.receiveShadow = true;
    renderObjects.transparent = transparentMesh;
  } else {
    transparentGeometry.dispose();
  }
  removeChunkRenderObjects(chunkKey);
  if (renderObjects.opaque) {
    scene.add(renderObjects.opaque);
  }
  if (renderObjects.transparent) {
    scene.add(renderObjects.transparent);
  }
  if (renderObjects.opaque || renderObjects.transparent) {
    renderObjectsByChunkKey.set(chunkKey, renderObjects);
  }
}

function requestChunkMesh(chunkKey: string): void {
  if (gameDisposed) {
    return;
  }
  if (workerFallbackMode) {
    fallbackMeshKeys.add(chunkKey);
    return;
  }
  if (pendingMeshKeys.has(chunkKey)) {
    return;
  }
  const chunk = world.getChunk(chunkKey); // [NEW] 현재 월드에 청크가 아직 존재하는지 확인한다.
  if (!chunk) { // [NEW] 언로드된 청크가 오래된 dirty 큐에 남았는지 확인한다.
    return; // [NEW] 존재하지 않는 청크는 다시 메싱하지 않는다.
  } // [NEW] 청크 존재 확인을 끝낸다.
  const revision = world.getChunkRevision(chunkKey);
  if (revision === undefined) {
    throw new Error(`메시 대상 청크의 버전을 찾을 수 없습니다: ${chunkKey}`);
  }
  const snapshots: ChunkSnapshot[] = [];
  for (let offsetZ = -1; offsetZ <= 1; offsetZ += 1) {
    for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
      const neighborKey = getChunkKey(chunk.chunkX + offsetX, chunk.chunkZ + offsetZ);
      const neighbor = world.getChunk(neighborKey);
      if (neighbor) {
        snapshots.push({ chunkX: neighbor.chunkX, chunkZ: neighbor.chunkZ, data: neighbor.data });
      }
    }
  }
  pendingMeshKeys.add(chunkKey);
  void chunkWorkers.mesh(chunkKey, snapshots).then((meshData) => {
    if (gameDisposed || world.getChunk(chunkKey) !== chunk || world.getChunkRevision(chunkKey) !== revision) {
      if (!gameDisposed && workerFallbackMode && world.getChunk(chunkKey)?.dirty) {
        fallbackMeshKeys.add(chunkKey);
      }
      return;
    }
    installChunkMesh(chunkKey, meshData);
    world.markChunkClean(chunkKey, revision);
  }).catch((error: unknown) => {
    reportChunkWorkerFailure('청크 메시 처리 실패', error);
    fallbackMeshKeys.add(chunkKey);
  }).finally(() => {
    pendingMeshKeys.delete(chunkKey);
    if (!gameDisposed && world.getChunk(chunkKey)?.dirty) {
      if (workerFallbackMode) {
        fallbackMeshKeys.add(chunkKey);
      } else {
        requestChunkMesh(chunkKey);
      }
    }
  });
}

// [NEW] 재사용 DDA 결과와 방향 벡터로 조준 상태를 매 프레임 갱신한다.
const rayDirection = new Vector3(); // [NEW] 카메라가 바라보는 방향을 프레임마다 재사용한다.
const rayHit = createVoxelRayHit(); // [NEW] DDA가 매 프레임 갱신할 타겟 저장소다.
let hasRayHit = false; // [NEW] 마지막 레이에서 블록을 찾았는지 보관한다.
function updateRaycastTarget(): boolean { // [NEW] 조준 블록 좌표와 외곽선을 함께 갱신한다.
  camera.getWorldDirection(rayDirection); // [NEW] 현재 1인칭 카메라의 월드 방향을 scratch 벡터에 기록한다.
  hasRayHit = raycastVoxels(camera.position, rayDirection, world, rayHit); // [NEW] 도달 거리 안의 첫 블록을 DDA로 찾는다.
  targetOutline.visible = hasRayHit; // [NEW] 유효한 타겟이 있을 때만 와이어프레임을 표시한다.
  if (hasRayHit) { // [NEW] 타겟 블록 중심에 외곽선을 배치한다.
    targetOutline.position.set(rayHit.blockPosition.x + 0.5, rayHit.blockPosition.y + 0.5, rayHit.blockPosition.z + 0.5); // [NEW] 같은 위치 벡터를 재사용해 외곽선을 이동한다.
  } // [NEW] 타겟 표시 갱신을 끝낸다.
  return hasRayHit; // [NEW] 클릭 핸들러도 최신 레이 결과를 사용할 수 있게 반환한다.
} // [NEW] 타겟 레이캐스트 갱신을 끝낸다.

function rebuildEditedChunks(chunkKeys: readonly string[]): void {
  for (const chunkKey of chunkKeys) { // [NEW] 편집으로 dirty 된 로드 청크를 순서대로 처리한다.
    const chunk = world.getChunk(chunkKey); // [NEW] 청크가 편집 직전에 언로드됐는지 확인한다.
    if (chunk?.dirty) { // [NEW] 실제 변경된 청크만 새 메시로 교체한다.
      requestChunkMesh(chunkKey);
    } // [NEW] 현재 청크 리메싱 조건을 끝낸다.
  } // [NEW] 인접 청크 즉시 갱신을 끝낸다.
}

let miningActive = false;
let miningTargetKey: string | null = null;
let miningElapsedSeconds = 0;

function resetMining(): void {
  miningActive = false;
  miningTargetKey = null;
  miningElapsedSeconds = 0;
}

function getBlockDrop(blockId: BlockId): BlockId | CraftItemId {
  if (blockId === BlockId.CoalOre) return CraftItemId.Coal;
  if (blockId === BlockId.IronOre) return CraftItemId.RawIron;
  if (blockId === BlockId.DiamondOre) return CraftItemId.Diamond;
  return blockId;
}

function breakTargetBlock(): void {
  const blockX = rayHit.blockPosition.x;
  const blockY = rayHit.blockPosition.y;
  const blockZ = rayHit.blockPosition.z;
  const blockId = rayHit.blockId;
  if (blockId === BlockId.Bedrock) {
    return;
  }
  const affectedChunks = world.setBlockAt(blockX, blockY, blockZ, BlockId.Air);
  if (affectedChunks.length === 0) {
    return;
  }
  sounds.playBreak(blockId);
  blockParticles.burst(blockX + 0.5, blockY + 0.5, blockZ + 0.5, blockId);
  if (blockId !== BlockId.Water) {
    itemEntities.spawn(getBlockDrop(blockId), blockX + 0.5, blockY + 0.5, blockZ + 0.5);
  }
  rebuildEditedChunks(affectedChunks);
  requestSave();
}

function updateMining(deltaSeconds: number): void {
  if (!miningActive) {
    return;
  }
  if (!controller.isPointerLocked || inventoryUi?.isOpen || hud.isPauseMenuOpen || vitals.isDead || !updateRaycastTarget() || rayHit.blockId === BlockId.Bedrock) {
    resetMining();
    return;
  }
  const targetKey = `${rayHit.blockPosition.x},${rayHit.blockPosition.y},${rayHit.blockPosition.z}`;
  if (miningTargetKey !== targetKey) {
    miningTargetKey = targetKey;
    miningElapsedSeconds = 0;
  }
  miningElapsedSeconds += deltaSeconds;
  const miningDuration = rayHit.blockId === BlockId.Leaves ? 0.15 : rayHit.blockId === BlockId.Dirt || rayHit.blockId === BlockId.Sand || rayHit.blockId === BlockId.Snow ? 0.24 : 0.48;
  if (miningElapsedSeconds >= miningDuration) {
    breakTargetBlock();
    miningTargetKey = null;
    miningElapsedSeconds = 0;
  }
}

// [NEW] 좌클릭 파괴와 우클릭 설치를 조준 블록의 면 법선으로 처리한다.
function handleBlockMouseDown(event: MouseEvent): void { // [NEW] 포인터 잠금 중에만 월드 블록 편집을 허용한다.
  if (event.button === 0 || event.button === 2) { // [NEW] 캔버스의 첫 사용자 입력을 오디오 잠금 해제에도 쓴다.
    sounds.unlock(); // [NEW] 브라우저 자동재생 정책 안에서 이후 효과음을 재생할 수 있게 한다.
  } // [NEW] 오디오 제스처 연결을 끝낸다.
  if (!controller.isPointerLocked || (event.button !== 0 && event.button !== 2) || vitals.isDead) { // [NEW] 게임 시작 클릭과 다른 버튼은 편집하지 않는다.
    return; // [NEW] 편집 대상이 아닌 마우스 입력을 무시한다.
  } // [NEW] 편집 입력 조건을 끝낸다.
  if (inventoryUi?.isOpen) { // [NEW] 인벤토리 메뉴 위에서 블록을 편집하지 않게 한다. // [NEW]
    return; // [NEW] 메뉴가 열려 있으면 월드 클릭 처리를 중단한다. // [NEW]
  } // [NEW] 인벤토리 입력 게이트를 끝낸다. // [NEW]
  event.preventDefault(); // [NEW] 캔버스의 기본 선택 동작과 우클릭 메뉴를 막는다.
  viewModel.swing(); // [NEW] 블록 편집 클릭 때 팔과 손에 스윙 애니메이션을 준다.
  if (event.button === 0) {
    camera.getWorldDirection(rayDirection);
    if (mobEntities.tryHit(camera.position, rayDirection)) {
      return;
    }
    if (!updateRaycastTarget() || rayHit.blockId === BlockId.Bedrock) {
      return;
    }
    miningActive = true;
    miningTargetKey = `${rayHit.blockPosition.x},${rayHit.blockPosition.y},${rayHit.blockPosition.z}`;
    miningElapsedSeconds = 0;
    return;
  }
  if (eatSelectedFood()) {
    return;
  }
  const selectedStack = inventory.getHotbarSlot(hud.selectedHotbarIndex);
  const offhandStack = inventory.getOffhandSlot();
  if (selectedStack?.itemId === CraftItemId.CraftingTable || offhandStack?.itemId === CraftItemId.CraftingTable) {
    inventoryUi?.open();
    return;
  }
  if (!updateRaycastTarget()) { // [NEW] 현재 바라보는 블록이 있는지 즉시 다시 검사한다.
    return; // [NEW] 허공 클릭은 월드를 변경하지 않는다.
  } // [NEW] 타겟 유효성 검사를 끝낸다.
  const blockX = rayHit.blockPosition.x; // [NEW] 타겟 블록의 월드 x 좌표다.
  const blockY = rayHit.blockPosition.y; // [NEW] 타겟 블록의 월드 y 좌표다.
  const blockZ = rayHit.blockPosition.z; // [NEW] 타겟 블록의 월드 z 좌표다.
  const adjacentX = blockX + rayHit.normal.x; // [NEW] 맞은 면 법선 바깥의 인접 블록 x다.
  const adjacentY = blockY + rayHit.normal.y; // [NEW] 맞은 면 법선 바깥의 인접 블록 y다.
  const adjacentZ = blockZ + rayHit.normal.z; // [NEW] 맞은 면 법선 바깥의 인접 블록 z다.
  if (rayHit.normal.lengthSq() === 0 || world.getBlockAt(adjacentX, adjacentY, adjacentZ) !== BlockId.Air) { // [NEW] 면 정보가 없거나 설치 칸이 비어 있지 않으면 중단한다.
    return; // [NEW] 기존 블록이나 수면을 실수로 덮어쓰지 않는다.
  } // [NEW] 인접 칸 유효성 검사를 끝낸다.
  if (controller.intersectsBlock(adjacentX, adjacentY, adjacentZ)) { // [NEW] 플레이어 AABB와 겹치는 위치에는 블록을 놓지 않는다.
    return; // [NEW] 플레이어가 새 블록 안에 끼이는 것을 막는다.
  } // [NEW] 플레이어 겹침 검사를 끝낸다.
  const useOffhandBlock = !(selectedStack && isPlaceableBlockItem(selectedStack.itemId)) && Boolean(offhandStack && isPlaceableBlockItem(offhandStack.itemId));
  const placementStack = useOffhandBlock ? offhandStack : selectedStack;
  const selectedBlockId = placementStack && isPlaceableBlockItem(placementStack.itemId) ? placementStack.itemId : null;
  if (selectedBlockId === null) { // [NEW] 빈 슬롯이나 막대기·작업대 아이템은 블록 설치를 할 수 없다. // [NEW]
    return; // [NEW] 수량 없는 슬롯이나 비블록 아이템으로 월드를 변경하지 않는다. // [NEW]
  } // [NEW] 배치 아이템 확인을 끝낸다. // [NEW]
  if (!placementStack || placementStack.count < 1 || placementStack.itemId !== selectedBlockId) { // [NEW] 수량이 없는 아이템을 놓지 않게 한다. // [NEW]
    return; // [NEW] 설치할 재고가 없으면 월드를 변경하지 않는다. // [NEW]
  } // [NEW] 설치 재고 확인을 끝낸다. // [NEW]
  const affectedChunks = world.setBlockAt(adjacentX, adjacentY, adjacentZ, selectedBlockId); // [NEW] 선택 블록을 놓고 실제 변경 청크를 수집한다.
  if (affectedChunks.length > 0) { // [NEW] 설치가 실제 반영된 경우만 소리를 낸다.
    const consumed = useOffhandBlock ? inventory.consumeOffhandItem(selectedBlockId, 1) : inventory.consumeItem(selectedBlockId, 1, hud.selectedHotbarIndex);
    if (!consumed) { // [NEW] 실제 설치된 블록 한 개를 사용한 손 스택에서 소비한다.
      throw new Error('블록 설치 후 핫바 아이템 수량을 차감하지 못했습니다.'); // [NEW] 월드와 인벤토리 불일치를 성공으로 숨기지 않는다. // [NEW]
    } // [NEW] 설치 아이템 소비를 끝낸다. // [NEW]
    sounds.playPlace(selectedBlockId); // [NEW] 놓인 블록 재질에 맞는 합성 설치음을 낸다.
    rebuildEditedChunks(affectedChunks); // [NEW] 설치 위치 주변 메시를 즉시 갱신한다.
    hud.refreshHotbar(); // [NEW] 설치 후 핫바 스택 수량을 갱신한다. // [NEW]
    inventoryUi?.refresh(); // [NEW] 인벤토리 메뉴가 열려 있으면 슬롯 수량도 갱신한다. // [NEW]
    refreshHeldItemModels();
    requestSave(); // [NEW] 설치한 블록 델타를 즉시 IndexedDB 저장 큐에 넣는다.
  } // [NEW] 설치 성공 효과 처리를 끝낸다.
} // [NEW] 블록 편집 핸들러를 끝낸다.
renderer.domElement.addEventListener('mousedown', handleBlockMouseDown); // [NEW] 포인터 잠금 중 좌·우 클릭을 블록 편집에 연결한다.
const handleBlockMouseUp = (event: MouseEvent): void => {
  if (event.button === 0) {
    resetMining();
  }
};
window.addEventListener('mouseup', handleBlockMouseUp);

function buildChunkMeshOnMain(chunkKey: string): void {
  const chunk = world.getChunk(chunkKey);
  if (!chunk) {
    return;
  }
  const revision = world.getChunkRevision(chunkKey);
  if (revision === undefined) {
    throw new Error(`복구 메시 대상의 버전을 찾을 수 없습니다: ${chunkKey}`);
  }
  const meshData = meshChunkBuffers(chunk, world.chunks);
  if (world.getChunk(chunkKey) === chunk && world.getChunkRevision(chunkKey) === revision) {
    installChunkMesh(chunkKey, meshData);
    world.markChunkClean(chunkKey, revision);
  }
}

// [NEW] 언로드 정리와 dirty 메싱을 프레임별 예산 안에서 처리한다.
function processChunkQueues(): void { // [NEW] 멀리 이동할 때 한 프레임에 큰 정리 작업이 몰리지 않게 한다.
  let unloadBudget = CHUNK_UNLOADS_PER_FRAME; // [NEW] 이번 프레임에서 제거할 메시 수를 제한한다.
  while (unloadBudget > 0) { // [NEW] 예산이 남아 있는 동안 언로드 큐를 소비한다.
    const unloadedKey = world.takeUnloadedChunkKey(); // [NEW] 월드에서 제거된 다음 청크 키를 가져온다.
    if (unloadedKey === undefined) { // [NEW] 더 이상 정리할 청크가 없는지 확인한다.
      break; // [NEW] 빈 큐에서 루프를 계속 돌지 않는다.
    } // [NEW] 언로드 큐 종료 검사를 끝낸다.
    removeChunkRenderObjects(unloadedKey); // [NEW] 해당 청크의 GPU 메시와 지오메트리를 정리한다.
    unloadBudget -= 1; // [NEW] 처리한 제거 작업을 프레임 예산에서 뺀다.
  } // [NEW] 프레임별 언로드 작업을 끝낸다.

  let loadBudget = workerFallbackMode ? 1 : CHUNK_LOADS_PER_FRAME;
  while (loadBudget > 0 && (workerFallbackMode || chunkWorkers.pendingRequestCount < workerCount)) {
    const request = workerFallbackMode
      ? fallbackGenerationRequests.shift() ?? world.takePendingChunkRequest()
      : world.takePendingChunkRequest();
    if (!request) {
      break;
    }
    if (workerFallbackMode) {
      if (world.isChunkGenerationRequestPending(request)) {
        try {
          world.addGeneratedChunk(request, world.generateChunkDataAt(request.chunkX, request.chunkZ));
        } catch (error) {
          world.failChunkGeneration(request);
          reportChunkProcessingError('메인 스레드 지형 복구 실패', error);
        }
      }
    } else {
      void chunkWorkers.generate(startSelection.identity.numericSeed, request.chunkX, request.chunkZ).then((data) => {
        if (!gameDisposed) {
          world.addGeneratedChunk(request, data);
        }
      }).catch((error: unknown) => {
        if (gameDisposed) {
          world.failChunkGeneration(request);
          return;
        }
        reportChunkWorkerFailure('청크 지형 생성 실패', error);
        fallbackGenerationRequests.push(request);
      });
    }
    loadBudget -= 1;
  }

  let meshBudget = workerFallbackMode ? 1 : CHUNK_MESHES_PER_FRAME;
  while (meshBudget > 0 && (workerFallbackMode || chunkWorkers.pendingRequestCount < workerCount * 2)) {
    if (workerFallbackMode) {
      const queuedKey = fallbackMeshKeys.values().next().value;
      const dirtyKey = queuedKey ?? world.takeDirtyChunkKey();
      if (dirtyKey === undefined) {
        break;
      }
      fallbackMeshKeys.delete(dirtyKey);
      try {
        buildChunkMeshOnMain(dirtyKey);
      } catch (error) {
        reportChunkProcessingError('메인 스레드 메시 복구 실패', error);
      }
    } else {
      const dirtyKey = world.takeDirtyChunkKey();
      if (dirtyKey === undefined) {
        break;
      }
      requestChunkMesh(dirtyKey);
    }
    meshBudget -= 1;
  }
} // [NEW] 청크 큐 처리를 끝낸다.

// [NEW] 창 크기 변경 시 카메라 비율과 캔버스 크기를 다시 맞춘다.
function handleResize(): void { // [NEW] 해상도 변경에도 장면이 찌그러지지 않게 한다.
  camera.aspect = window.innerWidth / window.innerHeight; // [NEW] 새 창 비율을 카메라에 적용한다.
  camera.updateProjectionMatrix(); // [NEW] 카메라 투영 행렬을 다시 계산한다.
  renderer.setSize(window.innerWidth, window.innerHeight); // [NEW] 캔버스를 새 화면 크기로 맞춘다.
} // [NEW] 리사이즈 함수를 끝낸다.
window.addEventListener('resize', handleResize); // [NEW] 브라우저 크기 변경을 감지한다.

// [NEW] 페이지 이동 시 새 렌더·오디오 리소스를 해제한다.
function disposeGame(): void { // [NEW] 화면을 떠날 때 WebGL과 효과 자원을 정리한다.
  gameDisposed = true;
  window.clearInterval(autosaveTimer); // [NEW] 페이지 종료 뒤 주기 저장 타이머가 남지 않게 한다.
  document.removeEventListener('visibilitychange', handleDocumentVisibilityChange); // [NEW] 가시성 변경 리스너를 해제한다.
  requestSave(); // [NEW] 마지막 상태와 블록 변경을 닫기 전에 저장 요청한다.
  window.removeEventListener('resize', handleResize); // [NEW] 창 크기 변경 리스너를 해제한다.
  window.removeEventListener('contextmenu', handleContextMenu); // [NEW] 브라우저 메뉴 리스너를 해제한다.
  renderer.domElement.removeEventListener('mousedown', handleBlockMouseDown); // [NEW] 블록 편집 입력 리스너를 해제한다.
  window.removeEventListener('mouseup', handleBlockMouseUp);
  renderDistanceInput.removeEventListener('input', handleRenderDistanceInput);
  chunkWorkers.dispose();
  document.removeEventListener('keydown', handleGameplayHotkeys);
  controller.dispose(); // [NEW] PointerLock과 키 입력 이벤트를 해제한다.
  hud.dispose(); // [NEW] 핫바 키보드와 휠 입력 이벤트를 해제한다.
  inventoryUi?.dispose(); // [NEW] E 키와 인벤토리 닫기 이벤트를 해제한다. // [NEW]
  viewModel.dispose(); // [NEW] 카메라 자식 모델과 지오메트리를 해제한다.
  itemEntities.dispose(); // [NEW] 드롭 메시와 공유 GPU 자원을 해제한다. // [NEW]
  mobEntities.dispose();
  cloudSystem.dispose(scene);
  blockParticles.dispose(); // [NEW] 파편 렌더 객체와 GPU 버퍼를 해제한다.
  sounds.dispose(); // [NEW] Web Audio 컨텍스트를 닫는다.
  for (const chunkKey of renderObjectsByChunkKey.keys()) { // [NEW] 현재 장면에 남은 청크 메시를 순서대로 정리한다.
    removeChunkRenderObjects(chunkKey); // [NEW] 메시와 각 청크 지오메트리를 해제한다.
  } // [NEW] 청크 리소스 정리를 끝낸다.
  targetOutline.geometry.dispose(); // [NEW] 조준 외곽선 지오메트리를 해제한다.
  if (targetOutline.material instanceof LineBasicMaterial) { // [NEW] 외곽선 재질이 예상 타입인지 확인한다.
    targetOutline.material.dispose(); // [NEW] 조준 외곽선 재질을 해제한다.
  } // [NEW] 외곽선 재질 정리를 끝낸다.
  scene.remove(playerAvatar);
  for (const part of avatarParts) {
    part.geometry.dispose();
  }
  for (const material of avatarMaterials) {
    material.dispose();
  }
  opaqueMaterial.dispose(); // [NEW] 불투명 청크 재질을 해제한다.
  transparentMaterial.dispose(); // [NEW] 투명 청크 재질을 해제한다.
  atlas.dispose(); // [NEW] 프로시저럴 아틀라스 GPU 텍스처를 해제한다.
  renderer.dispose(); // [NEW] WebGL 렌더러의 GPU 리소스를 정리한다.
} // [NEW] 페이지 자원 정리 함수를 끝낸다.
window.addEventListener('pagehide', disposeGame, { once: true }); // [NEW] 브라우저가 페이지를 떠날 때 한 번만 정리한다.

// [NEW] 고정 물리 입력·청크 스트리밍·부분 리메싱·렌더링을 연결한다.
let frameCount = 0; // [NEW] 상태 문구를 낮은 빈도로 갱신할 프레임 카운터다.
let previousFrameTime = performance.now(); // [NEW] 렌더 프레임 간격을 초 단위로 계산한다.
let previousPointerLockState: boolean | null = null; // [NEW] 포인터 잠금 상태가 바뀔 때만 안내 DOM을 갱신한다.
let fpsFrameCount = 0; // [NEW] 디버그 FPS 계산 구간의 프레임 수다.
let fpsElapsedSeconds = 0; // [NEW] FPS 측정 구간에서 누적한 실제 시간이다.
let currentFps = 0; // [NEW] F3 패널에 보여줄 최근 프레임률이다.
function renderFrame(): void { // [NEW] 게임의 렌더 루프를 실행한다.
  if (gameDisposed) {
    return;
  }
  window.requestAnimationFrame(renderFrame); // [NEW] 다음 브라우저 프레임을 예약한다.
  const currentFrameTime = performance.now(); // [NEW] 이번 렌더 프레임의 고해상도 시간을 읽는다.
  const frameDeltaSeconds = (currentFrameTime - previousFrameTime) / 1000; // [NEW] 밀리초를 물리용 초 단위로 변환한다.
  previousFrameTime = currentFrameTime; // [NEW] 다음 프레임 차이를 계산할 기준을 갱신한다.
  const playerPosition = controller.position;
  const playerChunkKey = getChunkKey(Math.floor(playerPosition.x / CHUNK_WIDTH), Math.floor(playerPosition.z / CHUNK_DEPTH));
  const playerChunkLoaded = world.getChunk(playerChunkKey) !== undefined;
  if (playerChunkLoaded && !hud.isPauseMenuOpen && !inventoryUi?.isOpen && !deathSequenceActive) {
    controller.update(frameDeltaSeconds);
  }
  if (controller.isPointerLocked) {
    gameplayStarted = true;
  }
  playerAvatar.visible = controller.isThirdPerson;
  playerAvatar.position.set(playerPosition.x, playerPosition.y, playerPosition.z);
  playerAvatar.rotation.y = controller.yawRadians;
  sunLight.target.position.set(playerPosition.x, playerPosition.y, playerPosition.z);
  playerAvatarHead.rotation.x = controller.pitchRadians;
  viewModel.setThirdPerson(controller.isThirdPerson);
  const simulationDeltaSeconds = Math.min(frameDeltaSeconds, MAX_FRAME_DELTA);
  const previousHealth = vitals.healthPoints;
  const previousHunger = vitals.hungerPoints;
  if (gameplayStarted && playerChunkLoaded && !hud.isPauseMenuOpen && !inventoryUi?.isOpen && !deathSequenceActive) {
    vitals.update(simulationDeltaSeconds);
  }
  if (vitals.healthPoints !== previousHealth || vitals.hungerPoints !== previousHunger || vitals.isDead) {
    hud.updateVitals(vitals.healthPoints, vitals.hungerPoints);
  }
  cloudSystem.update(simulationDeltaSeconds, playerPosition.x, playerPosition.z);
  if (vitals.isDead) {
    beginDeathSequence();
  }
  if (deathSequenceActive) {
    deathCountdownSeconds -= simulationDeltaSeconds;
    if (deathCountdownSeconds <= 0) {
      controller.teleport(spawnX, spawnY, spawnZ);
      vitals.respawn();
      deathSequenceActive = false;
      controller.setInputEnabled(true);
      hud.setDead(false);
      hud.setPointerLocked(controller.isPointerLocked);
      hud.updateVitals(vitals.healthPoints, vitals.hungerPoints);
    }
  }
  if (!hud.isPauseMenuOpen && !inventoryUi?.isOpen && !deathSequenceActive) {
    waterTimeUniform.value += simulationDeltaSeconds;
    dayNightCycle.update(frameDeltaSeconds);
  }
  blockParticles.update(Math.min(frameDeltaSeconds, MAX_FRAME_DELTA)); // [NEW] 프레임 간격이 길어도 파편 이동을 안정적으로 제한한다.
  viewModel.update(frameDeltaSeconds, controller.isGrounded, controller.horizontalSpeed); // [NEW] 이동 보빙과 클릭 스윙 애니메이션을 진행한다.
  viewModel.setDamageFlash(vitals.isDamageFlashing);
  refreshHeldItemModels();
  const centerChunkX = Math.floor(playerPosition.x / CHUNK_WIDTH); // [NEW] 플레이어 월드 x에서 청크 중심을 계산한다.
  const centerChunkZ = Math.floor(playerPosition.z / CHUNK_DEPTH); // [NEW] 플레이어 월드 z에서 청크 중심을 계산한다.
  world.updateStreaming(centerChunkX, centerChunkZ); // [NEW] 설정된 시야 거리의 로드·언로드 요청을 갱신한다.
  processChunkQueues(); // [NEW] 청크 메시 변경을 제한된 프레임 예산으로 처리한다.
  const activePlayerChunkKey = getChunkKey(centerChunkX, centerChunkZ);
  if (gameplayStarted && world.getChunk(activePlayerChunkKey) && !deathSequenceActive && !hud.isPauseMenuOpen && !inventoryUi?.isOpen) {
    mobEntities.update(simulationDeltaSeconds, playerPosition.x, playerPosition.y, playerPosition.z, dayNightCycle.timeOfDay);
    itemEntities.update(Math.min(frameDeltaSeconds, MAX_FRAME_DELTA), playerPosition);
  }
  hud.setUnderwater(controller.isInWater);
  updateMining(simulationDeltaSeconds);
  updateRaycastTarget(); // [NEW] 매 프레임 조준 블록과 얇은 검은 외곽선을 갱신한다.
  if (previousPointerLockState !== controller.isPointerLocked) { // [NEW] 잠금 상태 전환 때만 HUD와 조준점을 갱신한다.
    hud.setPointerLocked(controller.isPointerLocked); // [NEW] 잠금 상태에 따라 조준점과 시작 안내를 전환한다.
    previousPointerLockState = controller.isPointerLocked; // [NEW] 다음 프레임의 중복 DOM 변경을 막는다.
  } // [NEW] PointerLock UI 갱신을 끝낸다.
  fpsFrameCount += 1; // [NEW] 초당 렌더 횟수를 계산한다.
  fpsElapsedSeconds += frameDeltaSeconds; // [NEW] 프레임 간격을 FPS 측정 시간에 누적한다.
  if (fpsElapsedSeconds >= 1) { // [NEW] 초 단위로만 디버그 FPS를 새로 계산한다.
    currentFps = fpsFrameCount / fpsElapsedSeconds; // [NEW] 측정 구간 실제 시간 기준 프레임률이다.
    fpsFrameCount = 0; // [NEW] 다음 FPS 구간을 시작한다.
    fpsElapsedSeconds = 0; // [NEW] 다음 FPS 시간 누적을 시작한다.
  } // [NEW] FPS 측정 구간을 끝낸다.
  frameCount += 1; // [NEW] 안내 갱신 주기를 계산한다.
  if (frameCount % 20 === 0) { // [NEW] 매 프레임 DOM 문자열을 만들지 않도록 간격을 둔다.
    const streamingStatus = world.isStreaming ? ' · 주변 청크 생성 중' : '';
    const workerStatus = workerFallbackMode ? ` · 메인 스레드 복구 모드${workerFallbackMessage ? `: ${workerFallbackMessage}` : ''}` : '';
    const processingError = chunkProcessingError ? ` · 처리 오류: ${chunkProcessingError}` : '';
    chunkStatusElement.textContent = `로드 청크 ${world.loadedChunkCount}개 · 시야 반경 ${world.renderDistanceChunks}청크${streamingStatus}${workerStatus}${processingError}`;
  } // [NEW] 안내 갱신 조건을 끝낸다.
  if (hud.isDebugVisible && frameCount % 6 === 0) { // [NEW] F3이 켜졌을 때만 낮은 빈도로 디버그 문자열을 만든다.
    hud.updateDebug(currentFps, playerPosition.x, playerPosition.y, playerPosition.z, hasRayHit ? rayHit : null); // [NEW] FPS·XYZ·청크·조준 블록을 HUD에 전달한다.
  } // [NEW] F3 정보 갱신을 끝낸다.
  renderer.render(scene, camera); // [NEW] 현재 카메라로 안개와 청크 메시를 렌더링한다.
} // [NEW] 렌더 루프 함수를 끝낸다.
renderFrame(); // [NEW] 월드 생성과 렌더링을 시작한다.
