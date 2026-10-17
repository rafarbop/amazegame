import { describe, it, expect } from 'vitest';
import { generateFineMaze, calculateShortestPath } from './maze';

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

    // Borda superior e inferior
    for (let c = 0; c < maze.cols; c++) {
      expect(maze.cells[0][c].top).toBe(true);
      expect(maze.cells[maze.rows - 1][c].bottom).toBe(true);
    }

    // Borda esquerda e direita
    for (let r = 0; r < maze.rows; r++) {
      expect(maze.cells[r][0].left).toBe(true);
      expect(maze.cells[r][maze.cols - 1].right).toBe(true);
    }
  });

  it('deve manter consistência de paredes entre células vizinhas', () => {
    const maze = generateFineMaze(10, 10);

    for (let r = 0; r < maze.rows; r++) {
      for (let c = 0; c < maze.cols; c++) {
        // Se a célula tem parede à direita, o vizinho da direita deve ter parede à esquerda
        if (c < maze.cols - 1) {
          expect(maze.cells[r][c].right).toBe(maze.cells[r][c + 1].left);
        }
        // Se a célula tem parede embaixo, o vizinho de baixo deve ter parede em cima
        if (r < maze.rows - 1) {
          expect(maze.cells[r][c].bottom).toBe(maze.cells[r + 1][c].top);
        }
      }
    }
  });

  it('deve garantir que 100% dos labirintos gerados têm caminho viável (BFS > 0)', () => {
    for (let i = 0; i < 50; i++) {
      const maze = generateFineMaze(14, 18);
      expect(maze.optimalSteps).toBeGreaterThan(0);

      // Distância mínima tem que ser calculada com sucesso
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
});
