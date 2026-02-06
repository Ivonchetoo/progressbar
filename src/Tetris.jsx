import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

const COLS = 10
const ROWS = 20
const BLOCK = 24

const TETROMINOES = [
  {
    shape: [
      [1, 1, 1, 1],
    ],
    color: '#38bdf8',
  },
  {
    shape: [
      [1, 1],
      [1, 1],
    ],
    color: '#facc15',
  },
  {
    shape: [
      [0, 1, 0],
      [1, 1, 1],
    ],
    color: '#a855f7',
  },
  {
    shape: [
      [1, 0, 0],
      [1, 1, 1],
    ],
    color: '#f97316',
  },
  {
    shape: [
      [0, 0, 1],
      [1, 1, 1],
    ],
    color: '#60a5fa',
  },
  {
    shape: [
      [0, 1, 1],
      [1, 1, 0],
    ],
    color: '#34d399',
  },
  {
    shape: [
      [1, 1, 0],
      [0, 1, 1],
    ],
    color: '#f87171',
  },
]

const createBoard = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null))

const rotateShape = (shape) => shape[0].map((_, index) => shape.map((row) => row[index]).reverse())

const randomPiece = () => {
  const next = TETROMINOES[Math.floor(Math.random() * TETROMINOES.length)]
  return {
    shape: next.shape,
    color: next.color,
    x: Math.floor((COLS - next.shape[0].length) / 2),
    y: 0,
  }
}

const isValidMove = (board, piece, offsetX, offsetY, candidateShape = piece.shape) => {
  for (let y = 0; y < candidateShape.length; y += 1) {
    for (let x = 0; x < candidateShape[y].length; x += 1) {
      if (!candidateShape[y][x]) {
        continue
      }
      const nextX = piece.x + x + offsetX
      const nextY = piece.y + y + offsetY
      if (nextX < 0 || nextX >= COLS || nextY >= ROWS) {
        return false
      }
      if (nextY >= 0 && board[nextY][nextX]) {
        return false
      }
    }
  }
  return true
}

const mergePiece = (board, piece) => {
  const nextBoard = board.map((row) => row.slice())
  piece.shape.forEach((row, y) => {
    row.forEach((value, x) => {
      if (value && piece.y + y >= 0) {
        nextBoard[piece.y + y][piece.x + x] = piece.color
      }
    })
  })
  return nextBoard
}

const clearLines = (board) => {
  const remaining = board.filter((row) => row.some((cell) => !cell))
  const cleared = ROWS - remaining.length
  while (remaining.length < ROWS) {
    remaining.unshift(Array(COLS).fill(null))
  }
  return { board: remaining, cleared }
}

function Tetris({ onRestart }) {
  const canvasRef = useRef(null)
  const boardRef = useRef(createBoard())
  const pieceRef = useRef(randomPiece())
  const dropTimerRef = useRef(null)
  const [score, setScore] = useState(0)
  const [state, setState] = useState('running')

  const canvasSize = useMemo(() => ({
    width: COLS * BLOCK,
    height: ROWS * BLOCK,
  }), [])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#0b1020'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    boardRef.current.forEach((row, y) => {
      row.forEach((cell, x) => {
        if (cell) {
          ctx.fillStyle = cell
          ctx.fillRect(x * BLOCK, y * BLOCK, BLOCK - 1, BLOCK - 1)
        }
      })
    })

    const piece = pieceRef.current
    piece.shape.forEach((row, y) => {
      row.forEach((value, x) => {
        if (value && piece.y + y >= 0) {
          ctx.fillStyle = piece.color
          ctx.fillRect((piece.x + x) * BLOCK, (piece.y + y) * BLOCK, BLOCK - 1, BLOCK - 1)
        }
      })
    })
  }, [])

  const lockPiece = useCallback(() => {
    const merged = mergePiece(boardRef.current, pieceRef.current)
    const { board, cleared } = clearLines(merged)
    boardRef.current = board
    if (cleared > 0) {
      setScore((current) => current + cleared * 100)
    }
    pieceRef.current = randomPiece()
    if (!isValidMove(boardRef.current, pieceRef.current, 0, 0)) {
      setState('gameover')
    }
  }, [])

  const tick = useCallback(() => {
    if (state !== 'running') {
      return
    }
    if (isValidMove(boardRef.current, pieceRef.current, 0, 1)) {
      pieceRef.current = { ...pieceRef.current, y: pieceRef.current.y + 1 }
    } else {
      lockPiece()
    }
    draw()
  }, [draw, lockPiece, state])

  const moveHorizontal = useCallback((direction) => {
    if (state !== 'running') {
      return
    }
    if (isValidMove(boardRef.current, pieceRef.current, direction, 0)) {
      pieceRef.current = { ...pieceRef.current, x: pieceRef.current.x + direction }
      draw()
    }
  }, [draw, state])

  const softDrop = useCallback(() => {
    if (state !== 'running') {
      return
    }
    if (isValidMove(boardRef.current, pieceRef.current, 0, 1)) {
      pieceRef.current = { ...pieceRef.current, y: pieceRef.current.y + 1 }
    } else {
      lockPiece()
    }
    draw()
  }, [draw, lockPiece, state])

  const rotate = useCallback(() => {
    if (state !== 'running') {
      return
    }
    const rotated = rotateShape(pieceRef.current.shape)
    if (isValidMove(boardRef.current, pieceRef.current, 0, 0, rotated)) {
      pieceRef.current = { ...pieceRef.current, shape: rotated }
      draw()
    }
  }, [draw, state])

  const resetGame = useCallback(() => {
    boardRef.current = createBoard()
    pieceRef.current = randomPiece()
    setScore(0)
    setState('running')
  }, [])

  useEffect(() => {
    resetGame()
  }, [resetGame])

  useEffect(() => {
    draw()
  }, [draw])

  useEffect(() => {
    const handleKey = (event) => {
      if (event.code === 'ArrowLeft') {
        event.preventDefault()
        moveHorizontal(-1)
      } else if (event.code === 'ArrowRight') {
        event.preventDefault()
        moveHorizontal(1)
      } else if (event.code === 'ArrowDown') {
        event.preventDefault()
        softDrop()
      } else if (event.code === 'ArrowUp' || event.code === 'Space') {
        event.preventDefault()
        rotate()
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [moveHorizontal, rotate, softDrop])

  useEffect(() => {
    if (dropTimerRef.current) {
      clearInterval(dropTimerRef.current)
    }
    if (state === 'running') {
      dropTimerRef.current = setInterval(() => {
        tick()
      }, 420)
    }
    return () => {
      if (dropTimerRef.current) {
        clearInterval(dropTimerRef.current)
        dropTimerRef.current = null
      }
    }
  }, [state, tick])

  return (
    <div className="app">
      <div className="panel tetris-panel">
        <div className="tetris-header">
          <div>
            <p className="eyebrow">Next up</p>
            <h1>Тетрис</h1>
            <p className="subtitle">Стрелките местят, стрелка нагоре или Space върти.</p>
          </div>
          <div className={`status status--${state === 'gameover' ? 'cancelled' : 'running'}`}>
            {state === 'gameover' ? 'Game over' : 'Игра'}
          </div>
        </div>

        <div className="tetris-layout">
          <canvas
            ref={canvasRef}
            width={canvasSize.width}
            height={canvasSize.height}
            className="tetris-canvas"
          />
          <div className="tetris-side">
            <div className="tetris-score">
              <span className="label">Score</span>
              <span className="value">{score}</span>
            </div>
            <button className="btn btn-primary" onClick={resetGame}>
              Нова игра
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Tetris
