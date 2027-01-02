# Randomizer de TFT, Valorant y Smash

Web para sortear qué tiene que jugar cada uno en Teamfight Tactics (hasta 8 amigos) o Valorant (hasta 10, en partida normal o Swiftplay), con salas en vivo.

**Jugar:** https://hydrarsw.github.io/tft-randomizer/

## Cómo se juega

1. Uno crea la sala y comparte el enlace o el código. Con el enlace se entra directo y nadie necesita cuenta.
2. El anfitrión elige juego, dificultad, condiciones por jugador, cambios y tipos de condición, y reparte.
3. Todos ven sus condiciones y las de los demás. Al terminar la partida, cada quien marca lo que cumplió y su puesto, o si ganó.
4. El anfitrión cierra la ronda, se suman los puntos y se reparte otra.

| Dificultad | Puntos |
| --- | --- |
| Fácil | 2 |
| Media | 3 |
| Difícil | 5 |
| Locura | 8 |
| Snitch (imposible) | 100 |

El imposible es la snitch dorada: sale una por ronda, igual para todos, y quien la atrape gana la ronda y la cierra al instante. Se puede apagar en las reglas. El anfitrión puede reabrir la última ronda.

La partida dura 3, 5, 7 o 10 rondas, o sin límite. Al final sale el podio; si hay empate en puntos, gana quien cumplió más condiciones, y si siguen iguales se puede jugar una ronda de desempate.

En TFT, con «Sumar el puesto», el 1.º suma 8 y el 8.º suma 1. En Valorant, ganar suma 5. Las marcas son de confianza: el anfitrión puede corregirlas.

## Smash Ultimate

Los 89 personajes con retos propios, por tipo y generales, más retos por movimiento, prohibiciones, objetivos y reglas. Todo está escrito a mano en `src/games/smashFighters.ts`, `smashTexts.ts` y `smash.ts`, con los términos en inglés. No usa imágenes de Nintendo: cada personaje se muestra con su número.

## Repeticiones

Cada navegador recuerda las últimas 400 condiciones que vio salir (`src/domain/memory.ts`). Al repartir se elige la que lleva más tiempo sin salir, y también se separan las que se parecen: mismo agente, misma arma o misma familia, como las de jugar sin sonido. Las dificultades son Chill, Normal, Caos e Infierno (solo Locura).

## Datos

**TFT.** Los traits, umbrales y campeones salen de [lolbuilds](https://github.com/HydraRsw/lolbuilds), que los renueva cada 3 horas. Cuando esos datos pasen a un set nuevo, esta web también. La dificultad de cada umbral se calcula con la frecuencia con que se alcanza en partidas reales.

**Valorant.** Agentes y armas salen de [valorant-api.com](https://valorant-api.com), que se actualiza con cada parche. De ahí sale también la tecla que se muestra junto a cada habilidad (C, Q, E o X). Con «No lo tengo» se cambia un agente sin gastar cambios y no vuelve a salir.

Si una fuente no responde se usa la copia de `public/data` (se renueva con `npm run snapshot`).

Las reglas y objetivos escritos a mano están en `src/games/tftFeats.ts` y `src/games/valorantTexts.ts` (los retos con armas, en `src/games/weaponChallenges.ts`); lo que cambia en Swiftplay, en `src/games/swiftplayTexts.ts`. Para añadir otro juego, crea su motor en `src/games` y regístralo en `src/games/index.ts`.

## Salas

GitHub Pages solo sirve archivos, así que los mensajes pasan por dos servidores MQTT públicos y gratuitos (`src/config.ts`), usados a la vez por si uno falla. Todo va cifrado con una clave que sale del código de la sala. Quien tenga el código puede leer y modificar la sala. Las salas se borran tras 7 días sin cambios.

Para usar un servidor propio, compila con `VITE_BROKERS=wss://mi-servidor/mqtt`.

## Desarrollo

```
npm install
npm run dev
npm test
npm run build
```

Para probar con dos jugadores en el mismo navegador, abre la segunda pestaña con `?perfil=2`.

Cada push a `main` publica en GitHub Pages. Las páginas abiertas miran `version.json` cada 2 minutos y se recargan solas.

Proyecto de fans, sin relación con Riot Games.
