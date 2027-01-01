/** The one Copy button. It stands next to what it copies. */
export const CopyButton = ({
  result,
  className = "",
  onClick,
}: {
  result: string | null;
  className?: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    className={`small-button copy ${className}`}
    onClick={onClick}
  >
    <span role="status">{result}</span>
    {!result && "Copy"}
  </button>
);
