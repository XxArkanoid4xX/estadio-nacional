import { useReducer, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDown, ArrowUpRight, BookOpen, CircleHelp, MapPin, Move, ScanLine, X, ZoomIn } from 'lucide-react';
import { Viewer } from './ui/Viewer.tsx';
import { Localities } from './ui/Localities.tsx';
import { changeSelection, initialSelection } from './ui/selection.ts';
import './style.css';

function App() {
  const [state, dispatch] = useReducer(changeSelection, initialSelection);
  const help = useRef<HTMLDialogElement>(null);

  return <>
    <a className="skip" href="#explorador">Ir al visor 3D</a>
    <header className="site-header">
      <div className="header-wrap">
        <a href="#" className="brand" aria-label="Nacional 3D, inicio"><img src="/nacional.svg" alt="" width="36" height="36" /><span>Nacional <em>3D</em></span></a>
        <nav aria-label="Navegación">
          <a href="#explorador">Explorar</a><a href="#localidades">Localidades</a><a href="#patrimonio">Patrimonio</a>
        </nav>
        <button className="help-trigger" aria-label="Ayuda de controles" onClick={() => help.current?.showModal()}><CircleHelp size={17} /><span>Controles</span></button>
      </div>
    </header>
    <main className="container">
      <section className="intro" aria-labelledby="title">
        <div className="intro-left">
          <p className="location"><MapPin size={15} /> Ñuñoa, Santiago de Chile</p>
          <h1 id="title">Estadio Nacional<span>.</span></h1>
          <p className="venue-name">Julio Martínez Prádanos</p>
        </div>
        <div className="intro-description">
          <p>Recorre el Coliseo Central y mira la cancha desde el lugar que tú elijas.</p>
          <a href="#explorador">Entrar al visor <ArrowDown size={16} /></a>
        </div>
      </section>
      <div className="workbench"><Viewer state={state} dispatch={dispatch} /><Localities state={state} dispatch={dispatch} /></div>
      <section className="heritage" id="patrimonio" aria-labelledby="heritage-title">
        <div className="heritage-heading"><BookOpen size={21} /><h2 id="heritage-title">Historia y memoria</h2></div>
        <div>
          <p>Inaugurado en 1938, el Estadio Nacional fue sede de la final del Mundial de 1962 y albergó las pruebas de atletismo de Santiago 2023. Es Monumento Histórico desde 2003.</p>
          <p>El Coliseo también es un sitio de memoria. En 1973, la dictadura utilizó el recinto como centro de detención y tortura. La Escotilla 8 y las Graderías de la Dignidad preservan la memoria de las personas que estuvieron detenidas allí.</p>
          <a href="https://www.memoriaestadionacional.cl/sitios/" target="_blank" rel="noreferrer">Conocer los sitios de memoria <ArrowUpRight size={15} /></a>
        </div>
      </section>
    </main>
    <footer className="site-footer"><strong>Nacional 3D</strong><span>Representación arquitectónica independiente · Coliseo Central</span></footer>
    <dialog className="help-dialog" ref={help} aria-labelledby="help-title">
      <div><h2 id="help-title">Controles del visor</h2><button aria-label="Cerrar ayuda" onClick={() => help.current?.close()}><X size={19} /></button></div>
      <ul>
        <li><Move size={18} /><span><strong>Gira el modelo.</strong> Arrastra con un dedo o con el mouse. Usa las flechas con el visor enfocado.</span></li>
        <li><ZoomIn size={18} /><span><strong>Acerca o desplaza.</strong> Pellizca o usa la rueda para acercar. Arrastra con dos dedos o con el botón derecho para desplazar.</span></li>
        <li><ScanLine size={18} /><span><strong>Elige una butaca.</strong> Selecciona un sector y una localidad en el modelo o desde el panel.</span></li>
      </ul>
    </dialog>
  </>;
}
createRoot(document.getElementById('root')!).render(<App />);
