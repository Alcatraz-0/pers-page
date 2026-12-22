import { useState } from 'react'
import DemoModalShell from './DemoModalShell'
import { playClick } from '../../utils/sound'

const QUBITS = [1, 2, 3, 4, 5, 6]
const BASELINE_MIXED = [0.992, 0.968, 0.918, 0.835, 0.682, 0.641]
const BASELINE_PURE  = [0.997, 0.989, 0.974, 0.958, 0.941, 0.928]

const PRECISION = [
  { id: 'ap8',  label: 'ap_fixed<8,3>',  latencyNs: 42,  lutPct: 14, penalty: 0.048 },
  { id: 'ap12', label: 'ap_fixed<12,4>', latencyNs: 68,  lutPct: 24, penalty: 0.011 },
  { id: 'ap16', label: 'ap_fixed<16,6>', latencyNs: 95,  lutPct: 37, penalty: 0.002 },
  { id: 'fp32', label: 'DGX fp32 (ref)', latencyNs: 840, lutPct: 0,  penalty: 0.000 },
]

export default function SamplQstDemo({ onClose }) {
  const [stateType, setStateType] = useState('mixed')
  const [batchNorm, setBatchNorm] = useState(true)
  const [gradClip, setGradClip] = useState(true)
  const [targetNorm, setTargetNorm] = useState(true)
  const [precId, setPrecId] = useState('ap16')

  const prec = PRECISION.find(p => p.id === precId)

  const curve = QUBITS.map((q, i) => {
    if (stateType === 'pure') {
      const gain = (batchNorm ? 0.006 : 0) + (gradClip ? 0.004 : 0) + (targetNorm ? 0.005 : 0)
      return Math.min(0.998, Math.max(0.5, BASELINE_PURE[i] + gain - prec.penalty))
    }
    // Reproduces exact SAMPL Lab empirical findings: <0.7 collapse at 5-6q -> 0.916 (5q) / 0.904 (6q)
    const base = BASELINE_MIXED[i]
    const targetFull = [0.995, 0.985, 0.968, 0.944, 0.916, 0.904][i]
    const gap = targetFull - base
    const frac = (batchNorm ? 0.38 : 0) + (gradClip ? 0.27 : 0) + (targetNorm ? 0.35 : 0)
    return Math.min(0.998, Math.max(0.45, base + gap * frac - prec.penalty))
  })

  const f5 = curve[4].toFixed(3)
  const f6 = curve[5].toFixed(3)

  // Build SVG polyline coordinates inside 380x140 viewport
  const pts = (arr) => arr.map((v, i) => {
    const x = 44 + i * 62
    const y = 122 - ((v - 0.5) / 0.5) * 102
    return `${x},${Math.max(12, Math.min(126, y)).toFixed(1)}`
  }).join(' ')

  return (
    <DemoModalShell
      title="UIC SAMPL Lab — Neural QST & ZCU216 FPGA Explorer"
      badge="SAMPL LAB · INTERACTIVE MODEL"
      subtitle="Explore mixed-state fidelity recovery at 5–6 qubits (BatchNorm, GradClip, TargetNorm) and Xilinx ZCU216 HLS4ML quantization trade-offs."
      onClose={onClose}
    >
      <div className="demo-controls">
        <div className="demo-group">
          <span className="demo-label">QUANTUM STATE</span>
          <div className="demo-pills">
            <button type="button" className={`dp-btn${stateType === 'mixed' ? ' dp-btn-on' : ''}`} aria-pressed={stateType === 'mixed'} onClick={() => { playClick(); setStateType('mixed') }}>MIXED STATES</button>
            <button type="button" className={`dp-btn${stateType === 'pure' ? ' dp-btn-on' : ''}`} aria-pressed={stateType === 'pure'} onClick={() => { playClick(); setStateType('pure') }}>PURE STATES</button>
          </div>
        </div>

        <div className="demo-group">
          <span className="demo-label">STABILIZERS</span>
          <div className="demo-pills">
            <button type="button" className={`dp-btn${batchNorm ? ' dp-btn-on' : ''}`} aria-pressed={batchNorm} onClick={() => { playClick(); setBatchNorm(v => !v) }}>BATCHNORM</button>
            <button type="button" className={`dp-btn${gradClip ? ' dp-btn-on' : ''}`} aria-pressed={gradClip} onClick={() => { playClick(); setGradClip(v => !v) }}>GRAD CLIP</button>
            <button type="button" className={`dp-btn${targetNorm ? ' dp-btn-on' : ''}`} aria-pressed={targetNorm} onClick={() => { playClick(); setTargetNorm(v => !v) }}>TARGET NORM</button>
          </div>
        </div>

        <div className="demo-group">
          <span className="demo-label">HLS4ML PRECISION</span>
          <div className="demo-pills">
            {PRECISION.map(p => (
              <button key={p.id} type="button" className={`dp-btn${precId === p.id ? ' dp-btn-on' : ''}`} aria-pressed={precId === p.id} onClick={() => { playClick(); setPrecId(p.id) }}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <svg className="demo-svg" viewBox="0 0 390 148" role="img" aria-label={`Fidelity across 1 to 6 qubits: 5-qubit ${f5}, 6-qubit ${f6}`}>
        <line x1="40" y1="20" x2="364" y2="20" stroke="var(--border)" strokeDasharray="3 3" />
        <line x1="40" y1="81" x2="364" y2="81" stroke="var(--status-err)" strokeDasharray="4 4" />
        <text x="6" y="24" fill="var(--muted)" fontSize="9">1.00</text>
        <text x="6" y="84" fill="var(--status-err)" fontSize="9">0.70</text>
        <text x="6" y="126" fill="var(--muted)" fontSize="9">0.50</text>

        {/* Baseline curve (dashed) */}
        <polyline
          fill="none"
          stroke="var(--muted)"
          strokeWidth="2"
          strokeDasharray="5 4"
          points={pts(stateType === 'mixed' ? BASELINE_MIXED : BASELINE_PURE)}
        />
        {/* Stabilized active curve (solid + markers) */}
        <polyline
          fill="none"
          stroke="var(--c1)"
          strokeWidth="3"
          points={pts(curve)}
        />
        {curve.map((v, i) => {
          const x = 44 + i * 62
          const y = Math.max(12, Math.min(126, 122 - ((v - 0.5) / 0.5) * 102))
          return (
            <g key={QUBITS[i]}>
              <circle cx={x} cy={y} r="4.5" fill="var(--c1)" stroke="var(--bg)" strokeWidth="1.5" />
              <text x={x} y="142" textAnchor="middle" fill="var(--ink)" fontSize="9">{QUBITS[i]}q</text>
            </g>
          )
        })}
      </svg>

      <div className="demo-metrics-grid">
        <div className="demo-metric">
          <span className="demo-label">5-QUBIT FIDELITY</span>
          <strong className="demo-metric-val">{f5}</strong>
        </div>
        <div className="demo-metric">
          <span className="demo-label">6-QUBIT FIDELITY</span>
          <strong className="demo-metric-val">{f6}</strong>
        </div>
        <div className="demo-metric">
          <span className="demo-label">ZCU216 LATENCY</span>
          <strong className="demo-metric-val">{prec.latencyNs} ns</strong>
        </div>
        <div className="demo-metric">
          <span className="demo-label">FPGA LUT UTIL</span>
          <strong className="demo-metric-val">{prec.lutPct ? `${prec.lutPct}%` : 'HOST GPU'}</strong>
        </div>
      </div>
    </DemoModalShell>
  )
}
