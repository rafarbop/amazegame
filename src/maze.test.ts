import { describe, it, expect } from 'vitest';
import { generateMaze, CellType, MazeData } from './maze';

/**
 * Função auxiliar que resolve o labirinto usando BFS (Busca em Largura).
 * Retorna true se houver um caminho válido da largada até a saída.
 */
function isMazeSolvable(maze: MazeData): boolean {
  const { grid, rows, cols, startX, startY, endX, endY } = maze;
  const visited: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const queue: [number, number][] = [[startX, startY]];
  visited[startY][startX] = true;

  const directions = [
    [0, -1], // Cima
    [0, 1],  // Baixo
    [-1, 0], // Esquerda
    [1, 0],  // Direita
  ];

  while (queue.length > 0) {
    const [currX, currY] = queue.shift()!;

    if (currX === endX && currY === endY) {
      return true; // Encontrou a saída!
    }

    for (const [dx, dy] of directions) {
      const nx = currX + dx;
      const ny = currY + dy;

      if (
        nx >= 0 &&
        nx < cols &&
        ny >= 0 &&
        ny < rows &&
        !visited[ny][nx] &&
        grid[ny][nx] === CellType.PATH
      ) {
        visited[ny][nx] = true;
        queue.push([nx, ny]);
      }
    }
  }

  return false;
}

describe('Geração de Labirintos (Maze Generator)', () => {
  it('deve gerar labirinto com dimensões ímpares corretas', () => {
    const maze = generateMaze(20, 24);
    // Deve ajustar para números ímpares para o algoritmo funcionar
    expect(maze.rows).toBe(21);
    expect(maze.cols).toBe(25);
    expect(maze.grid.length).toBe(21);
    expect(maze.grid[0].length).toBe(25);
  });

  it('deve ter posições de largada e saída válidas (caminhos livres)', () => {
    const maze = generateMaze(21, 25);
    expect(maze.grid[maze.startY][maze.startX]).toBe(CellType.PATH);
    expect(maze.grid[maze.endY][maze.endX]).toBe(CellType.PATH);
  });

  it('deve ter bordas externas completamente seladas por paredes', () => {
    const maze = generateMaze(15, 15);

    // Borda superior e inferior
    for (let c = 0; c < maze.cols; c++) {
      expect(maze.grid[0][c]).toBe(CellType.WALL);
      expect(maze.grid[maze.rows - 1][c]).toBe(CellType.WALL);
    }

    // Borda esquerda e direita
    for (let r = 0; r < maze.rows; r++) {
      expect(maze.grid[r][0]).toBe(CellType.WALL);
      expect(maze.grid[r][maze.cols - 1]).toBe(CellType.WALL);
    }
  });

  it('deve garantir que o labirinto é sempre solucionável (caminho existe entre início e fim)', () => {
    // Testa 50 labirintos aleatórios seguidos para garantir consistência procedural
    for (let i = 0; i < 50; i++) {
      const maze = generateMaze(21, 25);
      const solvable = isMazeSolvable(maze);
      expect(solvable).toBe(true);
    }
  });
});
