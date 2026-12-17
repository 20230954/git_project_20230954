// [NEW] 카메라 우하단에 블록과 손을 그리는 1인칭 장식 모델이다.
import { BoxGeometry, BufferGeometry, CanvasTexture, DoubleSide, Group, Mesh, MeshLambertMaterial, NearestFilter, PerspectiveCamera, PlaneGeometry, SRGBColorSpace } from 'three'; // [NEW] 재사용 큐브와 픽셀 텍스처 재질을 만든다.
import { BlockId } from '../engine/constants'; // [NEW] 선택 가능한 핫바 블록을 표시한다.
import { CraftItemId, type InventoryItemId } from '../entities/inventory';
import { getTextureTile, getTileUVBounds, type TextureFace } from '../engine/textureAtlas'; // [NEW] 블록별 방향 UV를 기존 아틀라스에서 읽는다.

// [NEW] 시점에 상대적인 손과 블록 모델의 이동·회전 기준값이다.
const VIEW_MODEL_ORIGIN_X = 0.43; // [NEW] 모델을 화면 오른쪽 아래에 둔다.
const VIEW_MODEL_ORIGIN_Y = -0.25; // [NEW] 손과 든 아이템이 핫바에 가리지 않게 화면 위로 올린다.
const VIEW_MODEL_ORIGIN_Z = -0.62; // [NEW] 모델을 카메라 앞쪽에 둔다.
const SWING_DURATION = 0.34; // [NEW] 클릭 타격 모션이 끝나는 시간이다.
const HOTBAR_BLOCKS: readonly BlockId[] = [BlockId.Grass, BlockId.Dirt, BlockId.Stone, BlockId.Sand, BlockId.Wood, BlockId.Leaves, BlockId.Glass, BlockId.CoalOre, BlockId.IronOre, BlockId.DiamondOre, BlockId.Cactus, BlockId.Snow, BlockId.Planks]; // [NEW] 배치 가능한 블록 아이템의 뷰모델을 미리 준비한다.
const CUBE_FACE_TEXTURES: readonly TextureFace[] = ['side', 'side', 'top', 'bottom', 'side', 'side']; // [NEW] BoxGeometry의 여섯 면을 블록 방향 텍스처에 연결한다.

function createRawMeatTexture(): CanvasTexture {
  const rows = [
    '....DDDD....',
    '..DDRRRRDD..',
    '.DRRRRRRRRD.',
    'DRRRRRFFRRRD',
    'DRRRRFFRRRRD',
    'DRRRLRRRRRRD',
    'DRRRRRRRRRRD',
    '.DRRRRRRRRD.',
    '..DDRRRRDD..',
    '....DDDD....',
  ];
  const colors: Readonly<Record<string, string>> = {
    D: '#782d2b',
    R: '#d95850',
    F: '#f5d9b8',
    L: '#f58b76',
  };
  const canvas = document.createElement('canvas');
  canvas.width = 16;
  canvas.height = 16;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('손에 든 고기 텍스처용 Canvas를 만들 수 없습니다.');
  }
  context.imageSmoothingEnabled = false;
  for (let y = 0; y < rows.length; y += 1) {
    const row = rows[y];
    if (!row) {
      throw new Error(`고기 텍스처 행을 찾을 수 없습니다: ${y}`);
    }
    for (let x = 0; x < row.length; x += 1) {
      const color = colors[row[x] ?? ''];
      if (color) {
        context.fillStyle = color;
        context.fillRect(x + 2, y + 3, 1, 1);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// [NEW] 선택 블록 텍스처를 큐브 지오메트리 UV에 한 번만 적용한다.
function createTexturedBlockGeometry(blockId: BlockId): BoxGeometry { // [NEW] 기존 텍스처 아틀라스를 손에 든 블록에 재사용한다.
  const geometry = new BoxGeometry(0.22, 0.22, 0.22); // [NEW] 화면 우하단에 보일 작은 정육면체다.
  const uvAttribute = geometry.getAttribute('uv'); // [NEW] BoxGeometry는 24개 면별 UV 정점을 제공한다.
  for (let faceIndex = 0; faceIndex < CUBE_FACE_TEXTURES.length; faceIndex += 1) { // [NEW] 여섯 방향마다 텍스처 타일을 정한다.
    const face = CUBE_FACE_TEXTURES[faceIndex]; // [NEW] 현재 큐브 방향의 텍스처 타입을 읽는다.
    if (!face) { // [NEW] 고정 면 테이블이 잘못됐는지 검사한다.
      throw new Error(`뷰모델 큐브 면을 찾을 수 없습니다: ${faceIndex}`); // [NEW] 잘못된 UV 연결을 명확히 알린다.
    } // [NEW] 큐브 면 검사를 끝낸다.
    const bounds = getTileUVBounds(getTextureTile(blockId, face)); // [NEW] 기존 아틀라스에서 해당 블록 면의 픽셀 범위를 가져온다.
    for (let cornerIndex = 0; cornerIndex < 4; cornerIndex += 1) { // [NEW] 한 면의 네 UV 정점을 재매핑한다.
      const uvIndex = faceIndex * 4 + cornerIndex; // [NEW] BoxGeometry의 면별 UV 정점 인덱스다.
      const localU = uvAttribute.getX(uvIndex); // [NEW] 큐브 면 원본 가로 UV 좌표다.
      const localV = uvAttribute.getY(uvIndex); // [NEW] 큐브 면 원본 세로 UV 좌표다.
      uvAttribute.setXY(uvIndex, bounds.uMin + localU * (bounds.uMax - bounds.uMin), bounds.vMin + localV * (bounds.vMax - bounds.vMin)); // [NEW] UV를 픽셀 아틀라스의 한 타일 안에 고정한다.
    } // [NEW] 현재 면 UV 재매핑을 끝낸다.
  } // [NEW] 여섯 면 텍스처 연결을 끝낸다.
  uvAttribute.needsUpdate = true; // [NEW] 수정한 UV 버퍼를 GPU에 업로드하도록 표시한다.
  geometry.computeVertexNormals(); // [NEW] 정육면체 면에 방향별 조명이 적용되게 한다.
  return geometry; // [NEW] 텍스처가 연결된 블록 지오메트리를 반환한다.
} // [NEW] 블록 UV 생성 함수를 끝낸다.

// [NEW] 선택 블록은 미리 만든 메시 중 하나만 보이도록 전환한다.
export class FirstPersonViewModel { // [NEW] 손·블록 표시와 보빙·스윙 애니메이션을 관리한다.
  private readonly root = new Group(); // [NEW] 카메라 공간에 배치할 모델 루트다.
  private readonly offhandRoot = new Group();
  private readonly arm = new Group(); // [NEW] 클릭 스윙 때 같이 움직일 팔 피벗이다.
  private readonly offhandArm: Group;
  private readonly armMeshes: readonly Mesh[]; // [NEW] 팔과 손 메시 참조를 보관한다.
  private readonly blockMeshes = new Map<BlockId, Mesh>(); // [NEW] 핫바별 블록 메시를 한 번만 생성한다.
  private readonly craftItemModels = new Map<CraftItemId, Group>();
  private readonly craftItemMaterials = new Map<number, MeshLambertMaterial>();
  private readonly craftItemGeometries: BufferGeometry[] = [];
  private readonly craftItemTextures: CanvasTexture[] = [];
  private readonly specialItemMaterials: MeshLambertMaterial[] = [];
  private readonly blockMaterial: MeshLambertMaterial; // [NEW] 아틀라스와 알파 텍스처를 공유한다.
  private readonly skinMaterial = new MeshLambertMaterial({ color: 0xd2ad8b });
  private readonly handMaterial = new MeshLambertMaterial({ color: 0xe0bc98 });
  private selectedBlock: BlockId | null = null; // [NEW] 시작 인벤토리가 비어 있어 손에는 블록을 들지 않는다.
  private selectedCraftModel: Group | null = null;
  private offhandItemId: InventoryItemId | null = null;
  private offhandItemModel: Group | Mesh | null = null;
  private offhandBaseRotationX = 0;
  private offhandBaseRotationZ = 0;
  private selectedCraftBaseRotationX = 0;
  private selectedCraftBaseRotationZ = 0;
  private bobPhase = 0; // [NEW] 이동 보빙을 프레임 독립적으로 진행한다.
  private swingElapsed = SWING_DURATION; // [NEW] 처음에는 클릭 스윙이 비활성화돼 있다.
  private damageFlashSeconds = 0;
  private isDamageFlashing = false;
  private thirdPerson = false;

  constructor(private readonly camera: PerspectiveCamera, atlas: CanvasTexture) { // [NEW] 기존 카메라와 아틀라스에 장식 모델을 연결한다.
    this.root.position.set(VIEW_MODEL_ORIGIN_X, VIEW_MODEL_ORIGIN_Y, VIEW_MODEL_ORIGIN_Z); // [NEW] 손과 블록의 화면 기준 위치를 고정한다.
    this.blockMaterial = new MeshLambertMaterial({ map: atlas, transparent: true, depthWrite: false }); // [NEW] 물·유리·잎사귀도 기존 픽셀 투명도로 표시한다.
    this.arm.position.set(-0.1, -0.04, -0.12);
    this.arm.rotation.set(-0.22, -0.1, -0.38);
    this.arm.scale.setScalar(0.78);
    const forearm = new Mesh(new BoxGeometry(0.078, 0.24, 0.082), this.skinMaterial);
    forearm.position.set(-0.005, -0.075, 0);
    const hand = new Mesh(new BoxGeometry(0.082, 0.078, 0.086), this.handMaterial);
    hand.position.set(-0.005, -0.16, -0.005);
    const thumb = new Mesh(new BoxGeometry(0.035, 0.047, 0.07), this.handMaterial);
    thumb.position.set(0.047, -0.15, -0.008);
    this.arm.add(forearm, hand, thumb);
    this.armMeshes = [forearm, hand, thumb];
    this.root.add(this.arm); // [NEW] 애니메이션 루트에 팔을 포함한다.
    this.offhandRoot.position.set(-VIEW_MODEL_ORIGIN_X, VIEW_MODEL_ORIGIN_Y, VIEW_MODEL_ORIGIN_Z);
    this.offhandRoot.scale.x = -1;
    this.offhandArm = this.arm.clone(true);
    this.offhandArm.visible = false;
    this.offhandArm.traverse((object) => {
      if (object instanceof Mesh) {
        object.renderOrder = 3;
      }
    });
    this.offhandRoot.add(this.offhandArm);
    for (const blockId of HOTBAR_BLOCKS) { // [NEW] 선택 가능한 블록 메시를 시작 시 한 번 만든다.
      const block = new Mesh(createTexturedBlockGeometry(blockId), this.blockMaterial); // [NEW] 큐브에 기존 텍스처 아틀라스를 적용한다.
      block.position.set(-0.15, -0.035, -0.13); // [NEW] 손가락 앞쪽 화면 우하단에 블록을 든다.
      block.rotation.set(0.48, 0.62, 0.22); // [NEW] 여러 면이 보이도록 복셀 큐브를 기울인다.
      block.renderOrder = 3; // [NEW] 손에 든 모델이 월드 파티클과 앞서 그려진다.
      block.visible = false; // [NEW] 선택 전까지는 큐브를 그리지 않는다.
      this.root.add(block); // [NEW] 카메라 상대 좌표의 장면 루트에 추가한다.
      this.blockMeshes.set(blockId, block); // [NEW] 선택 시 표시할 메시 참조를 저장한다.
    } // [NEW] 선택 블록 모델 사전 생성을 끝낸다.
    this.createCraftItemModels();
    for (const armMesh of this.armMeshes) { // [NEW] 팔 메시도 항상 월드 메시보다 위에 표시한다.
      armMesh.renderOrder = 3; // [NEW] 팔이 다른 반투명 월드 면에 가려지지 않게 한다.
    } // [NEW] 팔 렌더 순서 설정을 끝낸다.
    this.camera.add(this.root, this.offhandRoot); // [NEW] 양손 뷰모델을 카메라 회전에 연결한다.
    this.setSelectedItem(null); // [NEW] 빈 핫바 상태를 화면에 반영한다.
  } // [NEW] 1인칭 모델 초기화를 끝낸다.

  private createCraftItemModels(): void {
    const rawMeat = this.createCraftItemModel(CraftItemId.RawMeat, [0.1, 0.15, -0.28]);
    rawMeat.scale.setScalar(0.75);
    this.addCraftItemPart(rawMeat, 0x6c2928, 0.12, 0.085, 0.025, 0, 0, 0);
    const meatTexture = createRawMeatTexture();
    this.craftItemTextures.push(meatTexture);
    const meatMaterial = new MeshLambertMaterial({ map: meatTexture, transparent: true, alphaTest: 0.08, depthWrite: false, side: DoubleSide });
    this.specialItemMaterials.push(meatMaterial);
    const meatSurface = new Mesh(new PlaneGeometry(0.16, 0.13), meatMaterial);
    meatSurface.position.set(0, 0, 0.02);
    meatSurface.renderOrder = 4;
    rawMeat.add(meatSurface);
    this.craftItemGeometries.push(meatSurface.geometry);

    const rottenFlesh = this.createCraftItemModel(CraftItemId.RottenFlesh, [0.3, 0.25, -0.34]);
    rottenFlesh.scale.setScalar(0.55);
    this.addCraftItemPart(rottenFlesh, 0x3e382b, 0.17, 0.11, 0.055, 0, 0, 0);
    this.addCraftItemPart(rottenFlesh, 0x74513c, 0.125, 0.075, 0.058, 0.005, 0.002, -0.012);
    this.addCraftItemPart(rottenFlesh, 0x87904a, 0.035, 0.03, 0.06, -0.036, 0.014, -0.019);
    this.addCraftItemPart(rottenFlesh, 0x596a3b, 0.025, 0.038, 0.06, 0.044, -0.009, -0.019);
    this.addCraftItemPart(rottenFlesh, 0x9a6b45, 0.035, 0.018, 0.06, 0.006, 0.034, -0.019);

    const stick = this.createCraftItemModel(CraftItemId.Stick, [0, 0.2, -0.58]);
    stick.scale.setScalar(0.72);
    this.addCraftItemPart(stick, 0x704727, 0.032, 0.22, 0.035, 0, 0, 0);
    this.addCraftItemPart(stick, 0xb9854d, 0.012, 0.19, 0.038, -0.004, 0, -0.02);

    const craftingTable = this.createCraftItemModel(CraftItemId.CraftingTable, [0.36, 0.52, 0.16]);
    craftingTable.scale.setScalar(0.55);
    this.addCraftItemPart(craftingTable, 0x704727, 0.15, 0.14, 0.13, 0, -0.005, 0);
    this.addCraftItemPart(craftingTable, 0xb9854d, 0.156, 0.022, 0.136, 0, 0.076, 0);
    this.addCraftItemPart(craftingTable, 0x684126, 0.14, 0.018, 0.014, 0, -0.025, -0.072);
    this.addCraftItemPart(craftingTable, 0x9c6336, 0.028, 0.075, 0.014, -0.04, 0.014, -0.072);
    this.addCraftItemPart(craftingTable, 0x9c6336, 0.028, 0.075, 0.014, 0.04, 0.014, -0.072);
  }

  private createCraftItemModel(itemId: CraftItemId, rotation: readonly [number, number, number]): Group {
    const model = new Group();
    model.position.set(-0.15, -0.035, -0.13);
    model.rotation.set(rotation[0], rotation[1], rotation[2]);
    model.visible = false;
    this.root.add(model);
    this.craftItemModels.set(itemId, model);
    return model;
  }

  private addCraftItemPart(group: Group, color: number, width: number, height: number, depth: number, x: number, y: number, z: number): void {
    let material = this.craftItemMaterials.get(color);
    if (!material) {
      material = new MeshLambertMaterial({ color });
      this.craftItemMaterials.set(color, material);
    }
    const geometry = new BoxGeometry(width, height, depth);
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.renderOrder = 3;
    group.add(mesh);
    this.craftItemGeometries.push(geometry);
  }

  setSelectedItem(itemId: InventoryItemId | null): void {
    this.selectedBlock = null;
    this.selectedCraftModel = null;
    for (const block of this.blockMeshes.values()) {
      block.visible = false;
    }
    for (const model of this.craftItemModels.values()) {
      model.visible = false;
    }
    if (itemId === null) {
      return;
    }
    if (typeof itemId === 'number') {
      const block = this.blockMeshes.get(itemId);
      if (!block) {
        throw new RangeError(`뷰모델에 등록되지 않은 블록입니다: ${itemId}`);
      }
      this.selectedBlock = itemId;
      block.visible = true;
      return;
    }
    const model = this.craftItemModels.get(itemId);
    if (!model) {
      throw new RangeError(`뷰모델에 등록되지 않은 아이템입니다: ${itemId}`);
    }
    this.selectedCraftModel = model;
    this.selectedCraftBaseRotationX = model.rotation.x;
    this.selectedCraftBaseRotationZ = model.rotation.z;
    model.visible = true;
  }

  setSelectedItems(mainHandItemId: InventoryItemId | null, offhandItemId: InventoryItemId | null): void {
    this.setSelectedItem(mainHandItemId);
    if (this.offhandItemModel) {
      this.offhandRoot.remove(this.offhandItemModel);
      this.offhandItemModel = null;
    }
    this.offhandItemId = offhandItemId;
    if (offhandItemId === null) {
      this.offhandArm.visible = false;
      this.offhandRoot.visible = false;
      return;
    }
    const source = typeof offhandItemId === 'number' ? this.blockMeshes.get(offhandItemId) : this.craftItemModels.get(offhandItemId);
    if (!source) {
      throw new RangeError(`보조 손 뷰모델에 등록되지 않은 아이템입니다: ${offhandItemId}`);
    }
    this.offhandItemModel = source.clone(true);
    this.offhandItemModel.visible = true;
    this.offhandRoot.add(this.offhandItemModel);
    this.offhandBaseRotationX = this.offhandItemModel.rotation.x;
    this.offhandBaseRotationZ = this.offhandItemModel.rotation.z;
    this.offhandArm.visible = true;
    this.offhandRoot.visible = !this.thirdPerson;
  }

  setThirdPerson(isThirdPerson: boolean): void {
    if (this.thirdPerson === isThirdPerson) {
      return;
    }
    this.thirdPerson = isThirdPerson;
    this.root.visible = !isThirdPerson;
    this.offhandRoot.visible = !isThirdPerson && this.offhandItemId !== null;
  }

  // [NEW] 블록 클릭 때 팔과 손에 짧은 타격 스윙을 시작한다.
  swing(): void { // [NEW] 좌·우 클릭 입력에서 호출한다.
    this.swingElapsed = 0; // [NEW] 이전 동작을 새 클릭 동작으로 다시 시작한다.
  } // [NEW] 스윙 트리거를 끝낸다.

  setDamageFlash(isFlashing: boolean): void {
    if (isFlashing && !this.isDamageFlashing) {
      this.damageFlashSeconds = 0.9;
    }
    this.isDamageFlashing = isFlashing;
    if (!isFlashing) {
      this.damageFlashSeconds = 0;
    }
  }

  // [NEW] 이동 보빙과 클릭 스윙을 렌더 프레임 간격으로 갱신한다.
  update(deltaSeconds: number, grounded: boolean, horizontalSpeed: number): void { // [NEW] 프레임 루프에서 임시 Three.js 객체를 만들지 않는다.
    if (!Number.isFinite(deltaSeconds) || deltaSeconds < 0 || !Number.isFinite(horizontalSpeed) || horizontalSpeed < 0) { // [NEW] 잘못된 애니메이션 입력을 조기에 검사한다.
      throw new RangeError('뷰모델 애니메이션 시간이나 이동 속도가 유효하지 않습니다.'); // [NEW] 잘못된 프레임 상태를 숨기지 않는다.
    } // [NEW] 애니메이션 입력 검사를 끝낸다.
    const isMoving = grounded && horizontalSpeed > 0.2; // [NEW] 지상에서 실제 이동 중일 때만 보빙한다.
    this.damageFlashSeconds = Math.max(0, this.damageFlashSeconds - deltaSeconds);
    if (isMoving) { // [NEW] 이동 속도에 맞춰 작은 상하 리듬을 만든다.
      this.bobPhase += deltaSeconds * (8 + horizontalSpeed * 1.6); // [NEW] 걷기와 빠른 이동의 박자를 다르게 한다.
    } // [NEW] 보빙 위상 갱신을 끝낸다.
    if (this.swingElapsed < SWING_DURATION) { // [NEW] 아직 진행 중인 클릭 동작이 있는지 확인한다.
      this.swingElapsed = Math.min(SWING_DURATION, this.swingElapsed + deltaSeconds); // [NEW] 스윙 진행 시간을 누적한다.
    } // [NEW] 스윙 시간 갱신을 끝낸다.
    const swingProgress = this.swingElapsed / SWING_DURATION; // [NEW] 클릭 동작을 0~1 구간으로 정규화한다.
    const swingAmount = swingProgress < 1 ? Math.sin(swingProgress * Math.PI) : 0; // [NEW] 손이 앞으로 내려갔다 돌아오는 곡선을 만든다.
    const bobAmount = isMoving ? Math.sin(this.bobPhase) * 0.018 : 0; // [NEW] 보빙은 작은 화면 이동량으로 제한한다.
    if (this.damageFlashSeconds > 0) {
      const flashVisible = Math.floor(this.damageFlashSeconds / 0.09) % 2 === 0;
      this.root.visible = !this.thirdPerson && flashVisible;
      this.offhandRoot.visible = !this.thirdPerson && this.offhandItemId !== null && flashVisible;
    } else {
      this.root.visible = !this.thirdPerson;
      this.offhandRoot.visible = !this.thirdPerson && this.offhandItemId !== null;
    }
    this.root.position.y = VIEW_MODEL_ORIGIN_Y + bobAmount - swingAmount * 0.045; // [NEW] 전체 손과 블록이 함께 움직인다.
    this.offhandRoot.position.y = VIEW_MODEL_ORIGIN_Y + bobAmount - swingAmount * 0.045;
    this.arm.rotation.x = -0.28 + swingAmount * 0.95 + bobAmount * 1.2; // [NEW] 팔의 클릭 스윙과 보빙을 합친다.
    this.arm.rotation.z = -0.16 - swingAmount * 0.16; // [NEW] 타격 때 손목이 살짝 비틀린다.
    this.offhandArm.rotation.x = -0.28 + swingAmount * 0.95 + bobAmount * 1.2;
    this.offhandArm.rotation.z = 0.16 + swingAmount * 0.16;
    if (this.offhandItemModel) {
      if (typeof this.offhandItemId === 'number') {
        this.offhandItemModel.rotation.x = 0.48 + swingAmount * 0.68;
        this.offhandItemModel.rotation.z = 0.22 - swingAmount * 0.12;
      } else {
        this.offhandItemModel.rotation.x = this.offhandBaseRotationX + swingAmount * 0.68;
        this.offhandItemModel.rotation.z = this.offhandBaseRotationZ - swingAmount * 0.12;
      }
    }
    if (this.selectedBlock === null) {
      if (this.selectedCraftModel) {
        this.selectedCraftModel.rotation.x = this.selectedCraftBaseRotationX + swingAmount * 0.68;
        this.selectedCraftModel.rotation.z = this.selectedCraftBaseRotationZ - swingAmount * 0.12;
      }
      return;
    }
    const selectedMesh = this.blockMeshes.get(this.selectedBlock); // [NEW] 선택된 큐브의 회전만 갱신한다.
    if (!selectedMesh) { // [NEW] 모델 맵 상태가 잘못됐는지 검사한다.
      throw new Error(`선택된 뷰모델을 찾을 수 없습니다: ${this.selectedBlock}`); // [NEW] 불일치 상태를 숨기지 않는다.
    } // [NEW] 선택 모델 조회를 끝낸다.
    selectedMesh.rotation.x = 0.48 + swingAmount * 0.68; // [NEW] 손에 든 블록도 타격 동작에 맞춰 앞으로 기울인다.
    selectedMesh.rotation.z = 0.22 - swingAmount * 0.12; // [NEW] 큐브 회전에 가벼운 비틀림을 더한다.
  } // [NEW] 1인칭 모델 프레임 갱신을 끝낸다.

  // [NEW] 장면을 끝낼 때 카메라 자식 모델과 모든 GPU 지오메트리를 정리한다.
  dispose(): void { // [NEW] 재사용 재질을 한 번씩만 해제한다.
    this.camera.remove(this.root, this.offhandRoot); // [NEW] 카메라에서 양손 1인칭 모델을 분리한다.
    for (const block of this.blockMeshes.values()) { // [NEW] 미리 만든 아홉 블록 지오메트리를 모두 해제한다.
      block.geometry.dispose(); // [NEW] 블록 UV 버퍼를 GPU에서 정리한다.
    } // [NEW] 블록 지오메트리 정리를 끝낸다.
    for (const geometry of this.craftItemGeometries) {
      geometry.dispose();
    }
    for (const material of this.craftItemMaterials.values()) {
      material.dispose();
    }
    for (const material of this.specialItemMaterials) {
      material.dispose();
    }
    for (const texture of this.craftItemTextures) {
      texture.dispose();
    }
    for (const armMesh of this.armMeshes) { // [NEW] 팔과 손 지오메트리를 정리한다.
      armMesh.geometry.dispose(); // [NEW] 팔 메시의 GPU 버퍼를 해제한다.
    } // [NEW] 팔 지오메트리 정리를 끝낸다.
    this.blockMaterial.dispose(); // [NEW] 블록 아틀라스 재질 참조를 정리한다.
    this.skinMaterial.dispose(); // [NEW] 손 재질을 정리한다.
    this.handMaterial.dispose();
  } // [NEW] 뷰모델 자원 정리를 끝낸다.
} // [NEW] 1인칭 모델 클래스를 끝낸다.
