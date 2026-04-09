import { useEffect, useState } from 'react';
import './TestCasesView.css';

function StepTable({ steps }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Action</th>
            <th>Target</th>
            <th>Value</th>
            <th>Assertion</th>
            <th>Expected</th>
          </tr>
        </thead>
        <tbody>
          {steps.map((step, idx) => (
            <tr key={`${step.action}-${idx}`}>
              <td>{step.action || '-'}</td>
              <td className="mono">{step.target || '-'}</td>
              <td className="mono">{step.value || '-'}</td>
              <td>{step.assertion_type || '-'}</td>
              <td>{step.expected || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function TestCasesView({ scenarios, onEditScenario }) {
  const [openMap, setOpenMap] = useState(() => {
    const initial = {};
    scenarios.forEach((_, index) => {
      initial[index] = true;
    });
    return initial;
  });

  useEffect(() => {
    const nextOpenMap = {};
    scenarios.forEach((_, index) => {
      nextOpenMap[index] = true;
    });
    setOpenMap(nextOpenMap);
  }, [scenarios]);

  if (!scenarios.length) {
    return <p className="empty-state">No test cases returned by backend.</p>;
  }

  return (
    <div className="testcases-view">
      {scenarios.map((scenario, index) => {
        const isOpen = Boolean(openMap[index]);
        return (
          <article className="scenario-card" key={`${scenario.name}-${index}`}>
            <header>
              <button
                type="button"
                className="scenario-toggle"
                onClick={() => setOpenMap((prev) => ({ ...prev, [index]: !prev[index] }))}
              >
                {isOpen ? '-' : '+'} {scenario.name || `Scenario ${index + 1}`}
              </button>
              <button type="button" className="ghost-btn small" onClick={() => onEditScenario(index)}>
                Edit Test Case
              </button>
            </header>

            {isOpen && <StepTable steps={Array.isArray(scenario.steps) ? scenario.steps : []} />}
          </article>
        );
      })}
    </div>
  );
}

export default TestCasesView;
