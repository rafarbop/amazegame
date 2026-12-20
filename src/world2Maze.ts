import { generateChallengingMaze, type FineMazeData } from './maze';

export type KeyColor = 'red' | 'blue' | 'yellow';
export type MazeDirection = 'top' | 'right' | 'bottom' | 'left';

export interface KeyItem {
  id: number;
  x: number;
  y: number;
  color: KeyColor;
  collected: boolean;
}

export interface DoorWall {
  id: number;
  x: number;
  y: number;
  direction: MazeDirection;
  color: KeyColor;
  isOpen: boolean;
}

export interface World2MazeData extends FineMazeData {
  keys: KeyItem[];
  doors: DoorWall[];
}

interface GraphEdge {
  id: number;
  a: number;
  b: number;
  direction: 'right' | 'bottom';
}

interface GraphNeighbor {
  node: number;
  edgeId: number;
}

interface MazeGraph {
  edges: GraphEdge[];
  adjacency: GraphNeighbor[][];
}

interface CellPath {
  nodes: number[];
  edges: number[];
}

interface SearchState {
  x: number;
  y: number;
  keysMask: number;
  openDoorsMask: number;
  distance: number;
}

const INITIAL_PHASE_COUNT = 6;
const MAX_GENERATION_ATTEMPTS = 25;
const STATE_COMBINATIONS = 64;

const KEY_BITS: Record<KeyColor, number> = {
  red: 1,
  blue: 2,
  yellow: 4,
};

const MOVES: Array<{
  dx: number;
  dy: number;
  direction: MazeDirection;
  opposite: MazeDirection;
}> = [
  { dx: 0, dy: -1, direction: 'top', opposite: 'bottom' },
  { dx: 1, dy: 0, direction: 'right', opposite: 'left' },
  { dx: 0, dy: 1, direction: 'bottom', opposite: 'top' },
  { dx: -1, dy: 0, direction: 'left', opposite: 'right' },
];

function buildMazeGraph(maze: FineMazeData): MazeGraph {
  const nodeCount = maze.rows * maze.cols;
  const edges: GraphEdge[] = [];
  const adjacency: GraphNeighbor[][] = Array.from({ length: nodeCount }, () => []);
  const addEdge = (a: number, b: number, direction: 'right' | 'bottom') => {
    const id = edges.length;
    edges.push({ id, a, b, direction });
    adjacency[a].push({ node: b, edgeId: id });
    adjacency[b].push({ node: a, edgeId: id });
  };

  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const current = y * maze.cols + x;
      const cell = maze.cells[y][x];
      if (x + 1 < maze.cols && !cell.right && !maze.cells[y][x + 1].left) {
        addEdge(current, current + 1, 'right');
      }
      if (y + 1 < maze.rows && !cell.bottom && !maze.cells[y + 1][x].top) {
        addEdge(current, current + maze.cols, 'bottom');
      }
    }
  }

  return { edges, adjacency };
}

function findCellPath(
  graph: MazeGraph,
  start: number,
  end: number
): CellPath | null {
  const parents = new Int32Array(graph.adjacency.length).fill(-1);
  const parentEdges = new Int32Array(graph.adjacency.length).fill(-1);
  const queue = [start];
  parents[start] = start;

  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    if (current === end) break;

    for (const neighbor of graph.adjacency[current]) {
      if (parents[neighbor.node] !== -1) continue;
      parents[neighbor.node] = current;
      parentEdges[neighbor.node] = neighbor.edgeId;
      queue.push(neighbor.node);
    }
  }

  if (parents[end] === -1) return null;

  const nodes: number[] = [];
  const edges: number[] = [];
  for (let current = end; current !== start; current = parents[current]) {
    nodes.push(current);
    edges.push(parentEdges[current]);
  }
  nodes.push(start);
  nodes.reverse();
  edges.reverse();
  return { nodes, edges };
}

function findBridgeEdges(graph: MazeGraph): Set<number> {
  const discovery = new Int32Array(graph.adjacency.length);
  const low = new Int32Array(graph.adjacency.length);
  const bridges = new Set<number>();
  let time = 0;

  const visit = (node: number, parentEdge: number) => {
    discovery[node] = ++time;
    low[node] = discovery[node];

    for (const neighbor of graph.adjacency[node]) {
      if (neighbor.edgeId === parentEdge) continue;
      if (discovery[neighbor.node] === 0) {
        visit(neighbor.node, neighbor.edgeId);
        low[node] = Math.min(low[node], low[neighbor.node]);
        if (low[neighbor.node] > discovery[node]) bridges.add(neighbor.edgeId);
      } else {
        low[node] = Math.min(low[node], discovery[neighbor.node]);
      }
    }
  };

  if (graph.adjacency.length > 0) visit(0, -1);
  return bridges;
}

function distancesWithoutEdge(
  graph: MazeGraph,
  start: number,
  omittedEdge: number
): Int32Array {
  const distances = new Int32Array(graph.adjacency.length).fill(-1);
  const queue = [start];
  distances[start] = 0;

  for (let index = 0; index < queue.length; index++) {
    const current = queue[index];
    for (const neighbor of graph.adjacency[current]) {
      if (neighbor.edgeId === omittedEdge || distances[neighbor.node] !== -1) continue;
      distances[neighbor.node] = distances[current] + 1;
      queue.push(neighbor.node);
    }
  }
  return distances;
}

function nodePosition(node: number, cols: number): { x: number; y: number } {
  return { x: node % cols, y: Math.floor(node / cols) };
}

function edgeKey(a: number, b: number, cols: number): string {
  const first = Math.min(a, b);
  const second = Math.max(a, b);
  return `${first}:${second}:${cols}`;
}

function doorEdge(door: DoorWall, cols: number): [number, number] {
  const move = MOVES.find((candidate) => candidate.direction === door.direction);
  if (!move) return [-1, -1];
  const from = door.y * cols + door.x;
  const toX = door.x + move.dx;
  const toY = door.y + move.dy;
  return [from, toY * cols + toX];
}

export function getDoorCrossed(
  doors: DoorWall[],
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): DoorWall | undefined {
  return doors.find((door) => {
    const direction = MOVES.find((candidate) => candidate.direction === door.direction);
    if (!direction) return false;
    const doorNextX = door.x + direction.dx;
    const doorNextY = door.y + direction.dy;
    return (
      (fromX === door.x && fromY === door.y && toX === doorNextX && toY === doorNextY) ||
      (fromX === doorNextX && fromY === doorNextY && toX === door.x && toY === door.y)
    );
  });
}

function hasOpenCellEdge(
  maze: FineMazeData,
  x: number,
  y: number,
  direction: MazeDirection
): boolean {
  const move = MOVES.find((candidate) => candidate.direction === direction);
  if (!move) return false;
  const nextX = x + move.dx;
  const nextY = y + move.dy;
  if (nextX < 0 || nextX >= maze.cols || nextY < 0 || nextY >= maze.rows) return false;
  const current = maze.cells[y][x];
  const next = maze.cells[nextY][nextX];
  return !current[direction] && !next[move.opposite];
}

function collectKeyAt(
  keys: KeyItem[],
  doorsByColor: Map<KeyColor, DoorWall>,
  x: number,
  y: number,
  keysMask: number,
  openDoorsMask: number
): number {
  for (const key of keys) {
    if (key.x !== x || key.y !== y) continue;
    const door = doorsByColor.get(key.color);
    if (!door || (openDoorsMask & (1 << door.id)) !== 0) continue;
    keysMask |= KEY_BITS[key.color];
  }
  return keysMask;
}

export function calculateKeyMazeRoute(
  maze: FineMazeData,
  keys: KeyItem[],
  doors: DoorWall[]
): number {
  const keysByColor = new Set<KeyColor>();
  const doorsByColor = new Map<KeyColor, DoorWall>();
  const doorsById = new Map<number, DoorWall>();
  const doorsByEdge = new Map<string, DoorWall>();

  for (const key of keys) {
    if (keysByColor.has(key.color)) return -1;
    if (key.x < 0 || key.x >= maze.cols || key.y < 0 || key.y >= maze.rows) return -1;
    keysByColor.add(key.color);
  }

  for (const door of doors) {
    if (door.id < 0 || door.id > 2 || doorsById.has(door.id) || doorsByColor.has(door.color)) return -1;
    if (door.x < 0 || door.x >= maze.cols || door.y < 0 || door.y >= maze.rows) return -1;
    if (!hasOpenCellEdge(maze, door.x, door.y, door.direction)) return -1;
    const [from, to] = doorEdge(door, maze.cols);
    doorsById.set(door.id, door);
    doorsByColor.set(door.color, door);
    doorsByEdge.set(edgeKey(from, to, maze.cols), door);
  }

  if (doors.some((door) => !keysByColor.has(door.color))) return -1;

  const stateCount = maze.rows * maze.cols * STATE_COMBINATIONS;
  const visited = new Uint8Array(stateCount);
  const queue: SearchState[] = [];
  let initialOpenDoorsMask = 0;
  for (const door of doors) {
    if (door.isOpen) initialOpenDoorsMask |= 1 << door.id;
  }

  let initialKeysMask = collectKeyAt(
    keys,
    doorsByColor,
    maze.startX,
    maze.startY,
    0,
    initialOpenDoorsMask
  );
  const start = { x: maze.startX, y: maze.startY };
  const startState: SearchState = {
    ...start,
    keysMask: initialKeysMask,
    openDoorsMask: initialOpenDoorsMask,
    distance: 0,
  };
  const startIndex =
    (start.y * maze.cols + start.x) * STATE_COMBINATIONS +
    (startState.keysMask << 3) +
    startState.openDoorsMask;
  visited[startIndex] = 1;
  queue.push(startState);

  for (let index = 0; index < queue.length; index++) {
    const state = queue[index];
    if (state.x === maze.endX && state.y === maze.endY) return state.distance;

    const cell = maze.cells[state.y][state.x];
    for (const move of MOVES) {
      const nextX = state.x + move.dx;
      const nextY = state.y + move.dy;
      if (nextX < 0 || nextX >= maze.cols || nextY < 0 || nextY >= maze.rows) continue;
      if (cell[move.direction]) continue;

      const edge = edgeKey(
        state.y * maze.cols + state.x,
        nextY * maze.cols + nextX,
        maze.cols
      );
      const door = doorsByEdge.get(edge);
      let nextKeysMask = state.keysMask;
      let nextOpenDoorsMask = state.openDoorsMask;
      if (door && (nextOpenDoorsMask & (1 << door.id)) === 0) {
        const keyBit = KEY_BITS[door.color];
        if ((nextKeysMask & keyBit) === 0) continue;
        nextKeysMask &= ~keyBit;
        nextOpenDoorsMask |= 1 << door.id;
      }

      nextKeysMask = collectKeyAt(
        keys,
        doorsByColor,
        nextX,
        nextY,
        nextKeysMask,
        nextOpenDoorsMask
      );
      const stateIndex =
        (nextY * maze.cols + nextX) * STATE_COMBINATIONS +
        (nextKeysMask << 3) +
        nextOpenDoorsMask;
      if (visited[stateIndex]) continue;
      visited[stateIndex] = 1;
      queue.push({
        x: nextX,
        y: nextY,
        keysMask: nextKeysMask,
        openDoorsMask: nextOpenDoorsMask,
        distance: state.distance + 1,
      });
    }
  }

  return -1;
}

export function isDoorCriticalToExit(maze: FineMazeData, door: DoorWall): boolean {
  if (!hasOpenCellEdge(maze, door.x, door.y, door.direction)) return false;
  const graph = buildMazeGraph(maze);
  const [from, to] = doorEdge(door, maze.cols);
  const edge = graph.edges.find(
    (candidate) =>
      (candidate.a === from && candidate.b === to) ||
      (candidate.a === to && candidate.b === from)
  );
  if (!edge) return false;
  const distances = distancesWithoutEdge(
    graph,
    maze.startY * maze.cols + maze.startX,
    edge.id
  );
  const exit = maze.endY * maze.cols + maze.endX;
  return distances[exit] === -1;
}

function findDoorAndKey(
  maze: FineMazeData,
  level: number
): { door: DoorWall; key: KeyItem; distance: number } | null {
  const graph = buildMazeGraph(maze);
  const start = maze.startY * maze.cols + maze.startX;
  const end = maze.endY * maze.cols + maze.endX;
  const path = findCellPath(graph, start, end);
  if (!path || path.edges.length === 0) return null;

  const bridgeEdges = findBridgeEdges(graph);
  const pathNodes = new Set(path.nodes);
  const targetGateFraction = 0.4 + ((level - 1) / (INITIAL_PHASE_COUNT - 1)) * 0.3;
  const targetKeyFraction = (level - 1) / (INITIAL_PHASE_COUNT - 1);
  const candidates = path.edges
    .map((edgeId, index) => ({
      edge: graph.edges[edgeId],
      fraction: (index + 1) / path.edges.length,
    }))
    .filter(({ edge, fraction }) =>
      bridgeEdges.has(edge.id) && fraction >= 0.4 && fraction <= 0.7
    )
    .sort((a, b) =>
      Math.abs(a.fraction - targetGateFraction) - Math.abs(b.fraction - targetGateFraction)
    );

  for (const candidate of candidates) {
    const reachable = distancesWithoutEdge(graph, start, candidate.edge.id);
    const keyCandidates = graph.adjacency
      .map((neighbors, node) => ({ node, degree: neighbors.length, distance: reachable[node] }))
      .filter(({ node, degree, distance }) =>
        distance >= 0 &&
        degree === 1 &&
        node !== start &&
        node !== end &&
        !pathNodes.has(node)
      )
      .sort((a, b) => a.distance - b.distance);
    if (keyCandidates.length === 0) continue;

    const keyIndex = Math.round(targetKeyFraction * (keyCandidates.length - 1));
    const keyPosition = nodePosition(keyCandidates[keyIndex].node, maze.cols);
    const doorPosition = nodePosition(candidate.edge.a, maze.cols);
    const door: DoorWall = {
      id: 0,
      ...doorPosition,
      direction: candidate.edge.direction,
      color: 'red',
      isOpen: false,
    };
    const key: KeyItem = {
      id: 0,
      ...keyPosition,
      color: 'red',
      collected: false,
    };
    const distance = calculateKeyMazeRoute(maze, [key], [door]);
    if (distance >= 0 && isDoorCriticalToExit(maze, door)) {
      return { door, key, distance };
    }
  }

  return null;
}

export function generateWorld2Maze(level: number): World2MazeData {
  if (!Number.isInteger(level) || level < 1 || level > INITIAL_PHASE_COUNT) {
    throw new RangeError(`World 2 currently has playable levels 1-${INITIAL_PHASE_COUNT}.`);
  }

  for (let attempt = 0; attempt < MAX_GENERATION_ATTEMPTS; attempt++) {
    const maze = generateChallengingMaze(level);
    const puzzle = findDoorAndKey(maze, level);
    if (!puzzle) continue;

    return {
      ...maze,
      optimalSteps: puzzle.distance,
      keys: [puzzle.key],
      doors: [puzzle.door],
    };
  }

  throw new Error(`Unable to generate a valid World 2 maze for level ${level} after ${MAX_GENERATION_ATTEMPTS} attempts.`);
}
