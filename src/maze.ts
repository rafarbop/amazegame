export enum CellType {
  WALL = 1,
  PATH = 0,
}

export interface MazeData {
  grid: CellType[][];
  rows: number;
  cols: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

/**
 * Gera um labirinto usando o algoritmo Randomized DFS (Recursive Backtracker).
 * Garante que existe pelo menos um caminho (sem ilhas inacessíveis) e gera becos sem saída.
 */
export function generateMaze(rows: number, cols: number): MazeData {
  // Garantir dimensões ímpares para o algoritmo de paredes/caminhos
  const actualRows = rows % 2 === 0 ? rows + 1 : rows;
  const actualCols = cols % 2 === 0 ? cols + 1 : cols;

  // Inicializa tudo com paredes (1)
  const grid: CellType[][] = Array.from({ length: actualRows }, () =>
    Array(actualCols).fill(CellType.WALL)
  );

  // Ponto inicial: canto inferior esquerdo (em coordenadas de caminho)
  const startX = 1;
  const startY = actualRows - 2;

  // Ponto de saída: canto superior direito
  const endX = actualCols - 2;
  const endY = 1;

  // DFS com pilha iterativa para evitar estouro de pilha em labirintos grandes
  const stack: [number, number][] = [];
  grid[startY][startX] = CellType.PATH;
  stack.push([startX, startY]);

  const directions: [number, number][] = [
    [0, -2], // Cima
    [0, 2],  // Baixo
    [-2, 0], // Esquerda
    [2, 0],  // Direita
  ];

  while (stack.length > 0) {
    const [currentX, currentY] = stack[stack.length - 1];

    // Embaralha as 4 direções
    const shuffledDirs = [...directions].sort(() => Math.random() - 0.5);
    let carved = false;

    for (const [dx, dy] of shuffledDirs) {
      const nextX = currentX + dx;
      const nextY = currentY + dy;

      // Verifica se o vizinho a 2 passos está dentro dos limites e ainda é parede
      if (
        nextX > 0 &&
        nextX < actualCols - 1 &&
        nextY > 0 &&
        nextY < actualRows - 1 &&
        grid[nextY][nextX] === CellType.WALL
      ) {
        // Quebra a parede intermediária e abre o vizinho
        grid[currentY + dy / 2][currentX + dx / 2] = CellType.PATH;
        grid[nextY][nextX] = CellType.PATH;

        stack.push([nextX, nextY]);
        carved = true;
        break;
      }
    }

    if (!carved) {
      stack.pop();
    }
  }

  // Garante que o destino esteja acessível
  grid[endY][endX] = CellType.PATH;

  return {
    grid,
    rows: actualRows,
    cols: actualCols,
    startX,
    startY,
    endX,
    endY,
  };
}
