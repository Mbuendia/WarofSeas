# Mareas de Hierro

**[Jugar ahora en el navegador](https://warofseas.web.app)**

![Un galeón aragonés en alta mar](docs/portada.jpg)

Juego incremental de guerra naval en 3D para el navegador. Empiezas en el siglo XII con una barca de dos remos y, barco a barco, llegas a mandar un acorazado que no debería existir. En la isla de los piratas espera la Reina Negra; detrás de ella, el mar sigue.

Se juega en el ordenador y en el móvil, en horizontal. Es el prototipo de un juego que se hará después en Unity.

## Qué tiene

- **13 barcos**, de la barca de remos al Leviatán, generados pieza a pieza. Cada barco y cada mejora se ve construir.
- **Astillero libre.** Eliges el barco que quieras: puedes saltarte barcos si has ahorrado, volver a los anteriores y ver las recetas en la misma fila. Los que no has descubierto llevan una bandera.
- **8 barcos de receta**, con sus propias ventajas: del jabeque al crucero lanzamisiles, y uno que solo aparece si das con un secreto.
- **Cinco rangos** (común, raro, épico, legendario y mítico) para todos los barcos y recetas.
- **Isla de los Maestros.** Desembarcas y llamas a las casas: cada maestro guarda una receta y pide algo a cambio.
- **Señores del mar.** Al hundir barcos en ciertos mares sale su jefe, que suelta parte del material con el que se construyen los barcos de receta.
- **Islas distintas en cada partida.** Volcanes con cráter, atolones, bahías en media luna, sierras, mesetas, farallones y cayos, con el clima de cada mar: pinos, palmeras, tierra seca, ceniza o nieve. Algunas tienen pueblo, faro o ruinas, y se puede entrar en sus calas. Las islas de los materiales y los barcos están siempre en el mismo sitio.
- **Islas de comercio.** El cedro, el azufre, la seda y el acero se compran atracando en cuatro islas con mercado.
- **Guía de materiales.** Al elegir una receta que aún no puedes armar, la carta tiñe los mares y rodea las islas donde está lo que falta, y la brújula lo marca con una gema.
- **Velocidad en nudos**, en alta mar y al comparar barcos.
- **18 mares**, de la Bahía de Origen al Fin del Mundo. Los seis últimos se abren al hundir a la Reina Negra, y cada uno trae su bruma, sus barcos y más niveles de casco, espolón, potencia y botín.
- **Armamento a tu gusto.** En el arsenal, «Colocar las armas» enseña el barco desde arriba: cada pieza se arrastra a donde quieras y se gira hacia proa, popa o los costados. Cañones, ballestas pesadas, catapultas, fuego griego y pedreros se pueden mezclar, y una rosa marca cuánto daño hace el barco hacia cada lado.
- **Fuego a discreción**, una mejora para que las piezas disparen solas a lo que tengan a tiro.
- **Refuerzo de cubierta**, piezas de más que se compran en el arsenal o en el editor y valen solo para ese barco: hasta unas dos veces las de serie.
- **Mar con oleaje físico.** Los barcos flotan sobre las olas de verdad y los cascos se rompen por donde les das.
- **Día y noche.** El sol cruza el cielo, las nubes pasan y de noche la luna alumbra el mar.
- **Secretos** que no salen en ninguna lista. Algunas noches conviene mirar al horizonte.
- **Batallas ajenas.** Los barcos de otros bandos pelean entre ellos y con los mercantes. Un aspa junto a su barra de vida lo señala, y el botín que dejan flotando es del primero que llegue.
- **6 bandos**, cada uno con sus ventajas y una habilidad definitiva que mejora con la maestría.
- **Puertos propios.** Fundas hasta cuatro en las islas que descubres. Cada oficio (dique seco, polvorín, lonja, escuela de pilotos) da mejoras que no hay en casa.
- **Carta de marear** que se dibuja con lo que vas descubriendo.
- **Cuaderno del artillero**, una mejora que enseña el daño por segundo en directo y el del viaje entero.
- **Canciones piratas** cantadas por un pirata y el coro de la tripulación, que suenan en bucle: saloma, vals, punk celta, marcha de gaitas, swing, metal y ska. En la pausa se cambia de canción o se quitan las voces.
- **Música propia** de taberna y de alta mar, que cambia en combate. Se sintetiza en el navegador y suena cuando no hay canciones.
- **Galería** para ver todos los barcos: con cualquier bandera, navegando, disparando o hundiéndose.

| | |
|---|---|
| ![Fundar un puerto](docs/puerto.jpg) | ![Carta de marear](docs/carta.jpg) |
| ![Galería de barcos](docs/galeria.jpg) | ![Combate con el gráfico de daño](docs/combate.jpg) |
| ![Editor del armamento](docs/armas.jpg) | |

## Controles

| | Teclado y ratón | Mando |
|---|---|---|
| Remar y virar | WASD o flechas | Stick izquierdo |
| Cámara y puntería | Ratón | Stick derecho |
| Disparar | Clic izquierdo | RT |
| Afinar la puntería | Clic derecho | LT |
| Definitiva | F | LB |
| Boga de combate | Espacio | X |
| Atracar, comerciar, fundar puerto, tomar la isla | E | A |
| Carta | M | Select |
| Volver a puerto (mantener) | R | Y |
| Mantener el rumbo a toda vela | Q | RB |
| Fuego a discreción sí o no | T | En la pausa |
| Sumergirse o salir a flote (si el barco puede) | C | Stick derecho pulsado |
| Pausa | Esc | Menú |

En el móvil se juega en horizontal. El pulgar izquierdo rema y vira, arrastrar por el mar mueve la cámara, y a la derecha están disparar, boga y la definitiva (el escudo). Con el móvil en vertical, el juego se para y pide que lo gires.

En el editor de armas se arrastra con el dedo o el ratón, y la flecha dorada gira la pieza. Con teclado: flechas para mover, Q y E para girar, Tab para cambiar de pieza, Supr para guardarla en la bodega y Ctrl+Z para deshacer.

El panel de daño por segundo se minimiza con el botón de su esquina, con G o desde la pausa.

Hace falta un navegador con WebGL2. La partida se guarda sola en el navegador. En la pausa, «Guardar una copia» la descarga en un archivo y «Cargar una copia» la recupera, también en otro equipo.

## Desarrollo

```sh
npm install
npm run dev      # http://127.0.0.1:5199
npm run check    # tipos
npm run test     # economía, flotación, cámara, música, canciones, batallas, armamento, recetas, astillero e islas
npm run build    # genera dist/index.html, que se abre con doble clic, y las canciones en dist/musica
```

Con `http://localhost:5199/?dev`, la tecla O da oro y `G.bot.on = true` en la consola activa un piloto automático que juega solo.

Hay un modo de pruebas con una partida aparte y todo desbloqueado, que se abre desde la portada con una combinación que no está escrita aquí: el código solo guarda su huella (`src/ui/llave.ts`). La partida normal no se toca. Está en `src/core/pruebas.ts` y `src/game/pruebas.ts`; un barco, material o mar nuevo entra solo.

| Carpeta | Contenido | Al pasar a Unity |
|---|---|---|
| `src/core` | Barcos, armas, mejoras, puertos, mares, bandos y fórmulas | Se traduce casi línea a línea a C# y ScriptableObjects |
| `src/ships` | Cascos generados pieza a pieza y flotación | `body.ts` pasa a un Rigidbody; las piezas, a mallas exportadas |
| `src/game` | Bucle de juego, combate, definitivas, puertos y enemigos | Se porta la lógica, no el código |
| `src/render`, `src/world` | Mar, cielo, niebla, islas y puertos | Se rehace con URP |
| `src/ui` | Libro del puerto, carta, gráfico y HUD | Se rehace con UI Toolkit |

Las piezas que se pueden colocar están en `PIECES` (`src/core/config.ts`) y las reglas de sitio y tiro en `src/ships/rig.ts`. Un casco nuevo funciona solo; si quieres que solo admita armas en puntos fijos, ponle `mounts` en `DEFS`.

Las islas de comercio están en `MARKETS` y los materiales en `MATS` (`src/core/config.ts`). Dónde se consigue cada cosa lo dice `matSpots` (`src/core/guia.ts`): lo que devuelva sale solo en el astillero, la carta y la brújula.

Para añadir una canción, copia su mp3 en `public/musica` y ponla en `CANCIONES` (`src/game/songs.ts`).

El equilibrio se toca con cuatro números de `src/core/config.ts`: `GOLD_RATE` (ritmo de toda la partida), `ENEMY_DMG` (daño enemigo en general), `DANGER` (daño extra de cada mar) y `CLASH` (lo que duran las batallas entre barcos de la IA).

## Hecho con

Las canciones se han hecho con el plan gratuito de [Suno](https://suno.com/), que solo permite usarlas en proyectos que no ganen dinero.

La música de orquesta de las escenas (`public/musica/escenas`) está compuesta para el juego y suena con los instrumentos de [MuseScore General](https://musescore.org/en/handbook/3/soundfonts-and-sfz-files), de S. Christian Collins, Michael Cowgill y Frank Wen, con licencia MIT.

[Three.js](https://threejs.org/), [Vite](https://vite.dev/) y las letras [Grenze y Grenze Gotisch](https://github.com/Omnibus-Type/Grenze) de Omnibus-Type.
