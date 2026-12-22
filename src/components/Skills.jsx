import { useEffect, useState } from 'react'
import { useScrollReveal } from '../hooks/useScrollReveal'
import { SKILL_GROUPS } from '../data/index'
import { isSkillGroupHighlighted } from '../data/roles'
import { playClick } from '../utils/sound'
import GitHubHeatmap from './GitHubHeatmap'

const S = '/sprites/'

function SkillBar({ name, pct, animate }) {
  return (
    <div className="skill-item">
      <div className="skill-header">
        <span className="skill-name">{name}</span>
        <span className="skill-pct">{pct}%</span>
      </div>
      <div className="skill-bar-track">
        <div
          className="skill-bar-fill"
          style={{ transform: animate ? `scaleX(${pct / 100})` : 'scaleX(0)' }}
        />
      </div>
    </div>
  )
}

function SkillTreeNode({ name, pct, animate }) {
  const stars = Math.round(pct / 20) // 0–5 stars
  return (
    <div className={`skt-node${animate ? ' skt-in' : ''}`}>
      <div className="skt-ring" style={{ '--pct': `${pct}%` }}>
        <span className="skt-pct">{pct}</span>
      </div>
      <span className="skt-name">{name}</span>
      <span className="skt-stars" aria-label={`${stars} out of 5 stars`}>
        {Array.from({ length: 5 }, (_, i) => (
          <span key={i} className={i < stars ? 'skt-star filled' : 'skt-star'} aria-hidden="true">★</span>
        ))}
      </span>
    </div>
  )
}

export default function Skills({ roleId = 'all' }) {
  const [ref, visible] = useScrollReveal(0.01)
  const [animate, setAnimate] = useState(false)
  const [view, setView] = useState('bars') // 'bars' | 'tree'

  useEffect(() => {
    if (!visible) return
    const t = setTimeout(() => setAnimate(true), 100)
    return () => clearTimeout(t)
  }, [visible])

  return (
    <section id="skills" ref={ref} className={`section-reveal${visible ? ' visible' : ''}`}>
      <p className="section-label">// STAT SCREEN</p>
      <h2 className="section-title">SKILLS</h2>

      {/* Sprite decorations flanking the toggle */}
      <div className="skills-deco-row">
        <img src={`${S}animated_control_room_server_48x48.gif`} className="px-sprite" alt="" title="Backend & Cloud" loading="lazy" decoding="async" />
        <img src={`${S}animated_treadmill_48x48.gif`}           className="px-sprite" alt="" title="Always grinding" loading="lazy" decoding="async" />
        <div className="skill-view-toggle" role="group" aria-label="Skills display view">
          <button
            type="button"
            className={`filter-btn${view === 'bars' ? ' active' : ''}`}
            aria-pressed={view === 'bars'}
            onClick={() => { setView('bars'); playClick() }}
          >
            BAR VIEW
          </button>
          <button
            type="button"
            className={`filter-btn${view === 'tree' ? ' active' : ''}`}
            aria-pressed={view === 'tree'}
            onClick={() => { setView('tree'); playClick() }}
          >
            SKILL TREE
          </button>
        </div>
        <img src={`${S}animated_amplifier_48x48.gif`} className="px-sprite" alt="" title="Amplified skills" loading="lazy" decoding="async" />
        <img src={`${S}animated_spell_book_48x48.gif`} className="px-sprite" alt="" title="Knowledge Base" loading="lazy" decoding="async" />
      </div>

      {view === 'bars' ? (
        <div className="skills-grid">
          {SKILL_GROUPS.map(group => {
            const hi = isSkillGroupHighlighted(group.label, roleId)
            return (
              <div key={group.label} className={hi ? 'skill-group-highlight' : ''}>
                <h3 className="skills-group-title">
                  {group.label}
                  {hi && <span className="role-match-pill">★ FOCUS</span>}
                </h3>
                {group.items.map(s => (
                  <SkillBar key={s.name} name={s.name} pct={s.pct} animate={animate} />
                ))}
              </div>
            )
          })}
        </div>
      ) : (
        <div className="skt-grid">
          {SKILL_GROUPS.map(group => {
            const hi = isSkillGroupHighlighted(group.label, roleId)
            return (
              <div key={group.label} className={`skt-group${hi ? ' skill-group-highlight' : ''}`}>
                <h3 className="skills-group-title">
                  {group.label}
                  {hi && <span className="role-match-pill">★ FOCUS</span>}
                </h3>
                <div className="skt-nodes">
                  {group.items.map(s => (
                    <SkillTreeNode key={s.name} name={s.name} pct={s.pct} animate={animate} />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <GitHubHeatmap />
    </section>
  )
}
