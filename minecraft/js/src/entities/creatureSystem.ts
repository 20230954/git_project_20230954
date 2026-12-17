import { BoxGeometry, Group, Mesh, MeshLambertMaterial, Scene, Vector3 } from 'three';
import { BlockId, CHUNK_DEPTH, CHUNK_HEIGHT, CHUNK_WIDTH, FIXED_TIME_STEP, GRAVITY, MAX_FRAME_DELTA } from '../engine/constants';
import { getChunkKey } from '../world/chunk';
import { World } from '../world/world';
import { createVoxelRayHit, raycastVoxels } from '../physics/raycast';
import { CraftItemId } from './inventory';

type CreatureSpecies = 'zombie' | 'archer' | 'spider' | 'bomber' | 'pig' | 'cow' | 'sheep' | 'chicken';
type CreaturePart = 'head' | 'body' | 'leftArm' | 'rightArm' | 'leftWing';

interface CreatureEntity {
  readonly species: CreatureSpecies;
  readonly group: Group;
  readonly body: Mesh;
  readonly head: Mesh;
  readonly legs: readonly Mesh[];
  readonly arms: readonly Mesh[];
  readonly homeX: number;
  readonly homeZ: number;
  readonly width: number;
  readonly height: number;
  health: number;
  velocityY: number;
  grounded: boolean;
  climbing: boolean;
  targetX: number;
  targetZ: number;
  wanderSeconds: number;
  attackSeconds: number;
  attackAnimationSeconds: number;
  hurtSeconds: number;
  deathSeconds: number;
  fuseSeconds: number;
  walkPhase: number;
}

interface ArrowEntity {
  readonly mesh: Mesh;
  readonly velocity: Vector3;
  remainingSeconds: number;
}

const MOB_MAX_HIT_DISTANCE = 4.5;
const MOB_HIT_COOLDOWN = 0.38;
const HOSTILE_SIGHT_DISTANCE = 18;
const MOB_COLLISION_EPSILON = 0.001;
const MOB_SWEEP_STEP = 0.15;
const HOSTILE_SPAWN_INTERVAL = 4.2;
const MAX_HOSTILES = 10;
const MAX_ARROWS = 36;
const ARROW_GRAVITY = 11;
const EXPLOSION_RADIUS = 2.8;
const EXPLOSION_BLOCK_LIMIT = 96;
const DAYLIGHT_START = 0.25;
const NIGHT_START = 0.75;

const SPECIES_STATS: Readonly<Record<CreatureSpecies, { readonly width: number; readonly height: number; readonly health: number; readonly speed: number }>> = {
  zombie: { width: 0.62, height: 1.72, health: 5, speed: 1.65 },
  archer: { width: 0.58, height: 1.78, health: 4, speed: 1.45 },
  spider: { width: 0.95, height: 0.72, health: 6, speed: 2.45 },
  bomber: { width: 0.72, height: 1.42, health: 4, speed: 1.35 },
  pig: { width: 0.82, height: 0.92, health: 4, speed: 1.05 },
  cow: { width: 0.95, height: 1.25, health: 6, speed: 0.95 },
  sheep: { width: 0.84, height: 1.12, health: 4, speed: 1.1 },
  chicken: { width: 0.5, height: 0.78, health: 3, speed: 1.25 },
};

/** Voxel 생물의 생성, 추적, 공격, 피격, 사망과 픽셀 모델을 관리합니다. */
export class CreatureSystem {
  private readonly creatures: CreatureEntity[] = [];
  private readonly arrows: ArrowEntity[] = [];
  private readonly geometries = new Map<string, BoxGeometry>();
  private readonly materials = new Map<string, MeshLambertMaterial>();
  private readonly arrowGeometry = new BoxGeometry(0.055, 0.055, 0.72);
  private readonly arrowMaterial = new MeshLambertMaterial({ color: '#b8aa82' });
  private readonly rayHit = createVoxelRayHit();
  private readonly sightOrigin = new Vector3();
  private readonly sightDirection = new Vector3();
  private readonly arrowDirection = new Vector3();
  private accumulator = 0;
  private hitCooldownSeconds = 0;
  private spawnSeconds = 0;
  private wildlifeSpawned = false;

  constructor(
    private readonly scene: Scene,
    private readonly world: World,
    private readonly onPlayerAttack: (directionX: number, directionZ: number, damage: number) => void,
    private readonly onCreatureKilled: (dropId: CraftItemId, x: number, y: number, z: number) => void,
    private readonly onExplosionBlocksChanged: (chunkKeys: readonly string[]) => void,
  ) {}

  update(frameDeltaSeconds: number, playerX: number, playerY: number, playerZ: number, timeOfDay: number): void {
    if (![frameDeltaSeconds, playerX, playerY, playerZ, timeOfDay].every(Number.isFinite) || frameDeltaSeconds < 0) {
      throw new RangeError('생물 갱신 시간, 시각과 플레이어 좌표가 유효하지 않습니다.');
    }
    const deltaSeconds = Math.min(frameDeltaSeconds, MAX_FRAME_DELTA);
    if (!this.wildlifeSpawned && this.hasGround(playerX, playerZ)) {
      this.spawnWildlife(playerX, playerZ);
      this.wildlifeSpawned = true;
    }
    this.spawnSeconds += deltaSeconds;
    if (this.spawnSeconds >= HOSTILE_SPAWN_INTERVAL) {
      this.spawnSeconds = 0;
      this.spawnNightCreature(playerX, playerZ, timeOfDay);
    }
    this.hitCooldownSeconds = Math.max(0, this.hitCooldownSeconds - deltaSeconds);
    this.accumulator += deltaSeconds;
    while (this.accumulator >= FIXED_TIME_STEP) {
      this.fixedUpdate(FIXED_TIME_STEP, playerX, playerY, playerZ, timeOfDay);
      this.accumulator -= FIXED_TIME_STEP;
    }
  }

  /** 화면 중앙을 향한 짧은 타격으로 가장 가까운 생물을 공격합니다. */
  tryHit(origin: Readonly<Vector3>, direction: Readonly<Vector3>): boolean {
    if (this.hitCooldownSeconds > 0) return false;
    const directionLength = Math.hypot(direction.x, direction.y, direction.z);
    if (directionLength === 0) return false;
    const directionX = direction.x / directionLength;
    const directionY = direction.y / directionLength;
    const directionZ = direction.z / directionLength;
    const blockedByVoxel = raycastVoxels(origin, direction, this.world, this.rayHit, MOB_MAX_HIT_DISTANCE);
    let target: CreatureEntity | undefined;
    let nearestDistance = MOB_MAX_HIT_DISTANCE;
    for (const creature of this.creatures) {
      if (creature.deathSeconds > 0) continue;
      const centerX = creature.group.position.x;
      const centerY = creature.group.position.y + creature.height * 0.55;
      const centerZ = creature.group.position.z;
      const offsetX = centerX - origin.x;
      const offsetY = centerY - origin.y;
      const offsetZ = centerZ - origin.z;
      const distance = offsetX * directionX + offsetY * directionY + offsetZ * directionZ;
      const hitRadius = creature.width * 0.68;
      if (distance < 0 || distance > nearestDistance || (blockedByVoxel && this.rayHit.distance < distance - hitRadius * 0.25)) continue;
      const closestX = offsetX - directionX * distance;
      const closestY = offsetY - directionY * distance;
      const closestZ = offsetZ - directionZ * distance;
      if (closestX * closestX + closestY * closestY + closestZ * closestZ <= hitRadius * hitRadius) {
        target = creature;
        nearestDistance = distance;
      }
    }
    if (!target) return false;
    target.health -= 1;
    target.hurtSeconds = 0.28;
    target.velocityY = 3.2;
    target.grounded = false;
    const pushX = target.group.position.x - origin.x;
    const pushZ = target.group.position.z - origin.z;
    const pushLength = Math.hypot(pushX, pushZ);
    if (pushLength > 0) {
      target.group.position.x += pushX / pushLength * 0.14;
      target.group.position.z += pushZ / pushLength * 0.14;
    }
    if (target.species === 'spider') target.attackSeconds = 0;
    this.hitCooldownSeconds = MOB_HIT_COOLDOWN;
    if (target.health <= 0) this.beginDeath(target);
    return true;
  }

  dispose(): void {
    for (const creature of this.creatures) this.scene.remove(creature.group);
    for (const arrow of this.arrows) this.scene.remove(arrow.mesh);
    this.creatures.length = 0;
    this.arrows.length = 0;
    this.arrowGeometry.dispose();
    this.arrowMaterial.dispose();
    for (const geometry of this.geometries.values()) geometry.dispose();
    this.geometries.clear();
    for (const material of this.materials.values()) material.dispose();
    this.materials.clear();
  }

  private fixedUpdate(deltaSeconds: number, playerX: number, playerY: number, playerZ: number, timeOfDay: number): void {
    for (let index = this.creatures.length - 1; index >= 0; index -= 1) {
      const creature = this.creatures[index];
      if (!creature) continue;
      if (creature.deathSeconds > 0) {
        creature.deathSeconds -= deltaSeconds;
        creature.group.rotation.z = Math.min(Math.PI / 2, (0.66 - creature.deathSeconds) * 2.8);
        const scale = Math.max(0.08, Math.min(1, creature.deathSeconds / 0.66));
        creature.group.scale.setScalar(scale);
        if (creature.deathSeconds <= 0) this.finishDeath(creature);
        continue;
      }
      creature.hurtSeconds = Math.max(0, creature.hurtSeconds - deltaSeconds);
      creature.attackAnimationSeconds = Math.max(0, creature.attackAnimationSeconds - deltaSeconds);
      if (this.isDay(timeOfDay) && (creature.species === 'zombie' || creature.species === 'archer') && this.isSkyExposed(creature.group.position.x, creature.group.position.y + creature.height, creature.group.position.z)) {
        creature.hurtSeconds = Math.max(creature.hurtSeconds, 0.2);
        creature.health -= deltaSeconds * 2.6;
        if (creature.health <= 0) {
          this.beginDeath(creature);
          continue;
        }
      }
      this.updateCreature(creature, deltaSeconds, playerX, playerY, playerZ, timeOfDay);
    }
    this.updateArrows(deltaSeconds, playerX, playerY, playerZ);
  }

  private updateCreature(creature: CreatureEntity, deltaSeconds: number, playerX: number, playerY: number, playerZ: number, timeOfDay: number): void {
    creature.attackSeconds = Math.max(0, creature.attackSeconds - deltaSeconds);
    const offsetX = playerX - creature.group.position.x;
    const offsetZ = playerZ - creature.group.position.z;
    const playerDistance = Math.hypot(offsetX, offsetZ);
    const isHostile = creature.species === 'zombie' || creature.species === 'archer' || creature.species === 'spider' || creature.species === 'bomber';
    const spiderIsAwake = creature.species !== 'spider' || this.isNight(timeOfDay) || creature.hurtSeconds > 0;
    const canSeePlayer = playerDistance <= HOSTILE_SIGHT_DISTANCE && this.hasLineOfSight(creature, playerX, playerY, playerZ);
    const isChasing = isHostile && spiderIsAwake && canSeePlayer;

    if (creature.species === 'bomber' && isChasing && playerDistance <= 3.1) {
      creature.fuseSeconds = creature.fuseSeconds > 0 ? creature.fuseSeconds - deltaSeconds : 1.25;
      creature.attackAnimationSeconds = Math.max(creature.attackAnimationSeconds, 0.12);
      if (creature.fuseSeconds <= 0) {
        this.explode(creature, playerX, playerY, playerZ);
        this.beginDeath(creature);
        return;
      }
    } else if (creature.species === 'bomber') {
      creature.fuseSeconds = 0;
    }

    if (creature.species === 'archer' && isChasing && playerDistance >= 4.5 && playerDistance <= 13 && creature.attackSeconds === 0) {
      this.fireArrow(creature, playerX, playerY, playerZ);
      creature.attackSeconds = 2.2;
      creature.attackAnimationSeconds = 0.42;
    } else if (creature.species === 'zombie' && isChasing && playerDistance <= 1.45 && Math.abs(playerY - creature.group.position.y) <= 1.3 && creature.attackSeconds === 0) {
      this.onPlayerAttack(this.directionToPlayerX(creature, playerX, playerZ), this.directionToPlayerZ(creature, playerX, playerZ), 2);
      creature.attackSeconds = 1.25;
      creature.attackAnimationSeconds = 0.42;
    } else if (creature.species === 'spider' && isChasing && playerDistance <= 1.25 && Math.abs(playerY - creature.group.position.y) <= 1.3 && creature.attackSeconds === 0) {
      this.onPlayerAttack(this.directionToPlayerX(creature, playerX, playerZ), this.directionToPlayerZ(creature, playerX, playerZ), 2);
      creature.attackSeconds = 1.1;
      creature.attackAnimationSeconds = 0.35;
    }

    let directionX = 0;
    let directionZ = 0;
    if (isChasing && playerDistance > 0.05 && (creature.species !== 'archer' || playerDistance > 6)) {
      directionX = offsetX / playerDistance;
      directionZ = offsetZ / playerDistance;
    } else {
      creature.wanderSeconds -= deltaSeconds;
      const targetDistance = Math.hypot(creature.targetX - creature.group.position.x, creature.targetZ - creature.group.position.z);
      if (creature.wanderSeconds <= 0 || targetDistance < 0.5 || Math.hypot(creature.group.position.x - creature.homeX, creature.group.position.z - creature.homeZ) > 9) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 2 + Math.random() * 5;
        creature.targetX = creature.homeX + Math.cos(angle) * radius;
        creature.targetZ = creature.homeZ + Math.sin(angle) * radius;
        creature.wanderSeconds = 1.5 + Math.random() * 3.5;
      }
      const targetX = creature.targetX - creature.group.position.x;
      const targetZ = creature.targetZ - creature.group.position.z;
      const targetLength = Math.hypot(targetX, targetZ);
      if (targetLength > 0.05) {
        directionX = targetX / targetLength;
        directionZ = targetZ / targetLength;
      }
    }

    const stats = SPECIES_STATS[creature.species];
    const speed = stats.speed * (isChasing ? 1 : 0.72);
    const moved = this.moveHorizontally(creature, directionX, directionZ, speed * deltaSeconds);
    if (creature.climbing) {
      creature.velocityY = 0;
    } else {
      creature.velocityY -= GRAVITY * deltaSeconds;
    }
    this.moveVertically(creature, creature.velocityY * deltaSeconds);
    if ((moved || creature.climbing) && (Math.abs(directionX) + Math.abs(directionZ) > 0)) {
      creature.walkPhase += deltaSeconds * (isChasing ? 11 : 7);
      creature.group.rotation.y = Math.atan2(directionX, directionZ);
    }
    const legSwing = moved ? Math.sin(creature.walkPhase) * (creature.species === 'spider' ? 0.58 : 0.42) : 0;
    creature.legs.forEach((leg, index) => {
      leg.rotation.x = legSwing * (index % 2 === 0 ? 1 : -1);
      if (creature.species === 'spider') leg.rotation.z = Math.sin(creature.walkPhase + index) * 0.16;
    });
    const attackSwing = creature.attackAnimationSeconds > 0 ? Math.sin((creature.attackAnimationSeconds / 0.42) * Math.PI) * 0.95 : 0;
    creature.arms.forEach((arm, index) => {
      arm.rotation.x = (index === 0 ? 1 : -1) * attackSwing;
    });
    if (creature.species === 'chicken' && creature.arms[0]) creature.arms[0].rotation.z = Math.sin(creature.walkPhase) * 0.45;
    const hurtScale = creature.hurtSeconds > 0 ? 1 + Math.sin(creature.hurtSeconds * 42) * 0.06 : 1;
    const inflate = creature.species === 'bomber' && creature.fuseSeconds > 0 ? 1 + (1.25 - creature.fuseSeconds) * 0.38 : 1;
    creature.group.scale.set(hurtScale * inflate, hurtScale * inflate, hurtScale * inflate);
  }

  private spawnWildlife(playerX: number, playerZ: number): void {
    const candidates: readonly { readonly species: CreatureSpecies; readonly dx: number; readonly dz: number }[] = [
      { species: 'pig', dx: -8, dz: -3 }, { species: 'cow', dx: -5, dz: 8 },
      { species: 'sheep', dx: 8, dz: -7 }, { species: 'chicken', dx: 5, dz: 5 },
    ];
    for (const candidate of candidates) {
      const x = playerX + candidate.dx;
      const z = playerZ + candidate.dz;
      const y = this.findGroundY(x, z);
      if (y !== null && this.isChunkLoaded(x, z)) this.addCreature(candidate.species, x, y, z);
    }
  }

  private spawnNightCreature(playerX: number, playerZ: number, timeOfDay: number): void {
    const hostileCount = this.creatures.filter((creature) => creature.species === 'zombie' || creature.species === 'archer' || creature.species === 'spider' || creature.species === 'bomber').length;
    if (hostileCount >= MAX_HOSTILES) return;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 9 + Math.random() * 13;
      const x = Math.floor(playerX + Math.cos(angle) * radius) + 0.5;
      const z = Math.floor(playerZ + Math.sin(angle) * radius) + 0.5;
      if (!this.isChunkLoaded(x, z)) continue;
      const y = this.findGroundY(x, z);
      if (y === null) continue;
      const isNight = this.isNight(timeOfDay);
      if (!isNight && (this.isSkyExposed(x, y + 1.5, z) || Math.random() < 0.72)) continue;
      const choice = Math.floor(Math.random() * 4);
      const species: CreatureSpecies = choice === 0 ? 'zombie' : choice === 1 ? 'archer' : choice === 2 ? 'spider' : 'bomber';
      this.addCreature(species, x, y, z);
      return;
    }
  }

  private addCreature(species: CreatureSpecies, x: number, y: number, z: number): void {
    const group = new Group();
    const legs: Mesh[] = [];
    const arms: Mesh[] = [];
    const stats = SPECIES_STATS[species];
    const colorBySpecies: Readonly<Record<CreatureSpecies, { readonly body: string; readonly head: string; readonly legs: string; readonly accent: string }>> = {
      zombie: { body: '#387c54', head: '#80a96a', legs: '#315b48', accent: '#a9bd84' },
      archer: { body: '#b7b7ad', head: '#e1ddc8', legs: '#77796f', accent: '#795b35' },
      spider: { body: '#25212a', head: '#3a2932', legs: '#18181d', accent: '#ff685a' },
      bomber: { body: '#3c9c57', head: '#62bd65', legs: '#287743', accent: '#d8e6a1' },
      pig: { body: '#d78d91', head: '#e9a6a4', legs: '#a96069', accent: '#75464a' },
      cow: { body: '#ece5d2', head: '#e0c3a0', legs: '#55483e', accent: '#553b33' },
      sheep: { body: '#eee8d7', head: '#c99583', legs: '#69584f', accent: '#d4cbb9' },
      chicken: { body: '#f1ead3', head: '#f5ebd2', legs: '#d88435', accent: '#bd463c' },
    };
    const palette = colorBySpecies[species];
    const bodyMaterial = this.getMaterial(palette.body);
    const headMaterial = this.getMaterial(palette.head);
    const legMaterial = this.getMaterial(palette.legs);
    const accentMaterial = this.getMaterial(palette.accent);
    const addPart = (width: number, height: number, depth: number, material: MeshLambertMaterial, px: number, py: number, pz: number): Mesh => {
      const part = this.createPart(width, height, depth, material);
      part.position.set(px, py, pz);
      group.add(part);
      return part;
    };
    const addLegs = (positions: readonly (readonly [number, number, number])[], legSize: readonly [number, number, number]): void => {
      for (const [px, py, pz] of positions) legs.push(addPart(legSize[0], legSize[1], legSize[2], legMaterial, px, py, pz));
    };

    let body: Mesh;
    let head: Mesh;
    if (species === 'zombie' || species === 'archer') {
      body = addPart(0.48, 0.68, 0.31, bodyMaterial, 0, 0.94, 0);
      head = addPart(0.38, 0.38, 0.38, headMaterial, 0, 1.5, 0);
      arms.push(addPart(0.15, 0.64, 0.16, bodyMaterial, -0.34, 0.94, 0));
      arms.push(addPart(0.15, 0.64, 0.16, bodyMaterial, 0.34, 0.94, 0));
      addLegs([[-0.14, 0.3, 0], [0.14, 0.3, 0]], [0.18, 0.56, 0.19]);
      if (species === 'archer') {
        addPart(0.07, 0.62, 0.07, accentMaterial, 0.48, 1.05, 0.12).rotation.z = -0.25;
        addPart(0.04, 0.48, 0.04, this.getMaterial('#d7cba8'), 0.48, 1.05, 0.12);
      } else {
        addPart(0.055, 0.05, 0.025, accentMaterial, -0.09, 1.52, 0.2);
        addPart(0.055, 0.05, 0.025, accentMaterial, 0.09, 1.52, 0.2);
      }
    } else if (species === 'spider') {
      body = addPart(0.6, 0.34, 0.72, bodyMaterial, 0, 0.43, 0);
      addPart(0.5, 0.3, 0.43, this.getMaterial('#332731'), 0, 0.42, -0.48);
      head = addPart(0.42, 0.28, 0.36, headMaterial, 0, 0.48, 0.48);
      for (const side of [-1, 1]) {
        for (let legIndex = 0; legIndex < 4; legIndex += 1) {
          const z = -0.54 + legIndex * 0.36;
          const leg = addPart(0.48, 0.075, 0.075, legMaterial, side * 0.48, 0.42, z);
          leg.rotation.y = side * (0.45 + legIndex * 0.08);
          legs.push(leg);
        }
      }
      for (const eyeX of [-0.12, -0.04, 0.04, 0.12]) addPart(0.055, 0.07, 0.025, accentMaterial, eyeX, 0.52, 0.68);
    } else if (species === 'bomber') {
      body = addPart(0.56, 0.92, 0.42, bodyMaterial, 0, 0.78, 0);
      head = addPart(0.46, 0.42, 0.42, headMaterial, 0, 1.42, 0);
      addLegs([[-0.19, 0.2, -0.12], [0.19, 0.2, -0.12], [-0.19, 0.2, 0.12], [0.19, 0.2, 0.12]], [0.16, 0.36, 0.17]);
      addPart(0.08, 0.08, 0.025, this.getMaterial('#253f32'), -0.11, 1.45, 0.22);
      addPart(0.08, 0.08, 0.025, this.getMaterial('#253f32'), 0.11, 1.45, 0.22);
      addPart(0.06, 0.26, 0.03, accentMaterial, 0, 0.8, 0.23);
      addPart(0.09, 0.09, 0.09, this.getMaterial('#d2dd85'), 0, 0.1, -0.26);
    } else {
      const chicken = species === 'chicken';
      const torsoWidth = chicken ? 0.42 : species === 'cow' ? 0.72 : 0.62;
      const torsoHeight = chicken ? 0.43 : species === 'cow' ? 0.68 : 0.5;
      const torsoDepth = chicken ? 0.55 : species === 'cow' ? 0.9 : 0.76;
      body = addPart(torsoWidth, torsoHeight, torsoDepth, bodyMaterial, 0, chicken ? 0.48 : 0.64, 0);
      head = addPart(chicken ? 0.27 : 0.39, chicken ? 0.27 : 0.35, chicken ? 0.27 : 0.39, headMaterial, 0, chicken ? 0.84 : 1.02, 0.48);
      if (species === 'sheep') {
        for (const [px, py, pz] of [[-0.18, 0.67, -0.18], [0.18, 0.67, -0.18], [-0.18, 0.67, 0.18], [0.18, 0.67, 0.18]] as const) addPart(0.26, 0.28, 0.26, accentMaterial, px, py, pz);
      }
      if (species === 'cow') {
        addPart(0.22, 0.18, 0.025, accentMaterial, -0.22, 0.73, 0.47);
        addPart(0.2, 0.22, 0.025, accentMaterial, 0.22, 0.56, 0.47);
        addPart(0.1, 0.1, 0.12, this.getMaterial('#f1ead3'), -0.17, 1.25, 0.36);
        addPart(0.1, 0.1, 0.12, this.getMaterial('#f1ead3'), 0.17, 1.25, 0.36);
      }
      if (species === 'pig') {
        addPart(0.22, 0.14, 0.08, this.getMaterial('#d97680'), 0, 0.96, 0.67);
        addPart(0.045, 0.055, 0.025, this.getMaterial('#453437'), -0.07, 0.96, 0.72);
        addPart(0.045, 0.055, 0.025, this.getMaterial('#453437'), 0.07, 0.96, 0.72);
      }
      if (chicken) {
        addPart(0.15, 0.08, 0.12, accentMaterial, 0, 0.85, 0.64);
        arms.push(addPart(0.08, 0.22, 0.28, this.getMaterial('#e0d7c2'), -0.24, 0.5, 0));
        addPart(0.08, 0.22, 0.28, this.getMaterial('#e0d7c2'), 0.24, 0.5, 0);
        addPart(0.12, 0.12, 0.1, accentMaterial, 0, 1.04, 0.48);
        addLegs([[-0.12, 0.12, 0], [0.12, 0.12, 0]], [0.07, 0.24, 0.07]);
      } else {
        addLegs([[-0.22, 0.25, -0.28], [0.22, 0.25, -0.28], [-0.22, 0.25, 0.28], [0.22, 0.25, 0.28]], [0.15, 0.42, 0.16]);
      }
    }

    group.position.set(x, y, z);
    this.scene.add(group);
    this.creatures.push({
      species, group, body, head, legs, arms, homeX: x, homeZ: z,
      width: stats.width, height: stats.height, health: stats.health,
      velocityY: 0, grounded: false, climbing: false,
      targetX: x, targetZ: z, wanderSeconds: 0, attackSeconds: 0.8,
      attackAnimationSeconds: 0, hurtSeconds: 0, deathSeconds: 0, fuseSeconds: 0, walkPhase: Math.random() * Math.PI * 2,
    });
  }

  private createPart(width: number, height: number, depth: number, material: MeshLambertMaterial): Mesh {
    const key = `${width},${height},${depth}`;
    let geometry = this.geometries.get(key);
    if (!geometry) {
      geometry = new BoxGeometry(width, height, depth);
      this.geometries.set(key, geometry);
    }
    return new Mesh(geometry, material);
  }

  private getMaterial(color: string): MeshLambertMaterial {
    let material = this.materials.get(color);
    if (!material) {
      material = new MeshLambertMaterial({ color });
      this.materials.set(color, material);
    }
    return material;
  }

  private moveHorizontally(creature: CreatureEntity, directionX: number, directionZ: number, distance: number): boolean {
    creature.climbing = false;
    if (distance === 0) return false;
    const startX = creature.group.position.x;
    const startZ = creature.group.position.z;
    const baseAngle = Math.atan2(directionX, directionZ);
    const turnAngles = [0, Math.PI / 3, -Math.PI / 3, Math.PI / 2, -Math.PI / 2, Math.PI];
    for (const turnAngle of turnAngles) {
      const angle = baseAngle + turnAngle;
      const deltaX = Math.sin(angle) * distance;
      const deltaZ = Math.cos(angle) * distance;
      if (!this.canMoveAxis(creature, 'x', deltaX) || !this.canMoveAxis(creature, 'z', deltaZ)) continue;
      creature.group.position.x = startX + deltaX;
      creature.group.position.z = startZ + deltaZ;
      return Math.abs(deltaX) + Math.abs(deltaZ) > 0.001;
    }
    if (creature.species === 'spider' && !this.collidesAt(creature, startX, creature.group.position.y + distance, startZ)) {
      creature.group.position.y += distance;
      creature.climbing = true;
      return true;
    }
    if (creature.grounded && this.canJumpOverObstacle(creature)) {
      creature.velocityY = 5.2;
      creature.grounded = false;
    }
    return false;
  }

  private canMoveAxis(creature: CreatureEntity, axis: 'x' | 'z', displacement: number): boolean {
    const stepCount = Math.max(1, Math.ceil(Math.abs(displacement) / MOB_SWEEP_STEP));
    for (let stepIndex = 1; stepIndex <= stepCount; stepIndex += 1) {
      const progress = stepIndex / stepCount;
      const x = creature.group.position.x + (axis === 'x' ? displacement * progress : 0);
      const z = creature.group.position.z + (axis === 'z' ? displacement * progress : 0);
      if (this.collidesAt(creature, x, creature.group.position.y, z)) return false;
    }
    return true;
  }

  private canJumpOverObstacle(creature: CreatureEntity): boolean {
    const feetY = creature.group.position.y;
    for (const lift of [0.5, 1]) {
      if (this.collidesAt(creature, creature.group.position.x, feetY + lift, creature.group.position.z)) return false;
    }
    return true;
  }

  private moveVertically(creature: CreatureEntity, displacement: number): void {
    if (creature.climbing && displacement === 0) return;
    const stepCount = Math.max(1, Math.ceil(Math.abs(displacement) / MOB_SWEEP_STEP));
    const step = displacement / stepCount;
    creature.grounded = false;
    for (let index = 0; index < stepCount; index += 1) {
      const nextY = creature.group.position.y + step;
      if (!this.collidesAt(creature, creature.group.position.x, nextY, creature.group.position.z)) {
        creature.group.position.y = nextY;
        continue;
      }
      if (step < 0) {
        creature.group.position.y = Math.floor(nextY + MOB_COLLISION_EPSILON) + 1;
        creature.grounded = true;
      }
      creature.velocityY = 0;
      return;
    }
  }

  private collidesAt(creature: CreatureEntity, centerX: number, feetY: number, centerZ: number): boolean {
    const halfWidth = creature.width * 0.5;
    const minX = Math.floor(centerX - halfWidth + MOB_COLLISION_EPSILON);
    const maxX = Math.floor(centerX + halfWidth - MOB_COLLISION_EPSILON);
    const minY = Math.floor(feetY + MOB_COLLISION_EPSILON);
    const maxY = Math.floor(feetY + creature.height - MOB_COLLISION_EPSILON);
    const minZ = Math.floor(centerZ - halfWidth + MOB_COLLISION_EPSILON);
    const maxZ = Math.floor(centerZ + halfWidth - MOB_COLLISION_EPSILON);
    for (let y = minY; y <= maxY; y += 1) {
      for (let z = minZ; z <= maxZ; z += 1) {
        for (let x = minX; x <= maxX; x += 1) {
          const blockId = this.world.getBlockAt(x, y, z);
          if (blockId !== BlockId.Air && blockId !== BlockId.Water && blockId !== BlockId.Leaves) return true;
        }
      }
    }
    return false;
  }

  private hasLineOfSight(creature: CreatureEntity, playerX: number, playerY: number, playerZ: number): boolean {
    this.sightOrigin.set(creature.group.position.x, creature.group.position.y + creature.height * 0.72, creature.group.position.z);
    this.sightDirection.set(playerX - this.sightOrigin.x, playerY + 1.25 - this.sightOrigin.y, playerZ - this.sightOrigin.z);
    const distance = this.sightDirection.length();
    if (distance <= 0.15) return true;
    return !raycastVoxels(this.sightOrigin, this.sightDirection, this.world, this.rayHit, distance - 0.15);
  }

  private fireArrow(creature: CreatureEntity, playerX: number, playerY: number, playerZ: number): void {
    if (this.arrows.length >= MAX_ARROWS) this.removeArrow(0);
    const originX = creature.group.position.x;
    const originY = creature.group.position.y + creature.height * 0.72;
    const originZ = creature.group.position.z;
    const aimY = playerY + 1.05;
    this.arrowDirection.set(playerX - originX, aimY - originY, playerZ - originZ).normalize();
    const mesh = new Mesh(this.arrowGeometry, this.arrowMaterial);
    mesh.position.set(originX, originY, originZ);
    mesh.lookAt(originX + this.arrowDirection.x, originY + this.arrowDirection.y, originZ + this.arrowDirection.z);
    this.scene.add(mesh);
    this.arrows.push({ mesh, velocity: this.arrowDirection.clone().multiplyScalar(12), remainingSeconds: 4 });
  }

  private updateArrows(deltaSeconds: number, playerX: number, playerY: number, playerZ: number): void {
    for (let index = this.arrows.length - 1; index >= 0; index -= 1) {
      const arrow = this.arrows[index];
      if (!arrow) continue;
      arrow.remainingSeconds -= deltaSeconds;
      arrow.velocity.y -= ARROW_GRAVITY * deltaSeconds;
      const stepCount = Math.max(1, Math.ceil(arrow.velocity.length() * deltaSeconds / 0.12));
      let hit = false;
      for (let step = 0; step < stepCount; step += 1) {
        arrow.mesh.position.addScaledVector(arrow.velocity, deltaSeconds / stepCount);
        const { x, y, z } = arrow.mesh.position;
        const block = this.world.getBlockAt(Math.floor(x), Math.floor(y), Math.floor(z));
        if (block !== BlockId.Air && block !== BlockId.Water && block !== BlockId.Leaves) {
          hit = true;
          break;
        }
        if (Math.hypot(x - playerX, z - playerZ) < 0.48 && y > playerY && y < playerY + 1.8) {
          const directionLength = Math.hypot(arrow.velocity.x, arrow.velocity.z);
          this.onPlayerAttack(directionLength > 0 ? -arrow.velocity.x / directionLength : 0, directionLength > 0 ? -arrow.velocity.z / directionLength : 0, 2);
          hit = true;
          break;
        }
      }
      if (hit || arrow.remainingSeconds <= 0) this.removeArrow(index);
      else arrow.mesh.lookAt(arrow.mesh.position.x + arrow.velocity.x, arrow.mesh.position.y + arrow.velocity.y, arrow.mesh.position.z + arrow.velocity.z);
    }
  }

  private removeArrow(index: number): void {
    const [arrow] = this.arrows.splice(index, 1);
    if (arrow) this.scene.remove(arrow.mesh);
  }

  private explode(creature: CreatureEntity, playerX: number, playerY: number, playerZ: number): void {
    const x = creature.group.position.x;
    const y = creature.group.position.y + 0.6;
    const z = creature.group.position.z;
    const distance = Math.hypot(playerX - x, playerZ - z, playerY + 0.9 - y);
    if (distance <= 3.4 && this.hasLineOfSight(creature, playerX, playerY, playerZ)) {
      const damage = Math.max(2, Math.round(9 * (1 - distance / 4)));
      const directionLength = Math.hypot(playerX - x, playerZ - z) || 1;
      this.onPlayerAttack((playerX - x) / directionLength, (playerZ - z) / directionLength, damage);
    }
    const changedChunks = new Set<string>();
    let affectedBlocks = 0;
    for (let blockY = Math.floor(y - EXPLOSION_RADIUS); blockY <= Math.floor(y + EXPLOSION_RADIUS); blockY += 1) {
      for (let blockZ = Math.floor(z - EXPLOSION_RADIUS); blockZ <= Math.floor(z + EXPLOSION_RADIUS); blockZ += 1) {
        for (let blockX = Math.floor(x - EXPLOSION_RADIUS); blockX <= Math.floor(x + EXPLOSION_RADIUS); blockX += 1) {
          if (affectedBlocks >= EXPLOSION_BLOCK_LIMIT) break;
          const centerDistance = Math.hypot(blockX + 0.5 - x, blockY + 0.5 - y, blockZ + 0.5 - z);
          if (centerDistance > EXPLOSION_RADIUS || Math.random() > 0.82) continue;
          const block = this.world.getBlockAt(blockX, blockY, blockZ);
          if (block === BlockId.Air || block === BlockId.Water || block === BlockId.Bedrock) continue;
          for (const key of this.world.setBlockAt(blockX, blockY, blockZ, BlockId.Air)) changedChunks.add(key);
          affectedBlocks += 1;
        }
      }
    }
    this.onExplosionBlocksChanged([...changedChunks]);
  }

  private beginDeath(creature: CreatureEntity): void {
    if (creature.deathSeconds > 0) return;
    creature.deathSeconds = 0.66;
    creature.attackAnimationSeconds = 0;
    creature.fuseSeconds = 0;
    creature.velocityY = 0;
    creature.group.scale.setScalar(1);
  }

  private finishDeath(creature: CreatureEntity): void {
    const index = this.creatures.indexOf(creature);
    if (index < 0) return;
    this.scene.remove(creature.group);
    this.creatures.splice(index, 1);
    const drop = creature.species === 'zombie' ? CraftItemId.RottenFlesh : creature.species === 'pig' || creature.species === 'cow' || creature.species === 'sheep' || creature.species === 'chicken' ? CraftItemId.RawMeat : null;
    if (drop) this.onCreatureKilled(drop, creature.group.position.x, creature.group.position.y + 0.45, creature.group.position.z);
  }

  private findGroundY(x: number, z: number): number | null {
    if (!this.isChunkLoaded(x, z)) return null;
    const blockX = Math.floor(x);
    const blockZ = Math.floor(z);
    const surfaceY = this.world.getSurfaceHeight(blockX, blockZ);
    for (let blockY = surfaceY + 3; blockY >= Math.max(1, surfaceY - 5); blockY -= 1) {
      const blockId = this.world.getBlockAt(blockX, blockY, blockZ);
      if (blockId === BlockId.Air || blockId === BlockId.Water || blockId === BlockId.Leaves || blockId === BlockId.Wood || blockId === BlockId.Cactus) continue;
      if (this.world.getBlockAt(blockX, blockY + 1, blockZ) === BlockId.Air && this.world.getBlockAt(blockX, blockY + 2, blockZ) === BlockId.Air) return blockY + 1;
    }
    return null;
  }

  private hasGround(x: number, z: number): boolean {
    const y = Math.floor(this.world.getSurfaceHeight(Math.floor(x), Math.floor(z)) - 1);
    const blockId = this.world.getBlockAt(Math.floor(x), y, Math.floor(z));
    return blockId !== BlockId.Air && blockId !== BlockId.Water;
  }

  private isChunkLoaded(x: number, z: number): boolean {
    const chunkX = Math.floor(Math.floor(x) / CHUNK_WIDTH);
    const chunkZ = Math.floor(Math.floor(z) / CHUNK_DEPTH);
    return this.world.getChunk(getChunkKey(chunkX, chunkZ)) !== undefined;
  }

  private isSkyExposed(x: number, y: number, z: number): boolean {
    for (let blockY = Math.floor(y); blockY < CHUNK_HEIGHT; blockY += 1) {
      const block = this.world.getBlockAt(x, blockY, z);
      if (block !== BlockId.Air && block !== BlockId.Leaves && block !== BlockId.Water) return false;
    }
    return true;
  }

  private isNight(timeOfDay: number): boolean {
    return timeOfDay >= NIGHT_START || timeOfDay < DAYLIGHT_START;
  }

  private isDay(timeOfDay: number): boolean {
    return timeOfDay >= DAYLIGHT_START && timeOfDay < NIGHT_START;
  }

  private directionToPlayerX(creature: CreatureEntity, playerX: number, playerZ: number): number {
    const dx = playerX - creature.group.position.x;
    const dz = playerZ - creature.group.position.z;
    return dx / (Math.hypot(dx, dz) || 1);
  }

  private directionToPlayerZ(creature: CreatureEntity, playerX: number, playerZ: number): number {
    const dx = playerX - creature.group.position.x;
    const dz = playerZ - creature.group.position.z;
    return dz / (Math.hypot(dx, dz) || 1);
  }
}
