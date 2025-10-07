"use client";

import { useState, useEffect, useCallback, useRef } from "react";

// Define types for our game
type Position = {
  x: number;
  y: number;
};

type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

export default function Home() {
  // Game constants
  const GRID_SIZE = 20;
  const CELL_SIZE = 20;
  const INITIAL_SPEED = 150; // milliseconds

  // Game state
  const [snake, setSnake] = useState<Position[]>([{ x: 10, y: 10 }]);
  const [food, setFood] = useState<Position>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>("RIGHT");
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  
  const directionRef = useRef(direction);
  const gameOverRef = useRef(gameOver);

  // Generate random food position
  const generateFood = useCallback((): Position => {
    const newFood = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };

    // Make sure food doesn't appear on snake
    const isOnSnake = snake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    if (isOnSnake) {
      return generateFood();
    }

    return newFood;
  }, [snake]);

  // Initialize food
  useEffect(() => {
    setFood(generateFood());
  }, [generateFood]);

  // Handle keyboard input
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Prevent arrow keys from scrolling the page
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(e.key)) {
      e.preventDefault();
    }

    // Update direction based on key pressed (arrow keys or WASD)
    if ((e.key === "ArrowUp" || e.key.toLowerCase() === "w") && directionRef.current !== "DOWN") {
      directionRef.current = "UP";
    } else if ((e.key === "ArrowDown" || e.key.toLowerCase() === "s") && directionRef.current !== "UP") {
      directionRef.current = "DOWN";
    } else if ((e.key === "ArrowLeft" || e.key.toLowerCase() === "a") && directionRef.current !== "RIGHT") {
      directionRef.current = "LEFT";
    } else if ((e.key === "ArrowRight" || e.key.toLowerCase() === "d") && directionRef.current !== "LEFT") {
      directionRef.current = "RIGHT";
    } else if (e.key === " ") {
      // Spacebar to pause/resume
      setIsPaused(prev => !prev);
    }
  }, []);

  // Handle direction change for mobile controls
  const changeDirection = (newDirection: Direction) => {
    // Only change direction if it's not opposite to current direction
    if (
      (newDirection === "UP" && directionRef.current !== "DOWN") ||
      (newDirection === "DOWN" && directionRef.current !== "UP") ||
      (newDirection === "LEFT" && directionRef.current !== "RIGHT") ||
      (newDirection === "RIGHT" && directionRef.current !== "LEFT")
    ) {
      directionRef.current = newDirection;
    }
  };

  // Setup keyboard event listeners
  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleKeyDown]);

  // Main game loop
  useEffect(() => {
    if (gameOver || isPaused) return;

    const moveSnake = () => {
      setDirection(directionRef.current);
      setSnake(prevSnake => {
        const head = { ...prevSnake[0] };

        // Move head based on direction
        switch (directionRef.current) {
          case "UP":
            head.y -= 1;
            break;
          case "DOWN":
            head.y += 1;
            break;
          case "LEFT":
            head.x -= 1;
            break;
          case "RIGHT":
            head.x += 1;
            break;
        }

        // Check for collisions with walls
        if (
          head.x < 0 || 
          head.x >= GRID_SIZE || 
          head.y < 0 || 
          head.y >= GRID_SIZE
        ) {
          gameOverRef.current = true;
          setGameOver(true);
          return prevSnake;
        }

        // Check for collisions with self
        if (prevSnake.some((segment, index) => index > 0 && segment.x === head.x && segment.y === head.y)) {
          gameOverRef.current = true;
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [head, ...prevSnake];
        
        // Check if snake ate food
        if (head.x === food.x && head.y === food.y) {
          // Increase score
          setScore(prev => prev + 10);
          
          // Generate new food
          setFood(generateFood());
          
          // Increase speed slightly (up to a limit)
          if (speed > 50) {
            setSpeed(prev => prev - 2);
          }
        } else {
          // Remove tail if no food was eaten
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, speed);
    return () => clearInterval(gameInterval);
  }, [food, generateFood, gameOver, isPaused, speed]);

  // Update refs when state changes
  useEffect(() => {
    directionRef.current = direction;
    gameOverRef.current = gameOver;
  }, [direction, gameOver]);

  // Reset game
  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setFood(generateFood());
    setDirection("RIGHT");
    directionRef.current = "RIGHT";
    setGameOver(false);
    gameOverRef.current = false;
    setScore(0);
    setIsPaused(false);
    setSpeed(INITIAL_SPEED);
  };

  // Render game cell
  const renderCell = (x: number, y: number) => {
    const isSnakeHead = snake[0].x === x && snake[0].y === y;
    const isSnakeBody = snake.slice(1).some(segment => segment.x === x && segment.y === y);
    const isFood = food.x === x && food.y === y;

    let cellClass = "border border-gray-800";

    if (isSnakeHead) {
      cellClass += " bg-green-600 rounded-full";
    } else if (isSnakeBody) {
      cellClass += " bg-green-400 rounded";
    } else if (isFood) {
      cellClass += " bg-red-500 rounded-full animate-pulse";
    } else {
      cellClass += " bg-gray-800";
    }

    return (
      <div
        key={`${x}-${y}`}
        className={cellClass}
        style={{ width: CELL_SIZE, height: CELL_SIZE }}
      />
    );
  };

  // Create game grid
  const renderGrid = () => {
    const grid = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      const row = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        row.push(renderCell(x, y));
      }
      grid.push(
        <div key={y} className="flex">
          {row}
        </div>
      );
    }
    return grid;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-gray-800 text-white flex flex-col items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <h1 className="text-4xl md:text-5xl font-bold text-center mb-2 text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-blue-500">
          Snake Game
        </h1>
        
        <div className="w-full max-w-md flex flex-col sm:flex-row items-center justify-between mb-6 gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 w-full sm:w-auto">
            <div className="bg-gray-800 px-3 py-2 rounded-lg w-full sm:w-auto text-center">
              <span className="text-green-400 font-bold text-lg sm:text-xl">Score: {score}</span>
            </div>
            <div className="bg-gray-800 px-3 py-2 rounded-lg w-full sm:w-auto text-center">
              <span className="text-blue-400 font-bold text-lg sm:text-xl">Length: {snake.length}</span>
            </div>
          </div>
          
          <div className="flex gap-2 w-full sm:w-auto justify-center">
            <button
              onClick={() => setIsPaused(!isPaused)}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-3 sm:px-4 rounded-lg transition-colors w-full sm:w-auto"
            >
              {isPaused ? "Resume" : "Pause"}
            </button>
            <button
              onClick={resetGame}
              className="bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-3 sm:px-4 rounded-lg transition-colors w-full sm:w-auto"
            >
              Restart
            </button>
          </div>
        </div>

        <div className="flex flex-col items-center">
          {/* Game board */}
          <div className="border-4 border-gray-700 rounded-lg overflow-hidden shadow-2xl bg-gray-900 mb-6 max-w-full overflow-auto">
            <div className="inline-block">
              {renderGrid()}
            </div>
          </div>

          {/* Game over message */}
          {gameOver && (
            <div className="mb-6 text-center">
              <div className="text-3xl font-bold text-red-500 mb-2">Game Over!</div>
              <div className="text-xl">Final Score: {score}</div>
            </div>
          )}

          {/* Pause message */}
          {isPaused && !gameOver && (
            <div className="mb-6 text-center">
              <div className="text-3xl font-bold text-yellow-500">Game Paused</div>
            </div>
          )}

          {/* Controls info */}
          <div className="bg-gray-800 p-4 rounded-lg max-w-md w-full">
            <h2 className="text-xl font-bold mb-2 text-center text-blue-400">Controls</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col items-center">
                <div className="text-lg mb-1">Keyboard</div>
                <div className="flex gap-2 flex-wrap justify-center">
                  <kbd className="bg-gray-700 px-3 py-1.5 rounded-lg text-sm">↑</kbd>
                  <kbd className="bg-gray-700 px-3 py-1.5 rounded-lg text-sm">↓</kbd>
                  <kbd className="bg-gray-700 px-3 py-1.5 rounded-lg text-sm">←</kbd>
                  <kbd className="bg-gray-700 px-3 py-1.5 rounded-lg text-sm">→</kbd>
                </div>
                <div className="mt-2 text-sm">or</div>
                <div className="flex gap-2 flex-wrap justify-center">
                  <kbd className="bg-gray-700 px-3 py-1.5 rounded-lg text-sm">W</kbd>
                  <kbd className="bg-gray-700 px-3 py-1.5 rounded-lg text-sm">S</kbd>
                  <kbd className="bg-gray-700 px-3 py-1.5 rounded-lg text-sm">A</kbd>
                  <kbd className="bg-gray-700 px-3 py-1.5 rounded-lg text-sm">D</kbd>
                </div>
              </div>
              <div className="md:border-t md:border-gray-700 md:pt-2 md:mt-2 flex flex-col items-center">
                <div className="text-lg mb-1">Mobile</div>
                <div className="flex flex-col items-center">
                  <div className="flex gap-2 mb-1">
                    <button 
                      className="bg-gray-700 w-12 h-12 rounded-lg flex items-center justify-center active:bg-gray-600 text-xl"
                      onClick={() => changeDirection('UP')}
                    >
                      ↑
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      className="bg-gray-700 w-12 h-12 rounded-lg flex items-center justify-center active:bg-gray-600 text-xl"
                      onClick={() => changeDirection('LEFT')}
                    >
                      ←
                    </button>
                    <button 
                      className="bg-gray-700 w-12 h-12 rounded-lg flex items-center justify-center active:bg-gray-600 text-xl"
                      onClick={() => changeDirection('RIGHT')}
                    >
                      →
                    </button>
                  </div>
                  <div className="flex gap-2 mt-1">
                    <button 
                      className="bg-gray-700 w-12 h-12 rounded-lg flex items-center justify-center active:bg-gray-600 text-xl"
                      onClick={() => changeDirection('DOWN')}
                    >
                      ↓
                    </button>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="mt-4 text-center">
              <button 
                className="bg-gray-700 w-20 h-10 rounded-lg mx-1 active:bg-gray-600"
                onClick={() => setIsPaused(!isPaused)}
              >
                Space
              </button> to pause/resume
            </div>
          </div>

          <div className="mt-6 text-center text-gray-400">
            <p>Use arrow keys or WASD to control the snake. Eat the red food to grow and earn points!</p>
          </div>
        </div>
      </div>
    </div>
  );
}