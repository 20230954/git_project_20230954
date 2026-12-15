import { BoxGeometry, Group, Mesh, MeshLambertMaterial, Scene, Vector3 } from 'three';
import { BlockId, FIXED_TIME_STEP, GRAVITY, MAX_FRAME_DELTA } from '../engine/constants';
import { CraftItemId } from './inventory';
import { createVoxelRayHit, raycastVoxels } from '../physics/raycast';
import { World } from '../world/world';

type MobType = 'passive' | 'hostile';

interface MobEntity {
  readonly type: MobType;
  readonly group: Group;
  readonly legs: readonly Mesh[];
  readonly homeX: number;
  readonly homeZ: number;
  health: number;
  velocityY: number;
  grounded: boolean;
  targetX: number;
  targetZ: number;
  wanderSeconds: number;
  attackSeconds: number;
  walkPhase: number;
}

const MOB_WIDTH = 0.62;
const MOB_HEIGHT = 1.7;
const MOB_STEP_HEIGHT = 1;
const MOB_MAX_HIT_DISTANCE = 4.5;
const MOB_HIT_COOLDOWN = 0.38;
const HOSTILE_SIGHT_DISTANCE = 18;
const HOSTILE_ATTACK_DISTANCE = 1.4;
const HOSTILE_ATTACK_COOLDOWN = 1.65;
const MOB_COLLISION_EPSILON = 0.001;
const MOB_SWEEP_STEP = 0.15;

export class MobManager {
  private readonly mobs: MobEntity[] = [];
  private readonly geometries = new Map<string, BoxGeometry>();
  private readonly materials = new Map<string, MeshLambertMaterial>();
  private readonly blockHit = createVoxelRayHit();
  private readonly sightOrigin = new Vector3();
  private readonly sightDirection = new Vector3();
  private accumulator = 0;
  private hitCooldownSeconds = 0;
  private hasSpawned = false;

  constructor(
    private readonly scene: Scene,
    private readonly world: World,
    private readonly onPlayerAttack: (directionX: number, directionZ: number, damage: number) => void,
    private readonly onMobKilled: (dropId: CraftItemId, x: number, y: number, z: number) => void,
  ) {}

  update(frameDeltaSeconds: number, playerX: number, playerY: number, playerZ: number): void {
    if (![frameDeltaSeconds, playerX, playerY, playerZ].every(Number.isFinite) || frameDeltaSeconds < 0) {
      throw new RangeError('몹 갱신 시간과 플레이어 좌표는 유효한 숫자여야 합니다.');
    }

    if (!this.hasSpawned && this.isGroundAvailable(playerX, playerZ)) {
      this.spawnStartingMobs(playerX, playerZ);
      this.hasSpawned = true;
    }

    this.accumulator += Math.min(frameDeltaSeconds, MAX_FRAME_DELTA);
    this.hitCooldownSeconds = Math.max(0, this.hitCooldownSeconds - Math.min(frameDeltaSeconds, MAX_FRAME_DELTA));
    while (this.accumulator >= FIXED_TIME_STEP) {
      this.fixedUpdate(FIXED_TIME_STEP, playerX, playerY, playerZ);
      this.accumulator -= FIXED_TIME_STEP;
    }
  }

  tryHit(origin: Readonly<Vector3>, direction: Readonly<Vector3>): boolean {
    if (this.hitCooldownSeconds > 0) {
      return false;
    }
    const directionLength = Math.hypot(direction.x, direction.y, direction.z);
    if (directionLength === 0) {
      return false;
    }
    const directionX = direction.x / directionLength;
    const directionY = direction.y / directionLength;
    const directionZ = direction.z / directionLength;
    const blockedByVoxel = raycastVoxels(origin, direction, this.world, this.blockHit, MOB_MAX_HIT_DISTANCE);
    const hitRadius = MOB_WIDTH * 0.68;
    let target: MobEntity | undefined;
    let nearestDistance = MOB_MAX_HIT_DISTANCE;

    for (const mob of this.mobs) {
      const centerX = mob.group.position.x;
      const centerY = mob.group.position.y + MOB_HEIGHT * 0.55;
      const centerZ = mob.group.position.z;
      const offsetX = centerX - origin.x;
      const offsetY = centerY - origin.y;
      const offsetZ = centerZ - origin.z;
      const distance = offsetX * directionX + offsetY * directionY + offsetZ * directionZ;
      if (distance < 0 || distance > nearestDistance || (blockedByVoxel && this.blockHit.distance < distance - hitRadius * 0.25)) {
        continue;
      }
      const closestX = offsetX - directionX * distance;
      const closestY = offsetY - directionY * distance;
      const closestZ = offsetZ - directionZ * distance;
      if (closestX * closestX + closestY * closestY + closestZ * closestZ <= hitRadius * hitRadius) {
        target = mob;
        nearestDistance = distance;
      }
    }

    if (!target) {
      return false;
    }
    target.health -= 1;
    target.velocityY = 3.2;
    target.grounded = false;
    const pushX = target.group.position.x - origin.x;
    const pushZ = target.group.position.z - origin.z;
    const pushLength = Math.hypot(pushX, pushZ);
    if (pushLength > 0) {
      target.group.position.x += pushX / pushLength * 0.12;
      target.group.position.z += pushZ / pushLength * 0.12;
    }
    this.hitCooldownSeconds = MOB_HIT_COOLDOWN;
    if (target.health <= 0) {
      this.removeMob(target);
      this.onMobKilled(target.type === 'passive' ? CraftItemId.RawMeat : CraftItemId.RottenFlesh, target.group.position.x, target.group.position.y + 0.5, target.group.position.z);
    }
    return true;
  }

  dispose(): void {
    for (const mob of this.mobs) {
      this.scene.remove(mob.group);
    }
    this.mobs.length = 0;
    for (const geometry of this.geometries.values()) {
      geometry.dispose();
    }
    this.geometries.clear();
    for (const material of this.materials.values()) {
      material.dispose();
    }
    this.materials.clear();
  }

  private isGroundAvailable(playerX: number, playerZ: number): boolean {
    const groundY = Math.floor(this.world.getSurfaceHeight(Math.floor(playerX), Math.floor(playerZ)) - 1);
    const blockId = this.world.getBlockAt(playerX, groundY, playerZ);
    return blockId !== BlockId.Air && blockId !== BlockId.Water;
  }

  private spawnStartingMobs(playerX: number, playerZ: number): void {
    const spawnOffsets: readonly { readonly x: number; readonly z: number; readonly type: MobType }[] = [
      { x: 22, z: 0, type: 'hostile' },
      { x: -7, z: 0, type: 'passive' },
      { x: 0, z: 22, type: 'hostile' },
      { x: 0, z: -7, type: 'passive' },
    ];
    for (const offset of spawnOffsets) {
      const x = playerX + offset.x;
      const z = playerZ + offset.z;
      const feetY = this.findGroundY(x, z);
      if (feetY !== null) {
        this.addMob(offset.type, x, feetY, z);
      }
    }
  }

  private findGroundY(x: number, z: number): number | null {
    const blockX = Math.floor(x);
    const blockZ = Math.floor(z);
    const surfaceY = this.world.getSurfaceHeight(blockX, blockZ);
    for (let blockY = surfaceY + 3; blockY >= Math.max(1, surfaceY - 5); blockY -= 1) {
      const blockId = this.world.getBlockAt(blockX, blockY, blockZ);
      if (blockId === BlockId.Air || blockId === BlockId.Water || blockId === BlockId.Leaves || blockId === BlockId.Wood || blockId === BlockId.Cactus) {
        continue;
      }
      if (this.world.getBlockAt(blockX, blockY + 1, blockZ) === BlockId.Air &&
          this.world.getBlockAt(blockX, blockY + 2, blockZ) === BlockId.Air) {
        return blockY + 1;
      }
    }
    return null;
  }

  private addMob(type: MobType, x: number, y: number, z: number): void {
    const group = new Group();
    const bodyMaterial = this.getMaterial(type === 'hostile' ? '#4f9b52' : '#ba875b');
    const headMaterial = this.getMaterial(type === 'hostile' ? '#68b95d' : '#d6a77a');
    const legMaterial = this.getMaterial(type === 'hostile' ? '#3d6244' : '#76553d');
    const bodySize = type === 'hostile' ? [0.52, 0.78, 0.34] : [0.72, 0.52, 0.92];
    const body = this.createPart(bodySize[0]!, bodySize[1]!, bodySize[2]!, bodyMaterial);
    body.position.set(0, type === 'hostile' ? 0.88 : 0.72, 0);
    const head = this.createPart(0.42, 0.42, 0.42, headMaterial);
    head.position.set(0, type === 'hostile' ? 1.53 : 1.08, type === 'hostile' ? 0.02 : 0.48);
    group.add(body, head);

    const legs: Mesh[] = [];
    const legPositions = type === 'hostile'
      ? [[-0.16, 0.23, -0.02], [0.16, 0.23, -0.02], [-0.16, 0.78, -0.02], [0.16, 0.78, -0.02]]
      : [[-0.22, 0.27, -0.29], [0.22, 0.27, -0.29], [-0.22, 0.27, 0.29], [0.22, 0.27, 0.29]];
    for (const [index, position] of legPositions.entries()) {
      const leg = this.createPart(0.16, type === 'hostile' ? 0.48 : 0.34, 0.16, legMaterial);
      leg.position.set(position[0]!, position[1]!, position[2]!);
      group.add(leg);
      legs.push(leg);
      if (type === 'hostile' && index >= 2) {
        leg.rotation.x = Math.PI;
      }
    }

    group.position.set(x, y, z);
    this.scene.add(group);
    this.mobs.push({
      type,
      group,
      legs,
      homeX: x,
      homeZ: z,
      health: type === 'hostile' ? 4 : 3,
      velocityY: 0,
      grounded: false,
      targetX: x,
      targetZ: z,
      wanderSeconds: 0,
      attackSeconds: 1,
      walkPhase: 0,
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

  private fixedUpdate(deltaSeconds: number, playerX: number, playerY: number, playerZ: number): void {
    for (let mobIndex = this.mobs.length - 1; mobIndex >= 0; mobIndex -= 1) {
      const mob = this.mobs[mobIndex];
      if (!mob) {
        throw new Error(`몹 엔티티를 찾을 수 없습니다: ${mobIndex}`);
      }
      this.updateMob(mob, deltaSeconds, playerX, playerY, playerZ);
    }
  }

  private updateMob(mob: MobEntity, deltaSeconds: number, playerX: number, playerY: number, playerZ: number): void {
    mob.attackSeconds = Math.max(0, mob.attackSeconds - deltaSeconds);
    const playerOffsetX = playerX - mob.group.position.x;
    const playerOffsetZ = playerZ - mob.group.position.z;
    const playerDistance = Math.hypot(playerOffsetX, playerOffsetZ);
    const isChasing = mob.type === 'hostile' && playerDistance <= HOSTILE_SIGHT_DISTANCE;

    if (isChasing && playerDistance <= HOSTILE_ATTACK_DISTANCE &&
        Math.abs(playerY - mob.group.position.y) <= 1.1 && mob.attackSeconds === 0) {
      const directionX = playerDistance > 0 ? playerOffsetX / playerDistance : 0;
      const directionZ = playerDistance > 0 ? playerOffsetZ / playerDistance : 0;
      if (this.hasLineOfSight(mob, playerX, playerY, playerZ)) {
        this.onPlayerAttack(directionX, directionZ, 1);
        mob.attackSeconds = HOSTILE_ATTACK_COOLDOWN;
      }
    }

    let directionX = 0;
    let directionZ = 0;
    if (isChasing && playerDistance > 0.05) {
      directionX = playerOffsetX / playerDistance;
      directionZ = playerOffsetZ / playerDistance;
    } else {
      mob.wanderSeconds -= deltaSeconds;
      const targetDistance = Math.hypot(mob.targetX - mob.group.position.x, mob.targetZ - mob.group.position.z);
      if (mob.wanderSeconds <= 0 || targetDistance < 0.5 ||
          Math.hypot(mob.group.position.x - mob.homeX, mob.group.position.z - mob.homeZ) > 7) {
        const angle = Math.random() * Math.PI * 2;
        const radius = 2 + Math.random() * 4;
        mob.targetX = mob.homeX + Math.cos(angle) * radius;
        mob.targetZ = mob.homeZ + Math.sin(angle) * radius;
        mob.wanderSeconds = 1.5 + Math.random() * 3;
      }
      const targetX = mob.targetX - mob.group.position.x;
      const targetZ = mob.targetZ - mob.group.position.z;
      const targetLength = Math.hypot(targetX, targetZ);
      if (targetLength > 0.05) {
        directionX = targetX / targetLength;
        directionZ = targetZ / targetLength;
      }
    }

    const speed = mob.type === 'hostile' ? 1.8 : 1.15;
    const moved = this.moveHorizontally(mob, directionX, directionZ, speed * deltaSeconds);
    mob.velocityY -= GRAVITY * deltaSeconds;
    this.moveVertically(mob, mob.velocityY * deltaSeconds);
    if (moved && (Math.abs(directionX) + Math.abs(directionZ) > 0)) {
      mob.walkPhase += deltaSeconds * (mob.type === 'hostile' ? 9 : 6);
      mob.group.rotation.y = Math.atan2(directionX, directionZ);
    }
    const legSwing = moved ? Math.sin(mob.walkPhase) * 0.48 : 0;
    for (let index = 0; index < mob.legs.length; index += 1) {
      const leg = mob.legs[index];
      if (leg) {
        leg.rotation.x = legSwing * (index % 2 === 0 ? 1 : -1);
      }
    }
  }

  private moveHorizontally(mob: MobEntity, directionX: number, directionZ: number, distance: number): boolean {
    if (distance === 0) {
      return false;
    }
    const startX = mob.group.position.x;
    const startZ = mob.group.position.z;
    const baseAngle = Math.atan2(directionX, directionZ);
    const turnAngles = [0, Math.PI / 3, -Math.PI / 3, Math.PI / 2, -Math.PI / 2, Math.PI];
    for (const turnAngle of turnAngles) {
      const angle = baseAngle + turnAngle;
      const deltaX = Math.sin(angle) * distance;
      const deltaZ = Math.cos(angle) * distance;
      if (!this.canMoveAxis(mob, 'x', deltaX) || !this.canMoveAxis(mob, 'z', deltaZ)) {
        continue;
      }
      mob.group.position.x = startX + deltaX;
      mob.group.position.z = startZ + deltaZ;
      return Math.abs(deltaX) + Math.abs(deltaZ) > 0.001;
    }
    if (mob.grounded && this.canJumpOverObstacle(mob)) {
      mob.velocityY = 5.7;
      mob.grounded = false;
    }
    return false;
  }

  private canMoveAxis(mob: MobEntity, axis: 'x' | 'z', displacement: number): boolean {
    const stepCount = Math.max(1, Math.ceil(Math.abs(displacement) / MOB_SWEEP_STEP));
    for (let stepIndex = 1; stepIndex <= stepCount; stepIndex += 1) {
      const progress = stepIndex / stepCount;
      const x = mob.group.position.x + (axis === 'x' ? displacement * progress : 0);
      const z = mob.group.position.z + (axis === 'z' ? displacement * progress : 0);
      if (this.collidesAt(x, mob.group.position.y, z)) {
        return false;
      }
    }
    return true;
  }

  private canJumpOverObstacle(mob: MobEntity): boolean {
    const feetY = mob.group.position.y;
    for (const lift of [MOB_STEP_HEIGHT * 0.5, MOB_STEP_HEIGHT]) {
      if (this.collidesAt(mob.group.position.x, feetY + lift, mob.group.position.z)) {
        return false;
      }
    }
    return true;
  }

  private moveVertically(mob: MobEntity, displacement: number): void {
    const stepCount = Math.max(1, Math.ceil(Math.abs(displacement) / MOB_SWEEP_STEP));
    const step = displacement / stepCount;
    mob.grounded = false;
    for (let stepIndex = 0; stepIndex < stepCount; stepIndex += 1) {
      const nextY = mob.group.position.y + step;
      if (!this.collidesAt(mob.group.position.x, nextY, mob.group.position.z)) {
        mob.group.position.y = nextY;
        continue;
      }
      if (step < 0) {
        mob.group.position.y = Math.floor(nextY + MOB_COLLISION_EPSILON) + 1;
        mob.grounded = true;
      }
      mob.velocityY = 0;
      return;
    }
  }

  private collidesAt(centerX: number, feetY: number, centerZ: number): boolean {
    const minX = Math.floor(centerX - MOB_WIDTH * 0.5 + MOB_COLLISION_EPSILON);
    const maxX = Math.floor(centerX + MOB_WIDTH * 0.5 - MOB_COLLISION_EPSILON);
    const minY = Math.floor(feetY + MOB_COLLISION_EPSILON);
    const maxY = Math.floor(feetY + MOB_HEIGHT - MOB_COLLISION_EPSILON);
    const minZ = Math.floor(centerZ - MOB_WIDTH * 0.5 + MOB_COLLISION_EPSILON);
    const maxZ = Math.floor(centerZ + MOB_WIDTH * 0.5 - MOB_COLLISION_EPSILON);
    for (let blockY = minY; blockY <= maxY; blockY += 1) {
      for (let blockZ = minZ; blockZ <= maxZ; blockZ += 1) {
        for (let blockX = minX; blockX <= maxX; blockX += 1) {
          const blockId = this.world.getBlockAt(blockX, blockY, blockZ);
          if (blockId !== BlockId.Air && blockId !== BlockId.Water) {
            return true;
          }
        }
      }
    }
    return false;
  }

  private hasLineOfSight(mob: MobEntity, playerX: number, playerY: number, playerZ: number): boolean {
    this.sightOrigin.set(mob.group.position.x, mob.group.position.y + 1.25, mob.group.position.z);
    this.sightDirection.set(playerX - this.sightOrigin.x, playerY + 1.35 - this.sightOrigin.y, playerZ - this.sightOrigin.z);
    const distance = this.sightDirection.length();
    if (distance <= 0.15) {
      return true;
    }
    return !raycastVoxels(this.sightOrigin, this.sightDirection, this.world, this.blockHit, distance - 0.15);
  }

  private removeMob(target: MobEntity): void {
    this.scene.remove(target.group);
    const index = this.mobs.indexOf(target);
    if (index < 0) {
      throw new Error('처치한 몹을 활성 목록에서 찾을 수 없습니다.');
    }
    this.mobs.splice(index, 1);
  }
}
