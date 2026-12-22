import { useEffect, useRef, useState } from 'react'
import { useModalA11y } from '../hooks/useModalA11y'
import { addCoins } from '../utils/coins'
import { playClick, playSuccess, playGameOver } from '../utils/sound'
import { sessionGet, sessionSet, storageGetNumber, storageSet } from '../utils/storage'

const QUESTIONS = [
  {
    q: 'What GPA does Anand hold in his MS CS program?',
    opts: ['3.5', '3.9', '4.0', '3.8'],
    ans: 2,
  },
  {
    q: 'Which conference published Anand\'s cross-language QA paper?',
    opts: ['ICML', 'ICICBDA 2024', 'NeurIPS', 'ACL'],
    ans: 1,
  },
  {
    q: 'What speedup did the Hadoop NLP pipeline achieve vs single-node?',
    opts: ['2×', '5×', '3×', '10×'],
    ans: 2,
  },
  {
    q: 'How much memory was saved in the SF property tax pipeline?',
    opts: ['50%', '67%', '87.1%', '42%'],
    ans: 2,
  },
  {
    q: 'Which FPGA board was used in the quantum research project?',
    opts: ['Xilinx ZCU216 RFSoC', 'Intel Cyclone V', 'Altera Stratix', 'Xilinx Spartan 7'],
    ans: 0,
  },
  {
    q: 'Where did Anand earn his MS in Computer Science?',
    opts: ['MIT', 'UIC', 'Stanford', 'CMU'],
    ans: 1,
  },
  {
    q: 'What accuracy did the facial recognition exam app achieve?',
    opts: ['80%', '90%', '95%', '99%'],
    ans: 2,
  },
  {
    q: 'How many property records were in the SF gentrification pipeline?',
    opts: ['1 million', '938 thousand', '3.7 million', '500 thousand'],
    ans: 2,
  },
]

const COINS_PER_Q = 15
const REWARD_SESSION_KEY = 'quiz-rewarded-qs'

function getRewardedSet() {
  const raw = sessionGet(REWARD_SESSION_KEY, '')
  if (!raw) return new Set()
  return new Set(raw.split(',').map(Number).filter(Number.isFinite))
}

function saveRewardedSet(set) {
  sessionSet(REWARD_SESSION_KEY, Array.from(set).join(','))
}

export default function QuizGame({ onClose }) {
  const modalRef = useRef(null)
  useModalA11y(modalRef, onClose)

  const [idx, setIdx]             = useState(0)
  const [selected, setSelected]   = useState(null)
  const [score, setScore]         = useState(0)
  const [coinsEarned, setCoinsEarned] = useState(0)
  const [phase, setPhase]         = useState('playing') // playing | done
  const timerRef = useRef(null)

  useEffect(() => () => clearTimeout(timerRef.current), [])

  const q = QUESTIONS[idx]

  const choose = (i) => {
    if (selected !== null) return
    setSelected(i)
    playClick()
    const correct = i === q.ans
    if (correct) {
      playSuccess()
      setScore(s => s + 1)
      // Cap coin farming: each question pays coins once per session
      const rewarded = getRewardedSet()
      if (!rewarded.has(idx)) {
        rewarded.add(idx)
        saveRewardedSet(rewarded)
        addCoins(COINS_PER_Q)
        setCoinsEarned(c => c + COINS_PER_Q)
      }
    } else {
      playGameOver()
    }

    const finalScore = correct ? score + 1 : score
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      if (idx + 1 < QUESTIONS.length) {
        setIdx(idx + 1)
        setSelected(null)
      } else {
        const prev = storageGetNumber('quiz-best', 0, { min: 0 })
        if (finalScore > prev) storageSet('quiz-best', finalScore)
        setPhase('done')
      }
    }, 1100)
  }

  const restart = () => {
    clearTimeout(timerRef.current)
    setIdx(0)
    setSelected(null)
    setScore(0)
    setCoinsEarned(0)
    setPhase('playing')
  }

  return (
    <div className="snake-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        ref={modalRef}
        className="quiz-modal arcade-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby="quiz-title"
        tabIndex={-1}
      >
        <div className="snake-header">
          <span id="quiz-title" className="snake-title">◆ TRIVIA QUEST ◆</span>
          <span className="snake-scores">
            {phase === 'playing'
              ? `Q ${idx + 1} / ${QUESTIONS.length} · SCORE: ${score}`
              : `FINAL: ${score} / ${QUESTIONS.length}`}
          </span>
          <button type="button" className="snake-close" onClick={onClose} aria-label="Close Trivia Quest">✕</button>
        </div>

        {phase === 'playing' ? (
          <div className="quiz-body">
            <div className="quiz-progress">
              <div className="quiz-progress-fill" style={{ width: `${(idx / QUESTIONS.length) * 100}%` }} />
            </div>
            <p className="quiz-question">{q.q}</p>
            <div className="quiz-opts">
              {q.opts.map((opt, i) => {
                let cls = 'quiz-opt'
                if (selected !== null) {
                  if (i === q.ans) cls += ' correct'
                  else if (i === selected) cls += ' wrong'
                }
                return (
                  <button type="button" key={i} className={cls} onClick={() => choose(i)} disabled={selected !== null}>
                    <span className="quiz-opt-letter">{String.fromCharCode(65 + i)}</span>
                    {opt}
                  </button>
                )
              })}
            </div>
          </div>
        ) : (
          <div className="quiz-done">
            <p className="quiz-result-title">
              {score >= 6 ? '★ EXCELLENT! ★' : score >= 4 ? '▶ GOOD JOB!' : '■ TRY AGAIN'}
            </p>
            <p className="quiz-result-score">{score} / {QUESTIONS.length} CORRECT</p>
            <p className="quiz-coins-earned">
              {coinsEarned > 0 ? `+ ${coinsEarned} ★ COINS EARNED` : 'COINS ALREADY CLAIMED THIS SESSION'}
            </p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '1.5rem' }}>
              <button type="button" className="btn btn-primary" onClick={restart}>PLAY AGAIN</button>
              <button type="button" className="btn btn-outline" onClick={onClose}>CLOSE</button>
            </div>
          </div>
        )}
        <p className="snake-hint">EARN {COINS_PER_Q} ★ COINS PER NEW CORRECT ANSWER · ESC TO CLOSE</p>
      </div>
    </div>
  )
}
