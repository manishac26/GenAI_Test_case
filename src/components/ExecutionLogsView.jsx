import { useEffect, useRef } from 'react';
import './ExecutionLogsView.css';

function classifyLog(log) {
  if (log.includes('[PASS]')) {
    return 'pass';
  }
  if (log.includes('[FAIL]')) {
    return 'fail';
  }
  return 'info';
}

function ExecutionLogsView({ logs }) {
  const logContainerRef = useRef(null);

  useEffect(() => {
    const node = logContainerRef.current;
    if (!node) {
      return;
    }
    node.scrollTop = node.scrollHeight;
  }, [logs]);

  return (
    <div className="logs-view" ref={logContainerRef}>
      {!logs.length && <p className="empty-state">Waiting for execution logs...</p>}
      {logs.map((log, index) => (
        <p className={`log-line ${classifyLog(log)}`} key={`${log}-${index}`}>
          {log}
        </p>
      ))}
    </div>
  );
}

export default ExecutionLogsView;
