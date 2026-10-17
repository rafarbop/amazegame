export interface Cell {
  x: number;
  y: number;
  // true significa que existe parede naquela borda da célula
  top: boolean;
  right: boolean;
  bottom: boolean;
  left: boolean;
}

export interface FineMazeData {
  rows: number;
  cols: number;
  cells: Cell[][];
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  optimalSteps: number; // Distância mínima calculada via BFS
}

/**
 * Gera um labirinto em grade celular com paredes finas usando DFS (Recursive Backtracker).
 * Toda célula é um espaço andável e as paredes são as 4 arestas.
 */
export function generateFineMaze(rows: number, cols: number): FineMazeData {
  // Inicializa cada célula com 4 paredes levantadas
  const cells: Cell[][] = Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => ({
      x: c,
      y: r,
      top: true,
      right: true,
      bottom: true,
      left: true,
    }))
  );

  const visited: boolean[][] = Array.from({ length: rows }, () =>
    Array(cols).fill(false)
  );

  const startX = 0;
  const startY = rows - 1; // Canto inferior esquerdo
  const endX = cols - 1;
  const endY = 0; // Canto superior direito

  const stack: [number, number][] = [];
  visited[startY][startX] = true;
  stack.push([startX, startY]);

  const directions: { dx: number; dy: number; wall: 'top' | 'right' | 'bottom' | 'left'; oppWall: 'top' | 'right' | 'bottom' | 'left' }[] = [
    { dx: 0, dy: -1, wall: 'top', oppWall: 'bottom' },
    { dx: 1, dy: 0, wall: 'right', oppWall: 'left' },
    { dx: 0, dy: 1, wall: 'bottom', oppWall: 'top' },
    { dx: -1, dy: 0, wall: 'left', oppWall: 'right' },
  ];

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];

    // Embaralha as direções
    const shuffled = [...directions].sort(() => Math.random() - 0.5);
    let moved = false;

    for (const dir of shuffled) {
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;

      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited[ny][nx]) {
        // Derruba a parede entre as duas células
        cells[cy][cx][dir.wall] = false;
        cells[ny][nx][dir.oppWall] = false;

        visited[ny][nx] = true;
        stack.push([nx, ny]);
        moved = true;
        break;
      }
    }

    if (!moved) {
      stack.pop();
    }
  }

  // Calcula a rota mínima exata usando BFS
  const optimalSteps = calculateShortestPath(cells, rows, cols, startX, startY, endX, endY);

  return {
    rows,
    cols,
    cells,
    startX,
    startY,
    endX,
    endY,
    optimalSteps,
  };
}

/**
 * Calcula a rota ótima (menor número de passos) entre (sx, sy) e (ex, ey) via BFS.
 */
export function calculateShortestPath(
  cells: Cell[][],
  rows: number,
  cols: number,
  sx: number,
  sy: number,
  ex: number,
  ey: number
): number {
  const visited: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const queue: [number, number, number][] = [[sx, sy, 0]];
  visited[sy][sx] = true;

  while (queue.length > 0) {
    const [x, y, dist] = queue.shift()!;

    if (x === ex && y === ey) {
      return dist;
    }

    const cell = cells[y][x];

    // Cima
    if (!cell.top && y > 0 && !visited[y - 1][x]) {
      visited[y - 1][x] = true;
      queue.push([x, y - 1, dist + 1]);
    }
    // Direita
    if (!cell.right && x < cols - 1 && !visited[y][x + 1]) {
      visited[y][x + 1] = true;
      queue.push([x + 1, y, dist + 1]);
    }
    // Baixo
    if (!cell.bottom && y < rows - 1 && !visited[y + 1][x]) {
      visited[y + 1][x] = true;
      queue.push([x, y + 1, dist + 1]);
    }
    // Esquerda
    if (!cell.left && x > 0 && !visited[y][x - 1]) {
      visited[y][x - 1] = true;
      queue.push([x - 1, y, dist + 1]);
    }
  }

  return -1; // Inacessível (não deve acontecer em labirinto perfeito)
}
