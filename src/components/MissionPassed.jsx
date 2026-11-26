export default function MissionPassed({ onRestart }) {
  return (
    <section
      className="gta-mission-overlay"
      role="dialog"
      aria-live="assertive"
      aria-label="Misión cumplida"
    >
      <div className="gta-mission-card">
        <div className="gta-mission-tag">EL TACÓN • TELLO</div>

        <h2 className="gta-mission-title">MISIÓN CUMPLIDA:</h2>
        <p className="gta-mission-subtitle">LLEGASTE AL TACÓN</p>

        <p className="gta-mission-desc">
          Dejaste atrás la instalación eterna de GTA 6 y llegaste sano y salvo a El Tacón.
        </p>

        <button
          type="button"
          className="gta-restart-btn"
          onClick={onRestart}
        >
          VOLVER A JUGAR
        </button>
      </div>
    </section>
  );
}