

export default function ProgressBar({
  current = 8,
  total = 8,
  label = 'Lead coverage',
  showLabel = true,
  showCount = true,
  progressPercent,
  trackHeight = 8,
}) {
  const percentage = Math.max(0, Math.min(progressPercent ?? (current / total) * 100, 100));
  const hasHeader = showLabel || showCount;

  return (
    <div style={styles.container}>
      {hasHeader && (
        <div style={styles.headerRow}>
          {showLabel && <span style={styles.labelText}>{label}</span>}
          {showCount && <span style={styles.counterText}>{current} / {total}</span>}
        </div>
      )}

      <div style={{ ...styles.track, height: `${trackHeight}px` }}>
        <div
          style={{
            ...styles.fill,
            width: `${percentage}%`,
          }}
        />
      </div>
    </div>
  );
}

const styles = {
  container: {
    width: '100%',
    maxWidth: '100%',
    minWidth: '0',
    fontFamily: 'Inter, sans-serif',
    display: 'flex',
    flexDirection: 'column',
    boxSizing: 'border-box',
  },
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: '6px',
  },
  labelText: {
    fontSize: '12px',
    fontWeight: '400',
    lineHeight: '1.2',
    color: '#6B7280',
  },
  counterText: {
    fontSize: '12px',
    fontWeight: '500',
    lineHeight: '1.2',
    color: '#111827',
  },
  track: {
    width: '100%',
    backgroundColor: '#E5E7EB',
    borderRadius: '9999px',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: '9999px',
    background: 'linear-gradient(90deg, #5C4DFF 0%, #5B4DFF 100%)',
    transition: 'width 0.4s ease-out',
  },
};
