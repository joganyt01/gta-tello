import { useEffect, useState } from 'react';

export default function LoadingTipScreen({ onStartGame }) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return Math.min(100, prev + 8);
      });
    }, 65);

    return () => clearInterval(interval);
  }, []);

  const isReady = progress >= 100;

  return (
    <section className="gta-loading-screen" aria-label="Pantalla de carga de GTA Tello">
      <div className="gta-loading-card">
        <div className="gta-badge">PARODIA WEB • TERCERA PERSONA</div>

        <h1 className="gta-title">
          GTA <span>TELLO</span>
        </h1>

        <div className="gta-tip-box">
          <span className="gta-tip-label">TIP</span>
          <p className="gta-tip-text">
            «No me hablen ni me escriban que ya ando instalando GTA 6 en PC»
          </p>
        </div>

        <div className="gta-progress-wrapper" aria-hidden="true">
          <div className="gta-progress-bar" style={{ width: `${progress}%` }} />
        </div>

        <div className="gta-loading-footer">
          <span className="gta-loading-status">
            {isReady ? 'Listo para salir a la calle' : `Cargando mapa de Tello... ${progress}%`}
          </span>

          <button
            type="button"
            className="gta-play-btn"
            onClick={onStartGame}
          >
            JUGAR
          </button>
        </div>
      </div>
    </section>
  );
}