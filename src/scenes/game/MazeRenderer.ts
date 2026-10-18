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
    const effectiveWallThickness = theme.id === 'marble' ? Math.max(8, Math.floor(cellSize * 0.26)) : 3;
    const wallGraphics = scene.add.graphics();

    if (theme.id === 'marble') {
      const halfT = effectiveWallThickness / 2;

      // Draw wall segments
      for (let r = 0; r < mazeData.rows; r++) {
        for (let c = 0; c < mazeData.cols; c++) {
          const cell = mazeData.cells[r][c];
          const x = offsetX + c * cellSize;
          const y = offsetY + r * cellSize;

          // Helper to draw a single marble wall bar
          const drawBar = (startX: number, startY: number, length: number, isVertical: boolean) => {
            // Shadow
            wallGraphics.fillStyle(0x000000, 0.3);
            if (isVertical) {
              wallGraphics.fillRect(startX - halfT + 2, startY, effectiveWallThickness, length);
            } else {
              wallGraphics.fillRect(startX, startY - halfT + 2, length, effectiveWallThickness);
            }

            // Outer stone base (dark burgundy)
            wallGraphics.fillStyle(0x3a0808, 1);
            if (isVertical) {
              wallGraphics.fillRect(startX - halfT, startY, effectiveWallThickness, length);
            } else {
              wallGraphics.fillRect(startX, startY - halfT, length, effectiveWallThickness);
            }

            // Inner polished marble body
            wallGraphics.fillStyle(0x7f1d1d, 1);
            if (isVertical) {
              wallGraphics.fillRect(startX - halfT + 1, startY, effectiveWallThickness - 2, length);
            } else {
              wallGraphics.fillRect(startX, startY - halfT + 1, length, effectiveWallThickness - 2);
            }

            // Highlight line
            wallGraphics.fillStyle(0xfca5a5, 0.4);
            if (isVertical) {
              wallGraphics.fillRect(startX - halfT + 1, startY, 1, length);
            } else {
              wallGraphics.fillRect(startX, startY - halfT + 1, length, 1);
            }

            // Border
            wallGraphics.lineStyle(1, 0x1f0202, 0.9);
            if (isVertical) {
              wallGraphics.strokeRect(startX - halfT, startY, effectiveWallThickness, length);
            } else {
              wallGraphics.strokeRect(startX, startY - halfT, length, effectiveWallThickness);
            }
          };

          if (cell.top) drawBar(x, y, cellSize, false);
          if (cell.bottom) drawBar(x, y + cellSize, cellSize, false);
          if (cell.left) drawBar(x, y, cellSize, true);
          if (cell.right) drawBar(x + cellSize, y, cellSize, true);
        }
      }

      // Draw solid decorative corner/intersection blocks at every grid vertex for a uniform palace look
      for (let r = 0; r <= mazeData.rows; r++) {
        for (let c = 0; c <= mazeData.cols; c++) {
          const vx = offsetX + c * cellSize;
          const vy = offsetY + r * cellSize;

          // Corner shadow
          wallGraphics.fillStyle(0x000000, 0.35);
          wallGraphics.fillRect(vx - halfT + 2, vy - halfT + 2, effectiveWallThickness, effectiveWallThickness);

          // Corner outer base
          wallGraphics.fillStyle(0x3a0808, 1);
          wallGraphics.fillRect(vx - halfT, vy - halfT, effectiveWallThickness, effectiveWallThickness);

          // Corner inner core
          wallGraphics.fillStyle(0x7f1d1d, 1);
          wallGraphics.fillRect(vx - halfT + 1, vy - halfT + 1, effectiveWallThickness - 2, effectiveWallThickness - 2);

          // Corner highlight
          wallGraphics.fillStyle(0xfca5a5, 0.45);
          wallGraphics.fillRect(vx - halfT + 1, vy - halfT + 1, effectiveWallThickness - 2, 1);

          // Corner border
          wallGraphics.lineStyle(1, 0x1f0202, 0.9);
          wallGraphics.strokeRect(vx - halfT, vy - halfT, effectiveWallThickness, effectiveWallThickness);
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
