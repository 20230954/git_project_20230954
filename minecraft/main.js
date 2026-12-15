// [NEW] main.js는 Three.js 장면과 화면 클릭, 마우스 시점 회전을 담당한다.
import * as THREE from 'three'; // [NEW] import map에 등록한 CDN 주소에서 Three.js를 불러온다.
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js'; // [NEW] 마우스 잠금과 1인칭 시점 회전을 제공하는 애드온을 불러온다.

// [NEW] 화면 설정과 지형 크기를 한 곳에서 바꾸도록 모은다.
const CONFIG = { // [NEW] 화면과 지형 생성에 필요한 설정값을 모아 둔다.
  FIELD_SIZE: 200, // [NEW] 지형의 가로와 세로 블록 수이며 넓이가 성능에 영향을 준다.
  MAX_TERRAIN_HEIGHT: 24, // [NEW] 생성 지형의 최대 높이를 제한한다.
  TERRAIN_BASE_HEIGHT: 11, // [NEW] 노이즈 높낮이가 더해지기 전 지형의 기준 높이다.
  TERRAIN_HEIGHT_AMPLITUDE: 10, // [NEW] 큰 언덕과 계곡의 높낮이 폭을 정한다.
  TERRAIN_DETAIL_AMPLITUDE: 2, // [NEW] 작은 굴곡의 높낮이 폭을 정한다.
  TERRAIN_NOISE_SCALE: 0.018, // [NEW] 낮은 값일수록 넓고 완만한 지형이 만들어진다.
  TERRAIN_DETAIL_SCALE: 0.065, // [NEW] 높은 값일수록 지형에 촘촘한 굴곡이 생긴다.
  TERRAIN_SEED: 8675309, // [NEW] 같은 시드에서 항상 같은 지형을 생성한다.
  SIDE_COLOR: 0x76513a, // [NEW] 잔디 아래 흙 절벽에 사용할 갈색이다.
  PLAYER_START_X: 0.5, // [NEW] 플레이어가 시작할 블록 중심의 가로 좌표다.
  PLAYER_START_Z: 8.5, // [NEW] 플레이어가 시작할 블록 중심의 앞뒤 좌표다.
  PLAYER_START_HEIGHT: 2, // [NEW] 플레이어 카메라가 땅 위에서 시작할 높이다.
  CAMERA_FIELD_OF_VIEW: 75, // [NEW] 시야각을 넓게 설정해 주변을 보기 쉽게 한다.
  CAMERA_NEAR_CLIP: 0.1, // [NEW] 카메라가 그리기 시작하는 가까운 거리다.
  CAMERA_FAR_CLIP: 1000, // [NEW] 큰 평지가 화면에서 잘리지 않게 먼 그리기 거리를 둔다.
  SKY_COLOR: 0x87ceeb, // [NEW] 하늘과 장면의 배경에 사용할 파란색이다.
  GROUND_COLOR: 0x4c9a45, // [NEW] 초록 평지에 사용할 잔디색이다.
  AMBIENT_LIGHT_INTENSITY: 1.8, // [NEW] 그림자 부분도 잘 보이도록 장면 전체를 밝힌다.
  SUN_LIGHT_INTENSITY: 2.2, // [NEW] 햇빛 방향의 입체감을 더한다.
  SUN_POSITION: { x: -30, y: 60, z: 40 }, // [NEW] 햇빛을 위쪽과 앞쪽에서 비춘다.
}; // [NEW] 설정값 모음을 끝낸다.

// [NEW] 대각선과 축 방향 기울기를 사용해 부드러운 2D 퍼린 노이즈를 만든다.
const NOISE_GRADIENTS = [ // [NEW] 격자 지점에서 노이즈 방향을 계산할 기울기 목록이다.
  [1, 0], [-1, 0], [0, 1], [0, -1], // [NEW] 수평과 수직 방향 기울기다.
  [1, 1], [-1, 1], [1, -1], [-1, -1], // [NEW] 대각선 방향 기울기다.
]; // [NEW] 기울기 목록을 끝낸다.

// [NEW] 주어진 시드로 반복 가능한 퍼린 노이즈 함수를 만든다.
function createSeededNoise(seed) { // [NEW] 지형마다 고정된 무늬를 제공하는 노이즈 생성기다.
  let randomState = seed >>> 0; // [NEW] 부호 없는 32비트 시드로 난수 상태를 초기화한다.
  const permutation = new Uint8Array(512); // [NEW] 격자 좌표를 섞을 순열표를 준비한다.
  const basePermutation = new Uint8Array(256); // [NEW] 셔플할 기본 순열표를 준비한다.
  for (let i = 0; i < basePermutation.length; i += 1) { // [NEW] 기본 순열에 0부터 255까지 채운다.
    basePermutation[i] = i; // [NEW] 각 항목을 자기 인덱스로 초기화한다.
  } // [NEW] 기본 순열 초기화를 끝낸다.
  for (let i = basePermutation.length - 1; i > 0; i -= 1) { // [NEW] Fisher-Yates 방식으로 순열을 섞는다.
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; // [NEW] 시드에서 다음 결정론적 난수를 만든다.
    const swapIndex = randomState % (i + 1); // [NEW] 현재 위치와 바꿀 인덱스를 고른다.
    const value = basePermutation[i]; // [NEW] 현재 값을 임시로 보관한다.
    basePermutation[i] = basePermutation[swapIndex]; // [NEW] 고른 위치의 값을 현재 위치로 옮긴다.
    basePermutation[swapIndex] = value; // [NEW] 보관한 값을 고른 위치에 넣는다.
  } // [NEW] 순열 셔플을 끝낸다.
  for (let i = 0; i < permutation.length; i += 1) { // [NEW] 음수 좌표도 안전하게 조회하도록 표를 두 번 반복한다.
    permutation[i] = basePermutation[i & 255]; // [NEW] 256칸 주기를 512칸 표에 복사한다.
  } // [NEW] 반복 순열표 준비를 끝낸다.

  // [NEW] 한 격자 꼭짓점의 기울기와 입력 오프셋의 내적을 계산한다.
  function gradientDot(hash, x, z) { // [NEW] 부드러운 격자 보간에 필요한 기여도를 반환한다.
    const gradient = NOISE_GRADIENTS[hash & 7]; // [NEW] 해시의 하위 비트로 여덟 방향 중 하나를 선택한다.
    return gradient[0] * x + gradient[1] * z; // [NEW] 선택한 기울기를 오프셋에 투영한다.
  } // [NEW] 기울기 계산 함수를 끝낸다.

  // [NEW] 좌표에서 주변 네 격자 값을 부드럽게 보간한다.
  return function noise2D(x, z) { // [NEW] -1부터 1 사이의 결정론적 2D 노이즈를 반환한다.
    const cellX = Math.floor(x); // [NEW] x가 속한 격자 칸을 찾는다.
    const cellZ = Math.floor(z); // [NEW] z가 속한 격자 칸을 찾는다.
    const offsetX = x - cellX; // [NEW] 격자 칸 안에서 x의 위치를 구한다.
    const offsetZ = z - cellZ; // [NEW] 격자 칸 안에서 z의 위치를 구한다.
    const wrappedX = cellX & 255; // [NEW] 음수도 포함해 순열표 범위 안으로 접는다.
    const wrappedZ = cellZ & 255; // [NEW] 음수도 포함해 순열표 범위 안으로 접는다.
    const fadeX = offsetX * offsetX * offsetX * (offsetX * (offsetX * 6 - 15) + 10); // [NEW] 격자 경계에서 기울기 변화가 부드럽게 이어지게 한다.
    const fadeZ = offsetZ * offsetZ * offsetZ * (offsetZ * (offsetZ * 6 - 15) + 10); // [NEW] 격자 경계에서 기울기 변화가 부드럽게 이어지게 한다.
    const lowerLeft = gradientDot(permutation[permutation[wrappedX] + wrappedZ], offsetX, offsetZ); // [NEW] 왼쪽 아래 격자의 기여도를 계산한다.
    const lowerRight = gradientDot(permutation[permutation[wrappedX + 1] + wrappedZ], offsetX - 1, offsetZ); // [NEW] 오른쪽 아래 격자의 기여도를 계산한다.
    const upperLeft = gradientDot(permutation[permutation[wrappedX] + wrappedZ + 1], offsetX, offsetZ - 1); // [NEW] 왼쪽 위 격자의 기여도를 계산한다.
    const upperRight = gradientDot(permutation[permutation[wrappedX + 1] + wrappedZ + 1], offsetX - 1, offsetZ - 1); // [NEW] 오른쪽 위 격자의 기여도를 계산한다.
    const lower = lowerLeft + fadeX * (lowerRight - lowerLeft); // [NEW] 아래쪽 두 기여도를 부드럽게 섞는다.
    const upper = upperLeft + fadeX * (upperRight - upperLeft); // [NEW] 위쪽 두 기여도를 부드럽게 섞는다.
    return Math.max(-1, Math.min(1, (lower + fadeZ * (upper - lower)) * 1.41421356)); // [NEW] 결과를 정규화해 범위 안으로 제한한다.
  }; // [NEW] 노이즈 함수 반환을 끝낸다.
} // [NEW] 시드 노이즈 생성 함수를 끝낸다.

// [NEW] 여러 주파수의 노이즈를 합쳐 큰 지형과 작은 굴곡을 함께 만든다.
function getFbmNoise(noise2D, x, z, octaveCount, persistence) { // [NEW] 옥타브별 노이즈의 가중 평균을 계산한다.
  let total = 0; // [NEW] 가중 노이즈 합계를 저장한다.
  let amplitude = 1; // [NEW] 첫 옥타브의 기여도를 가장 크게 시작한다.
  let frequency = 1; // [NEW] 첫 옥타브는 전달된 좌표 배율을 그대로 사용한다.
  let maximumAmplitude = 0; // [NEW] 가중 평균을 정규화할 분모를 저장한다.
  for (let octave = 0; octave < octaveCount; octave += 1) { // [NEW] 지정한 수만큼 점점 세밀한 노이즈를 합친다.
    total += noise2D(x * frequency, z * frequency) * amplitude; // [NEW] 현재 옥타브의 노이즈를 가중 합계에 더한다.
    maximumAmplitude += amplitude; // [NEW] 정규화에 필요한 총 가중치를 누적한다.
    amplitude *= persistence; // [NEW] 다음 옥타브의 영향력을 줄인다.
    frequency *= 2; // [NEW] 다음 옥타브의 노이즈를 두 배 더 세밀하게 만든다.
  } // [NEW] fBM 옥타브 합산을 끝낸다.
  return total / maximumAmplitude; // [NEW] 결과 크기가 일정하도록 가중 평균을 반환한다.
} // [NEW] fBM 계산 함수를 끝낸다.

// [NEW] 정수 높이 배열을 한 번 생성해 지형 메싱과 시작 위치에서 재사용한다.
function createTerrainHeights(noise2D) { // [NEW] 각 x-z 칸의 지표 높이를 저장한다.
  const heights = new Uint8Array(CONFIG.FIELD_SIZE * CONFIG.FIELD_SIZE); // [NEW] 높이 범위가 작은 지형을 바이트 배열로 저장한다.
  const halfFieldSize = CONFIG.FIELD_SIZE / 2; // [NEW] 지형을 월드 원점 중심에 놓기 위한 오프셋이다.
  for (let z = 0; z < CONFIG.FIELD_SIZE; z += 1) { // [NEW] 모든 앞뒤 좌표를 한 번씩 생성한다.
    for (let x = 0; x < CONFIG.FIELD_SIZE; x += 1) { // [NEW] 각 앞뒤 좌표의 좌우 칸을 생성한다.
      const worldX = x - halfFieldSize + 0.5; // [NEW] 블록 중심 기준 월드 좌표를 계산한다.
      const worldZ = z - halfFieldSize + 0.5; // [NEW] 블록 중심 기준 월드 좌표를 계산한다.
      const broadNoise = getFbmNoise(noise2D, worldX * CONFIG.TERRAIN_NOISE_SCALE, worldZ * CONFIG.TERRAIN_NOISE_SCALE, 4, 0.5); // [NEW] 넓은 산과 계곡의 높낮이를 계산한다.
      const detailNoise = getFbmNoise(noise2D, worldX * CONFIG.TERRAIN_DETAIL_SCALE, worldZ * CONFIG.TERRAIN_DETAIL_SCALE, 2, 0.5); // [NEW] 넓은 지형 위에 작은 굴곡을 더한다.
      const rawHeight = CONFIG.TERRAIN_BASE_HEIGHT + broadNoise * CONFIG.TERRAIN_HEIGHT_AMPLITUDE + detailNoise * CONFIG.TERRAIN_DETAIL_AMPLITUDE; // [NEW] 기준 높이에 두 단계의 노이즈를 합친다.
      const height = Math.max(1, Math.min(CONFIG.MAX_TERRAIN_HEIGHT, Math.round(rawHeight))); // [NEW] 지형을 최소 한 블록 이상, 최대 높이 이하로 제한한다.
      heights[z * CONFIG.FIELD_SIZE + x] = height; // [NEW] 계산한 높이를 행 우선 배열에 저장한다.
    } // [NEW] 현재 앞뒤 줄의 높이 생성을 끝낸다.
  } // [NEW] 전체 높이 배열 생성을 끝낸다.
  return heights; // [NEW] 지형 높이 데이터를 돌려준다.
} // [NEW] 높이 배열 생성 함수를 끝낸다.

// [NEW] 지표와 절벽의 외부 면만 담는 단일 지오메트리를 만든다.
function createTerrainGeometry(heights) { // [NEW] 블록마다 별도 메시를 만들지 않아 드로우콜을 줄인다.
  const positions = []; // [NEW] 정점 좌표를 한 번에 업로드할 임시 배열이다.
  const colors = []; // [NEW] 면 방향별 색상 명암을 저장하는 임시 배열이다.
  const indices = []; // [NEW] 각 사각형을 두 삼각형으로 연결할 인덱스 배열이다.
  const topColor = new THREE.Color(CONFIG.GROUND_COLOR); // [NEW] 지표면에 잔디색을 사용한다.
  const sideColor = new THREE.Color(CONFIG.SIDE_COLOR); // [NEW] 옆면에 흙색을 사용한다.
  const halfFieldSize = CONFIG.FIELD_SIZE / 2; // [NEW] 지형의 월드 좌표 오프셋을 미리 계산한다.
  let vertexCount = 0; // [NEW] 새 면의 인덱스 기준 정점 번호를 추적한다.

  // [NEW] 사각형 하나의 정점·색상·인덱스를 재사용 배열에 추가한다.
  function addQuad(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3, color, shade) { // [NEW] 하나의 면을 삼각형 두 개로 표현한다.
    positions.push(x0, y0, z0, x1, y1, z1, x2, y2, z2, x3, y3, z3); // [NEW] 네 꼭짓점 위치를 이어 붙인다.
    for (let vertex = 0; vertex < 4; vertex += 1) { // [NEW] 면의 모든 정점에 동일한 방향별 색을 입힌다.
      colors.push(color.r * shade, color.g * shade, color.b * shade); // [NEW] 색상 곱셈으로 간단한 면 명암을 만든다.
    } // [NEW] 면 정점 색상 입력을 끝낸다.
    indices.push(vertexCount, vertexCount + 1, vertexCount + 2, vertexCount, vertexCount + 2, vertexCount + 3); // [NEW] 사각형을 삼각형 두 개로 연결한다.
    vertexCount += 4; // [NEW] 다음 사각형의 정점 시작 번호를 갱신한다.
  } // [NEW] 사각형 추가 함수를 끝낸다.

  // [NEW] 범위 밖은 지면이 없다고 간주해 가장자리 절벽도 생성한다.
  function getNeighborHeight(x, z) { // [NEW] 인접 칸이 지형 안에 있으면 높이를 반환한다.
    if (x < 0 || x >= CONFIG.FIELD_SIZE || z < 0 || z >= CONFIG.FIELD_SIZE) { // [NEW] 청크 바깥 경계인지 확인한다.
      return 0; // [NEW] 경계 밖에는 지면이 없으므로 바닥 높이를 돌려준다.
    } // [NEW] 경계 검사 분기를 끝낸다.
    return heights[z * CONFIG.FIELD_SIZE + x]; // [NEW] 행 우선 높이 배열에서 이웃 높이를 읽는다.
  } // [NEW] 이웃 높이 조회 함수를 끝낸다.

  for (let z = 0; z < CONFIG.FIELD_SIZE; z += 1) { // [NEW] 지형의 모든 앞뒤 칸을 순회한다.
    for (let x = 0; x < CONFIG.FIELD_SIZE; x += 1) { // [NEW] 지형의 모든 좌우 칸을 순회한다.
      const height = heights[z * CONFIG.FIELD_SIZE + x]; // [NEW] 현재 칸의 지표 높이를 읽는다.
      const worldX = x - halfFieldSize; // [NEW] 현재 블록의 월드 좌측 좌표를 계산한다.
      const worldZ = z - halfFieldSize; // [NEW] 현재 블록의 월드 앞쪽 좌표를 계산한다.
      const eastHeight = getNeighborHeight(x + 1, z); // [NEW] 동쪽 이웃 높이를 조회한다.
      const westHeight = getNeighborHeight(x - 1, z); // [NEW] 서쪽 이웃 높이를 조회한다.
      const southHeight = getNeighborHeight(x, z + 1); // [NEW] 남쪽 이웃 높이를 조회한다.
      const northHeight = getNeighborHeight(x, z - 1); // [NEW] 북쪽 이웃 높이를 조회한다.
      addQuad(worldX, height, worldZ, worldX, height, worldZ + 1, worldX + 1, height, worldZ + 1, worldX + 1, height, worldZ, topColor, 1); // [NEW] 모든 칸의 윗면을 잔디색으로 만든다.
      if (height > eastHeight) { // [NEW] 동쪽 이웃보다 높아 노출된 면만 만든다.
        addQuad(worldX + 1, eastHeight, worldZ, worldX + 1, height, worldZ, worldX + 1, height, worldZ + 1, worldX + 1, eastHeight, worldZ + 1, sideColor, 0.8); // [NEW] 동쪽 절벽 면에 중간 밝기를 적용한다.
      } // [NEW] 동쪽 면 컬링을 끝낸다.
      if (height > westHeight) { // [NEW] 서쪽 이웃보다 높아 노출된 면만 만든다.
        addQuad(worldX, westHeight, worldZ + 1, worldX, height, worldZ + 1, worldX, height, worldZ, worldX, westHeight, worldZ, sideColor, 0.8); // [NEW] 서쪽 절벽 면에 중간 밝기를 적용한다.
      } // [NEW] 서쪽 면 컬링을 끝낸다.
      if (height > southHeight) { // [NEW] 남쪽 이웃보다 높아 노출된 면만 만든다.
        addQuad(worldX, southHeight, worldZ + 1, worldX + 1, southHeight, worldZ + 1, worldX + 1, height, worldZ + 1, worldX, height, worldZ + 1, sideColor, 0.7); // [NEW] 남쪽 절벽 면을 더 어둡게 만든다.
      } // [NEW] 남쪽 면 컬링을 끝낸다.
      if (height > northHeight) { // [NEW] 북쪽 이웃보다 높아 노출된 면만 만든다.
        addQuad(worldX + 1, northHeight, worldZ, worldX, northHeight, worldZ, worldX, height, worldZ, worldX + 1, height, worldZ, sideColor, 0.7); // [NEW] 북쪽 절벽 면을 더 어둡게 만든다.
      } // [NEW] 북쪽 면 컬링을 끝낸다.
    } // [NEW] 현재 앞뒤 줄의 면 생성을 끝낸다.
  } // [NEW] 지형 전체의 면 생성을 끝낸다.

  const geometry = new THREE.BufferGeometry(); // [NEW] 지형 표면을 담을 단일 버퍼 지오메트리를 만든다.
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); // [NEW] 모든 정점 위치를 GPU 버퍼로 올린다.
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); // [NEW] 정점 색상으로 면 방향별 명암을 표현한다.
  geometry.setIndex(indices); // [NEW] 사각형 면을 삼각형으로 렌더링하도록 인덱스를 지정한다.
  geometry.computeVertexNormals(); // [NEW] 조명 계산에 필요한 면의 법선을 만든다.
  return geometry; // [NEW] 완성된 지형 지오메트리를 돌려준다.
} // [NEW] 지형 지오메트리 생성을 끝낸다.

// [NEW] 화면과 안내 요소를 HTML에서 찾아 이후에 갱신한다.
const gameContainer = document.getElementById('game-container'); // [NEW] Three.js 캔버스를 넣을 요소를 찾는다.
const startScreen = document.getElementById('start-screen'); // [NEW] 클릭으로 사라질 시작 안내를 찾는다.
const statusMessage = document.getElementById('status-message'); // [NEW] 포인터 잠금 상태를 알려줄 요소를 찾는다.

// [NEW] HTML과 JavaScript의 연결 오류를 조용히 지나치지 않게 확인한다.
if (!gameContainer || !startScreen || !statusMessage) { // [NEW] 게임을 시작하는 데 필요한 요소가 빠졌는지 확인한다.
  throw new Error('게임 화면에 필요한 HTML 요소를 찾을 수 없습니다. index.html의 id를 확인해 주세요.'); // [NEW] 개발자 콘솔에 구체적인 오류를 표시한다.
} // [NEW] 필수 요소 확인을 끝낸다.

// [NEW] Three.js가 그릴 세계와 카메라를 준비한다.
const scene = new THREE.Scene(); // [NEW] 게임 속 물체를 담을 장면을 만든다.
scene.background = new THREE.Color(CONFIG.SKY_COLOR); // [NEW] 장면의 빈 공간을 파란 하늘색으로 채운다.

// [NEW] 멀리 있는 장면을 하늘색으로 자연스럽게 섞는다.
scene.fog = new THREE.Fog(CONFIG.SKY_COLOR, CONFIG.FIELD_SIZE * 0.35, CONFIG.FIELD_SIZE * 0.9); // [NEW] 평지 끝부분이 갑자기 끊겨 보이지 않도록 안개를 둔다.

// [NEW] 카메라가 생성된 지형 아래에서 시작하지 않도록 고정된 지형 높이를 만든다.
const terrainNoise = createSeededNoise(CONFIG.TERRAIN_SEED); // [NEW] 설정한 시드를 기반으로 노이즈 함수를 준비한다.
const terrainHeights = createTerrainHeights(terrainNoise); // [NEW] 이후 메싱과 플레이어 시작 위치에 쓸 높이를 계산한다.

// [NEW] 원근감이 있는 1인칭 카메라를 만든다.
const camera = new THREE.PerspectiveCamera( // [NEW] 가까운 물체와 먼 물체의 크기 차이를 표현하는 카메라를 만든다.
  CONFIG.CAMERA_FIELD_OF_VIEW, // [NEW] 카메라의 세로 시야각을 설정한다.
  window.innerWidth / window.innerHeight, // [NEW] 현재 브라우저 창의 가로세로 비율을 적용한다.
  CONFIG.CAMERA_NEAR_CLIP, // [NEW] 너무 가까운 물체를 그리지 않을 거리를 설정한다.
  CONFIG.CAMERA_FAR_CLIP, // [NEW] 멀리 있는 물체를 그리지 않을 거리를 설정한다.
); // [NEW] 카메라 생성을 마친다.
const startBlockX = Math.floor(CONFIG.PLAYER_START_X + CONFIG.FIELD_SIZE / 2); // [NEW] 시작 위치가 속한 지형 칸의 가로 인덱스를 구한다.
const startBlockZ = Math.floor(CONFIG.PLAYER_START_Z + CONFIG.FIELD_SIZE / 2); // [NEW] 시작 위치가 속한 지형 칸의 앞뒤 인덱스를 구한다.
const startTerrainHeight = terrainHeights[startBlockZ * CONFIG.FIELD_SIZE + startBlockX]; // [NEW] 시작 칸의 지표 높이를 배열에서 읽는다.
const playerStartY = startTerrainHeight + CONFIG.PLAYER_START_HEIGHT; // [NEW] 지표 위에서 카메라가 시작하도록 높이를 계산한다.
camera.position.set(CONFIG.PLAYER_START_X, playerStartY, CONFIG.PLAYER_START_Z); // [NEW] 언덕에 묻히지 않도록 지표 위에 카메라를 둔다.
camera.lookAt(CONFIG.PLAYER_START_X, playerStartY, 0.5); // [NEW] 시작할 때 수평 방향으로 지형 중심을 바라본다.

// [NEW] 브라우저 크기에 맞춰 장면을 그릴 렌더러를 만든다.
const renderer = new THREE.WebGLRenderer({ antialias: true }); // [NEW] 가장자리가 부드럽게 보이도록 안티앨리어싱을 켠다.
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // [NEW] 고해상도 화면은 선명하게, 너무 큰 배율은 제한한다.
renderer.setSize(window.innerWidth, window.innerHeight); // [NEW] 렌더링 크기를 브라우저 창에 맞춘다.
renderer.outputColorSpace = THREE.SRGBColorSpace; // [NEW] 브라우저 화면에 자연스러운 색으로 출력한다.
gameContainer.appendChild(renderer.domElement); // [NEW] 만들어진 캔버스를 게임 컨테이너 안에 넣는다.

// [NEW] 전체 조명과 방향성 있는 햇빛을 장면에 더한다.
const ambientLight = new THREE.HemisphereLight(0xffffff, 0x56704c, CONFIG.AMBIENT_LIGHT_INTENSITY); // [NEW] 하늘빛과 땅 반사광을 함께 표현한다.
scene.add(ambientLight); // [NEW] 전체 조명을 장면에 추가한다.

// [NEW] 지형에 햇빛 방향의 밝기 차이를 만든다.
const sunLight = new THREE.DirectionalLight(0xffffff, CONFIG.SUN_LIGHT_INTENSITY); // [NEW] 한 방향에서 오는 햇빛을 만든다.
sunLight.position.set(CONFIG.SUN_POSITION.x, CONFIG.SUN_POSITION.y, CONFIG.SUN_POSITION.z); // [NEW] 햇빛이 비칠 방향을 설정한다.
scene.add(sunLight); // [NEW] 햇빛을 장면에 추가한다.

// [NEW] 시드 노이즈 높이와 노출 면만으로 초록 언덕과 흙 절벽을 만든다.
const terrainGeometry = createTerrainGeometry(terrainHeights); // [NEW] 보이지 않는 블록 면을 제외한 지형 메쉬를 만든다.
const terrainMaterial = new THREE.MeshLambertMaterial({ vertexColors: true }); // [NEW] 정점 색과 장면 조명을 함께 적용한다.
const terrain = new THREE.Mesh(terrainGeometry, terrainMaterial); // [NEW] 지오메트리와 재질을 하나의 지형 오브젝트로 묶는다.
scene.add(terrain); // [NEW] 생성한 복셀 지형을 장면에 추가한다.

// [NEW] 마우스를 화면에 잠그고 카메라 회전을 처리하는 컨트롤을 만든다.
const controls = new PointerLockControls(camera, renderer.domElement); // [NEW] 클릭 후 마우스 이동을 시점 회전으로 연결한다.
let statusTimeoutId = 0; // [NEW] 상태 안내를 숨길 타이머를 저장한다.

// [NEW] 상태 문구를 잠깐 보여주고 이전 타이머가 있으면 교체한다.
function showStatusMessage(message) { // [NEW] 상황에 맞는 짧은 안내 문구를 화면에 표시한다.
  statusMessage.textContent = message; // [NEW] HTML을 해석하지 않고 안전하게 안내 문구를 넣는다.
  statusMessage.classList.add('is-visible'); // [NEW] CSS 표시 상태를 켠다.
  window.clearTimeout(statusTimeoutId); // [NEW] 이전 안내가 너무 일찍 사라지지 않도록 타이머를 초기화한다.
  statusTimeoutId = window.setTimeout(() => { // [NEW] 안내 문구를 잠시 뒤에 숨길 타이머를 시작한다.
    statusMessage.classList.remove('is-visible'); // [NEW] 상태 안내를 화면에서 감춘다.
  }, 1800); // [NEW] 안내 문구를 1.8초 동안 표시한다.
} // [NEW] 상태 안내 함수를 끝낸다.

// [NEW] 시작 화면 클릭 시 브라우저의 포인터 잠금을 요청한다.
startScreen.addEventListener('click', () => { // [NEW] 사용자가 시작 안내를 클릭했을 때 실행한다.
  controls.lock(); // [NEW] 마우스를 게임 화면에 잠가 움직임을 시점 회전에 사용한다.
}); // [NEW] 시작 화면 클릭 이벤트 등록을 끝낸다.

// [NEW] 포인터 잠금이 성공하면 시작 안내를 숨긴다.
controls.addEventListener('lock', () => { // [NEW] 브라우저가 마우스 잠금을 허용했을 때 실행한다.
  startScreen.classList.add('is-hidden'); // [NEW] 게임 화면을 가리던 시작 카드를 숨긴다.
  statusMessage.classList.remove('is-visible'); // [NEW] 남아 있을 수 있는 상태 안내를 감춘다.
}); // [NEW] 잠금 성공 이벤트 등록을 끝낸다.

// [NEW] Esc 키 등으로 포인터 잠금이 풀리면 다시 시작 안내를 보여준다.
controls.addEventListener('unlock', () => { // [NEW] 브라우저가 마우스 잠금을 해제했을 때 실행한다.
  startScreen.classList.remove('is-hidden'); // [NEW] 다시 클릭해 시작할 수 있도록 안내를 복구한다.
}); // [NEW] 잠금 해제 이벤트 등록을 끝낸다.

// [NEW] 브라우저가 포인터 잠금을 거부했을 때 사용자에게 재시도를 안내한다.
document.addEventListener('pointerlockerror', () => { // [NEW] 포인터 잠금 요청 중 오류가 발생하면 실행한다.
  showStatusMessage('마우스 잠금을 시작하지 못했습니다. 다시 클릭해 주세요.'); // [NEW] 실패를 숨기지 않고 화면에 알린다.
  console.warn('포인터 잠금 요청이 실패했습니다. Live Server 주소에서 다시 시도해 주세요.'); // [NEW] 개발자가 원인을 확인할 수 있도록 콘솔에도 남긴다.
}); // [NEW] 포인터 잠금 오류 이벤트 등록을 끝낸다.

// [NEW] 브라우저 창 크기가 바뀌면 카메라와 렌더러 비율을 다시 맞춘다.
window.addEventListener('resize', () => { // [NEW] 창 크기 변경 이벤트를 감지한다.
  camera.aspect = window.innerWidth / window.innerHeight; // [NEW] 카메라에 새 창의 가로세로 비율을 반영한다.
  camera.updateProjectionMatrix(); // [NEW] 변경한 카메라 비율을 렌더링 설정에 적용한다.
  renderer.setSize(window.innerWidth, window.innerHeight); // [NEW] 렌더러 크기를 새 창 크기에 맞춘다.
}); // [NEW] 창 크기 변경 이벤트 등록을 끝낸다.

// [NEW] 매 프레임 장면을 다시 그려 마우스 회전을 화면에 반영한다.
function animate() { // [NEW] 브라우저 화면이 갱신될 때마다 실행할 그리기 함수를 만든다.
  window.requestAnimationFrame(animate); // [NEW] 다음 화면 갱신에도 이 함수를 실행하도록 예약한다.
  renderer.render(scene, camera); // [NEW] 현재 카메라 시점으로 장면을 캔버스에 그린다.
} // [NEW] 그리기 함수를 끝낸다.

// [NEW] 브라우저의 화면 갱신 주기에 맞춰 게임 렌더링을 시작한다.
animate(); // [NEW] 첫 프레임부터 게임 장면을 보여준다.
