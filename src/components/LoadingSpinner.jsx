import './LoadingSpinner.css';

function LoadingSpinner({ text }) {
  return (
    <div className="loading-overlay" role="status" aria-live="polite">
      <div className="loader" />
      <p>{text}</p>
    </div>
  );
}

export default LoadingSpinner;
