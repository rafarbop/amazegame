export interface Cell {
  x: number;
  y: number;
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
  optimalSteps: number; // Menor rota em passos calculada via BFS
}

export interface LevelConfig {
  rows: number;
  cols: number;
  minOptimalSteps: number;
  extraLoopsRatio: number; // Adiciona passagens extras criando bifurcações e rotas alternativas
}

/**
 * Retorna as configurações calibradas de dificuldade para cada uma das 15 fases do Mundo 1.
 */
export function getLevelConfig(level: number): LevelConfig {
  if (level <= 6) {
    // Fases 1 a 6: Aquecimento / Introdução (curvas suaves, ideal para treinar)
    return {
      rows: 10 + Math.floor((level - 1) * 0.8), // 10 a 14
      cols: 14 + Math.floor((level - 1) * 1.0), // 14 a 19
      minOptimalSteps: 25 + (level - 1) * 6,     // ~25 a 55 passos
      extraLoopsRatio: 0.03,
    };
  } else if (level <= 14) {
    // Fases 7 a 14: Desafio Intermediário (primeiras bifurcações e labirintos médios)
    const t = level - 7;
    return {
      rows: 15 + Math.floor(t * 0.8), // 15 a 20
      cols: 20 + Math.floor(t * 1.0), // 20 a 27
      minOptimalSteps: 60 + t * 7,     // ~60 a 109 passos
      extraLoopsRatio: 0.045,
    };
  } else if (level <= 22) {
    // Fases 15 a 22: Desafio Avançado (labirintos densos, múltiplos caminhos)
    const t = level - 15;
    return {
      rows: 21 + Math.floor(t * 0.9), // 21 a 27
      cols: 28 + Math.floor(t * 1.1), // 28 a 35
      minOptimalSteps: 115 + t * 8,    // ~115 a 171 passos
      extraLoopsRatio: 0.055,
    };
  } else {
    // Fases 23 a 30: Desafio Mestre (labirintos imponentes de até 180-220 passos!)
    const t = level - 23;
    return {
      rows: 28 + Math.floor(t * 0.8), // 28 a 33
      cols: 36 + Math.floor(t * 1.0), // 36 a 43
      minOptimalSteps: 175 + t * 7,    // ~175 a 224 passos!
      extraLoopsRatio: 0.06,
    };
  }
}

/**
 * Gera um labirinto único garantindo a cota mínima de passos exigida para o nível.
 * Se uma semente aleatória gerar um caminho muito curto e direto, regenera até atingir a meta.
 */
export function generateChallengingMaze(level: number): FineMazeData {
  const config = getLevelConfig(level);
  let bestMaze: FineMazeData | null = null;
  let attempts = 0;

  while (attempts < 25) {
    attempts++;
    const maze = buildRawMaze(config.rows, config.cols, config.extraLoopsRatio);

    if (maze.optimalSteps >= config.minOptimalSteps) {
      return maze;
    }

    if (!bestMaze || maze.optimalSteps > bestMaze.optimalSteps) {
      bestMaze = maze;
    }
  }

  // Se em 25 tentativas não bater o teto exato, retorna o mais longo gerado
  return bestMaze!;
}

function buildRawMaze(rows: number, cols: number, extraLoopsRatio: number): FineMazeData {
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

  const visited: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));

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

    // Embaralha com viés aleatório
    const shuffled = [...directions].sort(() => Math.random() - 0.5);
    let moved = false;

    for (const dir of shuffled) {
      const nx = cx + dir.dx;
      const ny = cy + dir.dy;

      if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && !visited[ny][nx]) {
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

  // Adiciona passagens extras controladas para criar bifurcações e loops reais
  // Isso quebra o aspecto de "caminho único óbvio" e cria encruzilhadas enganosas!
  const totalInternalWalls = (rows - 1) * cols + (cols - 1) * rows;
  const extraOpenings = Math.floor(totalInternalWalls * extraLoopsRatio);

  for (let k = 0; k < extraOpenings; k++) {
    const rx = Math.floor(Math.random() * (cols - 1));
    const ry = Math.floor(Math.random() * (rows - 1));

    // Abre horizontalmente ou verticalmente
    if (Math.random() > 0.5) {
      cells[ry][rx].right = false;
      cells[ry][rx + 1].left = false;
    } else {
      cells[ry][rx].bottom = false;
      cells[ry + 1][rx].top = false;
    }
  }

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
 * Calcula a rota ótima via BFS.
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

  return -1;
}

// Mantém retrocompatibilidade para gerador genérico
export function generateFineMaze(rows: number, cols: number): FineMazeData {
  return buildRawMaze(rows, cols, 0.05);
}
