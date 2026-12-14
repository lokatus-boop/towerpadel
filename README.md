# TowerPádel 🎾

Tower defense con temática de pádel. Ficha jugadores (caricaturizados), colócalos junto al pasillo y mejora sus golpes para que ninguna bola llegue a tu cristal de fondo. Recorre el circuito mundial inspirado en los torneos oficiales de la FIP: del FIP Bronze al Mundial, pasando por P2, P1, Majors y Finales.

Funciona en **web**, **Windows** (Electron) y **Android** (Capacitor) con el mismo código (Phaser 3 + TypeScript + Vite). Todo el arte y el sonido se generan por código: no hay imágenes ni audios externos.

**Jugar en el navegador:** https://lokatus-boop.github.io/towerpadel/

## Modos de juego

| Modo | Descripción |
| --- | --- |
| **Circuito mundial** | 15 torneos encadenados. Cada victoria (1 a 3 estrellas según las vidas que conserves) suma puntos de ranking y desbloquea el siguiente torneo y nuevos jugadores. |
| **Pachanga infinita** | Olas sin fin en cualquier sede desbloqueada. Jefe cada 10 rondas. Se guarda tu récord por sede. |
| **Jugadores y golpes** | Fichas de todos los jugadores, sus rutas de golpes y las bolas rivales. |
| **Dificultad** | Amateur (25 vidas, bolas más débiles), Profesional (20) o Leyenda (10 vidas, bolas más duras). |

Durante la partida: velocidad x1/x2/x3, pausa ("tiempo muerto"), lanzar la siguiente ola antes de tiempo (con bonus), modo automático de olas y prioridad de objetivo por jugador (primera, última, más fuerte, cercana). En PC: `Espacio` lanza ola, `Esc` cancela/pausa y `Mayús` mantiene el fichaje para colocar varios iguales.

## El circuito

| # | Categoría | Sede | Puntos |
| --- | --- | --- | --- |
| 1 | FIP Bronze | Alicante | 50 |
| 2 | FIP Silver | Oporto | 100 |
| 3 | FIP Gold | Shanghái | 200 |
| 4 | FIP Platinum | Marsella | 300 |
| 5 | P2 | Gijón | 500 |
| 6 | P2 | Cancún | 500 |
| 7 | P1 | Riad | 1000 |
| 8 | P1 | Miami | 1000 |
| 9 | P1 | Buenos Aires | 1000 |
| 10 | Major | Roma | 2000 |
| 11 | P1 | Valencia | 1000 |
| 12 | Major | París | 2000 |
| 13 | Major | Acapulco | 2000 |
| 14 | Finales | Top 8 del año | 1500 |
| 15 | Mundial FIP | Selecciones | 2500 |

Las olas tienen nombre de ronda (Previas, Dieciseisavos, Octavos, Cuartos, Semifinal y FINAL). Los Majors, las Finales y el Mundial terminan con el jefe **Lanzabolas 3000**.

## Jugadores (torres)

| Jugador | Rol | Se ficha en |
| --- | --- | --- |
| Agus Tapón, *El Ilusionista* | Todoterreno de cadencia alta | Desde el inicio |
| Fede Chinchetto, *La Muralla* | Frena las bolas | Desde el inicio |
| Arturo Conejo, *El Cañón* | Remate de largo alcance | FIP Silver |
| Paula Josemariposa, *La Mariposa* | Varios objetivos a la vez | FIP Gold |
| Ale Galante, *El Galáctico* | Daño en área | FIP Platinum |
| Ari Sanchoz, *La Rebotadora* | Rebotes en cadena | P2 Gijón |
| Paquito Navajo, *El Showman* | Monedas extra y críticos | P2 Cancún |
| Fernando Bellotaguín, *El Eterno* | Aura de apoyo a compañeros | P1 Riad |

Cada jugador tiene **dos rutas de 4 golpes** (máximo 6 golpes en total). Los golpes son las mejoras: derecha, revés, volea, chiquita, dejada, globo, bajada de pared, bandeja, víbora, remate, smash, rulo, gancho, cuchilla, salida de pared, contrapared, por 3 y por 4, cada uno con su efecto (más daño, cadencia, alcance, frenado, área, rebotes, críticos, veneno, empuje hacia atrás, atravesar blindaje…).

## Bolas rivales

Bola de entreno, bola recién abierta (rápida), bola de plomo (blindada), bola racimo (se divide), bola con efecto (se regenera), bola gigante y el jefe Lanzabolas 3000.

## Desarrollo

```bash
npm install
npm run dev          # servidor de desarrollo
npm run build        # build web en dist/
```

### Windows

```bash
npm run electron     # probar en ventana de escritorio
npm run dist:win     # instalador y portable .exe en release/ (mejor desde Windows)
```

### Android

Requiere Android Studio / SDK y Java 21.

```bash
npm run android:sync # build web + copia a android/
npm run android:open # abre el proyecto en Android Studio
# o bien: cd android && ./gradlew assembleDebug
```

### Builds automáticas

GitHub Actions compila en cada push y PR (pestaña *Actions*):

- `towerpadel-web`: la web lista para subir a cualquier hosting.
- `towerpadel-windows`: instalador y versión portable `.exe`.
- `towerpadel-android`: APK de depuración instalable.

Al crear una etiqueta `v*` (por ejemplo `v1.0.0`) se publica una *Release* con los tres archivos. Cada push a `main` actualiza la web en la rama `gh-pages` (GitHub Pages).

## Aviso

Juego de parodia sin afiliación con la FIP, Premier Padel ni ningún jugador. Los nombres están caricaturizados, el aspecto de los personajes es inventado y no se usan logos ni marcas.

Licencia MIT.
