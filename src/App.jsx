import { useCallback, useMemo, useState } from 'react';
import InputPanel from './components/InputPanel';
import OutputPanel from './components/OutputPanel';
import LoadingSpinner from './components/LoadingSpinner';
import ToastContainer from './components/ToastContainer';
import EditTestCaseModal from './components/EditTestCaseModal';
import './App.css';

const initialForm = {
  userStory: '',
  targetUrl: '',
  testData: '{\n  \n}',
};

const initialOutput = {
  gherkin: '',
  test_cases: [],
  logs: [],
  results: null,
};

function normalizeSteps(rawSteps) {
  if (!Array.isArray(rawSteps)) {
    return [];
  }

  return rawSteps.map((step) => ({
    action: String(step?.action || ''),
    target: String(step?.target || ''),
    value: String(step?.value || ''),
    assertion_type: String(step?.assertion_type || step?.assertion || ''),
    expected: String(step?.expected || ''),
  }));
}

function normalizeTestCases(data) {
  const candidate = data?.test_cases ?? data?.testCases ?? data?.scenarios;

  if (Array.isArray(candidate)) {
    return candidate.map((scenario, index) => ({
      name: String(scenario?.name || scenario?.scenario || `Scenario ${index + 1}`),
      steps: normalizeSteps(scenario?.steps),
    }));
  }

  if (candidate && typeof candidate === 'object') {
    return Object.entries(candidate).map(([name, value]) => ({
      name,
      steps: normalizeSteps(value?.steps || value),
    }));
  }

  return [];
}

function normalizeLogs(data) {
  const candidate = data?.logs ?? data?.execution_logs ?? data?.executionLogs ?? data?.results?.logs;

  if (!Array.isArray(candidate)) {
    return [];
  }

  return candidate
    .map((entry) => {
      if (typeof entry === 'string') {
        return entry;
      }

      if (entry && typeof entry === 'object') {
        const level = String(entry.level || entry.type || 'INFO').toUpperCase();
        const message = String(entry.message || entry.msg || '').trim();
        if (!message) {
          return `[${level}]`;
        }
        return `[${level}] ${message}`;
      }

      return String(entry);
    })
    .filter(Boolean);
}

function normalizeOutput(data) {
  const normalizedLogs = normalizeLogs(data);
  const normalizedCases = normalizeTestCases(data);

  if (!normalizedLogs.length && normalizedCases.length) {
    const generatedLogs = ['[INFO] Execution completed. No logs were returned by backend.'];
    normalizedCases.forEach((scenario) => {
      generatedLogs.push(`[INFO] Scenario available: ${scenario.name}`);
    });
    return {
      gherkin: typeof data?.gherkin === 'string' ? data.gherkin : '',
      test_cases: normalizedCases,
      logs: generatedLogs,
      results: data?.results ?? null,
    };
  }

  return {
    gherkin: typeof data?.gherkin === 'string' ? data.gherkin : '',
    test_cases: normalizedCases,
    logs: normalizedLogs,
    results: data?.results ?? null,
  };
}

function buildMockOutput(payload, rerun) {
  const baseStory = payload.user_story || 'As a user, I want to validate a critical flow.';
  const gherkin = `Feature: AI Generated QA Flow\n  Scenario: Happy path execution\n    Given I navigate to "${payload.target_url}"\n    When I execute the generated test steps\n    Then the primary workflow should pass\n\n  Scenario: Invalid input handling\n    Given I provide invalid data in a required field\n    When I submit the form\n    Then an error message should be shown\n\n  Scenario: Edge case retry behavior\n    Given the workflow has been executed once\n    When I re-run the suite\n    Then the generated tests should remain stable\n\n  # Story Source\n  # ${baseStory.slice(0, 160)}`;

  return {
    gherkin,
    test_cases: [
      {
        name: 'Happy path execution',
        steps: [
          { action: 'open', target: payload.target_url, value: '', assertion_type: '', expected: '' },
          { action: 'click', target: 'text=Get Started', value: '', assertion_type: '', expected: '' },
          { action: 'assert', target: 'body', value: '', assertion_type: 'text', expected: 'Welcome' },
        ],
      },
      {
        name: 'Invalid input handling',
        steps: [
          { action: 'open', target: payload.target_url, value: '', assertion_type: '', expected: '' },
          { action: 'type', target: '#email', value: 'invalid-email', assertion_type: '', expected: '' },
          { action: 'assert', target: '.error-message', value: '', assertion_type: 'text', expected: 'Invalid email address' },
        ],
      },
      {
        name: 'Edge case retry behavior',
        steps: [
          { action: 'open', target: payload.target_url, value: '', assertion_type: '', expected: '' },
          { action: 'click', target: 'text=Run Again', value: '', assertion_type: '', expected: '' },
          { action: 'assert', target: '.status-badge', value: '', assertion_type: 'text', expected: 'PASS' },
        ],
      },
    ],
    logs: [
      '[INFO] Backend endpoint not found (404). Switching to mock execution mode.',
      `[INFO] ${rerun ? 'Re-running' : 'Generating and running'} 3 scenarios`,
      '[PASS] Happy path execution',
      '[PASS] Invalid input handling',
      '[PASS] Edge case retry behavior',
      '[INFO] Mock run complete',
    ],
    results: {
      overall_status: 'PASS',
      scenarios: [
        { name: 'Happy path execution', status: 'PASS' },
        { name: 'Invalid input handling', status: 'PASS' },
        { name: 'Edge case retry behavior', status: 'PASS' },
      ],
      screenshots: [],
    },
  };
}

function buildEndpointCandidates(pathname) {
  const envBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
  const candidates = [];

  if (envBase) {
    candidates.push(`${envBase}${pathname}`);
  }

  // Try same-origin first for reverse-proxy setups.
  candidates.push(pathname);

  // Try common local backend origins when running Vite dev server.
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    candidates.push(`http://localhost:8000${pathname}`);
    candidates.push(`http://127.0.0.1:8000${pathname}`);
  }

  return [...new Set(candidates)];
}

async function postJsonWithFallback(pathname, payload) {
  const candidates = buildEndpointCandidates(pathname);
  let lastError = null;

  for (const url of candidates) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        return { response, source: url };
      }

      // Keep trying other candidates for not-found routes.
      if (response.status === 404) {
        lastError = new Error(`Request failed with status ${response.status}`);
        continue;
      }

      return { response, source: url };
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('Unable to connect to backend endpoint.');
}

function App() {
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [output, setOutput] = useState(initialOutput);
  const [executionLogs, setExecutionLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [requestError, setRequestError] = useState('');
  const [activeScenario, setActiveScenario] = useState(null);
  const [activeScenarioIndex, setActiveScenarioIndex] = useState(-1);

  const visibleLogs = useMemo(() => {
    return executionLogs.length ? executionLogs : output.logs;
  }, [executionLogs, output.logs]);

  const hasOutput = useMemo(() => {
    return Boolean(output.gherkin || output.test_cases.length || output.logs.length || output.results);
  }, [output]);

  const pushToast = useCallback((type, message) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, 4000);
  }, []);

  const streamLogs = useCallback((logs) => {
    if (!logs.length) {
      setExecutionLogs(['[INFO] Waiting for execution logs...']);
      return;
    }

    // Persist all logs immediately so the logs tab always has data when opened.
    setExecutionLogs(logs);
  }, []);

  const validateInputs = useCallback(() => {
    const nextErrors = {};

    if (!form.userStory.trim()) {
      nextErrors.userStory = 'User story is required.';
    }

    try {
      // eslint-disable-next-line no-new
      new URL(form.targetUrl);
    } catch {
      nextErrors.targetUrl = 'Please enter a valid URL.';
    }

    if (form.testData.trim()) {
      try {
        JSON.parse(form.testData);
      } catch {
        nextErrors.testData = 'Test data must be valid JSON.';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [form]);

  const parseTestData = useCallback(() => {
    if (!form.testData.trim()) {
      return {};
    }
    return JSON.parse(form.testData);
  }, [form.testData]);

  const executeRequest = useCallback(
    async ({ rerun = false } = {}) => {
      if (!validateInputs()) {
        setRequestError('');
        pushToast('error', 'Fix validation errors before running tests.');
        return;
      }

      setLoading(true);

      const payload = {
        user_story: form.userStory.trim(),
        target_url: form.targetUrl.trim(),
        test_data: parseTestData(),
      };

      setExecutionLogs([
        `[INFO] ${rerun ? 'Re-run' : 'Generation'} request submitted for ${payload.target_url}`,
      ]);

      if (rerun && output.test_cases.length) {
        payload.test_cases = output.test_cases;
      }

      try {
        const primaryPath = rerun ? '/run-tests' : '/generate-tests';
        let { response } = await postJsonWithFallback(primaryPath, payload);

        if (rerun && response.status === 404) {
          ({ response } = await postJsonWithFallback('/generate-tests', payload));
        }

        if (!response.ok && response.status === 404) {
          const mockData = normalizeOutput(buildMockOutput(payload, rerun));
          setOutput(mockData);
          streamLogs(mockData.logs);
          setRequestError('');
          pushToast('success', 'Backend endpoint not found. Displaying mock test run output.');
          return;
        }

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const data = normalizeOutput(await response.json());
        setOutput(data);
        streamLogs(data.logs);
        setRequestError('');
        pushToast('success', rerun ? 'Test suite re-run completed.' : 'Tests generated and executed.');
      } catch (error) {
        setRequestError(error.message || 'Failed to run test workflow.');
        pushToast('error', error.message || 'Failed to run test workflow.');
      } finally {
        setLoading(false);
      }
    },
    [form, output.test_cases, parseTestData, pushToast, streamLogs, validateInputs]
  );

  const handleGenerateAndRun = useCallback(() => {
    executeRequest({ rerun: false });
  }, [executeRequest]);

  const handleRerun = useCallback(() => {
    executeRequest({ rerun: true });
  }, [executeRequest]);

  const handleCopyGherkin = useCallback(async () => {
    if (!output.gherkin) {
      pushToast('error', 'No Gherkin output to copy yet.');
      return;
    }

    try {
      await navigator.clipboard.writeText(output.gherkin);
      pushToast('success', 'Gherkin copied to clipboard.');
    } catch {
      pushToast('error', 'Clipboard access failed.');
    }
  }, [output.gherkin, pushToast]);

  const handleDownload = useCallback(() => {
    if (!hasOutput) {
      pushToast('error', 'Nothing to download yet.');
      return;
    }

    const report = {
      generated_at: new Date().toISOString(),
      input: {
        user_story: form.userStory,
        target_url: form.targetUrl,
        test_data: form.testData,
      },
      output,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'qa-test-report.json';
    anchor.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'JSON report downloaded.');
  }, [form, hasOutput, output, pushToast]);

  const handleFormChange = useCallback((key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }, [errors]);

  const handleOpenScenarioEdit = useCallback((index) => {
    if (!output.test_cases[index]) {
      return;
    }
    setActiveScenarioIndex(index);
    setActiveScenario(structuredClone(output.test_cases[index]));
  }, [output.test_cases]);

  const handleSaveScenario = useCallback((updatedScenario) => {
    setOutput((prev) => {
      const nextCases = [...prev.test_cases];
      nextCases[activeScenarioIndex] = updatedScenario;
      return {
        ...prev,
        test_cases: nextCases,
      };
    });

    setActiveScenario(null);
    setActiveScenarioIndex(-1);
    pushToast('success', 'Scenario edits saved in local session.');
  }, [activeScenarioIndex, pushToast]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">AI-Driven QA Automation Platform</p>
          <h1>Gherkin Test Orchestrator</h1>
        </div>
        <div className="status-chip">Production UI</div>
      </header>

      <main className="dashboard-grid">
        {requestError && <div className="error-banner">{requestError}</div>}

        <InputPanel
          userStory={form.userStory}
          targetUrl={form.targetUrl}
          testData={form.testData}
          errors={errors}
          onChange={handleFormChange}
          onSubmit={handleGenerateAndRun}
          disabled={loading}
        />

        <OutputPanel
          output={output}
          liveLogs={visibleLogs}
          loading={loading}
          onCopyGherkin={handleCopyGherkin}
          onRerun={handleRerun}
          onDownload={handleDownload}
          onEditScenario={handleOpenScenarioEdit}
        />
      </main>

      {loading && <LoadingSpinner text="Generating tests and executing Playwright suite..." />}

      <ToastContainer toasts={toasts} />

      {activeScenario && (
        <EditTestCaseModal
          scenario={activeScenario}
          onClose={() => setActiveScenario(null)}
          onSave={handleSaveScenario}
        />
      )}
    </div>
  );
}

export default App;
