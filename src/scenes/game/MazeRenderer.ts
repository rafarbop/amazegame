import Phaser from 'phaser';
import { FineMazeData } from '../../maze';

export class MazeRenderer {
  public static renderMaze(
    scene: Phaser.Scene,
    mazeData: FineMazeData,
    offsetX: number,
    offsetY: number,
    cellSize: number,
    theme: any
  ): void {
    const effectiveWallThickness = theme.id === 'marble' ? Math.max(6, Math.floor(cellSize * 0.28)) : 3;
    const wallGraphics = scene.add.graphics();

    if (theme.id === 'marble') {
      const halfT = effectiveWallThickness / 2;
      const bricksPerCell = 4;
      const brickSize = cellSize / bricksPerCell;

      const drawWallLine = (startX: number, startY: number, length: number, isVertical: boolean) => {
        const count = Math.round(length / brickSize);
        for (let i = 0; i < count; i++) {
          const bx = isVertical ? startX : startX + i * brickSize;
          const by = isVertical ? startY + i * brickSize : startY;

          // Shadow
          for (let s = 3; s >= 1; s--) {
            wallGraphics.fillStyle(0x000000, 0.05 * s);
            wallGraphics.fillRect(bx + s, by + s, brickSize, effectiveWallThickness);
          }

          // Mortar background
          wallGraphics.fillStyle(0x1a0505, 1);
          wallGraphics.fillRect(bx, by, brickSize, effectiveWallThickness);

          // Brick face
          wallGraphics.fillStyle(0x991b1b, 1);
          wallGraphics.fillRect(bx + 0.5, by + 0.5, brickSize - 1, effectiveWallThickness - 1);

          // Outline
          wallGraphics.lineStyle(0.5, 0x450a0a, 0.9);
          wallGraphics.strokeRect(bx, by, brickSize, effectiveWallThickness);
        }
      };

      for (let r = 0; r < mazeData.rows; r++) {
        for (let c = 0; c < mazeData.cols; c++) {
          const cell = mazeData.cells[r][c];
          const x = offsetX + c * cellSize;
          const y = offsetY + r * cellSize;

          if (cell.top) {
            drawWallLine(x, y - halfT, cellSize, false);
          }
          if (cell.bottom) {
            drawWallLine(x, y + cellSize - halfT, cellSize, false);
          }
          if (cell.left) {
            const count = Math.round(cellSize / brickSize);
            for (let i = 0; i < count; i++) {
              const bx = x - halfT;
              const by = y + i * brickSize;

              for (let s = 3; s >= 1; s--) {
                wallGraphics.fillStyle(0x000000, 0.05 * s);
                wallGraphics.fillRect(bx + s, by + s, effectiveWallThickness, brickSize);
              }

              wallGraphics.fillStyle(0x1a0505, 1);
              wallGraphics.fillRect(bx, by, effectiveWallThickness, brickSize);

              wallGraphics.fillStyle(0x991b1b, 1);
              wallGraphics.fillRect(bx + 0.5, by + 0.5, effectiveWallThickness - 1, brickSize - 1);

              wallGraphics.lineStyle(0.5, 0x450a0a, 0.9);
              wallGraphics.strokeRect(bx, by, effectiveWallThickness, brickSize);
            }
          }
          if (cell.right) {
            const count = Math.round(cellSize / brickSize);
            for (let i = 0; i < count; i++) {
              const bx = x + cellSize - halfT;
              const by = y + i * brickSize;

              for (let s = 3; s >= 1; s--) {
                wallGraphics.fillStyle(0x000000, 0.05 * s);
                wallGraphics.fillRect(bx + s, by + s, effectiveWallThickness, brickSize);
              }

              wallGraphics.fillStyle(0x1a0505, 1);
              wallGraphics.fillRect(bx, by, effectiveWallThickness, brickSize);

              wallGraphics.fillStyle(0x991b1b, 1);
              wallGraphics.fillRect(bx + 0.5, by + 0.5, effectiveWallThickness - 1, brickSize - 1);

              wallGraphics.lineStyle(0.5, 0x450a0a, 0.9);
              wallGraphics.strokeRect(bx, by, effectiveWallThickness, brickSize);
            }
          }
        }
      }

      // Add harmonious dark stone corner/junction caps ONLY at true orthogonal intersections
      for (let r = 0; r <= mazeData.rows; r++) {
        for (let c = 0; c <= mazeData.cols; c++) {
          const cells = mazeData.cells;
          
          const hasTop = r < mazeData.rows && c < mazeData.cols && cells[r][c].top;
          const hasBottom = r > 0 && c < mazeData.cols && cells[r - 1][c].top;
          const hasLeft = r < mazeData.rows && c < mazeData.cols && cells[r][c].left;
          const hasRight = r < mazeData.rows && c > 0 && cells[r][c - 1].left;

          const hasHorizontal = hasTop || hasBottom;
          const hasVertical = hasLeft || hasRight;

          if (hasHorizontal && hasVertical) {
            const vx = offsetX + c * cellSize;
            const vy = offsetY + r * cellSize;

            for (let s = 3; s >= 1; s--) {
              wallGraphics.fillStyle(0x000000, 0.06 * s);
              wallGraphics.fillRect(vx - halfT + s, vy - halfT + s, effectiveWallThickness, effectiveWallThickness);
            }
            wallGraphics.fillStyle(0x1a0505, 1);
            wallGraphics.fillRect(vx - halfT, vy - halfT, effectiveWallThickness, effectiveWallThickness);
            wallGraphics.fillStyle(0x2d1515, 1);
            wallGraphics.fillRect(vx - halfT + 0.5, vy - halfT + 0.5, effectiveWallThickness - 1, effectiveWallThickness - 1);
            wallGraphics.lineStyle(0.5, 0x0f0202, 0.9);
            wallGraphics.strokeRect(vx - halfT, vy - halfT, effectiveWallThickness, effectiveWallThickness);
          }
        }
      }
    } else {
      wallGraphics.lineStyle(effectiveWallThickness, theme.wallColor, 1);
      for (let r = 0; r < mazeData.rows; r++) {
        for (let c = 0; c < mazeData.cols; c++) {
          const cell = mazeData.cells[r][c];
          const x = offsetX + c * cellSize;
          const y = offsetY + r * cellSize;

          if (cell.top) wallGraphics.strokeLineShape(new Phaser.Geom.Line(x, y, x + cellSize, y));
          if (cell.right) wallGraphics.strokeLineShape(new Phaser.Geom.Line(x + cellSize, y, x + cellSize, y + cellSize));
          if (cell.bottom) wallGraphics.strokeLineShape(new Phaser.Geom.Line(x, y + cellSize, x + cellSize, y + cellSize));
          if (cell.left) wallGraphics.strokeLineShape(new Phaser.Geom.Line(x, y, x, y + cellSize));
        }
      }
    }
  }
}
