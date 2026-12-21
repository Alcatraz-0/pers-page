import { useState } from 'react'
import { useScrollReveal } from '../hooks/useScrollReveal'
import { PROJECTS, PROJECT_FILTERS } from '../data/index'
import { playClick } from '../utils/sound'

function FlipCard({ p }) {
  const [flipped, setFlipped] = useState(false)
  const toggleFlip = () => {
    setFlipped(f => !f)
    playClick()
  }

  return (
    <article className={`flip-card${flipped ? ' flipped' : ''}`}>
      <div className="flip-card-inner">
        <div className="flip-card-front card project-card" aria-hidden={flipped}>
          <span className="project-file">FILE_{p.id}</span>
          <h3 className="project-name">{p.name}</h3>
          <span className="project-badge">{p.badge}</span>
          <p className="project-desc">{p.desc}</p>
          <div className="tech-tags">
            {p.tech.map(t => <span key={t} className="tech-tag">{t}</span>)}
          </div>
          <div className="flip-card-footer">
            {p.github && (
              <a
                href={p.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flip-front-link"
                tabIndex={flipped ? -1 : 0}
              >
                ↗ GITHUB
              </a>
            )}
            <button
              type="button"
              className="flip-btn"
              onClick={toggleFlip}
              aria-expanded={flipped}
              tabIndex={flipped ? -1 : 0}
            >
              DETAILS ↻
            </button>
          </div>
        </div>

        <div className="flip-card-back card project-card" aria-hidden={!flipped}>
          <span className="project-file">FILE_{p.id} · CASE STUDY</span>
          <h3 className="project-name">{p.name}</h3>

          <div className="flip-section">
            <span className="flip-section-label">IMPACT</span>
            <p className="flip-impact">{p.desc.split(/\.(?:\s|$)/)[0]}.</p>
          </div>

          <div className="flip-section">
            <span className="flip-section-label">TECH STACK</span>
            <div className="flip-tech-list">
              {p.tech.map(t => (
                <div key={t} className="flip-tech-item">
                  <span className="flip-tech-dot" aria-hidden="true">▶</span>
                  <span>{t}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="flip-card-footer">
            {p.github && (
              <a
                href={p.github}
                target="_blank"
                rel="noopener noreferrer"
                className="flip-front-link"
                tabIndex={flipped ? 0 : -1}
              >
                ↗ GITHUB
              </a>
            )}
            <button
              type="button"
              className="flip-btn"
              onClick={toggleFlip}
              aria-expanded={flipped}
              tabIndex={flipped ? 0 : -1}
            >
              ↺ FLIP BACK
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

export default function Projects() {
  const [ref, visible] = useScrollReveal()
  const [filter, setFilter] = useState('all')

  const filtered = filter === 'all' ? PROJECTS : PROJECTS.filter(p => p.category === filter)

  return (
    <section id="projects" ref={ref} className={`section-reveal${visible ? ' visible' : ''}`}>
      <p className="section-label">// LOAD PROJECTS</p>
      <h2 className="section-title">PROJECTS</h2>

      <div className="filter-btns" role="group" aria-label="Filter projects by category">
        {PROJECT_FILTERS.map(f => (
          <button
            key={f.value}
            type="button"
            className={`filter-btn${filter === f.value ? ' active' : ''}`}
            aria-pressed={filter === f.value}
            onClick={() => { setFilter(f.value); playClick() }}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="projects-grid">
        {filtered.map(p => <FlipCard key={p.id} p={p} />)}
      </div>
    </section>
  )
}
