import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Scene } from 'three';

interface CloudShape {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

const CLOUD_SHAPES: readonly CloudShape[] = [
  { x: -34, y: 52, z: -48, width: 18, height: 1.2, depth: 7 },
  { x: -26, y: 53, z: -48, width: 12, height: 1.8, depth: 8 },
  { x: 28, y: 49, z: -76, width: 24, height: 1.4, depth: 8 },
  { x: 40, y: 50, z: -76, width: 14, height: 2.1, depth: 9 },
  { x: 78, y: 54, z: 18, width: 20, height: 1.2, depth: 7 },
  { x: 88, y: 55, z: 18, width: 13, height: 1.8, depth: 8 },
  { x: -92, y: 48, z: 52, width: 22, height: 1.5, depth: 8 },
  { x: -80, y: 49, z: 52, width: 14, height: 2.2, depth: 9 },
];

export class CloudSystem {
  readonly group = new Group();
  private readonly geometries: BoxGeometry[] = [];
  private readonly material = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.46, depthWrite: false, fog: true });
  private elapsedSeconds = 0;

  constructor(scene: Scene) {
    this.group.name = 'distant-clouds';
    this.group.renderOrder = -1;
    for (const shape of CLOUD_SHAPES) {
      const geometry = new BoxGeometry(shape.width, shape.height, shape.depth);
      this.geometries.push(geometry);
      const cloud = new Mesh(geometry, this.material);
      cloud.position.set(shape.x, shape.y, shape.z);
      this.group.add(cloud);
    }
    scene.add(this.group);
  }

  update(deltaSeconds: number, playerX: number, playerZ: number): void {
    this.elapsedSeconds += Math.min(deltaSeconds, 0.05);
    this.group.position.set(playerX * 0.12 + this.elapsedSeconds * 0.45, 0, playerZ * 0.08);
  }

  dispose(scene: Scene): void {
    scene.remove(this.group);
    for (const geometry of this.geometries) geometry.dispose();
    this.material.dispose();
  }
}
