import './GherkinView.css';

const tokenRegex = /(\bFeature\b|\bScenario\b|\bGiven\b|\bWhen\b|\bThen\b|\bAnd\b|\bBut\b|"[^"]*")/g;

function renderLine(line, lineIndex) {
  if (!line) {
    return <span>&nbsp;</span>;
  }

  if (line.trimStart().startsWith('#')) {
    return <span className="meta">{line}</span>;
  }

  const matches = [...line.matchAll(tokenRegex)];
  if (!matches.length) {
    return <span>{line}</span>;
  }

  const parts = [];
  let lastIndex = 0;

  matches.forEach((match, tokenIndex) => {
    const start = match.index ?? 0;
    const token = match[0];

    if (start > lastIndex) {
      parts.push(
        <span key={`txt-${lineIndex}-${tokenIndex}-${start}`}>{line.slice(lastIndex, start)}</span>
      );
    }

    const className = token.startsWith('"') ? 'str' : 'kw';
    parts.push(
      <span className={className} key={`tok-${lineIndex}-${tokenIndex}-${start}`}>
        {token}
      </span>
    );

    lastIndex = start + token.length;
  });

  if (lastIndex < line.length) {
    parts.push(<span key={`tail-${lineIndex}`}>{line.slice(lastIndex)}</span>);
  }

  return parts;
}

function GherkinView({ gherkin, onCopy }) {
  const lines = gherkin ? gherkin.split('\n') : ['No Gherkin generated yet.'];

  return (
    <div className="gherkin-view">
      <button className="ghost-btn" type="button" onClick={onCopy}>
        Copy Gherkin
      </button>
      <pre className="gherkin-code mono" aria-label="Gherkin output">
        {lines.map((line, index) => (
          <div key={`${line}-${index}`}>{renderLine(line, index)}</div>
        ))}
      </pre>
    </div>
  );
}

export default GherkinView;
