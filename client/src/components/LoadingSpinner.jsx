export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="cd-loading" role="status" aria-live="polite">
      <div className="cd-spinner" />
      <span>{message}</span>
    </div>
  );
}
