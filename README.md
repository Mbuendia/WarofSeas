# Mareas de Hierro

**[Jugar ahora en el navegador](https://warofseas.web.app)**

![Un galeón aragonés en alta mar](docs/portada.jpg)

Juego incremental de guerra naval en 3D para el navegador. Empiezas en el siglo XII con una barca de dos remos y, barco a barco, llegas a mandar un acorazado que no debería existir. En la isla de los piratas espera la Reina Negra; detrás de ella, el mar sigue.

Se juega en el ordenador y en el móvil, en horizontal. Es el prototipo de un juego que se hará después en Unity.

## Qué tiene

- **13 barcos**, de la barca de remos al Leviatán, generados pieza a pieza. Cada barco y cada mejora se ve construir.
- **18 mares**, de la Bahía de Origen al Fin del Mundo. Los seis últimos se abren al hundir a la Reina Negra, y cada uno trae su bruma, sus barcos y más niveles de casco, espolón, potencia y botín.
- **Mar con oleaje físico.** Los barcos flotan sobre las olas de verdad y los cascos se rompen por donde les das.
- **Batallas ajenas.** Los barcos de otros bandos pelean entre ellos y con los mercantes. Un aspa junto a su barra de vida lo señala, y el botín que dejan flotando es del primero que llegue.
- **6 bandos**, cada uno con sus ventajas y una habilidad definitiva que mejora con la maestría.
- **Puertos propios.** Fundas hasta cuatro en las islas que descubres. Cada oficio (dique seco, polvorín, lonja, escuela de pilotos) da mejoras que no hay en casa.
- **Carta de marear** que se dibuja con lo que vas descubriendo.
- **Cuaderno del artillero**, una mejora que enseña el daño por segundo en directo y el del viaje entero.
- **Música propia** de taberna y de alta mar, que cambia en combate. Se sintetiza en el navegador: no descarga nada.
- **Galería** para ver todos los barcos: con cualquier bandera, navegando, disparando o hundiéndose.

| | |
|---|---|
| ![Fundar un puerto](docs/puerto.jpg) | ![Carta de marear](docs/carta.jpg) |
| ![Galería de barcos](docs/galeria.jpg) | ![Combate con el gráfico de daño](docs/combate.jpg) |

## Controles

| | Teclado y ratón | Mando |
|---|---|---|
| Remar y virar | WASD o flechas | Stick izquierdo |
| Cámara y puntería | Ratón | Stick derecho |
| Disparar | Clic izquierdo | RT |
| Afinar la puntería | Clic derecho | LT |
| Definitiva | F | LB |
| Boga de combate | Espacio | X |
| Atracar, fundar puerto, tomar la isla | E | A |
| Carta | M | Select |
| Volver a puerto (mantener) | R | Y |
| Mantener el rumbo a toda vela | Q | RB |
| Pausa | Esc | Menú |

En el móvil se juega en horizontal. El pulgar izquierdo rema y vira, arrastrar por el mar mueve la cámara, y a la derecha están disparar, boga y la definitiva (el escudo). Con el móvil en vertical, el juego se para y pide que lo gires.

El panel de daño por segundo se minimiza con el botón de su esquina, con G o desde la pausa.

Hace falta un navegador con WebGL2. La partida se guarda sola en el navegador. En la pausa, «Guardar una copia» la descarga en un archivo y «Cargar una copia» la recupera, también en otro equipo.

## Desarrollo

```sh
npm install
npm run dev      # http://127.0.0.1:5199
npm run check    # tipos
npm run test     # economía, flotación, cámara, música y batallas
npm run build    # genera dist/index.html, un solo archivo que se abre con doble clic
```

Con `http://localhost:5199/?dev`, la tecla O da oro y `G.bot.on = true` en la consola activa un piloto automático que juega solo.

| Carpeta | Contenido | Al pasar a Unity |
|---|---|---|
| `src/core` | Barcos, armas, mejoras, puertos, mares, bandos y fórmulas | Se traduce casi línea a línea a C# y ScriptableObjects |
| `src/ships` | Cascos generados pieza a pieza y flotación | `body.ts` pasa a un Rigidbody; las piezas, a mallas exportadas |
| `src/game` | Bucle de juego, combate, definitivas, puertos y enemigos | Se porta la lógica, no el código |
| `src/render`, `src/world` | Mar, cielo, niebla, islas y puertos | Se rehace con URP |
| `src/ui` | Libro del puerto, carta, gráfico y HUD | Se rehace con UI Toolkit |

El equilibrio se toca con cuatro números de `src/core/config.ts`: `GOLD_RATE` (ritmo de toda la partida), `ENEMY_DMG` (daño enemigo en general), `DANGER` (daño extra de cada mar) y `CLASH` (lo que duran las batallas entre barcos de la IA).

## Hecho con

[Three.js](https://threejs.org/), [Vite](https://vite.dev/) y las letras [Grenze y Grenze Gotisch](https://github.com/Omnibus-Type/Grenze) de Omnibus-Type.
