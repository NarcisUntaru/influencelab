import { useContext, useEffect, useRef } from 'react';
import { HELP_GROUPS, HELP_TOPICS } from '../help.jsx';
import { HelpContext } from '../helpContext.js';

export function HelpButton({ topic, label }) {
  const open = useContext(HelpContext);
  const title = HELP_TOPICS[topic]?.title ?? 'Ajutor';
  return (
    <button
      type="button"
      className="help-btn"
      onClick={() => open(topic)}
      title={`Ce inseamna? - ${title}`}
      aria-label={label ?? `Explicatie: ${title}`}
    >
      ?
    </button>
  );
}

// Titlu de card cu butonul "?" alaturi.
export function CardTitle({ help, children }) {
  return (
    <div className="card-title">
      <h2>{children}</h2>
      {help && <HelpButton topic={help} />}
    </div>
  );
}

export function HelpModal({ topic, onTopic, onClose }) {
  const closeRef = useRef(null);
  const bodyRef = useRef(null);
  const current = HELP_TOPICS[topic] ?? HELP_TOPICS.overview;

  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [onClose]);

  useEffect(() => {
    bodyRef.current?.scrollTo(0, 0);
  }, [topic]);

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="help-title">
        <nav className="modal-nav" aria-label="Subiecte">
          <strong className="modal-brand">Ghid InfluenceLab</strong>
          {HELP_GROUPS.map((g) => (
            <div key={g.title} className="modal-group">
              <span className="modal-group-title">{g.title}</span>
              {g.topics.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={id === topic ? 'active' : ''}
                  aria-current={id === topic ? 'page' : undefined}
                  onClick={() => onTopic(id)}
                >
                  {HELP_TOPICS[id].title}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <article className="modal-body" ref={bodyRef}>
          <div className="modal-head">
            <h2 id="help-title">{current.title}</h2>
            <button ref={closeRef} type="button" onClick={onClose}>
              Inchide
            </button>
          </div>
          <div className="help-text">{current.body}</div>
        </article>
      </div>
    </div>
  );
}
