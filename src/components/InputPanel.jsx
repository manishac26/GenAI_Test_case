import './InputPanel.css';

function InputPanel({
  userStory,
  targetUrl,
  testData,
  errors,
  onChange,
  onSubmit,
  disabled,
}) {
  return (
    <section className="panel input-panel">
      <h2>Input Panel</h2>
      <p className="panel-subtext">Provide your user story, target URL, and optional JSON data.</p>

      <label className="field-label" htmlFor="userStory">
        User Story
      </label>
      <textarea
        id="userStory"
        className={`field ${errors.userStory ? 'is-error' : ''}`}
        value={userStory}
        onChange={(event) => onChange('userStory', event.target.value)}
        placeholder="Describe the QA journey in natural language..."
        rows={8}
      />
      {errors.userStory && <span className="error-text">{errors.userStory}</span>}

      <label className="field-label" htmlFor="targetUrl">
        Target URL
      </label>
      <input
        id="targetUrl"
        className={`field ${errors.targetUrl ? 'is-error' : ''}`}
        value={targetUrl}
        onChange={(event) => onChange('targetUrl', event.target.value)}
        placeholder="https://example.com"
      />
      {errors.targetUrl && <span className="error-text">{errors.targetUrl}</span>}

      <label className="field-label" htmlFor="testData">
        Test Data (JSON)
      </label>
      <textarea
        id="testData"
        className={`field mono ${errors.testData ? 'is-error' : ''}`}
        value={testData}
        onChange={(event) => onChange('testData', event.target.value)}
        rows={12}
        spellCheck={false}
      />
      {errors.testData && <span className="error-text">{errors.testData}</span>}

      <button className="primary-btn" type="button" onClick={onSubmit} disabled={disabled}>
        {disabled ? 'Running...' : 'Generate & Run Tests'}
      </button>
    </section>
  );
}

export default InputPanel;
