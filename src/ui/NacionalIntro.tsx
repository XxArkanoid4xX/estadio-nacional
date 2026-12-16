import { ArrowDown, MapPin } from 'lucide-react';

export function NacionalIntro() {
  return <section className="intro" aria-labelledby="title">
    <img className="intro-image" src="/nacional-3d.jpg" width={1264} height={621}
      alt="Vista del modelo del Coliseo Central con la pista azul, las graderías rojas y la marquesina poniente"
      fetchPriority="high" />
    <div className="intro-left">
      <p className="location"><MapPin size={15} aria-hidden="true" /> Ñuñoa, Santiago de Chile</p>
      <h1 id="title">Estadio <span>Nacional</span></h1>
      <p className="venue-name">Julio Martínez Prádanos</p>
      <p className="intro-description">Recorre el Coliseo Central y mira la cancha desde la localidad que elijas.</p>
      <div className="intro-actions">
        <a href="#experiencia">Explorar estadio <ArrowDown size={16} aria-hidden="true" /></a>
        <a href="#localidades">Abrir plano de localidades</a>
      </div>
    </div>
  </section>;
}

export function NacionalGuide() {
  return <section className="guide" id="guia" aria-labelledby="guide-title">
    <h2 id="guide-title">Tu vista, paso a paso</h2>
    <ol>
      <li><strong>Explora el Coliseo</strong><p>Arrastra para girar y pellizca o usa la rueda para acercar. Activa la vista aérea para ubicar las tribunas.</p></li>
      <li><strong>Elige una localidad</strong><p>Selecciona un sector en el plano, elige fila y bloque o busca por código, como MQ-04-010.</p></li>
      <li><strong>Compara dos vistas</strong><p>Abre la perspectiva de dos localidades y alterna entre ellas para comparar altura y distancia a la cancha.</p></li>
    </ol>
  </section>;
}
