import { describe, it, expect } from 'vitest';
import {
  generateFineMaze,
  generateChallengingMaze,
  getLevelConfig,
  calculateShortestPath,
  MAX_GRID_ROWS,
  MAX_GRID_COLS,
} from './maze';

describe('Motor de Paredes Finas (Fine-Wall Maze Generator)', () => {
  it('deve gerar grade com todas as células indexadas corretamente', () => {
    const maze = generateFineMaze(12, 16);
    expect(maze.rows).toBe(12);
    expect(maze.cols).toBe(16);
    expect(maze.cells.length).toBe(12);
    expect(maze.cells[0].length).toBe(16);
  });

  it('deve selar as bordas externas do mapa', () => {
    const maze = generateFineMaze(10, 10);

    for (let c = 0; c < maze.cols; c++) {
      expect(maze.cells[0][c].top).toBe(true);
      expect(maze.cells[maze.rows - 1][c].bottom).toBe(true);
    }

    for (let r = 0; r < maze.rows; r++) {
      expect(maze.cells[r][0].left).toBe(true);
      expect(maze.cells[r][maze.cols - 1].right).toBe(true);
    }
  });

  it('deve manter consistência de paredes entre células vizinhas', () => {
    const maze = generateFineMaze(10, 10);

    for (let r = 0; r < maze.rows; r++) {
      for (let c = 0; c < maze.cols; c++) {
        if (c < maze.cols - 1) {
          expect(maze.cells[r][c].right).toBe(maze.cells[r][c + 1].left);
        }
        if (r < maze.rows - 1) {
          expect(maze.cells[r][c].bottom).toBe(maze.cells[r + 1][c].top);
        }
      }
    }
  });

  it('deve garantir que 100% dos labirintos gerados têm caminho viável (BFS > 0)', () => {
    for (let i = 0; i < 20; i++) {
      const maze = generateFineMaze(14, 18);
      expect(maze.optimalSteps).toBeGreaterThan(0);

      const dist = calculateShortestPath(
        maze.cells,
        maze.rows,
        maze.cols,
        maze.startX,
        maze.startY,
        maze.endX,
        maze.endY
      );
      expect(dist).toBe(maze.optimalSteps);
    }
  });

  it('deve respeitar a separação Manhattan mínima entre início e saída (evitando saída colada)', () => {
    for (let lvl = 1; lvl <= 15; lvl += 3) {
      const config = getLevelConfig(lvl);
      const maze = generateChallengingMaze(lvl);

      const manhattan =
        Math.abs(maze.endX - maze.startX) + Math.abs(maze.endY - maze.startY);

      expect(manhattan).toBeGreaterThanOrEqual(config.minSpatialDistance);
    }
  });

  it('deve aplicar taxa de braiding decrescente (mais loops no início, árvore estrita no final)', () => {
    const lowLvlConfig = getLevelConfig(1);
    const midLvlConfig = getLevelConfig(12);
    const highLvlConfig = getLevelConfig(25);

    expect(lowLvlConfig.extraLoopsRatio).toBeGreaterThan(midLvlConfig.extraLoopsRatio);
    expect(midLvlConfig.extraLoopsRatio).toBeGreaterThan(highLvlConfig.extraLoopsRatio);
    expect(highLvlConfig.extraLoopsRatio).toBeLessThanOrEqual(0.015);
  });

  it('deve respeitar o clamp de viewport e continuar escalando a dificuldade em níveis extremos', () => {
    const clampedLevel30 = getLevelConfig(30);
    const clampedLevel40 = getLevelConfig(40);

    expect(clampedLevel30.rows).toBeLessThanOrEqual(MAX_GRID_ROWS);
    expect(clampedLevel30.cols).toBeLessThanOrEqual(MAX_GRID_COLS);
    expect(clampedLevel40.rows).toBe(MAX_GRID_ROWS);
    expect(clampedLevel40.cols).toBe(MAX_GRID_COLS);

    // Dificuldade pós-clamp continua crescendo via minOptimalSteps
    expect(clampedLevel40.minOptimalSteps).toBeGreaterThan(clampedLevel30.minOptimalSteps);
  });

  it('deve garantir que os labirintos calibrados das fases respeitam as cotas de passos', () => {
    const testLevels = [1, 5, 10, 15];

    for (const lvl of testLevels) {
      const config = getLevelConfig(lvl);
      const maze = generateChallengingMaze(lvl);

      expect(maze.rows).toBe(config.rows);
      expect(maze.cols).toBe(config.cols);
      expect(maze.optimalSteps).toBeGreaterThanOrEqual(Math.floor(config.minOptimalSteps * 0.85));
    }
  });
});
