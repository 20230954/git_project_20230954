import { BlockId } from '../engine/constants';
import { getInventoryItemColor, type InventoryItemId } from '../entities/inventory';

const ICON_SIZE = 16;
const HEART_MASK = [0b01100110, 0b11111111, 0b11111111, 0b11111111, 0b01111110, 0b00111100, 0b00011000, 0];
const FOOD_MASK = [0b00001100, 0b00011110, 0b00111111, 0b01111111, 0b01111110, 0b00111100, 0b01100000, 0b11000000];

function prepareCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  canvas.width = ICON_SIZE;
  canvas.height = ICON_SIZE;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('픽셀 아이콘용 2D Canvas를 만들 수 없습니다.');
  }
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, ICON_SIZE, ICON_SIZE);
  return context;
}

function colorScale(color: string, factor: number): string {
  const value = Number.parseInt(color.slice(1), 16);
  if (!Number.isFinite(value)) {
    throw new RangeError(`픽셀 아이콘 색상이 유효하지 않습니다: ${color}`);
  }
  const red = Math.min(255, Math.round(((value >> 16) & 0xff) * factor));
  const green = Math.min(255, Math.round(((value >> 8) & 0xff) * factor));
  const blue = Math.min(255, Math.round((value & 0xff) * factor));
  return `rgb(${red} ${green} ${blue})`;
}

function drawPolygon(context: CanvasRenderingContext2D, points: readonly (readonly [number, number])[], color: string): void {
  const firstPoint = points[0];
  if (!firstPoint) {
    throw new Error('픽셀 아이콘 다각형에 꼭짓점이 없습니다.');
  }
  context.beginPath();
  context.moveTo(firstPoint[0], firstPoint[1]);
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index];
    if (!point) {
      throw new Error(`픽셀 아이콘 다각형 꼭짓점을 찾을 수 없습니다: ${index}`);
    }
    context.lineTo(point[0], point[1]);
  }
  context.closePath();
  context.fillStyle = color;
  context.fill();
  context.strokeStyle = '#191919';
  context.lineWidth = 1;
  context.stroke();
}

function drawBlockIcon(context: CanvasRenderingContext2D, itemId: BlockId): void {
  const baseColor = getInventoryItemColor(itemId);
  const topColor = colorScale(baseColor, 1.32);
  const leftColor = itemId === BlockId.Grass ? '#805234' : baseColor;
  const rightColor = colorScale(baseColor, 0.72);
  drawPolygon(context, [[1, 5], [8, 1], [15, 5], [8, 9]], topColor);
  drawPolygon(context, [[1, 5], [8, 9], [8, 15], [1, 11]], leftColor);
  drawPolygon(context, [[8, 9], [15, 5], [15, 11], [8, 15]], rightColor);

  if (itemId === BlockId.Grass) {
    context.fillStyle = '#58a846';
    context.fillRect(2, 5, 1, 1);
    context.fillRect(4, 6, 1, 1);
    context.fillRect(6, 7, 1, 1);
    context.fillRect(9, 8, 1, 1);
    context.fillRect(11, 7, 1, 1);
    context.fillRect(13, 6, 1, 1);
  } else if (itemId === BlockId.CoalOre || itemId === BlockId.IronOre || itemId === BlockId.DiamondOre) {
    const oreColor = itemId === BlockId.CoalOre ? '#252525' : itemId === BlockId.IronOre ? '#c58a52' : '#55e3dc';
    context.fillStyle = oreColor;
    context.fillRect(4, 7, 2, 2);
    context.fillRect(10, 10, 2, 2);
    context.fillRect(11, 4, 1, 1);
  } else {
    context.fillStyle = colorScale(baseColor, 1.55);
    context.fillRect(4, 7, 1, 1);
    context.fillRect(10, 10, 1, 1);
  }
}

function drawCraftingTableIcon(context: CanvasRenderingContext2D): void {
  drawPolygon(context, [[1, 5], [8, 1], [15, 5], [8, 9]], '#bd8a52');
  drawPolygon(context, [[1, 5], [8, 9], [8, 15], [1, 11]], '#80502e');
  drawPolygon(context, [[8, 9], [15, 5], [15, 11], [8, 15]], '#674126');
  context.fillStyle = '#55351f';
  context.fillRect(6, 3, 1, 2);
  context.fillRect(8, 4, 1, 2);
  context.fillRect(10, 3, 1, 2);
  context.fillStyle = '#d7ad72';
  context.fillRect(3, 7, 1, 1);
  context.fillRect(5, 8, 1, 1);
}

function drawStickIcon(context: CanvasRenderingContext2D): void {
  context.fillStyle = '#694323';
  context.fillRect(4, 10, 2, 2);
  context.fillRect(6, 8, 2, 2);
  context.fillRect(8, 6, 2, 2);
  context.fillRect(10, 4, 2, 2);
  context.fillStyle = '#c99a61';
  context.fillRect(3, 11, 2, 2);
  context.fillRect(11, 3, 2, 2);
}

function drawMeatIcon(context: CanvasRenderingContext2D, color: string, fillLevel: number): void {
  const mask = FOOD_MASK;
  for (let y = 0; y < mask.length; y += 1) {
    const row = mask[y];
    if (row === undefined) {
      continue;
    }
    for (let x = 0; x < ICON_SIZE / 2; x += 1) {
      if ((row & (1 << (7 - x))) === 0) {
        continue;
      }
      const isFilled = x < 4 * fillLevel;
      const isBone = x < 3 && y > 4;
      context.fillStyle = isBone
        ? isFilled ? '#eee5c9' : '#615b4d'
        : isFilled ? color : '#51423d';
      context.fillRect(x * 2, y * 2, 2, 2);
    }
  }
  if (fillLevel > 0) {
    context.fillStyle = '#ffd6bd';
    context.fillRect(9, 5, 2, 2);
  }
}

function drawMeterMask(canvas: HTMLCanvasElement, mask: readonly number[], fillLevel: number, filledColor: string, emptyColor: string): void {
  const context = prepareCanvas(canvas);
  for (let y = 0; y < mask.length; y += 1) {
    const row = mask[y];
    if (row === undefined) {
      continue;
    }
    for (let x = 0; x < ICON_SIZE / 2; x += 1) {
      if ((row & (1 << (7 - x))) === 0) {
        continue;
      }
      const filled = x < 4 * fillLevel;
      context.fillStyle = filled ? filledColor : emptyColor;
      context.fillRect(x * 2, y * 2, 2, 2);
    }
  }
  context.fillStyle = '#ffd5d8';
  if (fillLevel > 0) {
    context.fillRect(3, 3, 2, 2);
  }
}

export function drawInventoryItemIcon(canvas: HTMLCanvasElement, itemId: InventoryItemId): void {
  const context = prepareCanvas(canvas);
  if (typeof itemId === 'number') {
    drawBlockIcon(context, itemId);
    return;
  }
  if (itemId === 'stick') {
    drawStickIcon(context);
    return;
  }
  if (itemId === 'crafting_table') {
    drawCraftingTableIcon(context);
    return;
  }
  if (itemId === 'raw_meat') {
    drawMeatIcon(context, '#d87162', 2);
    return;
  }
  drawMeatIcon(context, '#6d493e', 2);
}

export function drawHeartIcon(canvas: HTMLCanvasElement, healthPoints: number): void {
  if (!Number.isInteger(healthPoints) || healthPoints < 0 || healthPoints > 2) {
    throw new RangeError(`하트 아이콘 체력은 0~2 사이 정수여야 합니다: ${healthPoints}`);
  }
  drawMeterMask(canvas, HEART_MASK, healthPoints, '#e63745', '#54252d');
}

export function drawHungerIcon(canvas: HTMLCanvasElement, hungerPoints: number): void {
  if (!Number.isInteger(hungerPoints) || hungerPoints < 0 || hungerPoints > 2) {
    throw new RangeError(`허기 아이콘 수치는 0~2 사이 정수여야 합니다: ${hungerPoints}`);
  }
  drawMeatIcon(prepareCanvas(canvas), '#d99a37', hungerPoints);
}

export function drawOxygenIcon(canvas: HTMLCanvasElement): void {
  const context = prepareCanvas(canvas);
  context.fillStyle = '#17334b';
  context.beginPath();
  context.arc(8, 8, 6, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = '#c9f5ff';
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = '#e9fcff';
  context.fillRect(5, 4, 2, 2);
}
