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
    const effectiveWallThickness = theme.id === 'marble' ? Math.max(6, Math.floor(cellSize * 0.22)) : 3;
    const wallGraphics = scene.add.graphics();

    if (theme.id === 'marble') {
      const halfT = effectiveWallThickness / 2;

      // Helper to draw a sleek, polished marble/stone wall segment with a bevel effect
      const drawMarbleWallSegment = (startX: number, startY: number, length: number, isVertical: boolean) => {
        // Drop shadow
        wallGraphics.fillStyle(0x000000, 0.25);
        if (isVertical) {
          wallGraphics.fillRect(startX - halfT + 2, startY, effectiveWallThickness, length);
        } else {
          wallGraphics.fillRect(startX, startY - halfT + 2, length, effectiveWallThickness);
        }

        // Base stone color (rich deep marble tone)
        wallGraphics.fillStyle(0x450a0a, 1); // Dark burgundy/stone base
        if (isVertical) {
          wallGraphics.fillRect(startX - halfT, startY, effectiveWallThickness, length);
        } else {
          wallGraphics.fillRect(startX, startY - halfT, length, effectiveWallThickness);
        }

        // Inner polished marble face
        wallGraphics.fillStyle(0x7f1d1d, 1);
        if (isVertical) {
          wallGraphics.fillRect(startX - halfT + 1, startY, effectiveWallThickness - 2, length);
        } else {
          wallGraphics.fillRect(startX, startY - halfT + 1, length, effectiveWallThickness - 2);
        }

        // Subtle top/left highlight for polished 3D bevel look
        wallGraphics.fillStyle(0xfca5a5, 0.35);
        if (isVertical) {
          wallGraphics.fillRect(startX - halfT + 1, startY, 1, length);
        } else {
          wallGraphics.fillRect(startX, startY - halfT + 1, length, 1);
        }

        // Outer crisp border
        wallGraphics.lineStyle(1, 0x270303, 0.9);
        if (isVertical) {
          wallGraphics.strokeRect(startX - halfT, startY, effectiveWallThickness, length);
        } else {
          wallGraphics.strokeRect(startX, startY - halfT, length, effectiveWallThickness);
        }
      };

      for (let r = 0; r < mazeData.rows; r++) {
        for (let c = 0; c < mazeData.cols; c++) {
          const cell = mazeData.cells[r][c];
          const x = offsetX + c * cellSize;
          const y = offsetY + r * cellSize;

          if (cell.top) {
            drawMarbleWallSegment(x, y, cellSize, false);
          }
          if (cell.bottom) {
            drawMarbleWallSegment(x, y + cellSize, cellSize, false);
          }
          if (cell.left) {
            drawMarbleWallSegment(x, y, cellSize, true);
          }
          if (cell.right) {
            drawMarbleWallSegment(x + cellSize, y, cellSize, true);
          }
        }
      }

      // Add clean pillar caps at orthogonal intersections for a majestic structural finish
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

            // Pillar shadow
            wallGraphics.fillStyle(0x000000, 0.3);
            wallGraphics.fillRect(vx - halfT + 2, vy - halfT + 2, effectiveWallThickness, effectiveWallThickness);

            // Pillar base
            wallGraphics.fillStyle(0x450a0a, 1);
            wallGraphics.fillRect(vx - halfT, vy - halfT, effectiveWallThickness, effectiveWallThickness);

            // Pillar inner core
            wallGraphics.fillStyle(0x7f1d1d, 1);
            wallGraphics.fillRect(vx - halfT + 1, vy - halfT + 1, effectiveWallThickness - 2, effectiveWallThickness - 2);

            // Pillar highlight
            wallGraphics.fillStyle(0xfca5a5, 0.4);
            wallGraphics.fillRect(vx - halfT + 1, vy - halfT + 1, effectiveWallThickness - 2, 1);

            // Pillar border
            wallGraphics.lineStyle(1, 0x270303, 0.9);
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
