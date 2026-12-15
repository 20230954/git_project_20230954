// [NEW] 외부 이미지 없이 16x16 픽셀 블록 무늬를 한 장의 캔버스로 만든다.
import { CanvasTexture, NearestFilter, SRGBColorSpace } from 'three'; // [NEW] 픽셀 텍스처와 필터 설정에 필요한 Three.js 기능이다.
import { BlockId } from './constants'; // [NEW] 텍스처 테이블을 블록 ID와 연결한다.

// [NEW] 아틀라스는 4x4칸이며 각 칸은 16x16 픽셀이다.
const TILE_SIZE = 16; // [NEW] 각 블록 텍스처 타일의 한 변 픽셀 수다.
const ATLAS_COLUMNS = 4; // [NEW] 한 줄에 놓을 타일 개수다.
const ATLAS_ROWS = 4; // [NEW] 아틀라스에 놓을 타일 줄 수다.
const ATLAS_SIZE = TILE_SIZE * ATLAS_COLUMNS; // [NEW] 전체 캔버스의 한 변 픽셀 수다.
const ATLAS_TILE_COUNT = ATLAS_COLUMNS * ATLAS_ROWS; // [NEW] 아틀라스에 사용할 수 있는 타일 수다.

// [NEW] 한 블록의 윗면·옆면·아랫면에 사용할 타일 번호를 기록한다.
export type TextureFace = 'top' | 'side' | 'bottom'; // [NEW] 블록의 텍스처 면 종류를 좁은 문자열 타입으로 제한한다.
export type BlockFaceTiles = Readonly<Record<TextureFace, number>>; // [NEW] 각 블록의 세 방향 타일 번호를 표현한다.

// [NEW] 타일 번호를 고정해 텍스처가 코드 실행마다 바뀌지 않게 한다.
const TILE = { // [NEW] 16칸 아틀라스의 픽셀 무늬 위치를 이름으로 관리한다.
  GrassTop: 0, // [NEW] 잔디 윗면 타일이다.
  GrassSide: 1, // [NEW] 잔디 옆면 타일이다.
  Dirt: 2, // [NEW] 흙 타일이다.
  Stone: 3, // [NEW] 돌 타일이다.
  Sand: 4, // [NEW] 모래 타일이다.
  WoodSide: 5, // [NEW] 원목 옆면 타일이다.
  WoodEnd: 6, // [NEW] 원목 나이테 타일이다.
  Leaves: 7, // [NEW] 나뭇잎 타일이다.
  Glass: 8, // [NEW] 유리 타일이다.
  Water: 9, // [NEW] 물 타일이다.
  CoalOre: 10, // [NEW] 검은 석탄 조각이 섞인 돌 타일이다.
  IronOre: 11, // [NEW] 황갈색 철 조각이 섞인 돌 타일이다.
  DiamondOre: 12, // [NEW] 청록색 다이아몬드 조각이 섞인 돌 타일이다.
  Cactus: 13, // [NEW] 세로 골과 가시가 있는 선인장 타일이다.
  Snow: 14, // [NEW] 차가운 청백색 눈 타일이다.
  Planks: 15, // [NEW] 판자의 밝은 나뭇결 무늬 타일이다. // [NEW]
} as const; // [NEW] 타일 번호를 상수로 고정한다.

// [NEW] 블록 ID와 방향별 타일 매핑을 메셔가 조회할 수 있게 내보낸다.
export const BLOCK_UV_TILES: Readonly<Record<BlockId, BlockFaceTiles>> = { // [NEW] 블록마다 UV로 연결할 타일 번호를 정의한다.
  [BlockId.Air]: { top: TILE.Stone, side: TILE.Stone, bottom: TILE.Stone }, // [NEW] 공기는 메싱되지 않으므로 안전한 기본값만 둔다.
  [BlockId.Grass]: { top: TILE.GrassTop, side: TILE.GrassSide, bottom: TILE.Dirt }, // [NEW] 잔디는 윗면·옆면·아랫면 무늬가 다르다.
  [BlockId.Dirt]: { top: TILE.Dirt, side: TILE.Dirt, bottom: TILE.Dirt }, // [NEW] 흙은 모든 면에 같은 타일을 쓴다.
  [BlockId.Stone]: { top: TILE.Stone, side: TILE.Stone, bottom: TILE.Stone }, // [NEW] 돌은 모든 면에 같은 타일을 쓴다.
  [BlockId.Sand]: { top: TILE.Sand, side: TILE.Sand, bottom: TILE.Sand }, // [NEW] 모래는 모든 면에 같은 타일을 쓴다.
  [BlockId.Wood]: { top: TILE.WoodEnd, side: TILE.WoodSide, bottom: TILE.WoodEnd }, // [NEW] 원목의 끝면은 나이테, 옆면은 나뭇결이다.
  [BlockId.Leaves]: { top: TILE.Leaves, side: TILE.Leaves, bottom: TILE.Leaves }, // [NEW] 나뭇잎은 모든 면에 같은 알파 무늬를 쓴다.
  [BlockId.Glass]: { top: TILE.Glass, side: TILE.Glass, bottom: TILE.Glass }, // [NEW] 유리는 모든 면에 같은 반투명 무늬를 쓴다.
  [BlockId.Water]: { top: TILE.Water, side: TILE.Water, bottom: TILE.Water }, // [NEW] 물은 모든 면에 같은 물결 무늬를 쓴다.
  [BlockId.Bedrock]: { top: TILE.Stone, side: TILE.Stone, bottom: TILE.Stone }, // [NEW] 기반암은 별도 타일 없이 돌 무늬를 재사용한다.
  [BlockId.CoalOre]: { top: TILE.CoalOre, side: TILE.CoalOre, bottom: TILE.CoalOre }, // [NEW] 석탄 광석은 모든 방향에서 검은 광맥이 보인다.
  [BlockId.IronOre]: { top: TILE.IronOre, side: TILE.IronOre, bottom: TILE.IronOre }, // [NEW] 철 광석은 모든 방향에서 황갈색 광맥이 보인다.
  [BlockId.DiamondOre]: { top: TILE.DiamondOre, side: TILE.DiamondOre, bottom: TILE.DiamondOre }, // [NEW] 다이아몬드 광석은 모든 방향에서 청록 광맥이 보인다.
  [BlockId.Cactus]: { top: TILE.Cactus, side: TILE.Cactus, bottom: TILE.Cactus }, // [NEW] 선인장은 가시 무늬를 모든 방향에서 사용한다.
  [BlockId.Snow]: { top: TILE.Snow, side: TILE.Snow, bottom: TILE.Snow }, // [NEW] 눈 블록은 모든 방향에서 차가운 픽셀 무늬를 쓴다.
  [BlockId.Planks]: { top: TILE.Planks, side: TILE.Planks, bottom: TILE.Planks }, // [NEW] 판자는 모든 면에 나뭇결 타일을 사용한다. // [NEW]
}; // [NEW] 블록별 타일 매핑을 끝낸다.

// [NEW] atlas 정점에 기록할 하나의 타일 UV 경계를 표현한다.
export interface TileUVBounds { // [NEW] 텍스처 타일의 정규화 좌표 범위를 제공한다.
  readonly uMin: number; // [NEW] 타일의 왼쪽 UV 경계다.
  readonly uMax: number; // [NEW] 타일의 오른쪽 UV 경계다.
  readonly vMin: number; // [NEW] 타일의 아래쪽 UV 경계다.
  readonly vMax: number; // [NEW] 타일의 위쪽 UV 경계다.
} // [NEW] 타일 UV 타입을 끝낸다.

// [NEW] 특수 픽셀 패턴이 기본 픽셀을 바꾸거나 투명하게 만들 수 있게 한다.
type PixelPainter = (x: number, y: number, random: number, baseColor: string) => string | null; // [NEW] 캔버스 픽셀 하나의 색 또는 투명 여부를 반환한다.

// [NEW] 좌표와 시드만으로 반복 가능한 픽셀 색상 선택값을 만든다.
function getPixelRandom(x: number, y: number, seed: number): number { // [NEW] 같은 시드에서 같은 픽셀 무늬를 생성한다.
  let value = Math.imul(x + seed, 374761393); // [NEW] x좌표와 시드로 첫 해시 값을 만든다.
  value = Math.imul(value ^ Math.imul(y + 17, 668265263), 1274126177); // [NEW] y좌표를 섞어 픽셀마다 다른 값을 만든다.
  value = (value ^ (value >>> 15)) >>> 0; // [NEW] 비트를 섞고 부호 없는 값으로 정리한다.
  return value / 0xffffffff; // [NEW] 팔레트 선택에 사용할 0~1 값으로 정규화한다.
} // [NEW] 결정론적 픽셀 난수 함수를 끝낸다.

// [NEW] 팔레트와 선택적인 패턴 함수로 타일 하나를 캔버스에 그린다.
function drawTile(context: CanvasRenderingContext2D, tileIndex: number, palette: readonly string[], seed: number, painter?: PixelPainter): void { // [NEW] 16x16 픽셀 타일을 절차적으로 채운다.
  const tileX = (tileIndex % ATLAS_COLUMNS) * TILE_SIZE; // [NEW] 타일의 캔버스 x 시작점을 계산한다.
  const tileY = Math.floor(tileIndex / ATLAS_COLUMNS) * TILE_SIZE; // [NEW] 타일의 캔버스 y 시작점을 계산한다.
  for (let y = 0; y < TILE_SIZE; y += 1) { // [NEW] 타일의 모든 픽셀 줄을 채운다.
    for (let x = 0; x < TILE_SIZE; x += 1) { // [NEW] 현재 줄의 모든 픽셀을 채운다.
      const random = getPixelRandom(x, y, seed); // [NEW] 이 픽셀의 고정된 색상 선택값을 계산한다.
      const baseColor = palette[Math.floor(random * palette.length)] ?? palette[0] ?? '#ff00ff'; // [NEW] 팔레트에서 기본색을 안전하게 선택한다.
      const color = painter ? painter(x, y, random, baseColor) : baseColor; // [NEW] 특수 패턴이 있으면 픽셀색을 조정한다.
      if (color === null) { // [NEW] null은 투명 픽셀로 남긴다.
        continue; // [NEW] 캔버스의 기존 투명 상태를 유지하고 다음 픽셀로 이동한다.
      } // [NEW] 투명 픽셀 처리를 끝낸다.
      context.fillStyle = color; // [NEW] 선택한 픽셀 색을 캔버스에 지정한다.
      context.fillRect(tileX + x, tileY + y, 1, 1); // [NEW] 한 픽셀 크기의 사각형을 그린다.
    } // [NEW] 현재 타일 줄의 픽셀 생성을 끝낸다.
  } // [NEW] 타일의 픽셀 생성을 끝낸다.
} // [NEW] 타일 그리기 함수를 끝낸다.

// [NEW] 모든 블록의 16x16 픽셀 타일을 담은 CanvasTexture를 만든다.
export function createTextureAtlas(): CanvasTexture { // [NEW] 외부 이미지에 의존하지 않는 프로시저럴 텍스처를 반환한다.
  const canvas = document.createElement('canvas'); // [NEW] GPU 텍스처의 픽셀 원본 캔버스를 만든다.
  canvas.width = ATLAS_SIZE; // [NEW] 캔버스 너비를 타일 수에 맞춘다.
  canvas.height = ATLAS_SIZE; // [NEW] 캔버스 높이를 타일 수에 맞춘다.
  const context = canvas.getContext('2d'); // [NEW] 2D 픽셀 그리기 문맥을 요청한다.
  if (!context) { // [NEW] 브라우저가 2D 캔버스를 제공하지 않는 경우를 확인한다.
    throw new Error('텍스처 아틀라스용 2D Canvas를 만들 수 없습니다.'); // [NEW] 텍스처 준비 실패를 명확히 알린다.
  } // [NEW] Canvas 문맥 확인을 끝낸다.
  context.imageSmoothingEnabled = false; // [NEW] 픽셀아트가 부드럽게 흐려지는 것을 막는다.
  context.clearRect(0, 0, ATLAS_SIZE, ATLAS_SIZE); // [NEW] 알파 타일의 배경을 투명하게 유지한다.

  drawTile(context, TILE.GrassTop, ['#58a83d', '#69b844', '#78c94a', '#478b36'], 11, (x, y, random, baseColor) => { // [NEW] 풀 윗면에 밝은 색과 2픽셀 덩어리를 겹쳐 입체감을 만든다.
    const patch = getPixelRandom(Math.floor(x / 2), Math.floor(y / 2), 173); // [NEW] 이웃한 픽셀이 함께 변하는 작은 잔디 무늬를 만든다.
    if (patch < 0.14) { // [NEW] 일부 덩어리에 짙은 풀 그림자를 넣는다.
      return '#478b36'; // [NEW] 잎 사이의 어두운 초록색을 반환한다.
    } // [NEW] 짙은 잔디 덩어리 처리를 끝낸다.
    if (patch > 0.84) { // [NEW] 일부 덩어리에 햇빛을 받은 밝은 풀색을 넣는다.
      return '#78c94a'; // [NEW] 밝은 초록색 픽셀 덩어리를 반환한다.
    } // [NEW] 밝은 잔디 덩어리 처리를 끝낸다.
    return random > 0.94 ? '#c1dc66' : baseColor; // [NEW] 드문 연두색 하이라이트와 기본 잔디색을 섞는다.
  }); // [NEW] 세밀한 풀 윗면 타일을 완성한다.
  drawTile(context, TILE.GrassSide, ['#805234', '#895b38', '#70472e', '#93613c'], 23, (x, y, random, baseColor) => { // [NEW] 풀 옆면에 층진 풀 가장자리와 흙 무늬를 그린다.
    const column = Math.floor(x / 2); // [NEW] 두 픽셀 단위로 풀 가장자리의 덩어리를 만든다.
    const grassDepth = 3 + Math.floor(getPixelRandom(column, 0, 181) * 2); // [NEW] 위쪽 풀띠의 깊이를 3~4픽셀로 변화시킨다.
    const hangingTuft = getPixelRandom(Math.floor(x / 3), 1, 191) > 0.72 && y < grassDepth + 2; // [NEW] 가끔 흙 옆으로 짧은 풀잎이 내려오게 한다.
    if (y < grassDepth || hangingTuft) { // [NEW] 풀띠 또는 늘어진 잔디잎 영역인지 확인한다.
      const grassShade = getPixelRandom(column, y, 197); // [NEW] 가까운 잔디 픽셀끼리 색을 공유한다.
      return grassShade > 0.55 ? '#69b844' : '#4f963a'; // [NEW] 잔디 가장자리에 밝고 어두운 초록색을 번갈아 쓴다.
    } // [NEW] 풀 가장자리 픽셀 처리를 끝낸다.
    return baseColor; // [NEW] 나머지 픽셀은 흙색으로 유지한다.
  }); // [NEW] 층진 풀 옆면 타일을 완성한다.
  drawTile(context, TILE.Dirt, ['#805234', '#895b38', '#70472e', '#93613c'], 37, (x, y, random, baseColor) => { // [NEW] 흙에 덩어리진 갈색과 드문 돌 알갱이를 그린다.
    const patch = getPixelRandom(Math.floor(x / 2), Math.floor(y / 2), 199); // [NEW] 두 픽셀 크기의 밝고 어두운 흙 무늬를 만든다.
    if (patch < 0.16) { // [NEW] 흙 속 그림자 덩어리를 선택한다.
      return '#68452f'; // [NEW] 짙은 갈색 흙색을 반환한다.
    } // [NEW] 어두운 흙 덩어리 처리를 끝낸다.
    if (patch > 0.88) { // [NEW] 햇빛을 받은 흙 덩어리를 선택한다.
      return '#a16b42'; // [NEW] 따뜻한 밝은 흙색을 반환한다.
    } // [NEW] 밝은 흙 덩어리 처리를 끝낸다.
    if ((x * 7 + y * 13) % 31 === 0 && random > 0.25) { // [NEW] 흙 속에 드문 작은 자갈 픽셀을 박는다.
      return '#b18a5c'; // [NEW] 흙과 어울리는 밝은 자갈색을 반환한다.
    } // [NEW] 자갈 픽셀 처리를 끝낸다.
    return baseColor; // [NEW] 나머지 픽셀은 기존 흙 팔레트를 유지한다.
  }); // [NEW] 세밀한 흙 타일을 완성한다.
  drawTile(context, TILE.Stone, ['#777777', '#858585', '#969696', '#6c6c6c'], 41); // [NEW] 돌에 회색의 작은 입자 무늬를 만든다.
  drawTile(context, TILE.Sand, ['#d4b96c', '#dfc477', '#ecd58a', '#c8ad60'], 53); // [NEW] 모래에 밝은 황토색 알갱이를 만든다.
  drawTile(context, TILE.WoodSide, ['#87552f', '#9c6336', '#ad7440', '#754626'], 67, (x, y, random, baseColor) => { // [NEW] 원목 옆면에 세로 나뭇결을 그린다.
    if (x % 5 === 0 || (x === 3 && y > 5 && y < 10)) { // [NEW] 세로 결과 작은 옹이 부분을 골라낸다.
      return random > 0.5 ? '#684126' : '#704827'; // [NEW] 골 부분을 주변보다 어둡게 그린다.
    } // [NEW] 나뭇결 픽셀 처리를 끝낸다.
    return baseColor; // [NEW] 나머지 픽셀은 나무색으로 유지한다.
  }); // [NEW] 원목 옆면 타일을 완성한다.
  drawTile(context, TILE.WoodEnd, ['#87552f', '#9c6336', '#ad7440'], 79, (x, y, random, baseColor) => { // [NEW] 원목 끝면에 네모난 나이테 무늬를 그린다.
    const ring = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); // [NEW] 픽셀의 바깥쪽 사각 나이테 거리를 계산한다.
    if (ring > 5.5 && random > 0.45) { // [NEW] 가장자리의 일부를 어두운 껍질로 만든다.
      return '#684126'; // [NEW] 나무 끝면의 바깥 껍질 색이다.
    } // [NEW] 바깥 껍질 처리를 끝낸다.
    if (ring > 2.5 && ring < 4.5 && random > 0.25) { // [NEW] 중간 나이테 띠를 일부 픽셀에 그린다.
      return '#704827'; // [NEW] 중간 나이테의 어두운 색이다.
    } // [NEW] 나이테 띠 처리를 끝낸다.
    return baseColor; // [NEW] 나머지 픽셀은 나무 속살 색으로 유지한다.
  }); // [NEW] 원목 끝면 타일을 완성한다.
  drawTile(context, TILE.Leaves, ['#327b35', '#3e8b3e', '#4b9946', '#286c31'], 83, (_x, _y, random, baseColor) => { // [NEW] 나뭇잎 타일을 불규칙한 투명 픽셀로 만든다.
    return random > 0.22 ? baseColor : null; // [NEW] 일부 픽셀을 비워 잎사귀 사이로 배경이 보이게 한다.
  }); // [NEW] 나뭇잎 타일을 완성한다.
  drawTile(context, TILE.Glass, ['rgba(160, 225, 245, 0.22)', 'rgba(190, 240, 255, 0.34)'], 97, (x, y, random, baseColor) => { // [NEW] 유리 타일에 옅은 파란 면과 반사광을 만든다.
    if (x === 1 || y === 1 || (x > 10 && y < 5)) { // [NEW] 유리 가장자리와 반사광 위치를 선택한다.
      return 'rgba(220, 250, 255, 0.72)'; // [NEW] 가장자리 반사를 밝고 투명하게 그린다.
    } // [NEW] 유리 반사광 처리를 끝낸다.
    return baseColor; // [NEW] 나머지 픽셀은 옅은 유리색으로 유지한다.
  }); // [NEW] 유리 타일을 완성한다.
  drawTile(context, TILE.Water, ['rgba(55, 130, 205, 0.86)'], 109); // [NEW] 반복되는 흰 줄무늬 없이 균일한 파란 바탕을 만든다.
  drawTile(context, TILE.CoalOre, ['#777777', '#858585', '#969696', '#6c6c6c'], 127, (x, y, random, baseColor) => { // [NEW] 석탄 광석에 검은 작은 조각을 흩뿌린다.
    return (x * 7 + y * 11) % 17 < 4 && random > 0.28 ? '#272727' : baseColor; // [NEW] 돌색 바탕에 불규칙한 석탄 픽셀을 박는다.
  }); // [NEW] 석탄 광석 타일을 완성한다.
  drawTile(context, TILE.IronOre, ['#777777', '#858585', '#969696', '#6c6c6c'], 131, (x, y, random, baseColor) => { // [NEW] 철 광석에 따뜻한 광맥 조각을 그린다.
    return (x * 5 + y * 9 + 2) % 19 < 4 && random > 0.24 ? '#b77b45' : baseColor; // [NEW] 회색 돌 사이에 황갈색 철 픽셀을 배치한다.
  }); // [NEW] 철 광석 타일을 완성한다.
  drawTile(context, TILE.DiamondOre, ['#777777', '#858585', '#969696', '#6c6c6c'], 137, (x, y, random, baseColor) => { // [NEW] 희귀 광석에 눈에 띄는 청록 조각을 그린다.
    return (x * 11 + y * 7 + 4) % 23 < 3 && random > 0.2 ? '#36d7d0' : baseColor; // [NEW] 돌 무늬 안에 작은 다이아몬드 픽셀을 드러낸다.
  }); // [NEW] 다이아몬드 광석 타일을 완성한다.
  drawTile(context, TILE.Cactus, ['#28733c', '#348447', '#409250', '#236735'], 139, (x, y, random, baseColor) => { // [NEW] 선인장에 세로 골과 가시 픽셀을 만든다.
    if (x % 5 === 0) { // [NEW] 세로 골을 규칙적으로 배치한다.
      return '#1e5d32'; // [NEW] 골을 주변보다 짙은 초록으로 그린다.
    } // [NEW] 선인장 골 처리를 끝낸다.
    return (x * 3 + y * 5) % 29 === 0 && random > 0.3 ? '#d6d49a' : baseColor; // [NEW] 드문 밝은 가시 픽셀과 초록 바탕을 섞는다.
  }); // [NEW] 선인장 타일을 완성한다.
  drawTile(context, TILE.Snow, ['#e8f3f5', '#d8e9ed', '#f4fbfc', '#c9dfe5'], 149, (x, y, random, baseColor) => { // [NEW] 눈 표면에 푸른 그림자 픽셀을 섞는다.
    return (x + y * 3) % 17 === 0 && random > 0.25 ? '#a9c7d1' : baseColor; // [NEW] 차가운 청색 점으로 눈의 입체감을 만든다.
  }); // [NEW] 눈 타일을 완성한다.
  drawTile(context, TILE.Planks, ['#b9854d', '#c7955c', '#d2a46a', '#a97543'], 157, (x, y, random, baseColor) => { // [NEW] 판자 타일에 밝고 어두운 나뭇결을 그린다. // [NEW]
    return (y % 5 === 0 || (x + y * 3) % 23 === 0) && random > 0.25 ? '#87552f' : baseColor; // [NEW] 일정한 나뭇결과 작은 옹이 픽셀을 만든다. // [NEW]
  }); // [NEW] 판자 타일을 완성한다. // [NEW]

  const texture = new CanvasTexture(canvas); // [NEW] 캔버스 픽셀을 Three.js 텍스처로 바꾼다.
  texture.magFilter = NearestFilter; // [NEW] 확대 시 가장 가까운 픽셀을 선택해 선명하게 보인다.
  texture.minFilter = NearestFilter; // [NEW] 축소 시에도 픽셀아트 모양을 유지한다.
  texture.generateMipmaps = false; // [NEW] 타일 경계가 섞이는 밉맵 생성을 비활성화한다.
  texture.colorSpace = SRGBColorSpace; // [NEW] 캔버스의 색을 화면 색공간에 맞춘다.
  texture.needsUpdate = true; // [NEW] 캔버스에서 만든 픽셀을 GPU에 업로드하도록 표시한다.
  return texture; // [NEW] 준비된 아틀라스 텍스처를 반환한다.
} // [NEW] 아틀라스 생성 함수를 끝낸다.

// [NEW] 블록과 면 방향을 받아 아틀라스의 타일 번호를 찾는다.
export function getTextureTile(blockId: BlockId, face: TextureFace): number { // [NEW] 메셔가 면마다 정확한 픽셀 타일을 선택하게 한다.
  return BLOCK_UV_TILES[blockId][face]; // [NEW] 매핑 테이블에서 타일 번호를 반환한다.
} // [NEW] 타일 조회 함수를 끝낸다.

// [NEW] UV 타일 경계를 반 픽셀 안쪽으로 당겨 이웃 타일의 색 번짐을 막는다.
const UV_BOUNDS: readonly TileUVBounds[] = Array.from({ length: ATLAS_TILE_COUNT }, (_unused, tileIndex) => { // [NEW] 타일별 UV 범위를 모듈 시작 시 한 번 계산한다.
  const tileX = tileIndex % ATLAS_COLUMNS; // [NEW] 타일의 열 번호를 계산한다.
  const tileY = Math.floor(tileIndex / ATLAS_COLUMNS); // [NEW] 타일의 행 번호를 계산한다.
  return { // [NEW] 정규화한 픽셀 중심 경계를 반환한다.
    uMin: (tileX * TILE_SIZE + 0.5) / ATLAS_SIZE, // [NEW] 왼쪽 픽셀 중심부터 샘플링한다.
    uMax: ((tileX + 1) * TILE_SIZE - 0.5) / ATLAS_SIZE, // [NEW] 오른쪽 픽셀 중심까지만 샘플링한다.
    vMin: 1 - ((tileY + 1) * TILE_SIZE - 0.5) / ATLAS_SIZE, // [NEW] 캔버스 아래쪽 행을 Three.js UV 방향에 맞춘다.
    vMax: 1 - (tileY * TILE_SIZE + 0.5) / ATLAS_SIZE, // [NEW] 캔버스 위쪽 행을 Three.js UV 방향에 맞춘다.
  }; // [NEW] 타일의 UV 경계를 끝낸다.
}); // [NEW] 전체 타일의 UV 경계 계산을 끝낸다.

// [NEW] 범위가 벗어난 타일 번호는 조용히 잘못된 텍스처로 대체하지 않는다.
export function getTileUVBounds(tileIndex: number): TileUVBounds { // [NEW] 메셔가 재사용할 UV 경계 객체를 반환한다.
  const bounds = UV_BOUNDS[tileIndex]; // [NEW] 미리 계산한 경계 목록에서 타일을 찾는다.
  if (!bounds) { // [NEW] 잘못된 타일 번호인지 확인한다.
    throw new RangeError(`아틀라스 타일 번호가 범위를 벗어났습니다: ${tileIndex}`); // [NEW] 잘못된 매핑을 개발자에게 명확히 알린다.
  } // [NEW] 타일 번호 확인을 끝낸다.
  return bounds; // [NEW] 계산을 반복하지 않고 기존 경계 객체를 반환한다.
} // [NEW] UV 경계 조회 함수를 끝낸다.
