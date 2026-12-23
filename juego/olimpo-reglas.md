# Olimpo de los Dioses — reglas

**Estado del documento: ABIERTO.** No se programa ninguna mecánica nueva hasta que
la lista de bloqueos (sección 12) esté vacía.

Cómo se usa: cada regla tiene un número. Una regla solo pasa a **CERRADA** cuando
el diseñador lo confirma con esas palabras. **PROPUESTA** es una regla escrita por
mí esperando el sí. **ABIERTA** es que todavía no hay decisión.

Marcas: `[CERRADA]` · `[PROPUESTA]` · `[ABIERTA]`

---

## 1. Identidad y linaje

- **R1 [CERRADA]** Hay **5 dioses** en el juego.
- **R2 [CERRADA]** Cada jugador es descendiente de uno de los 5 dioses. Puede
  tener o no «hermanos» (otros jugadores del mismo dios).
- **R3 [CERRADA]** Cada dios tiene una **insignia compartida**, que vive fuera de
  los objetos de la matriz para no regalar casillas de entrada.
- **R4 [CERRADA]** Al empezar, cada uno elige farol: llevar su **insignia real** o
  una **falsa de otro dios**.
- **R5 [CERRADA, revisada]** Los dioses se reparten **en clanes** al empezar y
  nadie elige, para que no haya negociación en el vestíbulo. Los asientos se
  juntan en grupos de hermanos —de dos o de tres— y cada grupo recibe **un dios
  distinto**. Nadie se queda sin hermanos: si la mesa es impar, el sobrante se
  mete en una pareja para hacer un trío. Con cuatro jugadores salen dos parejas;
  con seis, tres parejas; con cinco, una pareja y un trío.
  - **Nunca hay un dios por cabeza, y siempre sobran dioses sin mesa** (cinco
    dioses como mucho para cuatro clanes): por eso no se puede deducir un
    linaje contando insignias. Sin esto, con cinco jugadores ver dos faroles
    iguales delataría a un mentiroso, y con cuatro se sabría que uno de los
    dioses no está. Una insignia falsa del dios que no juega no se desmiente
    contando: hace falta el Cristal (R45).
  - El número de clanes y qué dioses han quedado fuera **no se publican**.
  - La **Sala del Dios** gana sentido: cada clan tiene con quién reunirse, y
    con dos jugadores no hay clan, que es lo único que deja misterio en un
    duelo.
- **R6 [CERRADA, revisada]** Tener hermanos **no da ni quita nada mecánico**: comparten
  linaje e insignia y cada uno juega a lo suyo. No comparten cuaderno, ni pistas,
  ni cofres, y cada uno valida por su cuenta. Lo único que **sí** da la casa es
  **la doble entrada** de R116: llevar la insignia propia abre una sala más al
  día. Nada más se comparte. Lo único que comparten es el farol:
  dos personas con la misma insignia son dos sospechosos en vez de uno.
- **R7 [CERRADA]** La insignia falsa **solo engaña**: no se activa en ninguna
  sala ni tiene efecto mecánico. El Cristal Revelador sirve para desenmascararla,
  y la mentira no cuesta más que quedar en evidencia.
- **R78 [CERRADA]** El **farol se enciende antes del día 1**: la mesa abre en
  una fase de reparto en la que cada uno elige su insignia —la suya o la de otro
  dios— sin turnos ni orden, y no hay salas hasta que la han encendido todos.
  Lo que ve la mesa es la insignia que llevas puesta; de quién desciendes de
  verdad no se publica nunca, solo lo sabe tu linaje (y quien lo averigüe con el
  Cristal, R45). Si alguien abandona antes de encenderla, su hueco no bloquea a
  los demás.
- **R79 [CERRADA, revisada por R121]** El farol **no se cambia**: la insignia
  que enciendes en el reparto (R78) es la que llevas **toda la partida**. Antes
  se podía cambiar una vez al día, al comienzo del turno y sin gastar la jugada;
  se retiró porque deshacía las casas cada mañana (R121). La insignia no toca el
  linaje: cuando llegue la validación final (R57/R58), allí se reclama el
  linaje, no el farol.
- **R80 [CERRADA, revisada]** Por ahora **la insignia no cuenta para salir**:
  la puerta del Olimpo mira solo la tabla, no el farol. Se puede presentar y
  ganar llevando una insignia ajena. La versión anterior —pedir la insignia
  real— queda aparcada hasta que se cierre el cambio de insignia (R121). Si
  vuelve, se comprueba en el botón **Salir del Olimpo**, antes de los altares.

## 2. La matriz (acertijo de Einstein)

- **R8 [CERRADA]** La matriz es un **cuadro de lógica tipo acertijo de Einstein
  (zebra puzzle)**: 5 posiciones × 5 categorías, cada categoría con 5 valores, y
  una única tabla solución. No es un tablero de 25 casillas con 5 dioses sueltos.
- **R9 [CERRADA]** Las **cinco categorías** son las que ya usa el generador
  (`matriz.js`), y no queda ninguna por inventar:
  - **Dios** — cinco fijos, uno por altar: Zeus, Atenea, Ares, Afrodita y Hades.
    Fijos porque la insignia de cada dios es la misma en toda la instalación.
  - **Objeto**, **Criatura**, **Vigilia** y **Poder** — cada una con un **fondo
    de valores** del que se **sortean cinco por partida**: 12 objetos (Rayo,
    Égida, Lanza, Yelmo, Cinturón, Cetro, Tridente, Arco, Lira, Sandalias
    aladas, Cornucopia, Balanza), 12 criaturas (Pegaso, Fénix, Cerbero, Hidra,
    Grifo, Quimera, Minotauro, Sirena, Cíclope, Esfinge, Jabalí, Cuervo),
    8 vigilias (Alba, Prima, Tercia, Sexta, Nona, Vísperas, Ocaso, Medianoche) y
    10 poderes (Vuelo, Fuerza, Invisibilidad, Curación, Profecía, Metamorfosis,
    Tormenta, Sombra, Luz, Fuego).
  - El fondo es más grande que cinco a propósito: cuanto menos se repitan los
    valores entre partidas, menos se parece una mesa a la anterior. Cada valor
    lleva su artículo en el fondo, para que las pistas se lean en castellano.
- **R10 [CERRADA]** La **combinación ganadora** que se presenta en la Sala Final
  es la **tabla entera (25 casillas)**: el Einstein estricto (opción B). Cada
  celda cuenta: el altar, y qué dios, objeto, criatura, vigilia y poder tiene.
- **R11 [CERRADA]** El puzle es **el mismo para todos** los jugadores de la mesa:
  un cuadro por partida, compartido. Así se puede comparar, auditar y discutir
  pista a pista. El secreto no está en el cuadro, sino en qué pista tiene cada
  uno y qué cofre ha abierto.
- **R12 [REVISADA]** Cada dios aparece **al menos una vez** en las pistas. Exigir
  más apariciones no es del puzle, es decoración que cuesta pistas: con 1 por
  dios la tabla se cierra en **13–16 pistas** (mediana 14); con 2, en 16–19;
  con 3, en 20–24. Lo que importa es que ningún linaje quede sin nombrar.

## 3. Pistas, cofres y llaves

- **R13 [CERRADA]** Hay **tantos cofres como pistas** (14–17, R66): un cofre por
  pista, ni uno más. El 12 estaba atado a la versión del puzle que preguntaba una
  sola fila (R16).
- **R14 [CERRADA]** Hay **tantas llaves como cofres**, emparejadas por número: la
  llave 7 abre el cofre 7 y solo ese. Un cofre cerrado no entrega nada; abierto
  con su llave, entrega **su** pista (R15). La cadena es cerrada:
  **una llave = un cofre = una pista**. La **llave de sala**, que abre una sala
  premium (R88), es otra cosa y se compra (R87).
- **R15 [CERRADA]** Abrir un cofre con su llave entrega **la pista real**. La
  pista de cofre es 100 % verdadera.
- **R16 [CERRADA]** Con la tabla entera, la cifra ronda las **15 pistas**, igual
  que el original (**15–17** medidas con el perfil R68, mediana 16). No hay 10 + 2:
  el 12 salía de una versión del puzle que solo preguntaba una fila.
- **R17 [CERRADA, revisada]** **No hay pistas redundantes.** Cada una de las
  14–17 es necesaria: quitar cualquiera rompe la unicidad (medido, R67). Un cofre
  perdido es una pista perdida hasta el amanecer siguiente (R81): no hay red en
  el mismo día.
- **R18 [CERRADA, revisada]** Consecuencia de R17: no se promete que con 10
  cofres se resuelva nada. Cada jugador tiene acceso a **todas** las pistas de
  la matriz; el que no llegue a cogerlas juega con menos información que los
  demás, y eso es el juego. Con el reparto diario (R81) lo perdido es
  **temporal**: lo robado y lo que no llegaste a coger vuelven a estar sobre la
  mesa al amanecer.
- **R19 [CERRADA, revisada]** Si se pierde la llave antes de abrir el cofre,
  **el cofre queda cerrado**: no se abre, no entrega su pista. Sigue cerrado
  hasta que su llave vuelva a estar sobre la mesa al amanecer (R81), o hasta que
  se la robes a alguien que la tenga (R20).
- **R20 [CERRADA, revisada]** Por la noche **sí se pueden robar cofres cerrados
  y llaves**. Un cofre ya abierto no vale nada (su pista ya está copiada en el
  cuaderno de quien lo abrió), y lo copiado no se roba: se roba lo que aún está
  en la mesa o en una bolsa.
- **R111 [CERRADA, revisada]** Un cofre perdido se lleva su pista, **pero al
  amanecer siguiente el juego entero vuelve a la mesa** (R81) y esa pista se
  puede volver a coger. Dentro de un mismo cuaderno no hay copias simultáneas
  (R17 sigue en pie): la misma pista no está dos veces a la vez en tus manos.
  Entre jugadores sí las hay, y así tiene que ser (R81).
- **R112 [CERRADA, revisada]** El **mapa de la partida se echa una vez**, con
  la semilla del cuadro, y **no se mueve**: cada caja, cada llave, cada montón
  de dracmas y cada escondite viven siempre en la misma sala. Cada amanecer se
  vuelve a volcar **el juego completo** sobre ese mismo mapa —dé igual quién
  tenga qué guardado en su cabaña—, así que lo que ayer estaba en el Pozo vuelve
  a estar en el Pozo. Lo único que cambia de un día a otro son los **tipos**
  (R91) y las franjas del pulso.
  - Volver a una sala tiene sentido: si ayer le faltaba una caja, hoy sigue
    siendo la sala de esa caja.
- **R81 [CERRADA]** Hay que separar dos cosas, que es donde está el juego:

  **El reparto del día** — uno y compartido. Cada amanecer vuelve el juego
  completo —todos los cofres y todas las llaves— a su mapa de siempre (R112).
  Todos juegan sobre ese mismo reparto.
  - **Si otro lo coge antes que tú**, ese cofre o esa llave ya no están en la
    mesa ese día y no los encuentras: te toca esperar al amanecer siguiente o
    robarlos (R20). La escasez es **del día**, no de la partida.
  - **Tu colección** — la tuya y de nadie más. Lo que llevas encima o ya has
    abierto **no se te vuelve a ofrecer**: nunca ves dos cajas rojas ni dos
    llaves iguales, y una caja tuya no te aparece en una sala.
  - **Nada se pierde para siempre**: al amanecer el juego completo vuelve a la
    mesa aunque tú tengas media docena en el estante. Tu caja roja está en tu
    cabaña y la misma caja roja puede estar otra vez en una sala para quien no
    la tenga: cada uno tiene que poder cerrar la matriz (R11).
  - R17 y R111 se cumplen **dentro de cada cuaderno**: un jugador no recibe dos
    veces la misma pista. Entre jugadores sí hay copias, y así tiene que ser.
  - **Lo robado vuelve**: lo que pierdes de noche sale de tu bolsa, pero mañana
    está otra vez sobre la mesa (R81). El ladrón se lo queda solo si él no lo
    tenía (R42): robar sirve, sobre todo, para **no esperar al amanecer**.
- **R82 [CERRADA]** **Se recoge entrando**: en su turno, cada jugador elige
  una sala y se lleva lo que hay en ella (R27 decide el orden si algo no cupiera
  o si se pone tope). No hay cuota por jornada: unas veces se coge todo el botín
  y otras la mitad, según a dónde se entre y cuánto se pueda pagar.
- **R83 [CERRADA]** La **bolsa**: lo cogido se lleva encima todo el día y es
  lo único robable esa noche (R20). Si amanece en tu poder, pasa al **estante de
  tu cabaña**, que es seguro: a partir de ahí nadie te lo quita. La cabaña es
  además donde viven las investigaciones (R52).
- **R84 [CERRADA]** **Abrir no gasta turno**: con el cofre y **su** llave
  (mismo número, R14) puedes abrirlo en cualquier momento, también mientras
  otros eligen sala. Abrir entrega la pista al cuaderno y aparta cofre y llave a
  **usados**: ya no se pueden abrir más, pero siguen en el arcón y sirven para
  forjar. Si vuelves a conseguir ese mismo cofre o llave, la copia nueva se
  queda en el arcón como una pieza más. Si ya tienes el augurio de ese número
  por otra vía (el padre, una recompensa), el cofre **no se puede abrir**
  aunque tengas su cofre y su llave: se quedan en el arcón para forjar.
  **Forjar** cambia dos piezas iguales o tres distintas por una pieza que falte
  de esa clase, y cuesta **2 dracmas**.
- **R85 [CERRADA]** Las llaves de cofre salen **solo del reparto del amanecer**
  (R81): no se compran, no se ganan, no se fabrican. La cadena sigue cerrada
  —una llave = un cofre = una pista (R14)— y lo único que se compra son llaves de
  sala (R87).
- **R21 [CERRADA]** Familias permitidas: **igualdad** (mismo altar),
  **adyacencia** (altares vecinos), **orden inmediato** («justo a la derecha
  de») y **posición absoluta** («ocupa el altar III»). Nada de filas ni columnas:
  el tablero es una sola fila de cinco altares. **Cada partida lleva al menos una
  posición absoluta**, para que siempre haya por dónde arrancar.
- **R22 [CERRADA, revisada]** Se admiten negativas, pero **solo dos formas** y
  **solo si hacen el trabajo de una positiva**: «X no ocupa el altar N» y «X e Y
  no comparten altar» («a Zeus no le acompaña el Cuervo»). Nada de «no está junto
  a» ni de «no está a la derecha de»: esas se leen al revés. Nunca se añaden de
  más: se prueban **sustituyendo** una pista del cuadro y solo se quedan si el
  cuadro sigue resolviéndose en cascada (R75) y no deja a ningún dios sin pista
  (R12). **Máximo 2 por partida.** Medido sobre 60 partidas: 7 sin ninguna, 17
  con una, 36 con dos; las 60 siguieron en cascada, 13–17 pistas. Antes de
  admitirlas se midió que en 12 de 14 posiciones una negativa no puede sustituir
  a una positiva: por eso no engordan el número de cofres, solo dan variedad
  cuando caben.

## 4. Economía: dracmas, orden y salas

- **R23 [CERRADA]** La moneda son los **dracmas**.
- **R24 [CERRADA, revisada]** El acceso a habitaciones sigue un **orden
  rotatorio** y cuesta un **precio fijo por puerta**, que no cambia en toda la
  partida: seis puertas de pago a **5, 3, 3, 3, 2 y 1 dracma** (R113). Los
  **asientos se barajan al empezar la partida** —nadie abre por ser el
  anfitrión— y desde ahí el orden rota un puesto cada amanecer.
- **R25 [CERRADA]** Si no alcanzas el coste de la sala cara, eliges una que puedas
  pagar.
- **R26 [CERRADA]** Ahorrar dracmas permite entrar más adelante en salas con
  mejores recompensas.
- **R27 [CERRADA]** Al registrar la sala, **priorizas** qué te llevas, en este
  orden de preferencia: `[Cajas/Cofres] [Sobres/Llaves] [Dracmas] [Objetos]`.
- **R28 [CERRADA, revisada]** **Todas las que te dejen coger.** En una sala de
  búsqueda eso son **tres de los cinco escondites** (R92); en un **pulso
  ganado**, la sala entera (R93); en un pulso fallido, **la mitad de lo que hay,
  hacia abajo** (cinco cosas son dos), y ahí manda el orden de R27. Ya no hay «todo sin más»: el tope de la búsqueda es
  cuántos escondites alcanzas a registrar, no cuánto cabe.
- **R29 [CERRADA, revisada]** **Doce salas, seis abiertas y seis de pago**
  (R88), y una entrada por jugador y turno —**dos** si es tu casa (R116)—. Como no se pueden abrir todas, cada jornada
  se lleva lo que se lleva, y las que nadie abre devuelven su botín al reparto
  del amanecer siguiente.
- **R30 [CERRADA]** Los dracmas **salen de las salas** (R27 los pone terceros
  en la prioridad). El ingreso fijo de 3 al amanecer desaparece: si no entras en
  ninguna sala, no cobras.
- **R31 [CERRADA, revisada]** **De la sala no se anuncia nada**: desde fuera
  todas se ven igual. Ni el tipo (R90), ni lo que hay dentro, ni cuántas cosas.
  Lo único que se sabe es **lo que cuesta entrar** (R25), porque sin eso no hay
  apuesta posible. Lo que orienta la elección es el **pergamino del día** (R96),
  no un cartel en la puerta.

## 5. Sala del Dios (cierre de día)

- **R32 [CERRADA]** Al cerrar el día hay reunión de linaje o alianza en la sala de
  tu dios.
- **R33 [CERRADA]** Regla base **obligatoria**: (1) compartir 1 pista obtenida
  durante el día; (2) decir dónde vas a dormir / esconderte esa noche.
- **R34 [CERRADA]** Excepciones por objetos: **enmascarar/ocultar pista** evita
  compartir o enmascara su verdad; **cubrir escondite** evita revelar dónde duermes.
- **R35 [CERRADA]** Toda pista recibida de otro jugador **guarda su autor** para
  poder auditarla después.
- **R36 [CERRADA, revisada]** La comparecencia es **simultánea y secreta**, como la noche
  (R64): cada uno confirma en secreto qué comparte y dónde duerme, y **se revela
  todo de golpe** al cerrar la fase. Nadie puede esperar a ver qué dicen los
  demás, así que no hay ventaja por hablar el último.
  - **Revisada por R118:** esto vale para **las pistas**. Lo que pasa a decirse
    **en orden de asiento y en público** es solo **dónde duerme cada uno**; ahí
    el último sí oye todas las camas.
- **R37 [CERRADA]** **Mentir es libre y gratis.** La pista va firmada con su
  autor (R35) y quien la usa asume el riesgo: no hay juez en la mesa ni coste
  inmediato. El precio llega donde tiene que llegar, en la validación final si
  la combinación falla por una pista falsa (R58), y el Cristal (R45) existe para
  no fiarse a ciegas. **Enmascarar pista** (R34, R46) sigue teniendo sentido:
  permite callar la verdad sin que se note que callas.
- **R38 [CERRADA]** Quien llega a la Sala **sin ninguna pista que compartir lo
  dice y no paga nada**: el juego ya le castiga con información, y una
  penalización encima sería castigar dos veces lo mismo. Sigue obligado a decir
  dónde duerme (R33), salvo que gaste **Cubrir escondite** (R34). Callar sin
  tener nada y callar teniendo algo no son lo mismo: lo primero es la verdad, lo
  segundo es mentir por omisión y cae en R37.

## 6. Noche

- **R39 [CERRADA]** Cada semidiós elige dónde esconderse en el Olimpo.
- **R40 [CERRADA]** Quien tenga las **Manos** de ladrón puede ejecutar un robo en
  función de dónde se escondan los demás y de lo dicho o callado en la Sala.
- **R41 [CERRADA, revisada]** Los **escondites no son las salas del día**: de
  noche se duerme en el **campamento de los semidioses**, que es otro sitio
  dentro del Olimpo. Su plano se ve **desde arriba**, **cuadrado**, con las
  casetas alrededor de un patio; las salas donde se busca no aparecen en él.
  Cada uno elige su caseta **en secreto** en el tramo 5 (R86); el plano no
  enciende a nadie y solo se sabe dónde duerme quien lo ha dicho en la Sala del
  Dios (R33) o no lo ha cubierto (R34). **La excepción es el farsante**, que
  elige a la vista y se sabe dónde duerme (R122).
- **R42 [CERRADA, revisada]** El ladrón se lleva **una sola cosa por noche, y la elige él**
  —cofre, llave, dracmas u objeto— de entre lo que lleve encima el robado. No
  hereda la prioridad de R27: R27 es para registrar salas, no para robar.
  - **Revisada por R117:** esta es la regla del ladrón de las **Manos**. El
    **farsante** roba de otra manera: por casetas y una cosa por cabeza.
- **R43 [CERRADA]** Si se equivoca de escondite **no roba y queda expuesto**: al
  amanecer se sabe que estuvo allí. Pierde la noche y la cara; las Manos ya se
  han gastado al usarlas.
- **R44 [CERRADA, revisada]** Las Manos son de **un solo uso**: se gastan al
  usarlas. Hay que usarlas antes de elegir caseta y habilitan el robo **solo
  esa noche**; al amanecer el permiso se desactiva. Hay **un solo par** en la
  mesa: si se pierde —se lo roban, se queda sin él— no hay otro.

## 7. Objetos

- **R45 [CERRADA]** **Cristal Revelador**: comprueba en secreto el linaje o la
  insignia real de otro jugador sin que se entere.
- **R46 [CERRADA]** **Enmascarar pista** y **Cubrir escondite** son objetos de la
  Sala del Dios.
- **R47 [CERRADA]** **Manos** de ladrón: objeto de un solo uso que habilita el
  robo nocturno de esa noche. Se usa antes de elegir caseta y se gasta (R44).
- **R48 [CERRADA]** Los objetos **se gastan al usarlos**, y hay **una sola copia
  de cada uno** por partida. Las Manos también se gastan (R44).
- **R49 [CERRADA]** El Cristal **pregunta una cosa**: quien lo usa elige si mira
  el **linaje real** o la **insignia real**, y ve solo eso. El espiado **no
  recibe aviso**: si quiere saber que lo han mirado, tendrá que deducirlo.
- **R50 [CERRADA]** Los objetos **se pueden robar** por la noche (R42) y
  **regalar** de día, pero **no se venden ni se compran**: los dracmas no compran
  objetos, y un objeto no se cambia por dinero.

## 8. Deducción y cuaderno

- **R51 [CERRADA]** Pista de caja = **100 % verdadera**. Pista de jugador =
  **puede ser falsa** y lleva etiqueta del autor.
- **R52 [CERRADA]** Cada jugador tiene su sitio para elucubrar con la matriz (su
  habitación / su cuaderno).
- **R53 [CERRADA]** El cuaderno es **privado**, pero se puede **enseñar una
  parte** —una casilla, una fila, una pista— para negociar. Enseñar es una
  elección y puede ser a medias: nadie está obligado a abrirlo entero.
- **R54 [CERRADA]** La herramienta del cuaderno **solo guarda notas**: no aplica
  la pista ni descarta casillas por su cuenta. El jugador **tacha a mano** lo que
  deduce. La deducción es el juego; el cuaderno es papel, no calculadora.

## 9. Movimiento por el hotel

- **R55 [CERRADA, revisada]** Hay **plano del hotel** para el día —el de las
  doce salas— y **plano del campamento** para la noche (R41): son dos sitios
  distintos. **Moverse es libre**: pasar de una sala a otra no cuesta turno ni
  dracmas. Lo que gasta el turno es **entrar y registrar** (R27, R82).
- **R56 [CERRADA]** **Ni espiar ni bloquear**: no se puede uno asomar a una sala
  ni cerrarle la puerta a nadie. Moverse sirve solo para elegir a qué sala se
  entra. Con R31 —de la sala no se anuncia nada— el día se juega con lo que se
  recoge, no con lo que se ve.

## 10. Sala Final y final de partida

- **R57 [CERRADA, revisada por R124]** Se acude a la Sala Final y se presenta la combinación ganadora
  para el reconocimiento del linaje. En el motor es el botón **Salir del Olimpo**,
  que ahora está en la pestaña **Altares**, debajo de la tabla. Comprueba la tabla
  entera —los cinco altares y sus cinco categorías— y no gasta jugada. La insignia
  no se comprueba (R80).
- **R57b [CERRADA, revisada por R124]** La salida se pide **en el Olimpo**, no dentro de
  una sala. El botón **solo aparece cuando tienes todos los augurios** (todas
  las pistas del cuadro en el cuaderno); si falta alguno, no se muestra. Con
  todos los augurios, la vista del Olimpo se queda **sin salas ni botón de
  pruebas**: solo el mapa con las insignias, un aviso y la crónica. Si la tabla
  no está completa, el botón no deja presentarla.
- **R58 [CERRADA, revisada por R124]** Acierto = sales del Olimpo. Fallo = no sales y
  sumas **2 minutos** a tu tiempo final. Puedes intentarlo las veces que quieras.
- **R59 [RETIRADA por R124]** Fallar la validación ya no cuesta dos días: en la
  recta final cada fallo suma **2 minutos** al tiempo final. Solo cuenta el acierto;
  el cronómetro no se reinicia.
- **R60 [CERRADA, revisada por R124]** **No hay número fijo de jornadas**: la partida
  dura hasta que alguien completa todos los augurios. Entonces la partida se para
  y empieza la recta final (R124).
- **R61 [RETIRADA por R124]** Ya no gana solo el primero que valida. Gana quien
  obtiene la mejor puntuación total en la recta final (R124); la partida termina
  cuando todos aciertan.

### R124 [CERRADA] La recta final

- **Se activa sola** cuando alguien consigue todos los augurios. La partida se
  para: no hay más salas ni turnos. Todos reciben automáticamente todos los
  augurios que les faltaban, con aviso privado. Nadie ve sus augurios hasta que
  empieza su cuenta atrás.
- **Empezar.** En la pestaña Altares sale un modal bloqueante: «Va a comenzar
  tu cuenta atrás para resolver los altares. ¿Quieres empezar ya?». Con «Empezar ya»
  arranca el cronómetro de ese jugador; el modal no se puede cerrar sin empezar.
  El que consiguió todos los augurios ve un texto propio, y también tiene su botón
  de empezar. Con la cuenta atrás empezada, el menú de abajo solo tiene Augurios,
  Altares y la insignia en el centro (sin pulsar).
- **Intentos.** El botón «Salir del Olimpo» está debajo de los altares. Se puede
  fallar las veces que se quiera; cada fallo suma **2 minutos** al tiempo final.
  El tiempo es desde que pulsa «Empezar» hasta que acierta; solo cuenta el
  acierto. No hay castigo de días.
- **Puntuación.** Total = velocidad + augurios. La velocidad vale hasta 60: el
  más rápido se lleva los 60 enteros y el resto en proporción (60 × tiempo del
  más rápido ÷ su tiempo). Los augurios valen hasta 40, en proporción a los que
  tenía cada uno cuando se paró la partida (40 × sus augurios ÷ total). Se ve el
  desglose en la pantalla de resultados.
- **Final.** Según van acertando, cada uno ve la pantalla de resultados con la
  lista ordenada por total. Cuando aciertan todos, la lista marca al ganador. Ya
  no hay modal de ganador: se ve en la lista.

## 11. Plataforma (ya implementado)

- **R62 [CERRADA]** El juego es un módulo de Madrigueras (`id: olimpo`) con
  selector, crear/unirse por código, vestíbulo, mesa, final y revancha.
- **R63 [CERRADA]** Avisos de «te toca» y de final de partida, en pantalla y push.
- **R64 [CERRADA]** Las fases simultáneas (Sala del Dios, noche) se resuelven con
  `turno() → null` y confirmación de todos, no por turnos.
- **R65 [PROVISIONAL]** Andamio del día ya funcionando: 9 dracmas, +3 al amanecer,
  sala 3 → 1 cofre, sala 6 → 2 cofres, 4 días, clasificación por cofres. Todo esto
  se sustituye cuando R28–R31 estén cerradas.

---

## 12. Bloqueos: lo que impide seguir

Por orden de dependencia. Sin cerrar el primero no se puede escribir el generador.

1. **R9** — las 5 categorías de la matriz y sus 25 valores.
2. **R10** — qué es exactamente la «combinación ganadora» que se presenta.
3. **R21/R22** — gramática de pistas (familias y si valen las negativas).
4. **R28/R29/R31** — cuántas cosas se llevan por sala y cuántas salas hay.
5. **R42/R43** — qué se lleva el ladrón humano y qué arriesga si falla
   (R41, los escondites, ya está cerrada).
6. **R36** — Sala del Dios simultánea o por turnos.
7. **R59/R60** — penalización y duración de la partida.

Cerrado eso, el resto del documento se puede rellenar sin bloquear código.

### Lo que sigue sin cerrar

Las **24 reglas escritas** se cerraron el 23 de noviembre de 2026 con el sí del
diseñador —R8, R112 (la del mapa fijo de la partida), R28, R29, R30, R31, R60, R64,
R78, R79, R81, R82, R83, R84, R86, R87, R88, R91, R92, R93, R95, R96, R97 y
R100—, así que el juego ya se puede codificar de punta a punta. El mismo día se
resolvieron las preguntas de diseño que quedaban: R9, R36–R38, R42–R44,
R48–R50, R53–R56, R59, R61, R80 y R85.

Quedan **7 reglas**: las dos decisiones de motor que siguen en el aire en la
sección 19 (R114 y R115) y las cinco de siempre. R113 se cerró con el
rediseño de precios de las puertas.

- **Aparcadas a propósito (2).** **R99** (los tipos de sala que vienen después de
  los tres de R90) y **R107** (el catálogo de pactos). No bloquean nada: se
  retoman cuando toque.
- **Sueltas (3).** **R12** (su contenido está medido y en código, pero dice
  `[REVISADA]` a secas, que no es una de las tres marcas), **R65** (andamio
  provisional: desaparece con R28–R31 ya cerradas) y **R67** (`[MEDIDO]`: es la
  medición que sostiene R17, no una regla que cerrar).

## 13. Método canónico de la matriz (investigado)

Fuentes: *Zebra Puzzle* (Wikipedia), *Algorithmically generate a Zebra/Einstein
puzzle* (Codemia), apuntes de Duke CS sobre el zebra puzzle, Rosetta Code.

Lo que dice el canon y nos afecta:

1. **Estructura.** 5 casas × 5 categorías = 25 variables. Cada categoría reparte
   sus 5 valores **exactamente una vez**. La solución es la tabla entera; la
   pregunta clásica es una sola casilla («¿quién tiene la cebra?»).
2. **Tipos de pista canónicos.** Solo cuatro familias:
   igualdad entre categorías («el inglés vive en la casa roja»), posición fija
   («la leche se bebe en la casa del centro»), adyacencia («vive al lado de») y
   orden («la casa verde está **inmediatamente** a la derecha de la blanca»).
   Nada de «N casas a la derecha»: el canon usa el salto inmediato.
3. **Método de generación.** Solución primero, pistas después. Las pistas se
   representan como objetos estructurados y un *solver* de backtracking verifica
   que hay **exactamente una** solución. Después se quitan pistas redundantes
   una a una mientras la unicidad se mantenga.
4. **Cantidad.** El clásico usa **15 pistas para 5 categorías**. Con 10 no se
   puede fijar la tabla entera: matemáticamente no llega.
5. **Calidad humana.** El canon avisa de que una matriz única puede ser un
   desastre para jugar: hay que limitar tipos repetidos, meter alguna ancla y
   equilibrar pistas directas y relacionales.

### Decisión tomada: opción B (tabla entera)

- **Opción A (descartada)** — Validar solo el altar de cada dios (5 casillas).
- **Opción B [ELEGIDA]** — Validar la **tabla entera (25 casillas)**. Es el
  Einstein estricto. Obliga a subir de 10 a **15 pistas esenciales** (R16) y a
  cambiar el reparto de pistas por dios (R12).
- **Opción C (descartada)** — Bajar a 3 categorías para que 10 pistas basten.

Lo que arrastra la B:

- **R66 [CERRADA]** El número lo pone la matriz: **un cofre por pista**, y tantos
  cofres y llaves como pistas pida la tabla. Medido sobre 40 partidas con el
  perfil R68: **15–17 pistas**, mediana **16** (15 el 7,5 %, **16 el 57,5 %**, 17
  el 35 %). Son ~16 cofres por partida, no 12, y **el número no es fijo**: lo pone
  la tabla.
- **R67 [MEDIDO]** Con Einstein estricto **no sobra nada**: quitar una pista
  cualquiera rompe la unicidad (medido en todas las matrices de prueba). Si se
  pierde un cofre, se pierde esa pista. Para tener margen habría que subir a
  ~20–24 pistas, que es exactamente lo que salía con la regla de 3 por dios.
- **R68 [CERRADA, revisada]** El perfil de pistas copia el del Einstein original:
  la **igualdad** es la columna vertebral («a Afrodita le pertenece el Lirio»:
  pega dos categorías y no habla de posiciones, y por eso el jugador cierra
  puertas en vez de encadenar piezas), la **adyacencia** hasta el 30 %, la
  **clavos de posición dos como mucho** —el original usa dos, «el del centro» y
  «el noruego en la primera»; más de dos y el puzle se resuelve a base de decir
  quién está dónde, que es la parte fácil—, **una negativa de casilla y una de
  pareja**, y **«justo a la derecha» queda fuera del repertorio**. El original tiene 53 % igualdad, 27 %
  adyacencia, 13 % posición, 7 % «a la izquierda de» y **cero** «justo a la
  derecha»; el generador produce ahora un perfil parecido, con las dos relaciones nuevas
  dentro (ver R76). Con «justo a la derecha»
  dentro, la cascada de fábrica caía al 8 % y preparar mesa tardaba 2 s; sin
  ella, 25 % y 0,3 s. Queda pendiente, si se quiere, la familia «a la izquierda
  de» (orden sin distancia), que el original usa una vez.

### El margen de los 2 extras (corrección de R17)

El canon **no** tiene pistas redundantes: minimiza. Garantizar que quitando **dos
cualesquiera** sigue habiendo solución única es mucho más fuerte de lo que
parece: obliga a que **cada pista sea deducible de las otras once**. Propuesta
nueva para R17, si te parece:

- R17-bis: quitar **una** pista cualquiera sigue dejando solución única.
- R17-ter: los 2 extras **repiten las dos pistas más frágiles**, para que la
  pérdida de un cofre nunca te deje fuera y la de dos casi nunca.

## 14. Correcciones de nomenclatura

- El cuadro de lógica que inspira la matriz se conoce como **acertijo de Einstein**
  o ***zebra puzzle***. La atribución a Einstein es folclore; la estructura es la
  que vale: 5 posiciones × 5 categorías, una solución única.
- La pregunta clásica del acertijo es **una casilla** («quién tiene la cebra»),
  no la tabla entera. Por eso la opción A de la sección 13 no traiciona el
  original: es su misma forma.
- El juego se llama **Olimpo de los Dioses** (el esquema original lo titulaba «El
  Hotel de los Dioses»; se mantiene Olimpo salvo que se diga lo contrario).

## 15. El cuadro de cada partida

- **R69 [CERRADA]** Cada mesa tiene **su propia tabla y sus propias pistas**. Al
  crearse la mesa se elige una semilla de 32 bits al azar (`crypto`) y de ella
  salen, a la vez, la tabla y las pistas que la cierran. Son espacios distintos:
  ~2,5·10¹⁰ tablas posibles y 4,3·10⁹ semillas, así que dos partidas no repiten
  cuadro ni aunque caigan en la misma tabla (cambian objeto, criatura, vigilia y
  poder de los fondos).
- **R70 [CERRADA]** La semilla se guarda en el estado de la mesa (no se manda al
  cliente). Sirve para reproducir el cuadro al depurar: misma semilla, misma
  partida, texto a texto.
- **R71 [CERRADA]** La **solución no sale nunca del servidor** hasta la
  validación final. `publica()` solo publica el número de pistas de la partida
  (los cofres que hay en total), nunca qué pista va en cada cofre ni qué altar
  ocupa cada dios.
- **R72 [CERRADA]** Si una semilla da un cuadro con demasiadas o demasiado pocas
  pistas, se prueba la siguiente (`semilla + 7919·n`): generar cuesta ~55 ms y
  reintentar sale más barato que aceptar un puzle mal medido. Solo se acepta el
  cuadro si la solución es única.
- **R73 [CERRADA]** El número de pistas **no se fija a mano**: es la salida de «el
  menor conjunto de frases verdaderas que fija *esta* tabla». La tabla son 5
  categorías, cada una una permutación de 5 valores: 120⁵ = 2,49·10¹⁰ tablas
  posibles, unos **34,5 bits** de incógnita. Una pista no vale siempre lo mismo,
  porque una pista no dice «una casilla», dice una relación: «X ocupa el altar
  III» puede arrastrar media columna por descarte o no arrastrar nada, según lo
  que ya esté atado en esa tabla concreta. Medido: **15,9 pistas de media**
  sobre 40 matrices, o sea **2,17 bits por pista**, que es justo lo que vale
  atar dos valores de cinco altares. De ahí la horquilla 13–17: el puzle es el
  mismo, cambia lo bien que se deja atar cada tabla.
- **R74 [CERRADA]** Por eso **está prohibido rellenar hasta un número redondo**.
  Añadir una pista que ya se deduce de las demás no alarga el puzle: lo abarata,
  porque regala al jugador algo que no ha deducido. Si el mínimo de una tabla son
  16, esa partida reparte 16 cofres y 16 llaves; si son 13, reparte 13.
- **R75 [CERRADA]** Toda partida se resuelve **en cascada**: propagando, sin
  suponer nada. Es lo que el jugador vive como «seguir un camino»: cada paso sale
  de lo que ya tiene, y no hay ningún punto donde tenga que probar «¿y si
  estuviera aquí?». Medido antes de la norma, sobre 100 cuadros: solo **19** se
  resolvían así; 31 pedían suponer una casilla, 36 dos, 14 tres y 2 cuatro.
  La norma no se cumple añadiendo pistas —eso subiría a 20 cofres— sino **tirando
  la semilla** hasta que la tabla generada ya sea de cascada: una de cada cuatro
  lo es, y con 30 intentos la probabilidad de no dar con ninguna es de una entre
  cinco mil. Resultado medido sobre 60 partidas: **14–17 pistas**, mediana 15,
  las 60 en cascada, ~270 ms por partida.
- **R76 [CERRADA]** El repertorio queda en **seis relaciones**: mismo altar
  («a Ares le toca la vigilia Tercia»), **al lado** («quien lleva la Balanza ocupa
  un altar contiguo a quien tiene la vigilia Ocaso»), **en algún altar a la
  izquierda de** («Afrodita ocupa un altar a la izquierda de quien tiene la
  vigilia Tercia»), **a dos, tres o cuatro altares de distancia** («quien tiene
  el Grifo está tres altares a la derecha de quien lleva el Rayo»), **negativa de
  casilla** y **negativa de pareja**. «Justo a la derecha» sigue fuera: con una
  sola que entre, la cascada de fábrica cae al 8 %.
  - **Toda pista tiene dueño**, como el original: el dios se nombra («Zeus»,
    «Afrodita») y los demás valores se dicen por quien los tiene —«quien lleva el
    Arco», «quien tiene la vigilia Nona», «quien domina la Tormenta»—. Se acabó
    el «el Yelmo y la vigilia Nona comparten altar», que no tiene sujeto.
  - La **igualdad** es la columna vertebral y tiene **suelo del 45 %**; además el
    minimizador quita primero lo que menos pesa en el original (posición y
    distancia) y deja igualdad y adyacencia para el final. Sin ese suelo la
    igualdad caía al 19 %: con seis familias disponibles, la posición aprieta más
    y se lo come todo.
  - Perfil medido sobre 30 matrices: **igualdad 55 % · adyacencia 13 % ·
    distancia 12 % · posición 7 % · izquierda 7 % · negativas 6 %**. El original
    es 53 / 27 / 13 / 7 / 0. Queda corta la adyacencia (13 contra 27): si se
    quiere subir, se le pone suelo como a la igualdad.
  - Resultado: **13–17 pistas**, mediana 15, cascada de fábrica 63 %, **0,22 s**
    por partida (máx 0,67 s), 30 de 30 partidas en cascada.
- **R77 [CERRADA]** Redacción y ajuste final de las pistas (actualiza las cifras
  de R76).
  - La **vecindad y el orden no nombran el altar**: «quien lleva la Balanza está
    al lado de quien tiene la vigilia Ocaso», «Afrodita está a la izquierda de
    quien tiene la vigilia Tercia». El tablero es una sola fila de cinco altares,
    así que no hay dónde confundirse, y la frase queda como la del original. Sí
    nombran el altar la posición («ocupa el altar III»), la negativa de casilla
    («no ocupa el altar V») y la distancia («tres altares a la derecha»), porque
    sin él no se entienden.
  - **«A la izquierda de» y «a la derecha de» se alternan**: es el mismo hecho
    contado desde el otro lado. Si B está a la derecha de A, también vale decir
    que A está a la izquierda de B. Se reparte mitad y mitad.
  - **Vecindad con lado**: «está justo a la derecha / izquierda de» entra como
    mucho **una vez por partida** (0,7 de media medida). Fija dos altares de
    golpe, así que es acento y no base; con dos o tres, el puzle se abarata.
  - Perfil medido sobre 30 partidas: igualdad 47 % · distancia 15 % · izquierda
    11 % · al lado 8 % · negativas 7 % · posición 7 % · justo a la derecha 5 %.
  - **13–16 pistas**, 30 de 30 en cascada, **0,34 s** por mesa (máx 1,2 s), y las
    siete pruebas del generador en verde.

## 16. El ciclo del día

- **R86 [CERRADA]** Hay días, aunque no haya número fijo de ellos (R60). Cada
  **día** tiene estos tramos, y siempre en este orden:
  1. **Amanecer.** Lo que sobrevivió la noche pasa de la bolsa al **estante de la
     cabaña** (R83); después vuelve **el juego completo** a su mapa de siempre,
     cada caja y cada llave a su sala (R112, R81). Es el momento tranquilo para
     abrir cofres (R84).
  2. **Compra.** En la recepción se compran **llaves de sala** para las premium
     (R87), por orden de turno y **cada puerta con su precio** (R113), antes de
     salir a buscar. En la jornada 1 solo hay 3 dracmas.
  3. **Búsqueda.** Cada jugador, en su turno, elige sala y recoge lo que hay
     (R82). La jornada no cierra hasta que han pasado todos. Hay **salas
     abiertas** y **salas premium** (R88).
  4. **Sala del Dios.** Reunión de linaje o alianza: se comparte una pista
     (R32–R35).
  5. **Escondite.** Cada uno elige en secreto una caseta del campamento (R41),
     que es otro sitio, y dice dónde va a dormir, o lo cubre con un objeto
     (R33, R39). El farsante no tiene secreto: su caseta se dice en voz alta
     (R122).
  6. **Noche.** Entra **el monstruo o los ladrones, no los dos** (R108, R123):
     si nadie roba, el monstruo entra en dos o tres casetas al azar y se va;      si un farsante roba, esa noche no hay monstruo; puede no marcar a nadie y
     entonces no roba y entra el monstruo. Además, quien tiene las Manos
     puede robar en los escondites (R40, R42–R44). Todo lo que se llevan sale de
     la bolsa de alguien y al amanecer vuelve a la mesa (R81).

  Al cerrar la noche amanece otra vez. La partida no tiene tope de días: acaba
  cuando alguien sale (R60).
- **R87 [CERRADA]** La **compra** sirve para las **salas premium** (R88) y no
  tiene nada que ver con las llaves de cofre (R14), que siguen saliendo del
  reparto:
  - Es el **tramo 2 del día** (R86): después de la cabaña y antes de buscar, se
    va a la recepción del hotel (o a la fogata) a comprar.
  - Se compra **por orden de turno**, y el orden rota (R24 de la sección 4), para
    que el primero no sea siempre el mismo.
  - Se empieza la partida con **3 dracmas**, así que en la jornada 1 se compra
    poco: lo que se saque de las salas abiertas.
  - Se compra la **llave de sala** (R89), una por sala premium, y no tiene nada
    que ver con las llaves de cofre (R14).
- **R88 [CERRADA, revisada]** Las **salas del Olimpo**:
  - Hay **12 salas posibles: 6 abiertas y 6 de pago** —doce como las doce
    pruebas de un semidiós—. Se llaman: **El Hogar**, **Las Cien Columnas**,
    **El Pozo**, **Los Escudos**, **La Lámpara**, **El Trono**, **Las Máscaras**,
    **El Laurel**, **El Oráculo**, **La Fuente**, **El Jardín** y
    **La Perrera**. Son nombres de sitios: no anuncian ni el tipo, ni el precio,
    ni lo que hay dentro (R31).
  - **Cuáles son de pago se decide al empezar la partida** (R113): **una de cada
    dos puertas**, así que las caras quedan repartidas por la fila y nunca
    amontonadas al final. Ese mapa no cambia de un día a otro: la puerta que hoy
    cuesta 3 mañana cuesta 3.
  - **Abiertas**: no cuestan nada; entra quien quiera en su turno.
  - **De pago**: hay que **comprar su llave de sala** esa mañana (R87), y no
    todas cuestan lo mismo (R113). Cada llave de sala es de una sola sala, de
    un solo uso y de un solo dueño.
  - **Lo de pago da un poco más**: se lleva las cajas y llaves que sobran
    después de poner una de cada en las abiertas, y sus dracmas doblan a los de
    una abierta.
  - **Primer acceso exclusivo**: quien compra y abre una premium es el primero en
    entrar y **elige sus tres escondites** (R92). Después queda **abierta para
    todos**, y lo que haya dejado se lo encuentra el siguiente; si no dejó nada,
    no queda nada.
  - Con los 3 dracmas de salida se compra **una** —la de 1 o la de 2—; a partir
    de ahí, **una o dos por mañana** según lo que dejen las salas.
- **R89 [CERRADA]** Dos llaves distintas, y cada una con su nombre:
  **llave de cofre** —sale en el reparto, casi siempre **lejos de su cofre** para
  obligar a moverse, y abre el cofre de su número y solo ese (R14)— y **llave de sala** —se compra en la recepción y abre
  una sala premium (R87, R88)—. Los nombres quedan así por ahora; si más adelante
  la temática pide otro (papiro, sello), se renombran.

## 17. Tipos de sala y pergamino del día

  Esto va en **módulo aparte**: las salas no son un hueco con cosas dentro, son
  sitios con su propia mecánica. El módulo tiene **una sola puerta**: se entra y
  se sale con un **botín** (R102); lo de dentro es asunto de cada tipo. Todo lo
  de esta sección está cerrado (R91–R93, R95–R97, R100), así que se puede
  codificar. R107 —el catálogo de pactos— sigue aparcada a propósito y no cuenta
  como bloqueo. Sus pruebas irán separadas del motor del día.

- **R90 [CERRADA]** Las salas tienen **tipo**, y el tipo va **dentro**: desde
  fuera no se ve (R31). Por ahora **tres**, y solo tres:
  - **búsqueda** — la básica: entras y recoges (R92);
  - **pulso** — un reto de rapidez, con premio desigual (R93);
  - **padre** — se te aparece tu dios padre (R95).
  Lo que se nos ocurra de más se apunta en R99 y no se codifica: cada tipo nuevo
  tendrá que ser distinto de verdad, no una variante del mismo botón.
- **R91 [CERRADA]** El tipo se **sortea cada amanecer** junto con el botín, y
  cada día sale distinto: la misma sala puede ser de búsqueda hoy y de pulso
  mañana. Nadie memoriza «la tercera siempre es del padre».
- **R92 [CERRADA, revisada]** **Sala de búsqueda**: dentro hay **cinco
  escondites** y **eliges tres** (R28, R102). Sin reto y sin reloj: entras,
  cuentas cinco escondites cerrados y te llevas tres.
  - **No se ve lo que hay en cada uno.** Los cinco escondites están cerrados y
    se registra a ciegas: si supieras qué hay, tres de cinco con tres cosas
    dentro sería volver a llevártelo todo. Buscar es apostar, y la única pista
    es el pergamino del día (R96).
  - **Lo que no te llevas se queda** en su escondite, y el siguiente que entre
    se lo encuentra —igual que en el pulso fallido (R93) y en las premium
    (R88)—. El escondite que vacías queda vacío para todos.
  - Si en la sala hay menos de cinco cosas, **los huecos que sobran están
    vacíos** y se pueden elegir igual: elegir un hueco vacío no da nada. Si hay
    más de cinco, se reparten en los cinco por turnos, así que un escondite
    puede tener dos cosas.
  - Los **dracmas de la sala van juntos** en un solo escondite: no se parten
    en montones.
  - El turno **no** pasa al entrar: pasa cuando registras los tres. Quien entra
    y no elige, bloquea su propia jugada, como en el pulso (R93).
  - Sigue siendo **la que menos da**: tres cosas por entrada, frente a la sala
    entera de un pulso ganado. La ventaja de la búsqueda es que no se falla.
- **R93 [CERRADA]** **Sala de pulso**: un reto de **rapidez**, resuelto antes
  de tocar el botín y en **menos de un minuto**. Si lo ganas te llevas **todo lo
  que hay**; si lo fallas te llevas **la mitad de lo
  que hay, hacia abajo** —lo primero que pedirías según tu prioridad (R27): de
  cinco cosas, dos— y el resto se queda para el
  siguiente, igual que en una premium (R88). El premio desigual es el chiste:
  aquí se arriesga, y por eso se puede salir con mucho o con casi nada.
- **R94 [CERRADA, revisada]** **El pulso es una prueba de mano**, como
  el pulso de quien tiembla: no se compite contra otro jugador —cada uno entra
  en su turno—, sino contra el reloj y contra tu propia mano.
  - Se abre una **barra** que va y viene; hay que **pararla en la franja dorada**.
    Son **tres paradas** y la franja se estrecha en cada una. Con **las tres
    dentro** se gana (R93) y te llevas todo; con una fuera, te
    llevas la mitad, hacia abajo (R93). Dos de tres no basta: la barra va lenta y
    las franjas son estrechas, pero regalarlo entero sería peor.
  - Son **diez segundos**, sin texto que leer y sin nada que memorizar: se
    entiende en la primera parada y se juega con el pulgar. Es la más barata de
    dibujar y la única que no necesita contenido nuevo.
  - Se falla por salirse de la franja o por no parar a tiempo; la barra acelera
    en cada parada (2,2 s de recorrido, luego 1,8 s y luego 1,45 s) y vuelve a
    salir por la izquierda en cada estocada, para que se pueda leer.
  - Descartadas salvo que las prefieras: **reacción a una señal** (encender el
    farol bueno entre cuatro que se encienden) y **carrera de dados** (tres
    tiradas contra un número que sube). Las dos son más de azar que de pulso.
  Lo demás de la sala ya está: entra quien quiera, un intento por sala y por
  día, y no se repite hasta el amanecer.
- **R95 [CERRADA]** **Sala del padre**: si se aparece, además de lo que haya te
  habla. Dos
  formas:
  - **dicho** — te dice algo **verdadero**: «alguien te está engañando», «en tal
    sala no queda nada», «la llave que buscas no está donde crees». Te lo llevas
    en la cabeza (R104), y aun así hay que creérselo (R105).
  - **pacto** — te propone un trato con premio: «si consigues colar una pista
    falsa en la sala de Atenea, te doy dos dichos», «engaña a dos y te doy dos
    cajas», «no abras ningún cofre hoy y te lo pago el doble». Se acepta o no se
    acepta; si cumples, **paga solo** (R101), en cualquiera de las seis formas
    del botín (R104).
  El padre es lo que pasa de más, no lo que sustituye: la sala conserva su botín.
- **R96 [CERRADA]** **El pergamino del día**, «La correspondencia de los
  dioses»: al amanecer, **antes de cualquier prueba**, se reparte un pergamino
  a cada jugador, uno distinto por cabeza (R98), con **2–3 dichos vagos y
  verdaderos** sobre el reparto del día (qué familia de objetos tiende a ciertas
  salas, dónde hay más dinero, por dónde no hay nada).
  Sirve para **apostar**, no para saber: nunca dice el contenido exacto de una
  sala ni su tipo.
- **R97 [CERRADA]** El pergamino **no cuesta dinero ni turno**: se lee en el
  amanecer, tramo 1 (R86). Lo que cada uno haga con él es cosa suya: callarlo,
  compartirlo en la Sala del Dios (R33) o mentir sobre lo que pone.
- **R98 [CERRADA]** El pergamino es **uno por jugador y todos distintos**: cada
  uno recibe su hoja, con sus propios avisos, y por eso hay algo que contar y
  algo que callar en la Sala del Dios (R33). No es una hoja leída en alto.
- **R99 [ABIERTA]** Tipos **aparcados**, apuntados para no perderlos: el
  **acertijo de memoria** (preguntar por lo ya vivido, sin cuaderno), la prueba
  de **trato** (negociar con dios o semidiós) y la de **fuerza o valor** con una
  prueba de héroe. Ninguno se codifica todavía.
- **R100 [CERRADA, revisada]** El tipo se sortea **sin mirar el precio de la
  sala**: las seis abiertas y las seis de pago reciben tipos de la misma bolsa. Lo que
  hace gorda una premium es su **botín** (R88), no su tipo; así la llave de sala
  se paga por lo que hay dentro, no por la etiqueta.
- **R101 [CERRADA]** El **pacto vive en tu pestaña de linaje**, no en la mesa: la
  misma donde ves de quién eres hijo y eliges el farol (R4, R79) —hoy el bloque
  **Tu farol** del tablero—, por si te quieres echar un farol o no. Ahí están los
  pactos que has hecho con tu padre y lo que te falta para cobrarlos. Nadie más
  los ve: lo que tú cuentes de ellos es un dicho (R105).
  - El **cumplimiento lo detecta el juego**: no hay que reclamar nada ni
    demostrar nada. En el momento en que se cumple, el padre **paga solo**.
  - El premio **aparece en tu cabaña** (R83), ya a salvo: entra en el estante, no
    en la bolsa, así que no hay noche en la que perderlo ni manos que se lo
    lleven (R20). Pueden ser dos cofres, un dicho o lo que pida el pacto (R107).
  - El pacto se cumple o no se cumple: no se cobra a medias ni se renegocia
    después de aceptado.
- **R102 [CERRADA]** **El contrato de toda sala es el mismo**: entras **una vez**
  y sales con un **botín** —cofres, llaves, dracmas, objetos, dichos o pactos
  (R104)—, exactamente igual que lo que se coge en una sala de búsqueda. El
  **tipo no cambia el contrato**, solo **cómo se consigue**:
  - búsqueda — eliges tres de los cinco escondites (R92);
  - pulso — te lo ganas o te quedas con poco (R93);
  - padre — te lo da él, con lo que te pida a cambio (R95).
  Ni la puerta ni la salida saben de tipos: lo que sale de una sala siempre tiene
  la misma forma.
- **R103 [CERRADA]** Todo lo que sale de una sala y se puede tocar —**cofre,
  llave, dracma u objeto** (R104)— entra en la **bolsa** (R83) como cualquier
  otra cosa: se roba, se guarda en el estante o cuesta turno igual que el
  resto. No hay «cosas de sala» con reglas propias: si el padre te da dos cajas,
  son dos cofres normales, con su número, su color y su llave (R14).
- **R104 [CERRADA, revisada]** El botín de una sala tiene **seis formas**, todas
  del mismo rango:
  - **cofres** — lo que se abre y da pista (R13–R15);
  - **llaves** — la llave de cofre (R14), que va aparte del cofre porque se puede
    perder sola (R19): el cofre sin llave no vale nada y la llave sin cofre
    tampoco;
  - **dracmas** — el dinero (R30), que paga la entrada (R25) y la llave de sala
    (R87);
  - **objetos** — lo que sirve para una cosa concreta: Cristal Revelador,
    Enmascarar pista, Cubrir escondite, Manos de ladrón (R45–R47);
  - **dichos** — lo que alguien te dice y te llevas **en la cabeza**: información
    tuya, que no está apuntada en ningún sitio y por eso no se guarda, no se
    enseña en un papel ni se la pueden robar (R105);
  - **pactos** — la promesa que te hace un dios con premio si la cumples (R95,
    R101). El pacto sí lo recuerda la partida, porque hay que pagarlo.
  Las cuatro primeras —**cofres, llaves, dracmas, objetos**— se pueden **tocar**:
  van en la bolsa (R83), se pierden de noche (R20) y son justo el orden en que
  R27 decide qué te llevas si algo no cupiera. Las dos últimas —**dichos,
  pactos**— son lo que se puede **saber** o **deber**: no ocupan sitio, no se
  roban y por eso nunca se quedan fuera por la prioridad de R27.
- **R105 [CERRADA]** Un **dicho** no lleva firma: se puede repetir tal cual,
  repetirlo mal o inventarlo entero, y no hay papel que lo desmienta. Por eso un
  dicho vale lo que valga quien lo cuenta, y comprobarlo es cosa de la mesa, no
  del juego.
- **R106 [RETIRADA]** Se descartó la visita del padre al azar y al que va
  último. Solo queda la **ayuda al rezagado**: desde el día 5, en días impares
  (cada dos días), el jugador fiel con menos augurios en el cuaderno recibe
  hasta 2 augurios al entrar en su primera sala del día.
- **R107 [ABIERTA]** **Aparcado a propósito** hasta que estén cerradas las salas
  (R90–R105): no bloquea nada de lo que se escribe ahora. El **catálogo de
  pactos**: qué te puede pedir el padre
  (colar una pista falsa, engañar a dos, no abrir ni un cofre en todo el día,
  llegar antes que nadie a una sala…) y qué paga cada uno —dos cofres, un dicho,
  dracmas—. Se define más adelante; cerrado está que se detecta solo y se cobra
  en la cabaña (R101).

---

## 18. La noche: el monstruo

  El tramo 6 (R86) ya no es solo el ladrón: **todas las noches entra un
  monstruo**, haya o no Manos en la mesa. Lo que se ve es la planta del
  campamento (R41), y la escena se juega con la mirada, no con botones.

- **R108 [CERRADA, revisada por R123]** La noche es **obligatoria**: nunca se
  resuelve en silencio, y por eso esconderse siempre sirve para algo. Si nadie
  roba, entra **el monstruo**; si un farsante ha marcado a alguien, esa noche
  **no hay monstruo** y la noche es de los ladrones (R123). Quien tiene las
  Manos (R40) es un **segundo ladrón**, humano y opcional; el monstruo no lo
  sustituye ni lo anula.
- **R109 [CERRADA]** **La función.** La pantalla se pone en negro y aparece el
  **plano desde arriba** del campamento —cuadrado, con las casetas alrededor del
  patio (R41)— con las luces apagadas. El monstruo **entra por la puerta del
  patio** y va **caseta por caseta**: se le ve cruzar el patio, empujar una
  puerta, quedarse un instante dentro y salir; repite **dos o tres veces** en
  casetas **sorteadas** y se marcha por donde vino. El plano **no enciende a los
  jugadores**: no se ve quién hay dentro, solo por dónde pasa él. Cada uno, en
  privado, sabe si ha entrado en la suya.
  - El sorteo es **sin reemplazo** (no entra dos veces en la misma) y **no mira
    dónde duerme nadie**: no persigue, pasa. Por eso el escondite es una apuesta
    y no una huida.
  - Es una escena corta, de **unos diez segundos**, idéntica para todos; se puede
    saltar, pero el resultado ya está echado antes de que empiece.
  - **Quién es** se sortea cada noche de una baraja corta: **Scylla, Cerbero, la
    Hidra, el Minotauro, las Harpías**. Cambia el dibujo y el ruido, no la regla.
- **R110 [CERRADA]** **Qué se lleva.** De cada caseta en la que entra, el
  monstruo se lleva **una cosa de cada bolsa** que encuentre, la primera según la
  prioridad de R27 (cofre, llave, dracmas, objeto): no registra, agarra lo
  primero que pilla y sigue.
  - Si hay dos personas escondidas en la misma habitación, se lleva de las dos;
    si no hay nadie, entra, no encuentra nada y sale igual. **El botín de la
    sala no lo toca**: lo que nadie abrió vuelve al reparto del amanecer (R29).
  - Lo que se lleva **vuelve a la mesa al amanecer** (R81). El **estante de la
    cabaña** (R83) no se toca nunca: por eso es el sitio seguro y por eso el
    premio de un pacto se cobra ahí (R101).
  - A la mañana **se sabe en qué casetas entró** —fue público en la
    pantalla—, pero **no a quién robó**: eso solo lo sabe el robado. Contarlo,
    callarlo o mentirlo es un dicho (R105), y de ahí sale la conversación del
    día siguiente.
  - **Cubrir el escondite** (R34) no sirve contra el monstruo: sirve contra el
    ladrón humano, que sí escucha lo que se dice en la Sala del Dios. El
    monstruo no escucha a nadie.

## 19. Decisiones de motor (propuestas al codificar)

  Al escribir el motor y las salas salieron tres huecos que ningún apartado
  cerraba. **R113 ya la cerró el diseñador** (precios escalonados por puerta);
  las otras dos se codifican así y esperan su sí o no.

- **R113 [CERRADA, revisada]** La **llave de sala** no cuesta lo mismo en todas
  las puertas (R88): hay **seis precios para seis puertas de pago** —una de
  **5**, tres de **3**, una de **2** y una de **1** dracma—. Se empieza con 3,
  así que la de 1 se puede comprar la primera mañana y la de 5 es un objetivo de
  varias jornadas. Los precios se barajan sobre las puertas al empezar la
  partida y se quedan ahí (R112); si cambian los números, se cambian en un solo
  sitio (`PRECIOS`, en `olimpo/salas.js`).
- **R114 [RETIRADA]** Se descartó apartar cajas de la casa. Todos los cofres y
  todas las llaves salen a las salas en el reparto de cada amanecer; el pulso
  no da ninguna pieza extra.
- **R115 [PROPUESTA]** El **campamento** de R41 es un **plano cuadrado de 4×4**:
  doce casetas alrededor de un **patio de 2×2**, y es un sitio distinto de las
  doce salas del día. Así el escondite no se confunde con la búsqueda y el
  plano se dibuja de una pieza. Si las casetas tienen que ser otras o no ser
  doce, se cambia en un solo sitio (`CASETAS`, en `olimpo/noche.js`).
  - Cuando la prioridad de R110 cae en **dracmas**, el monstruo se lleva **uno**,
    no el montón: una cosa es una cosa.

---

## 20. La casa y el farsante

  Cerrado por el diseñador para empezar a jugar así, sabiendo que después se
  pivota. La casa paga en **salas**; la insignia ajena paga en **personas**.

- **R116 [CERRADA]** **La doble entrada.** Quien lleva **la insignia de su
  padre** abre **dos salas** ese día; quien lleva **una insignia ajena** abre
  **una**. La ventaja va con la insignia puesta, no con el linaje, y de farol se
  queda uno toda la partida (R79). Cada entrada es un registro
  completo, con su precio (R113) y su prioridad (R27) por separado.
- **R117 [CERRADA, revisada]** **El farsante roba y elige a quién.** Quien
  lleva insignia ajena **no necesita las Manos** (R47): roba esa noche. No
  escoge casetas: **escoge personas** de las que están sentadas en su sala, y
  de cada una se lleva **una cosa** de su bolsa, la primera según la prioridad
  de R27, el molde del monstruo (R110).
  - **Una o dos personas por noche, como mucho.** Con cinco sentados en la sala
    roba a dos; si solo hay una, a una. **Robar es opcional:** puede no marcar a
    nadie y pasar la noche sin robar; entonces no se lleva nada. Si no marca a
    nadie, esa noche entra el monstruo si nadie más roba (R123).
  - **El orden es este y no otro:** si roba, primero **a quién roba** (de los que
    ve en la sala), y después **su caseta**, pero **a la vista**: la suya se dice
    en voz alta y la mesa ve dónde duerme (R122). Se roba antes de dormir, no al
    revés.
  - **Ya no depende de llegar el último** (R118): elige personas, no casetas,
    así que da igual cuándo llegue a la Sala del Dios.
  - **No se anuncia:** se ve en su pantalla de la noche y en la del robado (con
    la bolsa revuelta, sin saber quién fue). Contarlo o callarlo es un dicho
    (R105).
- **R118 [CERRADA, revisada]** **El orden no da nada.** Se cae la idea del
  último puesto: ni el farsante necesita oír las camas (R117 elige personas) ni
  nadie cobra por hablar al final. **La caseta se sigue diciendo** (R33) porque
  es lo que alimenta al ladrón de las Manos (R40, R43), pero se dice **a la vez
  y se revela de golpe**, como las pistas (R36).
  - Con esto **R36 vuelve a valer entera**, sin excepción.
- **R121 [CERRADA, revisada]** **La insignia no se cambia, por ahora.** Se
  retira el cambio diario de R79: la que enciendes en el reparto la llevas toda
  la partida. Con la casa y el tanteo (R116, R117) un cambio libre cada mañana
  **deshacía las salas**: nunca sabías quiénes eran tus hermanos y el 2/1/0 no
  medía nada.
  - **Queda pendiente** la condición para cambiarla. Tres salidas apuntadas:
    - **Una sola vez en toda la partida.** El farol es un compromiso y la
      mentira hay que sostenerla hasta el final.
    - **Solo cuando te desenmascaran** —Cristal (R45) o fogata roja (R120)—.
      Entonces el cambio es una rendición, no una jugada, y sirve para volver a
      la casa propia antes de validar, si R80 vuelve a pedir la insignia real.
    - **Cambiar cuesta la entrada del día.** Se puede, pero ese día no abres sala.
  - **Consecuencia abierta:** si R80 vuelve a pedir la insignia real, sin ningún
    cambio ir de farol deja **fuera de la validación** para siempre. Se resuelve
    al cerrar la condición —lo más probable, con la segunda: volver a la casa
    propia al quedar en evidencia—.
  - En el motor, el cambio opcional cuesta **5 dracmas** (`COSTE_CAMBIO_INSIGNIA`, `olimpo.js`) y se ofrece en «Acciones libres» cuando ya has entrado en sala. El cambio obligado por fogata roja es gratis.
- **R123 [CERRADA]** **O monstruo o ladrones, nunca las dos cosas.** Si esa
  noche **algún farsante ha marcado a alguien** para robar, **el monstruo no
  entra**: la noche es de los ladrones. Si no roba nadie, entra el monstruo
  como siempre (R108). Así la pantalla de la noche siempre enseña algo —una
  ronda por las casetas o los robos— y no se suman dos castigos la misma noche.
  Un farsante puede no marcar a nadie: entonces no roba y entra el monstruo como
  siempre.
- **R122 [CERRADA]** **La caseta del farsante no es secreta.** Quien lleva
  insignia ajena elige caseta como todos, pero **a la vista**: se anuncia en
  cuanto la elige («Fulano se acuesta en La forja, a la vista de todos») y el
  plano la marca para la mesa. Los demás siguen eligiendo en secreto y se
  revelan de golpe (R118). Así el farsante paga su ventaja: se sabe dónde
  duerme, y el monstruo (R108) o quien tenga las Manos puede buscarlo.
- **R119 [PROPUESTA]** **Las Manos cambian de sitio en la mesa.** Si el farsante
  roba sin ellas, las Manos (R44/R47) quedan como el único modo de robar
  **llevando la insignia propia** — el hermano que quiere robar a su propia
  casa. Sigue habiendo **un solo par** y no se gasta. Sin cerrar: si las Manos
  se quedan así o desaparecen del juego.
- **R120 [ABIERTA]** **La fogata roja.** Cada día, las casas con hijos en la
  mesa encienden una fogata en el patio del campamento (R41): los días 1 y 2
  es siempre amarilla; desde el día 3 se reparte una bolsa de 5 bolas (dos
  amarillas, una roja, una verde y una azul) entre las casas, una bola por
  casa y sin repetir color. Así cada casa tiene un 40 % de amarilla y un 20 %
  de cada color, tenga la mesa 1, 2, 3, 4 o 5 casas. La roja necesita dos días
  de descanso en la misma casa: si sale el día d, no puede volver hasta el día
  d + 3. La roja **ya no desenmascara a nadie**.
  Se enciende **por casa**: solo obliga a los jugadores que llevan la insignia
  de esa casa a cambiarse a una ajena; el cambio es efectivo al amanecer
  siguiente (R86). La
  insignia elegida es **secreta** hasta el amanecer: no se apunta en la crónica
  del panteón ni en la crónica de la mesa. Solo el jugador recibe el aviso
  privado de cuál llevará.
  - **Sin cerrar, y no se programa todavía:** qué pasa justo después. Dos
    caminos apuntados: **votar echarlo** de la sala esa noche, o **votar
    obligarlo a llevar su insignia real** el día siguiente (lo que R80 pedía
    antes de aparcarse). Se elige cuando se pruebe en mesa.
  - **Revisada por R123:** la fogata no impide que esa noche haya robos; el
    monstruo, en cambio, no sale si alguien roba.
  - Convive con el monstruo (R108): son dos cosas distintas y pueden caer la
    misma noche.
