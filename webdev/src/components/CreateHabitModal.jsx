import { useEffect, useRef, useState } from "react";

/* ── Custom scroll-column time picker ── */
const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

function TimePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [selH, setSelH] = useState(value ? value.split(":")[0] : null);
  const [selM, setSelM] = useState(value ? value.split(":")[1] : null);
  const rootRef = useRef(null);
  const hColRef = useRef(null);
  const mColRef = useRef(null);

  // Close on click outside
  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  // Auto-scroll to selected on open
  useEffect(() => {
    if (!open) return;
    setTimeout(() => {
      if (selH && hColRef.current) {
        const el = hColRef.current.querySelector(`[data-val="${selH}"]`);
        if (el) el.scrollIntoView({ block: "center", behavior: "instant" });
      }
      if (selM && mColRef.current) {
        const el = mColRef.current.querySelector(`[data-val="${selM}"]`);
        if (el) el.scrollIntoView({ block: "center", behavior: "instant" });
      }
    }, 50);
  }, [open]);

  const pickH = (h) => {
    setSelH(h);
    const m = selM || "00";
    setSelM(m);
    onChange(`${h}:${m}`);
  };

  const pickM = (m) => {
    const h = selH || "00";
    setSelH(h);
    setSelM(m);
    onChange(`${h}:${m}`);
  };

  const clear = (e) => {
    e.stopPropagation();
    setSelH(null);
    setSelM(null);
    onChange("");
    setOpen(false);
  };

  const display = selH !== null && selM !== null ? `${selH} : ${selM}` : null;

  return (
    <div className="tp-root" ref={rootRef}>
      {/* Trigger */}
      <button
        type="button"
        className={`tp-trigger ${open ? "tp-open" : ""} ${display ? "tp-has-value" : ""}`}
        onClick={() => setOpen((p) => !p)}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
        </svg>
        {display ? (
          <span className="tp-value">{display}</span>
        ) : (
          <span className="tp-placeholder">Set time</span>
        )}
        {display ? (
          <span className="tp-clear-btn" onClick={clear} role="button" tabIndex={-1}>✕</span>
        ) : (
          <span className="tp-optional">optional</span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="tp-dropdown">
          <div className="tp-head-row">
            <span>HOUR</span>
            <span className="tp-head-colon">:</span>
            <span>MIN</span>
          </div>
          <div className="tp-cols">
            <ul className="tp-col" ref={hColRef}>
              {HOURS.map((h) => (
                <li key={h} data-val={h} className={`tp-cell ${selH === h ? "tp-active" : ""}`} onClick={() => pickH(h)}>{h}</li>
              ))}
            </ul>
            <div className="tp-divider">:</div>
            <ul className="tp-col" ref={mColRef}>
              {MINS.map((m) => (
                <li key={m} data-val={m} className={`tp-cell ${selM === m ? "tp-active" : ""}`} onClick={() => pickM(m)}>{m}</li>
              ))}
            </ul>
          </div>
          <button type="button" className="tp-confirm" onClick={() => setOpen(false)}>
            {display ? `✓ Set ${display}` : "Close"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ── Create Habit Modal ── */
function CreateHabitModal({ onSubmit, onClose }) {
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [deadline, setDeadline] = useState("");
  const [nameError, setNameError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError("Habit name is required");
      return;
    }
    // Build a fake event that Dashboard expects
    const fakeEvent = {
      preventDefault: () => {},
      target: {
        _name: name.trim(),
        _deadline: deadline || "",
      }
    };
    onSubmit(fakeEvent);
  };

  return (
    <div className="chm-overlay" onClick={onClose}>
      <div className="chm-box" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="chm-header">
          <div className="chm-header-left">
            <span className="chm-icon">⚡</span>
            <div>
              <p className="chm-eyebrow">New</p>
              <h2 className="chm-title">FORGE NEW DISCIPLINE</h2>
            </div>
          </div>
          <button type="button" className="chm-close" onClick={onClose} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Form body */}
        <form className="chm-form" onSubmit={handleSubmit}>
          {/* Name */}
          <div className="chm-field chm-field-full">
            <label className="chm-label">HABIT NAME</label>
            <input
              className={`chm-input ${nameError ? "chm-input-err" : ""}`}
              placeholder="e.g. Morning Run"
              maxLength={80}
              autoFocus
              value={name}
              onChange={(e) => { setName(e.target.value); setNameError(""); }}
            />
            {nameError && <span className="chm-err-text">{nameError}</span>}
          </div>

          {/* Description */}
          <div className="chm-field chm-field-full">
            <label className="chm-label">DESCRIPTION</label>
            <textarea
              className="chm-textarea"
              placeholder="What is the purpose of this discipline?"
              rows={3}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </div>

          {/* Deadline + Penalty */}
          <div className="chm-field-row">
            <div className="chm-field">
              <label className="chm-label">DAILY DEADLINE</label>
              <TimePicker value={deadline} onChange={setDeadline} />
            </div>
            <div className="chm-field">
              <label className="chm-label">PENALTY</label>
              <div className="chm-penalty-display">
                <span className="chm-penalty-icon">💀</span>
                <span className="chm-penalty-text">−20 XP</span>
                <span className="chm-penalty-sub">if missed</span>
              </div>
            </div>
          </div>

          {deadline && (
            <p className="chm-deadline-preview">
              ⏰ Must complete by <strong>{deadline}</strong> every day or lose 20 XP automatically
            </p>
          )}

          {/* Footer */}
          <div className="chm-footer">
            <button type="button" className="chm-btn-cancel" onClick={onClose}>Cancel</button>
            <button type="submit" className="chm-btn-submit">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
              </svg>
              Forge It
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateHabitModal;
