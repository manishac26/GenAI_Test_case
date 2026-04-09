import './ResultsView.css';

function getStatus(results, testCases) {
  if (results?.overall_status) {
    return String(results.overall_status).toUpperCase();
  }
  if (results?.status) {
    return String(results.status).toUpperCase();
  }

  const scenarioList = Array.isArray(results?.scenarios) ? results.scenarios : [];
  if (scenarioList.some((item) => String(item.status).toUpperCase() === 'FAIL')) {
    return 'FAIL';
  }
  if (scenarioList.length || testCases.length) {
    return 'PASS';
  }
  return 'UNKNOWN';
}

function ResultsView({ results, testCases }) {
  const overall = getStatus(results, testCases);
  const scenarioResults = Array.isArray(results?.scenarios)
    ? results.scenarios
    : testCases.map((scenario) => ({ name: scenario.name, status: 'UNKNOWN' }));
  const screenshots = Array.isArray(results?.screenshots) ? results.screenshots : [];

  return (
    <div className="results-view">
      <div className="overall-card">
        <span className="overall-title">Overall Status</span>
        <span className={`badge ${overall === 'PASS' ? 'pass' : overall === 'FAIL' ? 'fail' : 'unknown'}`}>
          {overall}
        </span>
      </div>

      <div className="scenario-results">
        <h3>Scenario Results</h3>
        {!scenarioResults.length && <p className="empty-state">No scenario result payload available.</p>}
        {!!scenarioResults.length && (
          <ul>
            {scenarioResults.map((scenario, index) => {
              const status = String(scenario.status || 'UNKNOWN').toUpperCase();
              const businessOutcome = String(
                scenario.business_outcome || scenario.businessOutcome || 'UNSPECIFIED'
              ).toUpperCase();
              return (
                <li key={`${scenario.name}-${index}`}>
                  <div className="scenario-name-wrap">
                    <span>{scenario.name || `Scenario ${index + 1}`}</span>
                    {scenario.detail && <small className="scenario-detail">{scenario.detail}</small>}
                  </div>
                  <div className="result-badges">
                    <span
                      className={`badge ${status === 'PASS' ? 'pass' : status === 'FAIL' ? 'fail' : 'unknown'}`}
                    >
                      {status}
                    </span>
                    <span className="badge outcome">{businessOutcome}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="screenshot-grid">
        <h3>Screenshots</h3>
        {!screenshots.length && <p className="empty-state">No screenshots returned.</p>}
        {screenshots.map((shot, index) => (
          <figure key={`${shot}-${index}`}>
            <img src={shot} alt={`Scenario screenshot ${index + 1}`} loading="lazy" />
          </figure>
        ))}
      </div>
    </div>
  );
}

export default ResultsView;
