import { useMemo, useState } from 'react';
import GherkinView from './GherkinView';
import TestCasesView from './TestCasesView';
import ExecutionLogsView from './ExecutionLogsView';
import ResultsView from './ResultsView';
import './OutputPanel.css';

const tabs = [
  { key: 'gherkin', label: 'Gherkin View' },
  { key: 'tests', label: 'Test Cases' },
  { key: 'logs', label: 'Execution Logs' },
  { key: 'results', label: 'Results' },
];

function OutputPanel({
  output,
  liveLogs,
  loading,
  onCopyGherkin,
  onRerun,
  onDownload,
  onEditScenario,
}) {
  const [activeTab, setActiveTab] = useState('gherkin');

  const hasOutput = useMemo(() => {
    return Boolean(output.gherkin || output.test_cases.length || output.logs.length || output.results);
  }, [output]);

  return (
    <section className="panel output-panel">
      <div className="output-header">
        <div>
          <h2>Output Panel</h2>
          <p className="panel-subtext">Review generated Gherkin, test actions, logs, and results.</p>
        </div>

        <div className="output-actions">
          <button className="ghost-btn" type="button" onClick={onRerun} disabled={loading}>
            Re-run Test
          </button>
          <button className="ghost-btn" type="button" onClick={onDownload}>
            Download Report (JSON)
          </button>
        </div>
      </div>

      <div className="tabbar" role="tablist" aria-label="Output sections">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {!hasOutput && <p className="empty-state">Run a workflow to view generated output.</p>}

        {hasOutput && activeTab === 'gherkin' && (
          <GherkinView gherkin={output.gherkin} onCopy={onCopyGherkin} />
        )}

        {hasOutput && activeTab === 'tests' && (
          <TestCasesView scenarios={output.test_cases} onEditScenario={onEditScenario} />
        )}

        {hasOutput && activeTab === 'logs' && <ExecutionLogsView logs={liveLogs} />}

        {hasOutput && activeTab === 'results' && (
          <ResultsView results={output.results} testCases={output.test_cases} />
        )}
      </div>
    </section>
  );
}

export default OutputPanel;
