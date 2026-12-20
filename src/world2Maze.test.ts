import { describe, expect, it } from 'vitest';
import { getLevelConfig } from './maze';
import {
  calculateKeyMazeRoute,
  generateWorld2Maze,
  getDoorCrossed,
  isDoorCriticalToExit,
  type DoorWall,
  type KeyItem,
} from './world2Maze';

function createCorridor(cols: number) {
  const cells = [
    Array.from({ length: cols }, (_, x) => ({
      x,
      y: 0,
      top: true,
      right: x === cols - 1,
      bottom: true,
      left: x === 0,
    })),
  ];
  return {
    rows: 1,
    cols,
    cells,
    startX: 0,
    startY: 0,
    endX: cols - 1,
    endY: 0,
    optimalSteps: cols - 1,
  };
}

describe('World 2 maze generation and key solver', () => {
  it('generates six playable phases with a critical red door and a reachable key', () => {
    for (let level = 1; level <= 6; level++) {
      const config = getLevelConfig(level);

      for (let run = 0; run < 10; run++) {
        const maze = generateWorld2Maze(level);

        expect([maze.rows, maze.cols]).toEqual([config.rows, config.cols]);
        expect(maze.keys).toHaveLength(1);
        expect(maze.doors).toHaveLength(1);
        expect(maze.keys[0].color).toBe('red');
        expect(maze.doors[0].color).toBe('red');
        expect(isDoorCriticalToExit(maze, maze.doors[0])).toBe(true);
        expect(calculateKeyMazeRoute(maze, maze.keys, maze.doors)).toBe(maze.optimalSteps);
        expect(maze.optimalSteps).toBeGreaterThanOrEqual(Math.floor(config.minOptimalSteps * 0.85));
      }
    }
  });

  it('rejects phases outside the current six-phase slice', () => {
    expect(() => generateWorld2Maze(7)).toThrow(RangeError);
  });

  it('solves sequential red, blue, and yellow key-door gates', () => {
    const maze = createCorridor(10);
    const keys: KeyItem[] = [
      { id: 0, x: 1, y: 0, color: 'red', collected: false },
      { id: 1, x: 3, y: 0, color: 'blue', collected: false },
      { id: 2, x: 6, y: 0, color: 'yellow', collected: false },
    ];
    const doors: DoorWall[] = [
      { id: 0, x: 1, y: 0, direction: 'right', color: 'red', isOpen: false },
      { id: 1, x: 4, y: 0, direction: 'right', color: 'blue', isOpen: false },
      { id: 2, x: 7, y: 0, direction: 'right', color: 'yellow', isOpen: false },
    ];

    expect(calculateKeyMazeRoute(maze, keys, doors)).toBe(9);
    expect(calculateKeyMazeRoute(maze, [keys[0]], [doors[1]])).toBe(-1);
  });

  it('keeps an opened door passable in both directions without restoring its key', () => {
    const maze = createCorridor(3);
    const reverseMaze = { ...maze, startX: 2, endX: 0 };
    const key: KeyItem = { id: 0, x: 0, y: 0, color: 'red', collected: false };
    const door: DoorWall = {
      id: 0,
      x: 1,
      y: 0,
      direction: 'right',
      color: 'red',
      isOpen: true,
    };

    expect(calculateKeyMazeRoute(reverseMaze, [key], [door])).toBe(2);
    expect(getDoorCrossed([door], 1, 0, 2, 0)).toBe(door);
    expect(getDoorCrossed([door], 2, 0, 1, 0)).toBe(door);
    expect(getDoorCrossed([door], 0, 0, 1, 0)).toBeUndefined();
  });
});
