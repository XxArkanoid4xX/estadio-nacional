# Estadio Nacional 3D

Explorador independiente del Coliseo Central Julio Martínez Prádanos del Parque Estadio Nacional, en Ñuñoa, Santiago de Chile. Permite elegir una localidad de demostración y examinar el terreno de juego desde su posición aproximada en la gradería.

## Experiencia

- Modelo 3D con explanada, fachada de hormigón, marquesina en poniente, volumen de marcador al sur, cuatro torres de iluminación, pista atlética y cancha de fútbol.
- Vistas general, aérea, de sector, de ubicación y desde la butaca. Órbita, panorámica, zoom, pantalla completa, giro desde la localidad y reinicio de cámara.
- Plano interactivo basado en la geometría del Coliseo. Separa Pacífico de Marquesina, sigue el color de pista elegido y señala el área de memoria fuera del inventario.
- 33.151 localidades simuladas, con búsqueda por código y selección por fila y bloque o directamente en el modelo. Por ejemplo, `MQ-04-010` corresponde a la fila 4, asiento 10 de la muestra de Marquesina.
- Comparación entre las dos últimas perspectivas visitadas, con altura de observación y distancia horizontal al borde de la cancha como estimaciones.
- Precios, disponibilidad y confirmación de demostración. Cambiar de perspectiva, pista o iluminación conserva la selección.
- Aspecto diurno y nocturno. El selector «Pista atlética» ofrece el acabado azul histórico y la superficie roja instalada para Santiago 2023. El azul se muestra al entrar por solicitud del proyecto.

| Sector | Posición | Localidades de demostración |
| --- | --- | ---: |
| Pacífico | Poniente | 5.610 |
| Marquesina | Centro de Pacífico, bajo cubierta | 4.053 |
| Andes | Oriente | 9.574 |
| Galería Norte | Cabecera norte | 6.868 |
| Galería Sur | Cabecera sur | 7.046 |

## Investigación y decisiones del modelo

- **Recinto y escala.** La documentación del Consejo de Monumentos Nacionales describe una cancha de 105 × 68 m y una pista de 400 m con ocho andariveles. Se modelan ambas a esa escala aproximada. El césped representa la configuración híbrida documentada por el Parque Estadio Nacional y la remodelación presentada en 2025. La escena se concentra en el Coliseo Central y su explanada inmediata. El Estadio Atlético Mario Recordón pertenece a otro recinto del parque. [Tres miradas al Estadio Nacional, p. 76 del PDF](https://www.monumentos.gob.cl/sites/default/files/tres_miradas_al_estadio_nacional_de_chile_2004.pdf#page=76) · [Recintos del parque](https://parqueestadionacional.cl/recintos) · [Remodelación de la cancha, Gobierno de Chile](https://www.gob.cl/noticias/remodelacion-coliseo-central-estadio-nacional-mundial-sub-20-fifa/)
- **Marquesina, fachada y marcador.** El estudio patrimonial sitúa la marquesina y los volúmenes principales al poniente, el cuerpo de acceso al norte y el marcador al sur. El modelo representa los machones repetidos, los corredores abiertos, la cubierta puntual y el volumen propio del marcador. Para las proporciones se contrastaron planos documentales, una fotografía de la fachada durante Santiago 2023 y una vista aérea exterior de 2025. [Consejo de Monumentos Nacionales, arquitectura y planimetría](https://www.monumentos.gob.cl/sites/default/files/estadio_nacional.pdf) · [Arquitectura del Coliseo, p. 113 del PDF](https://www.monumentos.gob.cl/sites/default/files/tres_miradas_al_estadio_nacional_de_chile_2004.pdf#page=113) · [Fachada norte, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Estadio_Nacional_de_Chile,_Juegos_Panamericanos_de_2023.jpg) · [Vista aérea de agosto de 2025](https://www.onemanwolfpack.de/drone-videos/4k-drone-footage-estadio-nacional-julio-martinez-pradanos-chile-2025-cinematic-aerial-NT6bTW9noJw/)
- **Pista, graderías y butacas.** El archivo de Chile Patrimonios documenta la pista azul y el predominio de asientos rojos. Fotografías interiores del MOP muestran el contraste entre el rojo y la tribuna cubierta más oscura. La renovación de Santiago 2023 cambió la pista a rojo y habilitó una pantalla permanente en el sur. Se mantuvieron dos acabados de pista, una base roja en las graderías y algunos tonos oscuros como interpretación visual. [Chile Patrimonios](https://www.chilepatrimonios.gob.cl/ficha?doi=03FTP-30058) · [Puesta en valor del Coliseo, MOP](https://arquitectura.mop.gob.cl/uploads/sites/6/2024/11/estadio-nacional_bajo.pdf#page=14) · [Santiago 2023, TVN](https://www.tvn.cl/santiago2023/noticias/santiago-unos-juegos-con-siete-estrenos-de-ultima-generacion-para-chile)
- **Sectores y memoria.** Se usan los nombres tradicionales como agrupaciones del modelo. Los subdivisores de acceso, la numeración y la venta varían según el evento. Las Graderías de la Dignidad se representan como un área excluida del inventario y se contextualizan en una sección de historia y derechos humanos. [Mapa comercial histórico](https://cditicket.cl/ventaonline/cditicket-ayuda-2.pdf#page=4) · [Decreto de Monumento Histórico de 2003](https://www.bcn.cl/leychile/navegar?i=216017) · [Portal de Patrimonio del Ministerio de Bienes Nacionales](https://patrimonio.bienes.cl/patrimonio/estadio-nacional/) · [Corporación Estadio Nacional, Memoria Nacional](https://www.memoriaestadionacional.cl/sitios/) · [Ministerio del Deporte](https://mindep.cl/actividades/noticias/2430)

Las alturas, la traza exacta, el alcance de la cubierta, la ubicación precisa de portales, los colores por bloque y la geometría de las butacas se aproximan a partir de documentos y fotografías. La distancia que se muestra se calcula en planta hasta el borde más próximo del terreno de juego. La visibilidad, la numeración y el aforo operativo requieren datos levantados en el recinto. Las fotografías y planos se consultaron como referencias. Todos los recursos visuales de la aplicación se generan en el proyecto.

## Stack y arquitectura

Vite, React 19, TypeScript, CSS y Three.js con OrbitControls. El motor del visor se descarga por separado. Las terrazas, fachada y marcas se agrupan en lotes, las sillas se dibujan con instancias y el sector enfocado usa geometría detallada. La escena se dibuja bajo demanda. En pantallas táctiles se limita la densidad de píxeles y se omite el mapa de sombras para reducir el coste de renderizado.

| Carpeta | Responsabilidad |
| --- | --- |
| `src/model/` | Planta, pista, cancha, terrazas, fachadas, cubierta, marcador, butacas y focos |
| `src/data/` | Inventario de demostración y búsqueda exacta por código |
| `src/view/` | Renderizado WebGL, raycasting, cámara, controles orbitales y perspectiva |
| `src/ui/` | Estado de selección y paneles del visor y localidades |
| `tests/` | Pruebas de geometría, datos, recorrido en navegador y controles táctiles |

## Ejecutar localmente

Requisitos: Node.js 24 y npm.

```powershell
npm ci
npm run dev
```

```powershell
npm run typecheck
npm run lint
npm test
npm run build
npm run preview -- --port 4174
```

Con la previsualización abierta, ejecuta Playwright en otra ventana.

```powershell
npx playwright install chromium
npm run test:browser
```

`NACIONAL_URL` permite comprobar otra dirección. `NACIONAL_CHROMIUM` selecciona un binario instalado y `NACIONAL_EVIDENCE` indica dónde guardar capturas.

## Despliegue

Proyecto Vite estático. Vercel instala con `npm ci`, ejecuta `npm run build` y publica `dist`. La rama de producción es `main`. El proyecto funciona sin variables de entorno, backend ni conexión con sistemas de venta de entradas. Las capturas locales y referencias visuales se excluyen de Git y Vercel.

## Luz del partido y acceso por avenida Grecia

El extremo norte de la cancha se orienta aproximadamente 7,53° al este del norte verdadero, calculado a partir del polígono cartográfico. SunCalc y la hora civil de Chile gobiernan las sombras y la estimación desde los ojos de la persona sentada. Dos torres proyectan sombras nocturnas de resolución adaptativa. La fotometría y la geometría de las obstrucciones se mantienen como aproximaciones. [Cancha en OpenStreetMap](https://www.openstreetmap.org/way/52100528).

La explanada y los senderos hacia avenida Grecia se representan como contexto. El catálogo conserva separadas Marquesina y Pacífico y excluye el sitio de memoria. [Parque Estadio Nacional](https://parqueestadionacional.cl/).
