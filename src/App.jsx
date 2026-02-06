import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'
import Tetris from './Tetris.jsx'

const STEP = 1
const INTERVAL_MS = 120
const EXIT_DELAY_MS = 1200

function App() {
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState('idle')
  const [hasStarted, setHasStarted] = useState(false)
  const [showWhite, setShowWhite] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const timerRef = useRef(null)
  const exitTimeoutRef = useRef(null)

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const clearExitTimeout = useCallback(() => {
    if (exitTimeoutRef.current) {
      clearTimeout(exitTimeoutRef.current)
      exitTimeoutRef.current = null
    }
  }, [])

  const startTimer = useCallback(() => {
    clearTimer()
    timerRef.current = setInterval(() => {
      setProgress((current) => {
        const next = Math.min(current + STEP, 100)
        if (next === 100) {
          clearTimer()
          setStatus('done')
        }
        return next
      })
    }, INTERVAL_MS)
  }, [clearTimer])

  const start = useCallback(() => {
    setHasStarted(true)
    setProgress(0)
    setStatus('running')
    setShowWhite(false)
    setShowConfirm(false)
    clearExitTimeout()
    startTimer()
  }, [clearExitTimeout, startTimer])

  const cancel = useCallback(() => {
    if (status !== 'running') {
      return
    }
    clearTimer()
    setShowConfirm(true)
  }, [clearTimer, status])

  const confirmCancel = useCallback(() => {
    setShowConfirm(false)
    clearTimer()
    setStatus('exiting')
    clearExitTimeout()
    exitTimeoutRef.current = setTimeout(() => {
      window.close()
      setShowWhite(true)
    }, EXIT_DELAY_MS)
  }, [clearExitTimeout, clearTimer])

  const keepWorking = useCallback(() => {
    setShowConfirm(false)
    if (status === 'running' && !timerRef.current) {
      startTimer()
    }
  }, [startTimer, status])

  useEffect(() => () => {
    clearTimer()
    clearExitTimeout()
  }, [clearExitTimeout, clearTimer])

  const statusLabel = {
    idle: 'Готов',
    running: 'Работи',
    cancelled: 'Спрян',
    exiting: 'Спиране',
    done: 'Готово',
  }[status]

  const statusMessage = {
    idle: 'Очаква стартиране на процеса.',
    running: 'Фоновата задача изпълнява прогрес.',
    cancelled: 'Процесът е прекъснат от потребителя.',
    exiting: 'Прекъсване на процеса...',
    done: 'Процесът завърши успешно.',
  }[status]

  if (showWhite) {
    return <div className="white-screen" />
  }

  if (!hasStarted) {
    return (
      <div className="app start-screen">
        <button className="btn btn-primary" onClick={start}>
          Старт
        </button>
      </div>
    )
  }

  if (status === 'done') {
    return <Tetris onRestart={start} />
  }

  return (
    <div className="app">
      <div className="panel">
        <div className="title-row">
          <div>
            <p className="eyebrow"></p>
            <h1>Tetris</h1>
            <p className="subtitle">
              Игра с падащи блокчета.
            </p>
          </div>
          <div className={`status status--${status}`}>{statusLabel}</div>
        </div>

        <div className="meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <div className="meter__fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="meter__meta">
          <span className="percent">{progress}%</span>
          <span className="message">{statusMessage}</span>
        </div>

        <div className="actions">
          <button className="btn btn-ghost" onClick={cancel} disabled={status !== 'running'}>
            Cancel
          </button>
        </div>
      </div>
      {showConfirm && (
        <div className="modal-overlay" role="presentation">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
            <h2 id="confirm-title">Сигурен ли си?</h2>
            <p>Ако прекъснеш процеса, ще бъдеш изкаран от страницата.</p>
            <div className="modal__actions">
              <button className="btn btn-primary" onClick={confirmCancel}>
                Да
              </button>
              <button className="btn btn-ghost" onClick={keepWorking}>
                Не
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
