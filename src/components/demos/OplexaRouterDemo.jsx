import { useState } from 'react'
import DemoModalShell from './DemoModalShell'
import { playClick, playSuccess, playBlip } from '../../utils/sound'

const WORKLOADS = [
  { id: 'train', label: 'PyTorch Fine-Tune (1×A100)', gpu: 'A100-80GB', vram: 80 },
  { id: 'nb',    label: 'Jupyter ML Kernel (1×L4)',   gpu: 'L4-24GB',   vram: 24 },
  { id: 'ide',   label: 'Remote IDE (8 vCPU)',        gpu: 'CPU-Only',  vram: 0  },
]

const POLICIES = [
  { id: 'cost', label: 'CHEAPEST FIT' },
  { id: 'warm', label: 'FASTEST WARM START' },
  { id: 'spot', label: 'SPOT-RESILIENT' },
]

const CLOUDS = [
  { id: 'runpod', name: 'RunPod',       gpu: 'A100-80GB', cost: { train: 1.49, nb: 0.44, ide: 0.14 }, warmSec: 38, spotRisk: 0.18, warmPool: true },
  { id: 'lambda', name: 'Lambda Cloud', gpu: 'A100-80GB', cost: { train: 1.29, nb: 0.50, ide: 0.18 }, warmSec: 52, spotRisk: 0.08, warmPool: true },
  { id: 'aws',    name: 'AWS EKS/EC2',  gpu: 'A100-80GB', cost: { train: 2.35, nb: 0.68, ide: 0.22 }, warmSec: 34, spotRisk: 0.12, warmPool: true },
  { id: 'gcp',    name: 'GCP GKE',      gpu: 'A100-80GB', cost: { train: 2.18, nb: 0.61, ide: 0.20 }, warmSec: 47, spotRisk: 0.14, warmPool: false },
  { id: 'azure',  name: 'Azure ML',     gpu: 'A100-80GB', cost: { train: 2.42, nb: 0.66, ide: 0.21 }, warmSec: 68, spotRisk: 0.10, warmPool: false },
]

function rankClouds(workloadId, policyId, evictedId) {
  return CLOUDS
    .map(c => {
      const price = c.cost[workloadId]
      const evicted = c.id === evictedId
      let score = 0
      if (policyId === 'cost') score = 100 - price * 25 - (c.warmPool ? 0 : 6)
      else if (policyId === 'warm') score = 100 - c.warmSec * 0.9 - price * 6
      else score = 100 - c.spotRisk * 180 - price * 12
      if (evicted) score = -999
      return { ...c, price, score: Math.round(score), evicted }
    })
    .sort((a, b) => b.score - a.score)
}

export default function OplexaRouterDemo({ onClose }) {
  const [workloadId, setWorkloadId] = useState('train')
  const [policyId, setPolicyId] = useState('cost')
  const [evictedId, setEvictedId] = useState(null)
  const [trace, setTrace] = useState([
    '> Router ready — scoring 5 cloud pools (AWS, GCP, Azure, RunPod, Lambda Cloud).',
    '> Warm container pools yield 30–90 s starts without cold image pulls.',
  ])

  const workload = WORKLOADS.find(w => w.id === workloadId)
  const ranked = rankClouds(workloadId, policyId, evictedId)
  const winner = ranked[0]

  const injectEviction = () => {
    const doomed = winner
    const nextRanked = rankClouds(workloadId, policyId, doomed.id)
    const fallback = nextRanked[0]
    playBlip(260)
    setEvictedId(doomed.id)
    setTrace([
      `! [00.0s] SPOT EVICTION NOTICE received on ${doomed.name} (${workload.gpu}).`,
      `> [01.4s] Docker checkpoint saved (CRIU + GPU state snapshot pushed to object store).`,
      `> [02.9s] Matched replacement chip (${workload.gpu}) on ${fallback.name} ($${fallback.price.toFixed(2)}/hr).`,
      `✓ [36.2s] Container restored on ${fallback.name} — job resumed with zero lost epochs.`,
    ])
  }

  const resetRouter = () => {
    playSuccess()
    setEvictedId(null)
    setTrace([
      '> All 5 cloud regions healthy. Warm spare container slots available.',
      `> Active route: ${rankClouds(workloadId, policyId, null)[0].name} for ${workload.label}.`,
    ])
  }

  return (
    <DemoModalShell
      title="Oplexa Multi-Cloud GPU Router — Interactive Sandbox"
      badge="FILE_006 · LIVE SIMULATOR"
      subtitle="Simulated multi-cloud scheduler & Docker checkpoint spot-eviction failover across AWS, Azure, GCP, RunPod, and Lambda Cloud."
      onClose={onClose}
    >
      <div className="demo-controls">
        <div className="demo-group">
          <span className="demo-label">WORKLOAD</span>
          <div className="demo-pills">
            {WORKLOADS.map(w => (
              <button
                key={w.id}
                type="button"
                className={`dp-btn${workloadId === w.id ? ' dp-btn-on' : ''}`}
                aria-pressed={workloadId === w.id}
                onClick={() => { playClick(); setWorkloadId(w.id); setEvictedId(null) }}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div className="demo-group">
          <span className="demo-label">ROUTING POLICY</span>
          <div className="demo-pills">
            {POLICIES.map(p => (
              <button
                key={p.id}
                type="button"
                className={`dp-btn${policyId === p.id ? ' dp-btn-on' : ''}`}
                aria-pressed={policyId === p.id}
                onClick={() => { playClick(); setPolicyId(p.id) }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <table className="demo-table">
        <thead>
          <tr>
            <th>PROVIDER</th>
            <th>RATE</th>
            <th>WARM START</th>
            <th>POOL</th>
            <th>STATE</th>
          </tr>
        </thead>
        <tbody>
          {ranked.map((c, idx) => (
            <tr key={c.id} className={idx === 0 ? 'demo-row-active' : c.evicted ? 'demo-row-evicted' : ''}>
              <td>{idx === 0 ? '▶ ' : ''}{c.name}</td>
              <td>${c.price.toFixed(2)}/hr</td>
              <td>{c.warmSec}s</td>
              <td>{c.warmPool ? 'WARM' : 'COLD'}</td>
              <td>{c.evicted ? '✕ EVICTED' : idx === 0 ? '✓ ROUTED' : 'STANDBY'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="demo-action-row">
        <button type="button" className="shop-buy-btn" onClick={injectEviction}>
          ⚡ INJECT SPOT EVICTION
        </button>
        {evictedId && (
          <button type="button" className="dp-btn" onClick={resetRouter}>
            ↺ RESTORE ALL REGIONS
          </button>
        )}
      </div>

      <div className="demo-log" role="status" aria-live="polite">
        {trace.map((line, i) => <div key={i} className="demo-log-line">{line}</div>)}
      </div>
    </DemoModalShell>
  )
}
