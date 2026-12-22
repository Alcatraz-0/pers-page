import { useState } from 'react'
import DemoModalShell from './DemoModalShell'
import { playClick } from '../../utils/sound'

const QUERIES = [
  {
    id: 'table',
    label: 'Table: YoY Cloud Revenue',
    text: 'Compare FY2023 vs FY2024 operating margin from Consolidated Statements of Operations.',
    isTable: true,
    chunks: [
      { id: 'T-104', kind: 'TABLE', dense: 0.89, sparse: 0.94, snippet: 'Item 8 Table — Consolidated Operating Income & Margin FY22–FY24' },
      { id: 'T-089', kind: 'TABLE', dense: 0.81, sparse: 0.86, snippet: 'Segment Revenue Disaggregation (Cloud vs Enterprise Licensing)' },
      { id: 'C-412', kind: 'TEXT',  dense: 0.87, sparse: 0.58, snippet: 'MD&A overview discussing annual operating expense shifts' },
      { id: 'T-118', kind: 'TABLE', dense: 0.72, sparse: 0.80, snippet: 'Footnote 12 — Cost of Revenue & R&D Amortization Schedule' },
      { id: 'C-205', kind: 'TEXT',  dense: 0.79, sparse: 0.49, snippet: 'Risk Factors — macroeconomic FX headwinds on margins' },
    ],
  },
  {
    id: 'debt',
    label: 'Footnote: Debt Maturity',
    text: 'What senior notes mature between 2026 and 2028 according to Note 9?',
    isTable: true,
    chunks: [
      { id: 'T-211', kind: 'TABLE', dense: 0.86, sparse: 0.95, snippet: 'Note 9 Table — Scheduled Principal Maturities 2025–2029 ($M)' },
      { id: 'C-518', kind: 'TEXT',  dense: 0.83, sparse: 0.74, snippet: 'Note 9 Narrative — Fixed-rate senior unsecured covenants' },
      { id: 'T-215', kind: 'TABLE', dense: 0.78, sparse: 0.82, snippet: 'Weighted-average coupon rate by tranche (3.25%–5.40%)' },
      { id: 'C-091', kind: 'TEXT',  dense: 0.74, sparse: 0.44, snippet: 'Liquidity & Capital Resources — revolving credit facility' },
      { id: 'C-331', kind: 'TEXT',  dense: 0.69, sparse: 0.39, snippet: 'Cash Flows from Financing Activities summary' },
    ],
  },
  {
    id: 'risk',
    label: 'Narrative: AI Supply Risk',
    text: 'Summarize GPU supply concentration risks cited in Item 1A.',
    isTable: false,
    chunks: [
      { id: 'C-044', kind: 'TEXT',  dense: 0.94, sparse: 0.82, snippet: 'Item 1A — Dependence on single-source accelerator foundries' },
      { id: 'C-047', kind: 'TEXT',  dense: 0.90, sparse: 0.76, snippet: 'Item 1A — Lead times and datacenter power constraints' },
      { id: 'C-112', kind: 'TEXT',  dense: 0.83, sparse: 0.71, snippet: 'MD&A — CapEx guidance for multi-region GPU clusters' },
      { id: 'T-022', kind: 'TABLE', dense: 0.55, sparse: 0.42, snippet: 'Property & Equipment — server depreciation brackets' },
      { id: 'C-289', kind: 'TEXT',  dense: 0.75, sparse: 0.52, snippet: 'Export control regulatory disclosures' },
    ],
  },
]

export default function SecRagDemo({ onClose }) {
  const [qId, setQId] = useState('table')
  const [alpha, setAlpha] = useState(55) // 0 = pure BM25, 100 = pure FAISS dense
  const [tableRouter, setTableRouter] = useState(true)

  const q = QUERIES.find(x => x.id === qId)
  const wDense = alpha / 100
  const wSparse = 1 - wDense

  const scored = q.chunks
    .map(ch => {
      const tableBoost = (tableRouter && q.isTable && ch.kind === 'TABLE') ? 0.14 : 0
      const rrf = wDense * ch.dense + wSparse * ch.sparse + tableBoost
      return { ...ch, rrf }
    })
    .sort((a, b) => b.rrf - a.rrf)

  const hybridBalance = 1 - Math.abs(alpha - 55) / 55
  const recallAt5 = q.isTable
    ? Math.round((tableRouter ? 77 : 66) + hybridBalance * 8)
    : Math.round(80 + hybridBalance * 9)
  const faithfulness = tableRouter ? 96 : 87
  const latencySec = tableRouter ? 4.2 : 3.9

  return (
    <DemoModalShell
      title="SEC 10-K Multimodal Hybrid RAG — Retrieval Inspector"
      badge="FILE_001 · HYBRID RAG"
      subtitle="Adjust FAISS dense vs BM25 sparse RRF weights and toggle Table-Centric Query Routing over 45K chunks + 12K tables."
      onClose={onClose}
    >
      <div className="demo-controls">
        <div className="demo-group">
          <span className="demo-label">SAMPLE 10-K QUERY</span>
          <div className="demo-pills">
            {QUERIES.map(item => (
              <button
                key={item.id}
                type="button"
                className={`dp-btn${qId === item.id ? ' dp-btn-on' : ''}`}
                aria-pressed={qId === item.id}
                onClick={() => { playClick(); setQId(item.id) }}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="demo-query-quote">“{q.text}”</p>
        </div>

        <div className="demo-slider-row">
          <label htmlFor="rag-alpha" className="demo-label">
            RRF WEIGHT: FAISS {alpha}% / BM25 {100 - alpha}%
          </label>
          <input
            id="rag-alpha"
            type="range"
            min="0"
            max="100"
            step="5"
            value={alpha}
            onChange={e => setAlpha(Number(e.target.value))}
          />
          <button
            type="button"
            className={`dp-btn${tableRouter ? ' dp-btn-on' : ''}`}
            aria-pressed={tableRouter}
            onClick={() => { playClick(); setTableRouter(v => !v) }}
          >
            TABLE ROUTER: {tableRouter ? 'ON' : 'OFF'}
          </button>
        </div>
      </div>

      <div className="demo-metrics-grid">
        <div className="demo-metric">
          <span className="demo-label">ROUTE DECISION</span>
          <strong className="demo-metric-val">{tableRouter && q.isTable ? 'TABLE-FIRST' : 'STANDARD'}</strong>
        </div>
        <div className="demo-metric">
          <span className="demo-label">TABLE RECALL@5</span>
          <strong className="demo-metric-val">{recallAt5}%</strong>
        </div>
        <div className="demo-metric">
          <span className="demo-label">FAITHFULNESS</span>
          <strong className="demo-metric-val">{faithfulness}%</strong>
        </div>
        <div className="demo-metric">
          <span className="demo-label">MEDIAN LATENCY</span>
          <strong className="demo-metric-val">{latencySec}s</strong>
        </div>
      </div>

      <table className="demo-table">
        <thead>
          <tr>
            <th>#</th>
            <th>TYPE</th>
            <th>EVIDENCE SNIPPET</th>
            <th>RRF</th>
          </tr>
        </thead>
        <tbody>
          {scored.map((c, idx) => (
            <tr key={c.id} className={idx === 0 ? 'demo-row-active' : ''}>
              <td>{idx + 1}</td>
              <td>[{c.kind}]</td>
              <td>{c.snippet}</td>
              <td>{c.rrf.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </DemoModalShell>
  )
}
