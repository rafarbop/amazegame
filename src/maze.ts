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
  extraLoopsRatio: number; // Braiding inverso: menor em níveis altos para penalizar dead-ends
  minSpatialDistance: number; // Distância Manhattan mínima entre start e exit
}

export const MAX_GRID_ROWS = 33;
export const MAX_GRID_COLS = 43;

/**
 * Retorna as configurações calibradas de dificuldade considerando:
 * 1. Limite máximo do viewport (post-clamp).
 * 2. Braiding inverso (taxa decrescente de loops para aumentar becos sem saída nos níveis altos).
 * 3. Restrição de distância espacial mínima entre start e exit.
 */
export function getLevelConfig(level: number): LevelConfig {
  let rows: number;
  let cols: number;
  let minOptimalSteps: number;
  let extraLoopsRatio: number;

  if (level <= 6) {
    // Fases 1 a 6: Aquecimento / Introdução
    // Alto braiding (8% a 6%) -> muitos caminhos alternativos e baixa punição
    rows = 10 + Math.floor((level - 1) * 0.8);
    cols = 14 + Math.floor((level - 1) * 1.0);
    minOptimalSteps = 22 + (level - 1) * 6;
    extraLoopsRatio = 0.08 - (level - 1) * 0.004; // 8% -> 6%
  } else if (level <= 14) {
    // Fases 7 a 14: Desafio Intermediário
    // Braiding moderado decrescente (5.5% a 3.5%)
    const t = level - 7;
    rows = 15 + Math.floor(t * 0.8);
    cols = 20 + Math.floor(t * 1.0);
    minOptimalSteps = 58 + t * 7;
    extraLoopsRatio = 0.055 - t * 0.0025; // 5.5% -> ~3.75%
  } else if (level <= 22) {
    // Fases 15 a 22: Desafio Avançado
    // Braiding baixo (3.2% a 1.5%) -> becos sem saída reais
    const t = level - 15;
    rows = 21 + Math.floor(t * 0.9);
    cols = 28 + Math.floor(t * 1.1);
    minOptimalSteps = 115 + t * 8;
    extraLoopsRatio = Math.max(0.015, 0.032 - t * 0.002);
  } else {
    // Fases 23+: Desafio Mestre & Pós-Clamp
    // A grade atinge o teto do viewport (MAX_GRID_ROWS x MAX_GRID_COLS).
    // A progressão pós-clamp escala aumentando a tortuosidade mínima exigida
    // e reduzindo o braiding para quase zero (árvore pura = punição máxima).
    const t = level - 23;
    const unclampedRows = 28 + Math.floor(t * 0.8);
    const unclampedCols = 36 + Math.floor(t * 1.0);

    rows = Math.min(MAX_GRID_ROWS, unclampedRows);
    cols = Math.min(MAX_GRID_COLS, unclampedCols);

    // Crescimento de passos mínimos mesmo após o clamp de tamanho
    minOptimalSteps = Math.min(320, 175 + t * 9);
    // Braiding inverso quase nulo para garantir labirintos labirínticos com becos estritos
    extraLoopsRatio = Math.max(0.005, 0.015 - t * 0.001);
  }

  // A distância Manhattan mínima no plano 2D deve ser de pelo menos 55% da diagonal Manhattan da grade
  const minSpatialDistance = Math.floor((rows + cols) * 0.55);

  return {
    rows,
    cols,
    minOptimalSteps,
    extraLoopsRatio,
    minSpatialDistance,
  };
}

/**
 * Seleciona o melhor endpoint (exit) garantindo:
 * 1. Distância Manhattan mínima no plano 2D em relação ao start.
 * 2. Distância de passos (BFS) maximizada ou suficiente.
 */
export function selectValidEndpoint(
  cells: Cell[][],
  rows: number,
  cols: number,
  startX: number,
  startY: number,
  minSpatialDistance: number,
  targetSteps: number
): { endX: number; endY: number; optimalSteps: number } {
  // BFS para preencher distâncias de todos os nós a partir de start
  const dist: number[][] = Array.from({ length: rows }, () => Array(cols).fill(-1));
  const queue: [number, number][] = [[startX, startY]];
  dist[startY][startX] = 0;

  let bestX = cols - 1;
  let bestY = 0;
  let bestDist = -1;

  let satisficingX = -1;
  let satisficingY = -1;
  let satisficingDist = -1;

  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    const currentDist = dist[cy][cx];
    const manhattan = Math.abs(cx - startX) + Math.abs(cy - startY);

    if (manhattan >= minSpatialDistance) {
      if (currentDist > bestDist) {
        bestDist = currentDist;
        bestX = cx;
        bestY = cy;
      }
      if (currentDist >= targetSteps && (satisficingDist === -1 || currentDist < satisficingDist)) {
        satisficingX = cx;
        satisficingY = cy;
        satisficingDist = currentDist;
      }
    }

    const cell = cells[cy][cx];
    const neighbors = [
      { nx: cx, ny: cy - 1, open: !cell.top },
      { nx: cx + 1, ny: cy, open: !cell.right },
      { nx: cx, ny: cy + 1, open: !cell.bottom },
      { nx: cx - 1, ny: cy, open: !cell.left },
    ];

    for (const n of neighbors) {
      if (n.open && n.nx >= 0 && n.nx < cols && n.ny >= 0 && n.ny < rows) {
        if (dist[n.ny][n.nx] === -1) {
          dist[n.ny][n.nx] = currentDist + 1;
          queue.push([n.nx, n.ny]);
        }
      }
    }
  }

  // Se encontrou um nó que atinge o target e respeita a distância Manhattan, pode usá-lo
  if (satisficingDist >= targetSteps) {
    return { endX: satisficingX, endY: satisficingY, optimalSteps: satisficingDist };
  }

  // Caso contrário, usa o nó mais distante que respeita a distância espacial
  if (bestDist > 0) {
    return { endX: bestX, endY: bestY, optimalSteps: bestDist };
  }

  // Fallback de segurança se nenhuma célula atingir a cota Manhattan estrita
  const fallbackX = cols - 1;
  const fallbackY = 0;
  return {
    endX: fallbackX,
    endY: fallbackY,
    optimalSteps: dist[fallbackY][fallbackX] > 0 ? dist[fallbackY][fallbackX] : 1,
  };
}

/**
 * Gera um labirinto calibrado respeitando distância espacial do endpoint,
 * taxa inversa de braiding e cotas de passos.
 */
export function generateChallengingMaze(level: number): FineMazeData {
  const config = getLevelConfig(level);
  let bestMaze: FineMazeData | null = null;
  let attempts = 0;

  while (attempts < 25) {
    attempts++;
    const maze = buildRawMaze(
      config.rows,
      config.cols,
      config.extraLoopsRatio,
      config.minSpatialDistance,
      config.minOptimalSteps
    );

    if (maze.optimalSteps >= config.minOptimalSteps) {
      return maze;
    }

    if (!bestMaze || maze.optimalSteps > bestMaze.optimalSteps) {
      bestMaze = maze;
    }
  }

  return bestMaze!;
}

function buildRawMaze(
  rows: number,
  cols: number,
  extraLoopsRatio: number,
  minSpatialDistance: number = 0,
  targetSteps: number = 0
): FineMazeData {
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
  const startY = rows - 1;

  const stack: [number, number][] = [];
  visited[startY][startX] = true;
  stack.push([startX, startY]);

  const directions: {
    dx: number;
    dy: number;
    wall: 'top' | 'right' | 'bottom' | 'left';
    oppWall: 'top' | 'right' | 'bottom' | 'left';
  }[] = [
    { dx: 0, dy: -1, wall: 'top', oppWall: 'bottom' },
    { dx: 1, dy: 0, wall: 'right', oppWall: 'left' },
    { dx: 0, dy: 1, wall: 'bottom', oppWall: 'top' },
    { dx: -1, dy: 0, wall: 'left', oppWall: 'right' },
  ];

  while (stack.length > 0) {
    const [cx, cy] = stack[stack.length - 1];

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

  // Braiding controlado: inserção de loops decrescente conforme o nível
  const totalInternalWalls = (rows - 1) * cols + (cols - 1) * rows;
  const extraOpenings = Math.floor(totalInternalWalls * extraLoopsRatio);

  for (let k = 0; k < extraOpenings; k++) {
    const rx = Math.floor(Math.random() * (cols - 1));
    const ry = Math.floor(Math.random() * (rows - 1));

    if (Math.random() > 0.5) {
      cells[ry][rx].right = false;
      cells[ry][rx + 1].left = false;
    } else {
      cells[ry][rx].bottom = false;
      cells[ry + 1][rx].top = false;
    }
  }

  // Seleciona endpoint que respeita a distância Manhattan mínima do plano 2D
  const spatialDist = minSpatialDistance > 0 ? minSpatialDistance : Math.floor((rows + cols) * 0.5);
  const endpoint = selectValidEndpoint(
    cells,
    rows,
    cols,
    startX,
    startY,
    spatialDist,
    targetSteps
  );

  return {
    rows,
    cols,
    cells,
    startX,
    startY,
    endX: endpoint.endX,
    endY: endpoint.endY,
    optimalSteps: endpoint.optimalSteps,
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

// Retrocompatibilidade para gerador genérico
export function generateFineMaze(rows: number, cols: number): FineMazeData {
  return buildRawMaze(rows, cols, 0.05);
}
