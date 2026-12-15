// [NEW] 월드 좌표에서 반복 가능한 2D 퍼린 노이즈와 fBM을 제공한다.
const GRADIENTS: readonly (readonly [number, number])[] = [ // [NEW] 격자마다 사용할 여덟 방향 기울기다.
  [1, 0], [-1, 0], [0, 1], [0, -1], // [NEW] 수평과 수직 기울기다.
  [1, 1], [-1, 1], [1, -1], [-1, -1], // [NEW] 대각선 기울기다.
]; // [NEW] 기울기 목록을 끝낸다.

// [NEW] 3D 격자에서 터널을 만들 여섯 쌍의 대각선 기울기다.
const GRADIENTS_3D: readonly (readonly [number, number, number])[] = [ // [NEW] 3차원 Perlin 표본에서 사용할 열두 방향이다.
  [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], // [NEW] xy 평면 기울기다.
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1], // [NEW] xz 평면 기울기다.
  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1], // [NEW] yz 평면 기울기다.
]; // [NEW] 3D 기울기 목록을 끝낸다.

// [NEW] 2D와 3D 샘플러가 같은 시드 셔플 규칙을 공유한다.
function createPermutation(seed: number): Uint8Array { // [NEW] 고정 시드의 512칸 Perlin 순열표를 만든다.
  if (!Number.isInteger(seed)) { // [NEW] 시드가 격자 해시에 맞는 정수인지 확인한다.
    throw new RangeError(`노이즈 시드는 정수여야 합니다: ${seed}`); // [NEW] 잘못된 시드 설정을 명확히 알린다.
  } // [NEW] 시드 검사를 끝낸다.
  let randomState = seed >>> 0; // [NEW] 음수 시드도 고정된 32비트 값으로 변환한다.
  const basePermutation = new Uint8Array(256); // [NEW] 셔플 전 기본 순열을 만든다.
  const permutation = new Uint8Array(512); // [NEW] 배열 경계 분기 없이 반복 조회할 표다.
  for (let index = 0; index < basePermutation.length; index += 1) { // [NEW] 기본 순열에 0부터 255까지 넣는다.
    basePermutation[index] = index; // [NEW] 각 값으로 자기 인덱스를 저장한다.
  } // [NEW] 기본 순열 초기화를 끝낸다.
  for (let index = basePermutation.length - 1; index > 0; index -= 1) { // [NEW] 편향 없는 Fisher-Yates 방식으로 섞는다.
    randomState = (Math.imul(randomState, 1664525) + 1013904223) >>> 0; // [NEW] 시드에서 다음 난수를 결정론적으로 만든다.
    const swapIndex = randomState % (index + 1); // [NEW] 현재 위치와 교환할 위치를 선택한다.
    const previousValue = basePermutation[index] ?? 0; // [NEW] 현재 값을 잠시 보관한다.
    basePermutation[index] = basePermutation[swapIndex] ?? 0; // [NEW] 선택한 값을 현재 위치로 옮긴다.
    basePermutation[swapIndex] = previousValue; // [NEW] 이전 값을 선택한 위치에 넣는다.
  } // [NEW] 순열 셔플을 끝낸다.
  for (let index = 0; index < permutation.length; index += 1) { // [NEW] 음수 좌표도 배열 범위 안에서 조회하도록 두 배로 채운다.
    permutation[index] = basePermutation[index & 255] ?? 0; // [NEW] 256칸 순열을 512칸으로 반복 복사한다.
  } // [NEW] 반복 순열표 준비를 끝낸다.
  return permutation; // [NEW] 결정론적 순열표를 반환한다.
} // [NEW] 공통 순열표 생성을 끝낸다.

// [NEW] 시드로 순열표를 고정해 월드 좌표의 노이즈가 결정론적으로 유지되게 한다.
export class PerlinNoise2D { // [NEW] 2D 퍼린 노이즈 샘플러다.
  private readonly permutation: Uint8Array; // [NEW] 좌표 해시에 반복 사용할 순열표다.

  constructor(seed: number) { // [NEW] 월드 시드를 받아 순열표를 한 번만 만든다.
    this.permutation = createPermutation(seed); // [NEW] 2D·3D 샘플러에서 같은 셔플 구현을 재사용한다.
  } // [NEW] 노이즈 생성자를 끝낸다.

  // [NEW] 임의의 실수 월드 좌표에서 부드러운 -1~1 퍼린 값을 계산한다.
  sample(x: number, z: number): number { // [NEW] 정수·음수 좌표 경계에서도 연속적인 노이즈를 반환한다.
    if (!Number.isFinite(x) || !Number.isFinite(z)) { // [NEW] 무한대나 NaN이 해시 인덱스가 되지 않게 검사한다.
      throw new RangeError(`노이즈 좌표는 유한한 숫자여야 합니다: (${x}, ${z})`); // [NEW] 잘못된 월드 좌표를 명확히 알린다.
    } // [NEW] 입력 좌표 검사를 끝낸다.
    const cellX = Math.floor(x); // [NEW] x가 속한 격자 칸의 정수 좌표를 구한다.
    const cellZ = Math.floor(z); // [NEW] z가 속한 격자 칸의 정수 좌표를 구한다.
    const offsetX = x - cellX; // [NEW] 격자 칸 안에서 x의 소수 위치를 구한다.
    const offsetZ = z - cellZ; // [NEW] 격자 칸 안에서 z의 소수 위치를 구한다.
    const wrappedX = cellX & 255; // [NEW] 음수 포함 모든 x를 순열 주기로 접는다.
    const wrappedZ = cellZ & 255; // [NEW] 음수 포함 모든 z를 순열 주기로 접는다.
    const fadeX = this.fade(offsetX); // [NEW] x축 보간의 기울기를 부드럽게 만든다.
    const fadeZ = this.fade(offsetZ); // [NEW] z축 보간의 기울기를 부드럽게 만든다.
    const lowerLeftHash = this.permutation[this.permutation[wrappedX] + wrappedZ]; // [NEW] 왼쪽 아래 격자의 기울기 해시를 찾는다.
    const lowerRightHash = this.permutation[this.permutation[wrappedX + 1] + wrappedZ]; // [NEW] 오른쪽 아래 격자의 기울기 해시를 찾는다.
    const upperLeftHash = this.permutation[this.permutation[wrappedX] + wrappedZ + 1]; // [NEW] 왼쪽 위 격자의 기울기 해시를 찾는다.
    const upperRightHash = this.permutation[this.permutation[wrappedX + 1] + wrappedZ + 1]; // [NEW] 오른쪽 위 격자의 기울기 해시를 찾는다.
    const lowerLeft = this.gradientDot(lowerLeftHash, offsetX, offsetZ); // [NEW] 왼쪽 아래 기울기의 기여도를 구한다.
    const lowerRight = this.gradientDot(lowerRightHash, offsetX - 1, offsetZ); // [NEW] 오른쪽 아래 기울기의 기여도를 구한다.
    const upperLeft = this.gradientDot(upperLeftHash, offsetX, offsetZ - 1); // [NEW] 왼쪽 위 기울기의 기여도를 구한다.
    const upperRight = this.gradientDot(upperRightHash, offsetX - 1, offsetZ - 1); // [NEW] 오른쪽 위 기울기의 기여도를 구한다.
    const lower = lowerLeft + fadeX * (lowerRight - lowerLeft); // [NEW] 아래쪽 격자 기여도를 x축으로 보간한다.
    const upper = upperLeft + fadeX * (upperRight - upperLeft); // [NEW] 위쪽 격자 기여도를 x축으로 보간한다.
    return Math.max(-1, Math.min(1, (lower + fadeZ * (upper - lower)) * 1.41421356)); // [NEW] z축 보간 후 결과를 정해진 범위로 제한한다.
  } // [NEW] 퍼린 샘플 함수를 끝낸다.

  // [NEW] 격자 끝에서 1차·2차 미분이 0이 되는 6차 보간 곡선을 사용한다.
  private fade(value: number): number { // [NEW] 인접 격자 기여도를 자연스럽게 이어 준다.
    return value * value * value * (value * (value * 6 - 15) + 10); // [NEW] Perlin 표준 fade 곡선을 계산한다.
  } // [NEW] fade 계산을 끝낸다.

  // [NEW] 해시 방향 기울기와 격자 오프셋의 내적을 계산한다.
  private gradientDot(hash: number, x: number, z: number): number { // [NEW] 격자 한 점의 노이즈 기여도를 반환한다.
    const gradient = GRADIENTS[hash & 7] ?? GRADIENTS[0]; // [NEW] 해시 하위 비트로 기울기를 선택한다.
    if (!gradient) { // [NEW] 코드 상수 배열 자체가 비어 있는 경우를 방어한다.
      throw new Error('퍼린 노이즈 기울기 목록이 비어 있습니다.'); // [NEW] 잘못된 노이즈 설정을 숨기지 않는다.
    } // [NEW] 기울기 목록 검사를 끝낸다.
    return gradient[0] * x + gradient[1] * z; // [NEW] 기울기 방향으로 오프셋을 투영한다.
  } // [NEW] 기울기 계산을 끝낸다.
} // [NEW] 퍼린 노이즈 클래스를 끝낸다.

// [NEW] 월드 좌표에서 연속적인 결정론적 3D 퍼린 필드를 샘플링한다.
export class PerlinNoise3D { // [NEW] 동굴과 광맥 형상에 사용할 3차원 노이즈다.
  private readonly permutation: Uint8Array; // [NEW] 3D 격자 꼭짓점의 기울기를 조회할 순열표다.

  constructor(seed: number) { // [NEW] 용도별 시드를 받아 독립적인 3D 필드를 만든다.
    this.permutation = createPermutation(seed); // [NEW] 2D 지형과 동일한 시드 셔플 규칙을 사용한다.
  } // [NEW] 3D 노이즈 생성자를 끝낸다.

  // [NEW] 실수 x-y-z 좌표에서 보간된 3D 노이즈를 계산한다.
  sample(x: number, y: number, z: number): number { // [NEW] 음수 좌표와 청크 경계에서도 연속된 값을 반환한다.
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) { // [NEW] 무한대나 NaN이 격자 인덱스가 되지 않게 검사한다.
      throw new RangeError(`3D 노이즈 좌표는 유한해야 합니다: (${x}, ${y}, ${z})`); // [NEW] 잘못된 월드 좌표를 명확히 알린다.
    } // [NEW] 3D 입력 검사를 끝낸다.
    const cellX = Math.floor(x); // [NEW] x가 속한 격자 칸의 정수 좌표다.
    const cellY = Math.floor(y); // [NEW] y가 속한 격자 칸의 정수 좌표다.
    const cellZ = Math.floor(z); // [NEW] z가 속한 격자 칸의 정수 좌표다.
    const offsetX = x - cellX; // [NEW] x축 격자 내부 소수 위치다.
    const offsetY = y - cellY; // [NEW] y축 격자 내부 소수 위치다.
    const offsetZ = z - cellZ; // [NEW] z축 격자 내부 소수 위치다.
    const wrappedX = cellX & 255; // [NEW] 큰 월드 좌표를 순열 주기에 맞춰 접는다.
    const wrappedY = cellY & 255; // [NEW] y 좌표도 순열표 범위에 맞춘다.
    const wrappedZ = cellZ & 255; // [NEW] 음수 z도 반복 가능한 순열 인덱스로 만든다.
    const hashX0 = this.permutation[wrappedX] ?? 0; // [NEW] x축 첫 번째 격자 기울기 해시를 읽는다.
    const hashX1 = this.permutation[wrappedX + 1] ?? 0; // [NEW] x축 다음 격자의 기울기 해시를 읽는다.
    const hashXY00 = (this.permutation[hashX0 + wrappedY] ?? 0) + wrappedZ; // [NEW] x0-y0-z0 격자의 순열 인덱스를 합성한다.
    const hashXY01 = (this.permutation[hashX0 + wrappedY + 1] ?? 0) + wrappedZ; // [NEW] x0-y1-z0 격자의 순열 인덱스를 합성한다.
    const hashXY10 = (this.permutation[hashX1 + wrappedY] ?? 0) + wrappedZ; // [NEW] x1-y0-z0 격자의 순열 인덱스를 합성한다.
    const hashXY11 = (this.permutation[hashX1 + wrappedY + 1] ?? 0) + wrappedZ; // [NEW] x1-y1-z0 격자의 순열 인덱스를 합성한다.
    const fadeX = this.fade(offsetX); // [NEW] x축 격자 보간을 부드럽게 한다.
    const fadeY = this.fade(offsetY); // [NEW] y축 격자 보간을 부드럽게 한다.
    const fadeZ = this.fade(offsetZ); // [NEW] z축 격자 보간을 부드럽게 한다.
    const n000 = this.gradientDot(this.permutation[hashXY00] ?? 0, offsetX, offsetY, offsetZ); // [NEW] x0-y0-z0 꼭짓점의 기여도를 계산한다.
    const n001 = this.gradientDot(this.permutation[hashXY00 + 1] ?? 0, offsetX, offsetY, offsetZ - 1); // [NEW] x0-y0-z1 꼭짓점의 기여도를 계산한다.
    const n010 = this.gradientDot(this.permutation[hashXY01] ?? 0, offsetX, offsetY - 1, offsetZ); // [NEW] x0-y1-z0 꼭짓점의 기여도를 계산한다.
    const n011 = this.gradientDot(this.permutation[hashXY01 + 1] ?? 0, offsetX, offsetY - 1, offsetZ - 1); // [NEW] x0-y1-z1 꼭짓점의 기여도를 계산한다.
    const n100 = this.gradientDot(this.permutation[hashXY10] ?? 0, offsetX - 1, offsetY, offsetZ); // [NEW] x1-y0-z0 꼭짓점의 기여도를 계산한다.
    const n101 = this.gradientDot(this.permutation[hashXY10 + 1] ?? 0, offsetX - 1, offsetY, offsetZ - 1); // [NEW] x1-y0-z1 꼭짓점의 기여도를 계산한다.
    const n110 = this.gradientDot(this.permutation[hashXY11] ?? 0, offsetX - 1, offsetY - 1, offsetZ); // [NEW] x1-y1-z0 꼭짓점의 기여도를 계산한다.
    const n111 = this.gradientDot(this.permutation[hashXY11 + 1] ?? 0, offsetX - 1, offsetY - 1, offsetZ - 1); // [NEW] x1-y1-z1 꼭짓점의 기여도를 계산한다.
    const x00 = n000 + fadeX * (n100 - n000); // [NEW] y0-z0 평면에서 x축으로 보간한다.
    const x01 = n001 + fadeX * (n101 - n001); // [NEW] y0-z1 평면에서 x축으로 보간한다.
    const x10 = n010 + fadeX * (n110 - n010); // [NEW] y1-z0 평면에서 x축으로 보간한다.
    const x11 = n011 + fadeX * (n111 - n011); // [NEW] y1-z1 평면에서 x축으로 보간한다.
    const y0 = x00 + fadeY * (x10 - x00); // [NEW] z0 평면에서 y축으로 보간한다.
    const y1 = x01 + fadeY * (x11 - x01); // [NEW] z1 평면에서 y축으로 보간한다.
    return Math.max(-1, Math.min(1, (y0 + fadeZ * (y1 - y0)) * 0.87)); // [NEW] z축으로 최종 보간하고 출력을 제한한다.
  } // [NEW] 3D 노이즈 표본을 끝낸다.

  // [NEW] 3D 격자 끝의 미분이 0이 되는 같은 fade 곡선을 사용한다.
  private fade(value: number): number { // [NEW] 격자 경계에서도 노이즈가 부드럽게 이어지게 한다.
    return value * value * value * (value * (value * 6 - 15) + 10); // [NEW] Perlin 표준 fade 곡선을 계산한다.
  } // [NEW] 3D fade 계산을 끝낸다.

  // [NEW] 해시 방향 기울기와 3D 격자 오프셋의 내적을 계산한다.
  private gradientDot(hash: number, x: number, y: number, z: number): number { // [NEW] 꼭짓점 하나의 노이즈 기여도를 반환한다.
    const gradient = GRADIENTS_3D[hash % GRADIENTS_3D.length]; // [NEW] 해시를 열두 대각선 기울기 중 하나에 연결한다.
    if (!gradient) { // [NEW] 3D 기울기 상수 목록이 비었는지 확인한다.
      throw new Error('3D 퍼린 노이즈 기울기 목록이 비어 있습니다.'); // [NEW] 잘못된 노이즈 설정을 숨기지 않는다.
    } // [NEW] 3D 기울기 확인을 끝낸다.
    return gradient[0] * x + gradient[1] * y + gradient[2] * z; // [NEW] 기울기 방향으로 3D 오프셋을 투영한다.
  } // [NEW] 3D 기울기 계산을 끝낸다.
} // [NEW] 3D 퍼린 노이즈 클래스를 끝낸다.

// [NEW] 여러 옥타브의 노이즈를 합쳐 대규모 지형과 세부 굴곡을 만든다.
export function sampleFbm2D(noise: PerlinNoise2D, x: number, z: number, octaveCount: number, persistence = 0.5, lacunarity = 2): number { // [NEW] 주파수와 진폭이 다른 노이즈의 가중 평균을 반환한다.
  if (!Number.isInteger(octaveCount) || octaveCount < 1) { // [NEW] 최소 한 옥타브가 있어야 정상적인 fBM을 계산한다.
    throw new RangeError(`fBM 옥타브 수는 양의 정수여야 합니다: ${octaveCount}`); // [NEW] 잘못된 옥타브 설정을 알린다.
  } // [NEW] 옥타브 수 검사를 끝낸다.
  if (!Number.isFinite(persistence) || persistence < 0 || persistence > 1) { // [NEW] 진폭 감소율이 유효 범위인지 검사한다.
    throw new RangeError(`fBM persistence는 0~1 사이여야 합니다: ${persistence}`); // [NEW] 잘못된 진폭 설정을 알린다.
  } // [NEW] 진폭 감소율 검사를 끝낸다.
  if (!Number.isFinite(lacunarity) || lacunarity <= 1) { // [NEW] 세부 옥타브가 점점 높은 주파수를 가져야 한다.
    throw new RangeError(`fBM lacunarity는 1보다 커야 합니다: ${lacunarity}`); // [NEW] 잘못된 주파수 설정을 알린다.
  } // [NEW] 주파수 증가율 검사를 끝낸다.
  let total = 0; // [NEW] 옥타브 노이즈의 가중 합계를 누적한다.
  let amplitude = 1; // [NEW] 가장 큰 형태를 만드는 첫 옥타브의 진폭이다.
  let frequency = 1; // [NEW] 전달받은 좌표 배율을 첫 옥타브에 그대로 적용한다.
  let amplitudeTotal = 0; // [NEW] 결과를 정규화할 진폭 합계를 누적한다.
  for (let octave = 0; octave < octaveCount; octave += 1) { // [NEW] 지정된 옥타브 수만큼 노이즈를 더한다.
    total += noise.sample(x * frequency, z * frequency) * amplitude; // [NEW] 현재 주파수의 노이즈를 진폭만큼 반영한다.
    amplitudeTotal += amplitude; // [NEW] 가중 평균의 분모를 누적한다.
    amplitude *= persistence; // [NEW] 다음 세부 옥타브의 진폭을 줄인다.
    frequency *= lacunarity; // [NEW] 다음 세부 옥타브의 주파수를 높인다.
  } // [NEW] 모든 옥타브 계산을 끝낸다.
  return total / amplitudeTotal; // [NEW] 노이즈 출력 크기를 일정하게 정규화한다.
} // [NEW] fBM 계산 함수를 끝낸다.

// [NEW] 3D 퍼린 샘플을 옥타브별로 합쳐 터널과 광맥의 크기를 조절한다.
export function sampleFbm3D(noise: PerlinNoise3D, x: number, y: number, z: number, octaveCount: number, persistence = 0.5, lacunarity = 2): number { // [NEW] 좌표와 진폭이 다른 3D 노이즈의 가중 평균을 반환한다.
  if (!Number.isInteger(octaveCount) || octaveCount < 1) { // [NEW] 최소 한 옥타브가 있어야 정상적인 fBM을 계산한다.
    throw new RangeError(`3D fBM 옥타브 수는 양의 정수여야 합니다: ${octaveCount}`); // [NEW] 잘못된 옥타브 설정을 알린다.
  } // [NEW] 3D 옥타브 수 검사를 끝낸다.
  if (!Number.isFinite(persistence) || persistence < 0 || persistence > 1) { // [NEW] 진폭 감소율이 유효 범위인지 검사한다.
    throw new RangeError(`3D fBM persistence는 0~1 사이여야 합니다: ${persistence}`); // [NEW] 잘못된 진폭 설정을 알린다.
  } // [NEW] 3D 진폭 설정 검사를 끝낸다.
  if (!Number.isFinite(lacunarity) || lacunarity <= 1) { // [NEW] 세부 옥타브가 더 높은 주파수를 가져야 한다.
    throw new RangeError(`3D fBM lacunarity는 1보다 커야 합니다: ${lacunarity}`); // [NEW] 잘못된 주파수 설정을 알린다.
  } // [NEW] 3D 주파수 설정 검사를 끝낸다.
  let total = 0; // [NEW] 옥타브 노이즈의 가중 합계를 누적한다.
  let amplitude = 1; // [NEW] 첫 번째 옥타브의 진폭이다.
  let frequency = 1; // [NEW] 전달 좌표를 첫 옥타브에 그대로 사용한다.
  let amplitudeTotal = 0; // [NEW] 출력 정규화 분모를 누적한다.
  for (let octave = 0; octave < octaveCount; octave += 1) { // [NEW] 지정된 옥타브 수만큼 노이즈를 더한다.
    total += noise.sample(x * frequency, y * frequency, z * frequency) * amplitude; // [NEW] 현재 3D 주파수의 노이즈를 진폭만큼 반영한다.
    amplitudeTotal += amplitude; // [NEW] 가중 평균의 분모를 누적한다.
    amplitude *= persistence; // [NEW] 다음 세부 옥타브의 진폭을 줄인다.
    frequency *= lacunarity; // [NEW] 다음 세부 옥타브의 주파수를 높인다.
  } // [NEW] 3D 옥타브 계산을 끝낸다.
  return total / amplitudeTotal; // [NEW] 3D 노이즈 출력을 일정한 범위로 정규화한다.
} // [NEW] 3D fBM 계산을 끝낸다.
