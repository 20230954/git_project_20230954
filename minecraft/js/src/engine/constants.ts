// [NEW] 게임 전체에서 공유할 청크 크기와 블록 규칙을 한 곳에 둔다.
export const CHUNK_WIDTH = 16; // [NEW] 청크의 x축 블록 개수다.
export const CHUNK_HEIGHT = 64; // [NEW] 청크의 y축 블록 개수다.
export const CHUNK_DEPTH = 16; // [NEW] 청크의 z축 블록 개수다.
export const CHUNK_VOLUME = CHUNK_WIDTH * CHUNK_HEIGHT * CHUNK_DEPTH; // [NEW] Uint8Array에 필요한 블록 수다.
export const CHUNK_SIZE = { width: CHUNK_WIDTH, height: CHUNK_HEIGHT, depth: CHUNK_DEPTH } as const; // [NEW] 청크 크기를 읽기 쉬운 불변 객체로도 제공한다.
export const SEA_LEVEL = 24; // [NEW] 해안 지형과 물 표면이 맞닿는 월드 y 좌표다.
export const RENDER_DISTANCE_CHUNKS = 6; // [NEW] 플레이어 주변에서 유지할 청크 반경이다.
export const MIN_RENDER_DISTANCE_CHUNKS = 4;
export const MAX_RENDER_DISTANCE_CHUNKS = 12;
export const SKY_COLOR = 0x87ceeb; // [NEW] 장면 배경과 원거리 안개가 자연스럽게 이어질 하늘색이다.
export const FOG_START_CHUNKS = 3.5; // [NEW] 안개가 시작되는 시야 거리의 청크 배수다.
export const FOG_END_CHUNKS = RENDER_DISTANCE_CHUNKS; // [NEW] 안개가 시야 거리 끝에서 완전히 섞이게 한다.
export const DAY_CYCLE_DURATION_SECONDS = 300; // [NEW] 게임 내 하루가 실제 5분 동안 낮과 밤을 순환하게 한다.
export const MAX_TERRAIN_HEIGHT = 56; // [NEW] 지표가 청크 꼭대기에 닿지 않도록 최대 지면 높이를 제한한다.
export const MIN_TERRAIN_HEIGHT = 5; // [NEW] 지하 돌과 기반암 층을 확보할 최소 지표 높이다.
export const TERRAIN_SOIL_DEPTH = 4; // [NEW] 풀밭 아래 흙 층의 두께다.
export const BEACH_HEIGHT_RANGE = 3; // [NEW] 해수면 주변 모래층의 높이 범위다.
export const BIOME_NOISE_SCALE = 0.006; // [NEW] 온도와 습도의 대륙 규모 분포를 만든다.
export const DESERT_TEMPERATURE_THRESHOLD = 0.58; // [NEW] 따뜻한 지역을 사막 후보로 분류한다.
export const DESERT_HUMIDITY_LIMIT = 0.52; // [NEW] 습도가 낮은 따뜻한 지역만 사막으로 만든다.
export const TAIGA_TEMPERATURE_LIMIT = 0.4; // [NEW] 낮은 온도의 지역을 타이가 후보로 분류한다.
export const TAIGA_HUMIDITY_THRESHOLD = 0.68; // [NEW] 서늘하고 습한 지역을 타이가로 만든다.
export const MOUNTAIN_SNOWLINE = 36; // [NEW] 타이가 산악 지대의 고지대에 눈을 쌓는다.
export const CACTUS_CHANCE_PER_THOUSAND = 22; // [NEW] 사막 열마다 낮은 확률로 선인장을 배치한다.
export const CACTUS_MAX_HEIGHT = 3; // [NEW] 선인장 구조물의 최대 높이다.
export const CAVE_MIN_Y = 4; // [NEW] 기반암 위쪽에서 동굴 생성을 시작한다.
export const CAVE_SURFACE_CLEARANCE = 5; // [NEW] 표면이 무너지지 않도록 동굴 위에 남길 층 수다.
export const CAVE_TUNNEL_THRESHOLD = 0.91; // [NEW] 리지 노이즈가 이 값보다 높을 때 가느다란 터널을 판다.
export const CAVE_CHAMBER_THRESHOLD = 0.57; // [NEW] 넓은 공동을 만드는 저주파 노이즈 임계값이다.
export const ORE_COAL_MAX_Y = 52; // [NEW] 석탄 광맥의 상한 깊이를 제한한다.
export const ORE_IRON_MAX_Y = 38; // [NEW] 철 광맥을 더 깊은 층에 분포시킨다.
export const ORE_DIAMOND_MAX_Y = 15; // [NEW] 다이아몬드를 가장 깊은 층에 희소하게 둔다.
export const TREE_CELL_SIZE = 6; // [NEW] 월드 좌표에서 나무 후보를 나눌 결정론적 격자 크기다.
export const TREE_CHANCE_PER_THOUSAND = 240; // [NEW] 후보 격자마다 나무를 놓을 확률을 천분율로 설정한다.
export const TREE_CANOPY_RADIUS = 2; // [NEW] 나뭇잎 수관이 뻗는 최대 수평 반경이다.
export const TREE_CANDIDATE_MARGIN = TREE_CANOPY_RADIUS; // [NEW] 청크 경계 밖에서 뻗어 들어오는 나무 수관 폭이다.
export const WORLD_SEED = 8675309; // [NEW] 지형과 나무 배치에 공통으로 사용할 월드 시드다.
export const CHUNK_LOADS_PER_FRAME = 3; // [NEW] 워커 생성 요청을 프레임마다 분산한다.
export const CHUNK_MESHES_PER_FRAME = 3; // [NEW] dirty 메시 워커 요청을 프레임마다 제한한다.
export const CHUNK_UNLOADS_PER_FRAME = 8; // [NEW] 언로드 메시 해제를 프레임에 분산한다.

// [NEW] 0은 비어 있는 공간으로 예약하고 실제 블록은 1부터 시작한다.
export enum BlockId { // [NEW] 청크 데이터에 저장할 블록 ID를 정의한다.
  Air = 0, // [NEW] 블록이 없는 칸을 나타낸다.
  Grass = 1, // [NEW] 윗면 잔디와 옆면 흙으로 표현한다.
  Dirt = 2, // [NEW] 흙 블록을 나타낸다.
  Stone = 3, // [NEW] 돌 블록을 나타낸다.
  Sand = 4, // [NEW] 모래 블록을 나타낸다.
  Wood = 5, // [NEW] 나무 옆면과 나이테 윗면을 가진 원목이다.
  Leaves = 6, // [NEW] 잎사귀 무늬의 반투명 블록이다.
  Glass = 7, // [NEW] 유리 무늬의 반투명 블록이다.
  Water = 8, // [NEW] 물결 무늬의 반투명 블록이다.
  Bedrock = 9, // [NEW] 청크 바닥을 막는 기반암 블록이다.
  CoalOre = 10, // [NEW] 돌에 검은 석탄 조각이 박힌 광석이다.
  IronOre = 11, // [NEW] 돌에 황갈색 철 조각이 박힌 광석이다.
  DiamondOre = 12, // [NEW] 돌에 청록색 다이아몬드 조각이 박힌 희귀 광석이다.
  Cactus = 13, // [NEW] 건조 바이옴에 생성되는 선인장 블록이다.
  Snow = 14, // [NEW] 높은 산악 지대의 눈 표면 블록이다.
  Planks = 15, // [NEW] 원목을 조합해 만드는 설치 가능한 판자 블록이다. // [NEW]
} // [NEW] 블록 ID 열거형을 끝낸다.

// [NEW] 온도와 습도 샘플을 세 가지 지형 생태계로 분류한다.
export enum BiomeId { // [NEW] 청크 표면과 구조물이 공유할 바이옴 종류다.
  Plains = 'plains', // [NEW] 풀·흙과 넓은 초목이 있는 평원이다.
  Desert = 'desert', // [NEW] 모래층과 선인장이 있는 건조 지대다.
  Taiga = 'taiga', // [NEW] 서늘한 숲과 높은 산악 지형이다.
} // [NEW] 바이옴 열거형을 끝낸다.
// [NEW] 투명 버퍼로 따로 렌더링할 블록을 명시한다.
export const TRANSPARENT_BLOCK_IDS: ReadonlySet<BlockId> = new Set([BlockId.Leaves, BlockId.Glass, BlockId.Water]); // [NEW] 잎사귀·유리·물을 불투명 메시와 분리한다.

// [NEW] 물리 단계에서 사용할 고정값도 이 파일에서 관리한다.
export const PLAYER_WIDTH = 0.6; // [NEW] 플레이어 AABB의 가로 폭이다.
export const PLAYER_HEIGHT = 1.8; // [NEW] 플레이어 AABB의 높이다.
export const PLAYER_EYE_HEIGHT = 1.62; // [NEW] 플레이어 발에서 시점까지의 높이다.
export const PLAYER_CROUCH_HEIGHT = 1.5; // [NEW] 웅크렸을 때 낮은 통로를 통과하도록 몸체 높이를 줄인다.
export const PLAYER_CROUCH_EYE_HEIGHT = 1.2; // [NEW] 웅크린 자세가 화면 시점에도 반영되게 한다.
export const PLAYER_WALK_SPEED = 4.3; // [NEW] 지상 이동 속도를 초당 블록 단위로 지정한다.
export const PLAYER_SPRINT_MULTIPLIER = 1.65; // 달리기 속도를 걷기 속도에 곱한다.
export const DOUBLE_TAP_SPRINT_WINDOW_MS = 300; // W 두 번 입력을 달리기로 인식하는 최대 간격이다.
export const PLAYER_CROUCH_SPEED = 1.8; // [NEW] 웅크린 채 가장자리에서 조심스럽게 움직일 속도다.
export const PLAYER_WATER_SPEED_MULTIPLIER = 0.55; // [NEW] 물속 이동을 지상보다 느리게 만든다.
export const PLAYER_GROUND_ACCELERATION = 32; // [NEW] 지상 입력 반응을 부드럽게 하되 조작성을 유지한다.
export const PLAYER_WATER_ACCELERATION = 6; // [NEW] 물속에서 가속과 감속이 느려지는 정도다.
export const PLAYER_WATER_VERTICAL_DRAG = 2.5; // [NEW] 물속 수직 속도를 감쇠해 부력이 안정되게 한다.
export const PLAYER_MOUSE_SENSITIVITY = 0.0025; // [NEW] 마우스 이동량을 라디안 단위 시점 회전으로 바꾼다.
export const PLAYER_COLLISION_EPSILON = 0.001; // [NEW] 블록 경계에 정확히 겹쳐 떨리는 현상을 피한다.
export const PLAYER_SWEEP_STEP = 0.2; // [NEW] 빠른 프레임 이동도 작은 AABB 단계로 쓸어 충돌을 놓치지 않는다.
export const PLAYER_MAX_PITCH = Math.PI / 2 - 0.001; // [NEW] 시점이 수직을 지나 뒤집히지 않도록 제한한다.
export const FIXED_TIME_STEP = 1 / 60; // [NEW] 물리 업데이트의 기준 시간 간격이다.
export const MAX_FRAME_DELTA = 0.05; // [NEW] 탭 복귀 후 큰 시간 간격으로 물체가 튀는 현상을 제한한다.
export const GRAVITY = 20; // [NEW] 이후 플레이어 물리에 사용할 중력 가속도다.
export const JUMP_VELOCITY = 8; // [NEW] 이후 점프 시작 속도다.
export const WATER_BUOYANCY = GRAVITY * 1.4; // [NEW] 몸이 잠길수록 중력보다 큰 부력을 적용한다.
export const REACH_DISTANCE = 5; // [NEW] 이후 블록 조준에 사용할 최대 거리다.
