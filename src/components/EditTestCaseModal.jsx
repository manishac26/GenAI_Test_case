import { useState } from 'react';
import './EditTestCaseModal.css';

const actions = ['open', 'type', 'click', 'assert'];

function EditTestCaseModal({ scenario, onClose, onSave }) {
  const [draft, setDraft] = useState(scenario);

  const updateStep = (index, key, value) => {
    const nextSteps = [...(draft.steps || [])];
    nextSteps[index] = {
      ...nextSteps[index],
      [key]: value,
    };
    setDraft((prev) => ({ ...prev, steps: nextSteps }));
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-panel">
        <header>
          <h3>Edit Test Case</h3>
          <button type="button" className="close-btn" onClick={onClose}>
            x
          </button>
        </header>

        <label className="field-label" htmlFor="scenario-name">
          Scenario Name
        </label>
        <input
          id="scenario-name"
          className="field"
          value={draft.name || ''}
          onChange={(event) => setDraft((prev) => ({ ...prev, name: event.target.value }))}
        />

        <div className="editable-steps">
          {(draft.steps || []).map((step, idx) => (
            <div className="editable-step" key={`${step.target}-${idx}`}>
              <select
                className="field"
                value={step.action || 'click'}
                onChange={(event) => updateStep(idx, 'action', event.target.value)}
              >
                {actions.map((action) => (
                  <option key={action} value={action}>
                    {action}
                  </option>
                ))}
              </select>

              <input
                className="field mono"
                value={step.target || ''}
                onChange={(event) => updateStep(idx, 'target', event.target.value)}
                placeholder="target selector"
              />

              <input
                className="field mono"
                value={step.value || ''}
                onChange={(event) => updateStep(idx, 'value', event.target.value)}
                placeholder="value"
              />

              <input
                className="field"
                value={step.assertion_type || ''}
                onChange={(event) => updateStep(idx, 'assertion_type', event.target.value)}
                placeholder="assertion type"
              />

              <input
                className="field"
                value={step.expected || ''}
                onChange={(event) => updateStep(idx, 'expected', event.target.value)}
                placeholder="expected value"
              />
            </div>
          ))}
        </div>

        <footer>
          <button type="button" className="ghost-btn" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="primary-btn" onClick={() => onSave(draft)}>
            Save Changes
          </button>
        </footer>
      </div>
    </div>
  );
}

export default EditTestCaseModal;
