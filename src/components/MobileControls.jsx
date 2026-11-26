export default function MobileControls({
  phase,
  canEnterCar,
  onEnterCar,
  controlsRef,
}) {
  if (phase !== 'ON_FOOT' && phase !== 'DRIVING') {
    return null;
  }

  const setControl = (key, value) => {
    if (!controlsRef?.current) return;
    controlsRef.current[key] = value;
  };

  const bindTouch = (key) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      setControl(key, true);
    },
    onPointerUp: () => setControl(key, false),
    onPointerLeave: () => setControl(key, false),
    onPointerCancel: () => setControl(key, false),
  });

  const actionLabel = phase === 'ON_FOOT' ? 'Avanzar' : 'Acelerar';

  return (
    <div className="gta-mobile-controls" aria-label="Controles táctiles">
      <div className="gta-dpad">
        <button
          type="button"
          className="gta-ctrl-btn"
          aria-label="Girar o moverse a la izquierda"
          {...bindTouch('left')}
        >
          ◀
        </button>

        <button
          type="button"
          className="gta-ctrl-btn"
          aria-label="Girar o moverse a la derecha"
          {...bindTouch('right')}
        >
          ▶
        </button>
      </div>

      <div className="gta-right-controls">
        {phase === 'ON_FOOT' && canEnterCar && (
          <button
            type="button"
            className="gta-enter-car-btn"
            onClick={onEnterCar}
          >
            Subirse al carro (E / F)
          </button>
        )}

        <button
          type="button"
          className="gta-ctrl-btn gta-ctrl-accelerate"
          aria-label={actionLabel}
          {...bindTouch('up')}
        >
          ▲ <span>{actionLabel}</span>
        </button>
      </div>
    </div>
  );
}