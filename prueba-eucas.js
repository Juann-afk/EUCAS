/* ============================================================
   EUCAS - SCRIPT DE PRUEBAS AUTOMÁTICAS

   CÓMO USARLO
   1. Abra la aplicación en Chrome.
   2. Presione F12 y vaya a la pestaña "Console".
   3. Pegue TODO este archivo y presione Enter.
      (Si Chrome no deja pegar, escriba primero: allow pasting)

   QUÉ HACE
   - Prueba todos los módulos con datos de ejemplo y muestra
     cada prueba como ✅ (bien) o ❌ (falló).
   - Al terminar DEJA CARGADOS los datos de la prueba para
     que pueda recorrer el sistema y verlos.

   SUS DATOS NO SE PIERDEN
   - Antes de empezar se descarga el archivo
     eucas-datos-antes-de-prueba-FECHA.json (carpeta Descargas)
     y se guarda además una copia dentro del navegador.
   - Para volver a sus datos cuando termine de revisar:
       a) En la misma página, escriba en la consola:
          restaurarDatosAntesDePrueba()
       b) Si ya cerró o recargó la página: pegue en la consola
          el archivo restaurar-datos.js y presione Enter.
       c) O bien: Inicio > Importar respaldo > elegir ese archivo.
   - Vuelva a sus datos ANTES de registrar información real:
     lo que se registre encima de los datos de prueba no se
     conserva al restaurar.
============================================================ */

(function pruebaEUCAS() {

    // true = al terminar quedan los datos de la prueba para revisarlos;
    // sus datos quedan guardados y vuelven con restaurarDatosAntesDePrueba().
    const DEJAR_DATOS_DE_PRUEBA = true;


    /*
       Vuelve a los datos que había antes de la primera prueba.
       Queda disponible en la consola: restaurarDatosAntesDePrueba()
    */

    window.restaurarDatosAntesDePrueba = function () {

        const copia = localStorage.getItem("eucasDatosAntesDePrueba");

        if (!copia) {
            console.log("No hay una copia guardada de los datos anteriores a la prueba.");
            return "Sin copia";
        }

        const datos = JSON.parse(copia);

        Object.keys(datos).forEach(k => {
            if (datos[k] === null) localStorage.removeItem(k);
            else localStorage.setItem(k, datos[k]);
        });

        localStorage.removeItem("eucasDatosAntesDePrueba");

        limpiarPedidoVenta();
        refrescarTodo();
        mostrarSeccion("inicio");

        console.log("Listo: se restauraron los datos que había antes de la prueba.");
        return "Datos restaurados";

    };


    const CLAVES = [
        "productos", "insumos", "canecas", "recetas", "terceros",
        "compras", "producciones", "ventas", "ajustes", "ultimoRespaldo",
        "comisionesPago", "equipos", "gastos", "cajaInicial"
    ];

    /* ---------- Guardar datos reales y funciones del navegador ---------- */

    const datosOriginales = {};
    CLAVES.forEach(k => { datosOriginales[k] = localStorage.getItem(k); });

    const habiaDatos =
        CLAVES.some(k => k !== "ultimoRespaldo" && (JSON.parse(datosOriginales[k] || "[]")).length > 0);

    let copiaNueva = false;

    /*
       Si la prueba va a dejar sus datos, primero se guardan los
       datos actuales. Si ya existe una copia (de una prueba
       anterior), se conserva esa: es la de los datos reales.
    */

    if (
        DEJAR_DATOS_DE_PRUEBA &&
        !localStorage.getItem("eucasDatosAntesDePrueba")
    ) {
        localStorage.setItem("eucasDatosAntesDePrueba", JSON.stringify(datosOriginales));
        copiaNueva = true;
    }

    if (copiaNueva && habiaDatos) {

        const respaldo = {
            sistema: "EUCAS - Control de Inventario",
            version: 1,
            fecha: new Date().toISOString(),
            datos: {}
        };

        CLAVES
            .filter(k => k !== "ultimoRespaldo")
            .forEach(k => { respaldo.datos[k] = JSON.parse(datosOriginales[k] || "[]"); });

        const archivo = new Blob([JSON.stringify(respaldo, null, 2)], { type: "application/json" });
        const enlace = document.createElement("a");
        enlace.href = URL.createObjectURL(archivo);
        enlace.download = `eucas-datos-antes-de-prueba-${obtenerFechaActual()}.json`;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();

    }

    /*
       Copia de seguridad mientras corre la prueba: si algo la
       interrumpe, sus datos se recuperan con restaurarDatosAntesDePrueba().
       Al terminar bien, esta copia se borra.
    */

    let copiaDuranteLaPrueba = false;

    if (
        !DEJAR_DATOS_DE_PRUEBA &&
        habiaDatos &&
        !localStorage.getItem("eucasDatosAntesDePrueba")
    ) {
        localStorage.setItem("eucasDatosAntesDePrueba", JSON.stringify(datosOriginales));
        copiaDuranteLaPrueba = true;
    }

    const funcionesOriginales = {
        alert: window.alert,
        confirm: window.confirm,
        prompt: window.prompt
    };

    const avisos = [];
    let respuestaConfirm = true;
    let respuestaPrompt = "PRUEBA AUTOMÁTICA";

    window.alert = m => { avisos.push(String(m)); };
    window.confirm = m => { avisos.push(String(m)); return respuestaConfirm; };
    window.prompt = () => respuestaPrompt;

    const resultados = [];

    const ok = (condicion, descripcion) => {
        resultados.push({ ok: Boolean(condicion), descripcion });
    };

    const cerca = (a, b, tolerancia = 0.01) =>
        Math.abs(Number(a) - Number(b)) <= tolerancia;

    const $ = id => document.getElementById(id);

    // Escribe en un campo como si lo hiciera el usuario
    const escribir = (id, valor) => {
        const campo = $(id);
        campo.value = valor;
        campo.dispatchEvent(new Event(campo.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
    };

    const leer = clave => JSON.parse(localStorage.getItem(clave) || "[]");
    const ultimoAviso = () => avisos[avisos.length - 1] || "";
    const buscar = (clave, nombre) => leer(clave).find(r => r.nombre === nombre);

    const hoy = obtenerFechaActual();
    const vence = (Number(hoy.slice(0, 4)) + 2) + hoy.slice(4);

    try {

        /* ======================================================
           0. EMPEZAR CON EL SISTEMA VACÍO
        ====================================================== */

        CLAVES.forEach(k => localStorage.removeItem(k));
        limpiarPedidoVenta();
        refrescarTodo();
        mostrarSeccion("inicio");


        /* ======================================================
           1. LECTURA DE NÚMEROS
        ====================================================== */

        ok(convertirNumero(2.125) === 2.125, "Números: un valor guardado (2.125) no se convierte en 2125");
        ok(convertirNumero("2.125", { puntoDecimal: true }) === 2.125, "Números: costo por gramo 2.125 se lee como decimal");
        ok(convertirNumero("25.000") === 25000, "Números: precio 25.000 se sigue leyendo como 25000 (formato colombiano)");
        ok(convertirNumero("2,5") === 2.5 && convertirNumero("1.250,50") === 1250.5, "Números: 2,5 y 1.250,50 se leen bien");
        ok(formatoMoneda(13654.400000000001) === "$13.654,40" && formatoMoneda(16034.8) === "$16.034,80" && formatoMoneda(21000) === "$21.000", "Formato: los valores con centavos muestran siempre dos decimales ($16.034,80)");
        ok(formatoMoneda(-5000) === "-$5.000", "Formato: los negativos se muestran como -$5.000");


        /* ======================================================
           2. INSUMOS CON STOCK MÍNIMO
        ====================================================== */

        const insumo = (nombre, stock, minimo, costo) => {
            escribir("nombreInsumo", nombre);
            escribir("unidadInsumo", "UNIDAD");
            escribir("stockInsumo", stock);
            escribir("stockMinimoInsumo", minimo);
            escribir("costoInsumo", costo);
            registrarInsumo();
        };

        insumo("TARRO", 200, 20, 1000);
        insumo("TAPA", 200, 20, 300);
        insumo("ETIQUETA", 200, 20, 200);
        insumo("BOLSA", 50, 5, 500);
        insumo("CAJA DE ENVIO", 30, 40, 2000);   // sin tilde y por debajo del mínimo
        insumo("CERA", 50, 5, 3000);

        ok(leer("insumos").length === 6, "Insumos: se registran 6 insumos");
        ok(buscar("insumos", "TARRO").stockMinimo === 20, "Insumos: se guarda el stock mínimo");
        ok($("totalStockBajoInicio").textContent === "1", "Inicio: el indicador cuenta 1 insumo con stock bajo");
        ok($("alertasInicio").textContent.includes("CAJA DE ENVIO"), "Inicio: la alerta dice cuál insumo está bajo");


        /* ======================================================
           3. PRODUCTOS Y TERCEROS
        ====================================================== */

        const producto = (nombre, minimo) => {
            escribir("nombreProducto", nombre);
            escribir("tipoProducto", "PRODUCTO TERMINADO");
            escribir("stockProducto", 0);
            escribir("stockMinimo", minimo);
            registrarProducto();
        };

        producto("MIEL DE PÁRAMO ANDINO", 5);
        producto("VELAS DE CERA DE ABEJAS", 2);

        const tercero = (nombre, tipo) => {
            escribir("nombreTercero", nombre);
            escribir("telefonoTercero", "3001234567");
            escribir("contactoTercero", "CONTACTO");
            escribir("tipoTercero", tipo);
            registrarTercero();
        };

        tercero("APIARIOS DEL PARAMO", "PROVEEDOR");
        tercero("DISTRIBUIDORA ANDES", "DISTRIBUIDOR");
        tercero("CLIENTE FINAL", "DIRECTO");

        ok(leer("productos").length === 2 && leer("terceros").length === 3, "Productos y terceros registrados");


        /* ======================================================
           4. COMPRAS Y COSTO PROMEDIO
        ====================================================== */

        const compraInsumo = (nombre, cantidad, costo) => {
            escribir("fechaCompra", hoy);
            escribir("proveedorCompra", "APIARIOS DEL PARAMO");
            escribir("tipoCompra", "INSUMO");
            escribir("insumoCompra", nombre);
            escribir("cantidadCompra", cantidad);
            escribir("costoUnitarioCompra", costo);
            registrarCompra();
        };

        const compraCaneca = (id, peso, costoGramo) => {
            escribir("fechaCompra", hoy);
            escribir("proveedorCompra", "APIARIOS DEL PARAMO");
            escribir("tipoCompra", "CANECA");
            escribir("idCanecaCompra", id);
            escribir("tipoMielCompra", "MIEL DE PÁRAMO");
            escribir("pesoCanecaCompra", peso);
            escribir("costoGramoCompra", costoGramo);
            registrarCompra();
        };

        compraInsumo("TAPA", 200, "300.25");
        ok(buscar("insumos", "TAPA").stock === 400 && cerca(buscar("insumos", "TAPA").costoPromedio, 300.125, 0.0001),
            "Compras: costo promedio ponderado de TAPA = 300,125");

        // Editar y guardar sin cambios no debe dañar el costo (antes 300.125 se volvía 300125)
        editarInsumo(buscar("insumos", "TAPA").id);
        registrarInsumo();
        ok(cerca(buscar("insumos", "TAPA").costoPromedio, 300.125, 0.0001), "Números: editar un insumo conserva su costo 300,125");

        compraCaneca("", 30, "2.125");
        compraCaneca("", 25, "2.8");

        let canecas = leer("canecas");
        ok(canecas.length === 2 && canecas[0].id === "C001" && canecas[1].id === "C002", "Canecas: las compras crean C001 y C002 con ID automático");
        ok(canecas[0].costoGramo === 2.125, "Canecas: el costo por gramo 2.125 se guarda bien (antes quedaba 2125)");

        escribir("idCaneca", "");
        escribir("tipoMielCaneca", "MIEL DE PÁRAMO");
        escribir("pesoCaneca", 5);
        escribir("costoGramo", 3);
        escribir("proveedorCaneca", "INVENTARIO PREVIO");
        registrarCaneca();
        ok(leer("canecas").find(c => c.id === "C003").origen === "INICIAL", "Canecas: el registro directo crea C003 como existencia inicial");


        /* ======================================================
           5. RECETAS Y PRODUCCIÓN CON LOTE
        ====================================================== */

        const receta = (productoReceta, tipo, componente, cantidad) => {
            escribir("productoReceta", productoReceta);
            escribir("tipoComponente", tipo);
            escribir("componenteReceta", componente);
            escribir("cantidadReceta", cantidad);
            registrarReceta();
        };

        receta("MIEL DE PÁRAMO ANDINO", "MIEL", "MIEL DE PÁRAMO", 317);
        receta("MIEL DE PÁRAMO ANDINO", "INSUMO", "TARRO", 1);
        receta("MIEL DE PÁRAMO ANDINO", "INSUMO", "TAPA", 1);
        receta("MIEL DE PÁRAMO ANDINO", "INSUMO", "ETIQUETA", 1);
        receta("VELAS DE CERA DE ABEJAS", "INSUMO", "CERA", 1);

        const producir = (nombre, cantidad, lote = "", vencimiento = "") => {
            cargarProductosProduccion();
            escribir("fechaProduccion", hoy);
            escribir("productoProduccion", nombre);
            escribir("cantidadProduccion", cantidad);
            escribir("loteProduccion", lote);
            registrarProduccion();
        };

        producir("MIEL DE PÁRAMO ANDINO", 100, "", vence);
        producir("VELAS DE CERA DE ABEJAS", 10);

        const loteBase = "L" + hoy.replace(/-/g, "");
        const produccionMiel = leer("producciones")[0];

        ok(produccionMiel.lote === loteBase + "-01" && produccionMiel.fechaVencimiento === undefined, "Producción: lote automático (la miel no lleva fecha de vencimiento)");
        ok(leer("producciones")[1].lote === loteBase + "-02", "Producción: el segundo lote es consecutivo");
        ok(produccionMiel.canecasUsadas.length === 2 && produccionMiel.canecasUsadas[0].gramos === 30000, "Producción: toma 30.000 g de C001 y el resto de C002");

        const costoMiel = 30000 * 2.125 + 1700 * 2.8 + 100 * (1000 + 300.125 + 200);
        ok(cerca(produccionMiel.costoTotal, costoMiel), "Producción: costo total correcto (" + formatoMoneda(costoMiel) + ")");

        producir("VELAS DE CERA DE ABEJAS", 1, loteBase + "-01");
        ok(leer("producciones").length === 2 && ultimoAviso().includes("ya existe"), "Producción: no permite repetir un lote");


        /* ======================================================
           6. VENTA CON VARIOS PRODUCTOS Y PAGO PENDIENTE
        ====================================================== */

        const costoUnitMiel = costoMiel / 100;

        cargarProductosVenta();
        cargarTercerosVenta();
        escribir("fechaVenta", hoy);
        escribir("productoVenta", "MIEL DE PÁRAMO ANDINO");
        escribir("cantidadVenta", 3);
        escribir("precioVenta", 25000);
        agregarLineaVenta();

        ok($("tablaPedidoVenta").rows.length === 1 && $("productoVenta").value === "", "Ventas: el producto se agrega al pedido y el formulario queda listo para otro");

        escribir("productoVenta", "VELAS DE CERA DE ABEJAS");
        escribir("cantidadVenta", 2);
        escribir("precioVenta", 15000);
        escribir("terceroVenta", "DISTRIBUIDORA ANDES");
        escribir("empaqueVenta", "CAJA_BOLSA");
        escribir("cantidadEmpaquesVenta", 1);
        escribir("estadoPagoVenta", "PENDIENTE");
        escribir("abonoInicialVenta", "30.000");
        calcularTotalesVenta();

        const costoPedido = 3 * costoUnitMiel + 2 * 3000 + 2000 + 500;
        ok(Number($("totalVenta").value) === 105000, "Ventas: total del pedido = $105.000");
        ok(cerca($("costoTotalVenta").value, costoPedido), "Ventas: costo total incluye UNA caja y UNA bolsa por pedido");

        registrarVenta();

        let venta = leer("ventas")[0];
        ok(venta && venta.items.length === 2 && venta.cantidadEmpaques === 1, "Ventas: se guarda un pedido con 2 productos y 1 empaque");
        ok(buscar("insumos", "BOLSA").stock === 49 && buscar("insumos", "CAJA DE ENVIO").stock === 29, "Ventas: descuenta 1 bolsa y 1 caja (no una por unidad)");
        ok(buscar("productos", "MIEL DE PÁRAMO ANDINO").stock === 97 && buscar("productos", "VELAS DE CERA DE ABEJAS").stock === 8, "Ventas: descuenta el stock de cada producto");
        ok(saldoDeVenta(venta) === 75000, "Cuentas por cobrar: queda saldo de $75.000 tras abonar $30.000");


        /* ======================================================
           7. CUENTAS POR COBRAR
        ====================================================== */

        ok($("tablaCuentasCobrar").rows.length === 1, "Cuentas por cobrar: aparece la venta pendiente");

        escribir("abonoVenta" + venta.id, "80.000");
        registrarPagoVenta(venta.id);
        ok(saldoDeVenta(leer("ventas")[0]) === 75000 && ultimoAviso().includes("mayor que el saldo"), "Cuentas por cobrar: no deja pagar más que el saldo");

        escribir("abonoVenta" + venta.id, "75.000");
        registrarPagoVenta(venta.id);
        venta = leer("ventas")[0];
        ok(saldoDeVenta(venta) === 0 && venta.estadoPago === "PAGADO", "Cuentas por cobrar: con el pago final queda PAGADO");


        /* ======================================================
           8. ANULAR VENTA
        ====================================================== */

        escribir("productoVenta", "MIEL DE PÁRAMO ANDINO");
        escribir("cantidadVenta", 1);
        escribir("precioVenta", 25000);
        escribir("terceroVenta", "CLIENTE FINAL");
        escribir("empaqueVenta", "BOLSA");
        escribir("estadoPagoVenta", "PAGADO");
        registrarVenta();

        const ventaAnular = leer("ventas")[1];
        ok(buscar("productos", "MIEL DE PÁRAMO ANDINO").stock === 96 && buscar("insumos", "BOLSA").stock === 48, "Ventas: venta simple de un producto sigue funcionando");

        respuestaPrompt = null;
        anularVenta(ventaAnular.id);
        ok(!leer("ventas")[1].anulada, "Anular: si se cancela el motivo, no se anula nada");

        respuestaPrompt = "ERROR DE DIGITACIÓN";
        anularVenta(ventaAnular.id);
        ok(leer("ventas")[1].anulada === true, "Anular venta: queda marcada como ANULADA (no se borra)");
        ok(buscar("productos", "MIEL DE PÁRAMO ANDINO").stock === 97 && buscar("insumos", "BOLSA").stock === 49, "Anular venta: devuelve el producto y la bolsa al inventario");
        ok($("totalVentasRegistradas").textContent === formatoMoneda(105000), "Anular venta: ya no suma en el total de ventas");
        ok($("totalVentasInicio").textContent === formatoMoneda(105000), "Anular venta: tampoco suma en la tarjeta de Ventas de Inicio");


        /* ======================================================
           9. ANULAR PRODUCCIÓN
        ====================================================== */

        producir("MIEL DE PÁRAMO ANDINO", 5);
        const produccionAnular = leer("producciones")[2];
        ok(cerca(leer("canecas").find(c => c.id === "C002").pesoDisponible, 21.715, 0.000001), "Producción: C002 queda en 21,715 kg");

        anularProduccion(produccionAnular.id);
        ok(leer("producciones")[2].anulada === true, "Anular producción: queda marcada como ANULADA");
        ok(cerca(leer("canecas").find(c => c.id === "C002").pesoDisponible, 23.3, 0.000001), "Anular producción: la miel vuelve a la misma caneca (C002 = 23,3 kg)");
        ok(buscar("productos", "MIEL DE PÁRAMO ANDINO").stock === 97 && buscar("insumos", "TARRO").stock === 100, "Anular producción: devuelve tarros y descuenta lo producido");

        anularProduccion(leer("producciones")[1].id);   // VELAS: 10 producidas, ya se vendieron 2
        ok(!leer("producciones")[1].anulada && ultimoAviso().includes("ya salieron"), "Anular producción: bloquea si ya se vendieron unidades");


        /* ======================================================
           10. ANULAR COMPRAS
        ====================================================== */

        compraInsumo("BOLSA", 20, 520);
        const compraBolsa = leer("compras").slice(-1)[0];
        ok(buscar("insumos", "BOLSA").stock === 69, "Compras: la compra de 20 bolsas suma al stock");

        anularCompra(compraBolsa.id);
        ok(buscar("insumos", "BOLSA").stock === 49 && cerca(buscar("insumos", "BOLSA").costoPromedio, 500, 0.0001), "Anular compra: devuelve stock y costo promedio de BOLSA");

        compraCaneca("", 10, 3);
        const compraC004 = leer("compras").slice(-1)[0];
        anularCompra(compraC004.id);
        const c004 = leer("canecas").find(c => c.id === "C004");
        ok(c004.anulada === true && c004.activo === false && c004.pesoDisponible === 0, "Anular compra de caneca sin uso: la caneca queda anulada y sin existencias");

        anularCompra(leer("compras").find(c => c.canecaId === "C001").id);
        ok(!leer("compras").find(c => c.canecaId === "C001").anulada && ultimoAviso().includes("movimientos"), "Anular compra: bloquea si la caneca ya se usó");


        /* ======================================================
           11. AJUSTES DE INVENTARIO
        ====================================================== */

        const ajuste = (tipoItem, id, tipoAjuste, cantidad, observacion) => {
            escribir("fechaAjuste", hoy);
            escribir("tipoItemAjuste", tipoItem);
            escribir("itemAjuste", id);
            escribir("tipoAjuste", tipoAjuste);
            escribir("cantidadAjuste", cantidad);
            escribir("observacionAjuste", observacion);
            registrarAjuste();
        };

        ajuste("INSUMO", buscar("insumos", "TARRO").id, "ROTURA", 2, "Tarros rotos");
        ok(buscar("insumos", "TARRO").stock === 98, "Ajustes: rotura de 2 tarros descuenta el stock (100 → 98)");

        ajuste("INSUMO", buscar("insumos", "ETIQUETA").id, "CONTEO", 90, "Conteo de fin de mes");
        ok(buscar("insumos", "ETIQUETA").stock === 90, "Ajustes: el conteo físico deja el stock en lo contado (100 → 90)");

        ajuste("CANECA", "C002", "MERMA", "0.5", "Merma por trasvase");
        ok(cerca(leer("canecas").find(c => c.id === "C002").pesoDisponible, 22.8, 0.000001), "Ajustes: merma de 0,5 kg en C002 (23,3 → 22,8)");

        ajuste("INSUMO", buscar("insumos", "TARRO").id, "MUESTRA", 500, "");
        ok(buscar("insumos", "TARRO").stock === 98 && ultimoAviso().includes("más de lo que hay"), "Ajustes: no deja descontar más de lo que hay");

        ok(leer("ajustes").length === 3 && $("tablaAjustes").rows.length === 3, "Ajustes: quedan 3 ajustes en el historial");


        /* ======================================================
           12. KARDEX
        ====================================================== */

        const kTarro = obtenerKardex("INSUMO", buscar("insumos", "TARRO").id);
        ok(kTarro.saldoInicial === 200 && kTarro.filas.slice(-1)[0].saldo === 98, "Kardex TARRO: saldo inicial 200 y saldo final 98 (= stock real)");
        ok(kTarro.filas.some(f => f.movimiento.startsWith("ANULACIÓN")) && kTarro.filas.some(f => f.movimiento.startsWith("AJUSTE")), "Kardex TARRO: muestra consumos, anulación y ajuste");

        const kC002 = obtenerKardex("CANECA", "C002");
        ok(cerca(kC002.filas.slice(-1)[0].saldo, 22.8, 0.000001), "Kardex C002: el saldo coincide con el peso disponible (22,8 kg)");

        const kMiel = obtenerKardex("PRODUCTO", buscar("productos", "MIEL DE PÁRAMO ANDINO").id);
        ok(kMiel.filas.slice(-1)[0].saldo === 97, "Kardex MIEL: el saldo coincide con el stock (97)");

        const kBolsa = obtenerKardex("INSUMO", buscar("insumos", "BOLSA").id);
        ok(kBolsa.filas.slice(-1)[0].saldo === 49, "Kardex BOLSA: compras, empaques y anulaciones cuadran (49)");

        escribir("tipoItemKardex", "INSUMO");
        escribir("itemKardex", String(buscar("insumos", "TARRO").id));
        ok($("tablaKardex").rows.length >= 5 && $("resumenKardex").textContent.includes("Saldo actual: 98"), "Kardex: la tabla se muestra en pantalla");


        /* ======================================================
           13. REPORTES
        ====================================================== */

        $("desdeReporte").value = hoy;
        $("hastaReporte").value = hoy;
        mostrarReportes();

        const ventaPedido = leer("ventas")[0];
        ok($("repVentas").textContent === formatoMoneda(105000), "Reportes: ventas del período = $105.000 (sin la anulada)");
        ok($("repGanancia").textContent === formatoMoneda(redondear(105000 - ventaPedido.costoTotal, 2)), "Reportes: ganancia del período correcta");
        ok($("repPerdidas").textContent === formatoMoneda(2 * 1000 + 10 * 200 + 0.5 * 2800), "Reportes: pérdidas por ajustes = $5.400");
        ok($("tablaReporteProductos").textContent.includes("EMPAQUES DE ENVÍO") && $("tablaReporteCanales").textContent.includes("DISTRIBUIDOR"), "Reportes: tablas por producto y por canal");


        /* ======================================================
           14. RENOMBRAR INSUMO
        ====================================================== */

        editarInsumo(buscar("insumos", "CERA").id);
        escribir("nombreInsumo", "CERA DE ABEJAS");
        registrarInsumo();
        ok(leer("recetas").some(r => r.componente === "CERA DE ABEJAS") && !leer("recetas").some(r => r.componente === "CERA"), "Renombrar: la receta se actualiza con el nuevo nombre");

        producir("VELAS DE CERA DE ABEJAS", 1);
        ok(buscar("productos", "VELAS DE CERA DE ABEJAS").stock === 9, "Renombrar: se puede seguir produciendo con el insumo renombrado");

        const kCera = obtenerKardex("INSUMO", buscar("insumos", "CERA DE ABEJAS").id);
        ok(kCera.filas.filter(f => f.movimiento === "CONSUMO EN PRODUCCIÓN").length === 2, "Renombrar: el kardex conserva el historial con el nombre anterior");


        /* ======================================================
           15. PROTECCIÓN AL ELIMINAR
        ====================================================== */

        respuestaConfirm = false;
        eliminarInsumo(buscar("insumos", "CAJA DE ENVIO").id);
        ok(estaActivo(buscar("insumos", "CAJA DE ENVIO")) && ultimoAviso().includes("venta"), "Eliminar: un insumo usado en ventas no se borra");
        respuestaConfirm = true;


        /* ======================================================
           16. RESPALDO
        ====================================================== */

        const respaldo = construirRespaldo();
        const antes = JSON.stringify(respaldo.datos);

        ["productos", "insumos", "ventas"].forEach(k => localStorage.removeItem(k));
        ok(leer("productos").length === 0, "Respaldo: (simulación) se borran datos");

        aplicarRespaldo(JSON.parse(JSON.stringify(respaldo)));
        ok(JSON.stringify(construirRespaldo().datos) === antes, "Respaldo: importar recupera todos los datos exactamente");

        ok(aplicarRespaldo({ cualquier: "cosa" }) === false, "Respaldo: rechaza un archivo que no es de EUCAS");


        /* ======================================================
           17. VENTAS REGISTRADAS ANTES DE ESTA VERSIÓN
        ====================================================== */

        const ventaAntigua = {
            id: 1, fecha: hoy, producto: "MIEL DE PÁRAMO ANDINO", tercero: "CLIENTE FINAL",
            cantidad: 2, precioUnitario: 20000, empaque: "BOLSA",
            costoProductoUnitario: 2000, costoEmpaqueUnitario: 500,
            totalVenta: 40000, costoUnitario: 2500, costoTotal: 5000, ganancia: 35000
        };

        ok(itemsDeVenta(ventaAntigua)[0].costoTotal === 4000 && costoEmpaqueDeVenta(ventaAntigua) === 1000 && saldoDeVenta(ventaAntigua) === 0,
            "Compatibilidad: una venta antigua se lee bien (1 producto, empaque por unidad, pagada)");

        localStorage.setItem("ventas", JSON.stringify([...leer("ventas"), ventaAntigua]));
        mostrarVentas();
        mostrarReportes();
        ok($("tablaVentas").rows.length === 3, "Compatibilidad: el historial muestra ventas antiguas y nuevas juntas");



        /* ======================================================
           18. NOVEDADES: COSTO INICIAL, FERIA, MÉTODOS DE PAGO,
               ANULACIONES, RECETAS POR BLOQUES Y FILTROS
        ====================================================== */

        // Costo por unidad del stock inicial
        escribir("nombreProducto", "MIEL DE BOSQUE ALTO");
        escribir("tipoProducto", "PRODUCTO TERMINADO");
        escribir("stockProducto", 10);
        escribir("stockMinimo", 2);
        escribir("costoProducto", "2.300");
        registrarProducto();
        ok(buscar("productos", "MIEL DE BOSQUE ALTO").costoUnitario === 2300, "Productos: el stock inicial se registra con su costo por unidad ($2.300)");

        editarProducto(buscar("productos", "MIEL DE BOSQUE ALTO").id);
        escribir("costoProducto", "2.450,50");
        registrarProducto();
        ok(buscar("productos", "MIEL DE BOSQUE ALTO").costoUnitario === 2450.5 && buscar("productos", "MIEL DE BOSQUE ALTO").stock === 10, "Productos: al editar se corrige el costo por unidad sin cambiar el stock");

        // Tercero tipo FERIA
        tercero("FERIA DE LA MIEL", "FERIA");
        cargarTercerosVenta();
        ok([...$("terceroVenta").options].some(o => o.value === "FERIA DE LA MIEL"), "Terceros: el tipo FERIA aparece como destino de venta");

        // Venta pagada con BOLD (5 %)
        escribir("fechaVenta", hoy);
        escribir("productoVenta", "MIEL DE BOSQUE ALTO");
        escribir("cantidadVenta", 4);
        escribir("precioVenta", "25.000");
        escribir("terceroVenta", "FERIA DE LA MIEL");
        escribir("empaqueVenta", "NINGUNO");
        escribir("estadoPagoVenta", "PAGADO");
        escribir("metodoPagoVenta", "BOLD");
        ok($("comisionPagoVenta").value === "5" && $("resumenVenta").textContent.includes("Comisión BOLD"), "Pagos: al elegir BOLD se propone 5 % y el resumen muestra la comisión");
        registrarVenta();

        const ventaBold = leer("ventas").slice(-1)[0];
        ok(ventaBold.pagos[0].metodo === "BOLD" && ventaBold.pagos[0].comision === 5000, "Pagos: la venta guarda el método BOLD y su comisión ($5.000 de $100.000)");
        ok(cerca(gananciaDeVenta(ventaBold), 100000 - 4 * 2450.5 - 5000) && cerca(ventaBold.ganancia, gananciaDeVenta(ventaBold)), "Pagos: la ganancia descuenta el costo y la comisión");
        ok($("metodoPagoVenta").value === "EFECTIVO" && $("comisionPagoVenta").value === "0", "Pagos: después de registrar, el formulario vuelve a EFECTIVO sin comisión");

        $("desdeReporte").value = hoy;
        $("hastaReporte").value = hoy;
        mostrarReportes();
        ok($("repComisiones").textContent === formatoMoneda(5000) && $("tablaReporteMetodos").textContent.includes("BOLD"), "Reportes: muestran las comisiones y los pagos por método");

        // Abono mal digitado: se anula el pago, no la venta
        escribir("productoVenta", "MIEL DE BOSQUE ALTO");
        escribir("cantidadVenta", 2);
        escribir("precioVenta", "25.000");
        escribir("terceroVenta", "CLIENTE FINAL");
        escribir("estadoPagoVenta", "PENDIENTE");
        escribir("abonoInicialVenta", "20.000");
        escribir("metodoPagoVenta", "TRANSFERENCIA");
        registrarVenta();

        const ventaCredito = leer("ventas").slice(-1)[0];
        ok(saldoDeVenta(ventaCredito) === 30000 && ventaCredito.pagos[0].metodo === "TRANSFERENCIA", "Pagos: el abono inicial guarda su método (NEQUI / TRANSFERENCIA)");

        anularPagoVenta(ventaCredito.id, 0);
        ok(saldoDeVenta(leer("ventas").slice(-1)[0]) === 50000 && leer("ventas").slice(-1)[0].pagos[0].anulado === true, "Pagos: anular un abono mal digitado devuelve el saldo ($50.000) sin borrarlo");

        // Anular la venta: el mensaje dice qué volvió y con cuánto queda
        anularVenta(ventaCredito.id);
        ok(ultimoAviso().includes("Volvió al inventario") && ultimoAviso().includes("MIEL DE BOSQUE ALTO") && buscar("productos", "MIEL DE BOSQUE ALTO").stock === 6, "Anular venta: el aviso detalla lo devuelto (MIEL DE BOSQUE ALTO 4 → 6)");

        // Filtros de los historiales
        escribir("filtroVentas", "ANULADAS");
        ok($("tablaVentas").rows.length === leer("ventas").filter(v => v.anulada).length && !$("tablaVentas").textContent.includes("FERIA DE LA MIEL"), "Filtros: el historial de ventas puede mostrar solo las anuladas");
        escribir("filtroVentas", "PENDIENTES");
        ok($("tablaVentas").rows.length === 1 && $("tablaVentas").textContent.includes("No hay ventas"), "Filtros: sin ventas pendientes, avisa que no hay resultados");
        escribir("filtroVentas", "TODAS");

        escribir("filtroProduccion", "ANULADOS");
        ok($("tablaProduccion").rows.length === 1 && $("tablaProduccion").textContent.includes("ANULADA"), "Filtros: el historial de producción puede mostrar solo las anuladas");
        escribir("filtroProduccion", "TODOS");

        escribir("filtroCompras", "ANULADOS");
        ok($("tablaCompras").rows.length === 2, "Filtros: el historial de compras puede mostrar solo las anuladas");
        escribir("filtroCompras", "TODOS");

        // Anular un ajuste mal registrado
        ajuste("INSUMO", buscar("insumos", "TARRO").id, "ROTURA", 3, "Eran de otro lote");
        ok(buscar("insumos", "TARRO").stock === 95, "Ajustes: rotura de 3 tarros (98 → 95)");
        anularAjuste(leer("ajustes").slice(-1)[0].id);
        ok(buscar("insumos", "TARRO").stock === 98 && leer("ajustes").slice(-1)[0].anulado === true, "Anular ajuste: la existencia vuelve (95 → 98) y el ajuste queda en el historial");
        const kTarro2 = obtenerKardex("INSUMO", buscar("insumos", "TARRO").id);
        ok(kTarro2.filas.slice(-1)[0].saldo === 98 && kTarro2.filas.some(f => f.movimiento === "ANULACIÓN DE AJUSTE"), "Kardex: muestra la anulación del ajuste y el saldo sigue cuadrando");

        // Recetas por bloques y con listas desplegables
        mostrarSeccion("recetas");
        ok($("productoReceta").tagName === "SELECT" && [...$("productoReceta").options].some(o => o.value === "MIEL DE BOSQUE ALTO"), "Recetas: el producto se elige de una lista desplegable");
        escribir("tipoComponente", "INSUMO");
        ok([...$("componenteReceta").options].some(o => o.value === "TARRO" && o.textContent.includes("stock")), "Recetas: los insumos salen en la lista con su existencia");
        ok($("listaRecetas").querySelectorAll(".tarjeta-receta").length === 2, "Recetas: cada receta se muestra en su propio bloque");

        receta("MIEL DE BOSQUE ALTO", "INSUMO", "TARRO", 1);
        receta("MIEL DE BOSQUE ALTO", "INSUMO", "TAPA", 1);
        ok($("listaRecetas").querySelectorAll(".tarjeta-receta").length === 3, "Recetas: la receta nueva aparece como un bloque más");
        eliminarRecetaCompleta("MIEL DE BOSQUE ALTO");
        ok(!leer("recetas").some(r => r.producto === "MIEL DE BOSQUE ALTO"), "Recetas: una receta sin producciones se elimina completa de una vez");

        eliminarRecetaCompleta("VELAS DE CERA DE ABEJAS");
        ok(leer("recetas").filter(r => r.producto === "VELAS DE CERA DE ABEJAS").every(r => r.activo === false), "Recetas: una receta ya usada en producción se desactiva (no se pierde el historial)");
        leer("recetas").filter(r => r.producto === "VELAS DE CERA DE ABEJAS").forEach(r => reactivarReceta(r.id));

        // Producto eliminado con historial: deja de contar
        const productosAntes = Number($("totalProductosInicio").textContent);
        eliminarProducto(buscar("productos", "MIEL DE BOSQUE ALTO").id);
        ok(!estaActivo(buscar("productos", "MIEL DE BOSQUE ALTO")) && Number($("totalProductosInicio").textContent) === productosAntes - 1, "Eliminar producto con ventas: queda inactivo y deja de contar en Inicio");
        ok(!$("tablaProductosGestion").textContent.includes("MIEL DE BOSQUE ALTO") && !$("tablaInventario").textContent.includes("MIEL DE BOSQUE ALTO"), "Filtros: el producto inactivo sale de la lista de activos y del inventario actual");
        escribir("filtroProductos", "INACTIVOS");
        ok($("tablaProductosGestion").textContent.includes("MIEL DE BOSQUE ALTO") && $("tablaProductosGestion").textContent.includes("Reactivar"), "Filtros: el producto inactivo aparece en «Inactivos» para reactivarlo");
        escribir("filtroProductos", "ACTIVOS");
        reactivarRegistro("productos", buscar("productos", "MIEL DE BOSQUE ALTO").id);

        // Producto renombrado y otro nuevo con el nombre viejo (caso real de la prueba)
        const productoRapido = (nombre, stock) => {
            escribir("nombreProducto", nombre);
            escribir("tipoProducto", "PRODUCTO TERMINADO");
            escribir("stockProducto", stock);
            escribir("stockMinimo", 0);
            escribir("costoProducto", "1.000");
            registrarProducto();
        };
        const ventaRapida = (nombre, cantidad) => {
            cargarProductosVenta();
            escribir("productoVenta", nombre);
            escribir("cantidadVenta", cantidad);
            escribir("precioVenta", "10.000");
            escribir("terceroVenta", "CLIENTE FINAL");
            escribir("empaqueVenta", "NINGUNO");
            escribir("estadoPagoVenta", "PAGADO");
            registrarVenta();
            return leer("ventas").slice(-1)[0];
        };

        productoRapido("MIEL TEMPORAL", 3);
        const ventaVieja = ventaRapida("MIEL TEMPORAL", 1);
        const idViejo = buscar("productos", "MIEL TEMPORAL").id;
        editarProducto(idViejo);
        escribir("nombreProducto", "MIEL TEMPORAL ERROR");
        registrarProducto();
        productoRapido("  MIEL   TEMPORAL ", 5);
        ok(buscar("productos", "MIEL TEMPORAL") && buscar("productos", "MIEL TEMPORAL").id !== idViejo, "Nombres: se quitan los espacios dobles y se crea el producto nuevo con el nombre viejo");

        const ventaNueva = ventaRapida("MIEL TEMPORAL", 2);
        anularVenta(ventaNueva.id);
        ok(buscar("productos", "MIEL TEMPORAL").stock === 5 && buscar("productos", "MIEL TEMPORAL ERROR").stock === 2, "Anular venta: devuelve al producto correcto aunque otro producto haya tenido ese nombre antes");
        anularVenta(ventaVieja.id);
        ok(buscar("productos", "MIEL TEMPORAL ERROR").stock === 3 && buscar("productos", "MIEL TEMPORAL").stock === 5, "Anular venta: la venta anterior al cambio de nombre vuelve a su producto original");
        ok(obtenerKardex("PRODUCTO", buscar("productos", "MIEL TEMPORAL").id).filas.slice(-1)[0].saldo === 5 &&
           obtenerKardex("PRODUCTO", idViejo).filas.slice(-1)[0].saldo === 3, "Kardex: cada producto muestra solo sus propios movimientos (5 y 3)");


        // Inicio con todo el inventario
        mostrarInventario();
        ok($("tablaInventario").textContent.includes("TARRO") && $("tablaInventario").textContent.includes("MIEL (CANECA)"), "Inicio: el inventario actual incluye insumos y canecas");


        /* ======================================================
           18b. SIN VENCIMIENTO, ENVASADO POR CANECA Y CATEGORÍAS
        ====================================================== */

        ok(!$("vencimientoProduccion") && ![...$("tipoAjuste").options].some(o => o.value === "VENCIMIENTO"), "Vencimiento: producción y ajustes ya no piden fecha ni tipo de vencimiento");

        // Caneca comprada con envasado de $90.000
        escribir("fechaCompra", hoy);
        escribir("proveedorCompra", "APIARIOS DEL PARAMO");
        escribir("tipoCompra", "CANECA");
        escribir("idCanecaCompra", "");
        escribir("tipoMielCompra", "MIEL DE BOSQUE");
        escribir("pesoCanecaCompra", 20);
        escribir("costoGramoCompra", 20);
        escribir("costoEnvasadoCompra", "90.000");
        registrarCompra();
        const canecaBosque = leer("canecas").slice(-1)[0];
        ok(canecaBosque.tipoMiel === "MIEL DE BOSQUE" && canecaBosque.costoEnvasado === 90000 && leer("compras").slice(-1)[0].total === 400000,
            "Envasado: la caneca guarda lo que cobra el empacador ($90.000) y no se suma al total de la compra");
        ok($("costoEnvasadoCompra").value === "90000", "Envasado: el siguiente registro de caneca propone el último valor ($90.000)");

        escribir("nombreProducto", "MIEL DE BOSQUE 400 G");
        escribir("tipoProducto", "PRODUCTO TERMINADO");
        escribir("categoriaProducto", "");
        escribir("stockProducto", 0);
        escribir("stockMinimo", 0);
        escribir("costoProducto", "");
        registrarProducto();
        ok(buscar("productos", "MIEL DE BOSQUE 400 G").categoria === "MIELES", "Categorías: un producto nuevo toma la categoría según su nombre (MIELES)");

        mostrarSeccion("recetas");
        receta("MIEL DE BOSQUE 400 G", "MIEL", "MIEL DE BOSQUE", 400);
        receta("MIEL DE BOSQUE 400 G", "INSUMO", "TARRO", 1);
        const costoTarro = buscar("insumos", "TARRO").costoPromedio;
        ok(cerca(analizarReceta("MIEL DE BOSQUE 400 G").costoUnitario, 400 * 20 + 400 * 4.5 + costoTarro) && $("listaRecetas").textContent.includes("ENVASADO"),
            "Envasado: la receta muestra la mano de obra ($1.800 por tarro de 400 g)");

        const tarrosAntes = buscar("insumos", "TARRO").stock;
        producir("MIEL DE BOSQUE 400 G", 10);
        const produccionEnvasado = leer("producciones").slice(-1)[0];
        ok(cerca(produccionEnvasado.costoTotal, 10 * 400 * 20 + 18000 + 10 * costoTarro) &&
           produccionEnvasado.componentes.some(c => c.tipo === "ENVASADO" && cerca(c.costoTotal, 18000)),
            "Envasado: la producción suma $18.000 de envasado por 4 kg usados ($90.000 ÷ 20 kg)");

        anularProduccion(produccionEnvasado.id);
        ok(cerca(leer("canecas").find(c => c.id === canecaBosque.id).pesoDisponible, 20, 0.000001) && buscar("insumos", "TARRO").stock === tarrosAntes && !ultimoAviso().includes("MANO DE OBRA"),
            "Envasado: anular la producción devuelve miel y tarros (el envasado no es inventario)");

        // Recetas separadas por categoría
        mostrarSeccion("recetas");
        ok($("barraSubpestanas").textContent.includes("Mieles") && $("barraSubpestanas").textContent.includes("Ropa") && $("barraSubpestanas").textContent.includes("Velas"),
            "Recetas: separadas en pestañas por categoría (mieles, ropa, velas...)");
        ok($("panelRecetasVELAS").textContent.includes("VELAS DE CERA DE ABEJAS") && !$("panelRecetasVELAS").textContent.includes("MIEL DE PÁRAMO ANDINO") &&
           $("panelRecetasMIELES").textContent.includes("MIEL DE PÁRAMO ANDINO") && $("panelRecetasMIELES").textContent.includes("MIEL DE BOSQUE 400 G") && !$("panelRecetasMIELES").textContent.includes("VELAS DE CERA"),
            "Recetas: cada receta queda en la pestaña de su categoría");
        ok(![...$("productoReceta").options].some(o => o.value === "VELAS DE CERA DE ABEJAS"), "Recetas: en la pestaña Mieles la lista solo muestra mieles");
        mostrarSubpestana("recetas", "panelRecetasVELAS");
        ok($("panelRecetasVELAS").style.display === "block" && [...$("productoReceta").options].some(o => o.value === "VELAS DE CERA DE ABEJAS"),
            "Recetas: al abrir la pestaña Velas, la lista muestra las velas");

        // Camisa: producto con receta (camiseta lisa + estampado)
        insumo("CAMISETA LISA HOMBRE L CREMA", 5, 1, 30000);
        insumo("ESTAMPADO LOGO", 5, 1, 15000);
        escribir("nombreProducto", "CAMISA EUCAS HOMBRE L CREMA");
        escribir("tipoProducto", "PRODUCTO TERMINADO");
        escribir("categoriaProducto", "");
        escribir("stockProducto", 0);
        escribir("stockMinimo", 0);
        escribir("costoProducto", "");
        registrarProducto();
        mostrarSeccion("recetas");
        mostrarSubpestana("recetas", "panelRecetasROPA");
        receta("CAMISA EUCAS HOMBRE L CREMA", "INSUMO", "CAMISETA LISA HOMBRE L CREMA", 1);
        receta("CAMISA EUCAS HOMBRE L CREMA", "INSUMO", "ESTAMPADO LOGO", 1);
        producir("CAMISA EUCAS HOMBRE L CREMA", 2);
        ok(buscar("productos", "CAMISA EUCAS HOMBRE L CREMA").stock === 2 && buscar("productos", "CAMISA EUCAS HOMBRE L CREMA").costoUnitario === 45000 &&
           $("panelRecetasROPA").querySelectorAll(".tarjeta-receta").length === 1,
            "Ropa: la camisa se produce con su receta (camiseta + estampado = $45.000) y queda en la pestaña Ropa");

        cargarProductosVenta();
        ok([...$("productoVenta").querySelectorAll("optgroup")].map(g => g.label).join(",").includes("Mieles,Ropa,Velas"), "Ventas: los productos se agrupan por categoría en la lista");
        mostrarSeccion("inicio");


        /* ======================================================
           18c. FILTROS POR CATEGORÍA, TIPO Y FECHA; DESCRIPCIÓN DE TERCEROS
        ====================================================== */

        ok([...$("unidadProducto").options].map(o => o.value).join() === "UNIDAD" && [...$("tipoProducto").options].map(o => o.value).join() === "PRODUCTO TERMINADO" &&
           $("unidadProducto").disabled && $("unidadProducto").closest(".campo").textContent.includes("receta"),
            "Productos: siempre PRODUCTO TERMINADO por UNIDAD (los gramos van en la receta)");
        ok([...$("unidadInsumo").options].some(o => o.value === "GR") && $("unidadInsumo").closest(".campo").textContent.includes("cera"),
            "Insumos: GR queda para lo que se compra por peso (cera, esencias)");

        // Insumo en gramos: la compra y la receta lo dicen
        cancelarEdicionInsumo();
        escribir("nombreInsumo", "ESENCIA DE LAVANDA");
        escribir("unidadInsumo", "GR");
        escribir("stockInsumo", 100);
        escribir("stockMinimoInsumo", 500);
        escribir("costoInsumo", 30);
        registrarInsumo();
        mostrarSeccion("compras");
        escribir("tipoCompra", "INSUMO");
        escribir("insumoCompra", "ESENCIA DE LAVANDA");
        ok($("etiquetaCantidadCompra").textContent === "Cantidad (gramos)" && $("etiquetaCostoCompra").textContent === "Costo por gramo",
            "Compras: con un insumo en gramos el formulario pide gramos y costo por gramo");
        escribir("fechaCompra", hoy);
        escribir("proveedorCompra", "APIARIOS DEL PARAMO");
        escribir("cantidadCompra", 2000);
        escribir("costoUnitarioCompra", 40);
        registrarCompra();
        ok(buscar("insumos", "ESENCIA DE LAVANDA").stock === 2100 && cerca(buscar("insumos", "ESENCIA DE LAVANDA").costoPromedio, (100 * 30 + 2000 * 40) / 2100) && $("etiquetaCantidadCompra").textContent === "Cantidad",
            "Compras: 100 g a $30 + 2.000 g a $40 = costo promedio por gramo; al limpiar vuelve a 'Cantidad'");
        mostrarSeccion("recetas");
        escribir("tipoComponente", "INSUMO");
        cargarComponentesReceta();
        escribir("componenteReceta", "ESENCIA DE LAVANDA");
        mostrarUnidadComponenteReceta();
        ok($("unidadCantidadReceta").textContent.includes("gramos"), "Recetas: un insumo en GR se pide en gramos por unidad");
        escribir("tipoComponente", "MIEL");
        cargarComponentesReceta();

        // Alertas de Inicio agrupadas y la existencia al lado del nombre
        mostrarSeccion("inicio");
        const avisosStock = [...$("alertasInicio").querySelectorAll("li")].filter(li => li.textContent.startsWith("Stock bajo"));
        ok(avisosStock.length <= 2 && avisosStock.some(li => li.querySelectorAll(".alerta-grupo").length >= 1) && $("alertasInicio").textContent.includes("CAJA DE ENVIO"),
            "Inicio: los avisos de stock se agrupan (bajo / agotados) en vez de uno por artículo");
        ok([...document.querySelectorAll("#seccionInicio .inventario thead th")].map(th => th.textContent.trim()).slice(0, 2).join() === "Artículo,Existencia",
            "Inicio: en el inventario actual la existencia va junto al nombre (se ve en el celular)");

        // Historial de producción: desglose del costo (miel + insumos + envasado)
        mostrarSeccion("produccion", "panelProduccionHistorial");
        const filaEnvasado = [...$("tablaProduccion").rows].find(r => r.textContent.includes("L20261123-05") || (r.textContent.includes("MIEL DE BOSQUE 400 G") && r.textContent.includes("$108.000")));
        const filaParamo = [...$("tablaProduccion").rows].find(r => r.textContent.includes("MIEL DE PÁRAMO ANDINO"));
        const filaCamisa = [...$("tablaProduccion").rows].find(r => r.textContent.includes("CAMISA EUCAS"));
        ok(filaEnvasado && filaEnvasado.textContent.includes("Miel $80.000") && filaEnvasado.textContent.includes("Envasado $18.000") &&
           filaParamo.textContent.includes("Envasado $0") && filaCamisa.textContent.includes("Insumos $90.000") && !filaCamisa.textContent.includes("Envasado"),
            "Producción: debajo del costo total se ve cuánto fue de miel, insumos y envasado");
        mostrarSeccion("canecas");
        ok($("tablaCanecas").textContent.includes("Envasado sin registrar"), "Canecas: avisa cuál caneca con miel no tiene costo de envasado");

        /* ======================================================
           20. EQUIPOS DEL APIARIO, GASTOS Y FINANZAS
        ====================================================== */

        mostrarSeccion("terceros");
        tercero("PAULA", "SOCIO");
        tercero("ALEX", "SOCIO");
        const paula = buscar("terceros", "PAULA");
        const alex = buscar("terceros", "ALEX");
        cargarTercerosVenta();
        ok(paula && paula.tipo === "SOCIO" && ![...$("terceroVenta").options].some(o => o.textContent.includes("PAULA")),
            "Terceros: tipo SOCIO (no aparece como destino de ventas)");

        const mesHoy = rangoDeMes(Number(hoy.slice(0, 4)), Number(hoy.slice(5, 7)));
        const finMes = () => resumenFinanciero(datosFinancieros(), mesHoy.desde, mesHoy.hasta);
        const f0 = finMes();

        // Cobrado = pagos activos del mes (ventas antiguas sin pagos: en su fecha)
        const cobradoEsperado = leer("ventas").filter(v => !v.anulada).reduce((t, v) =>
            t + (Array.isArray(v.pagos)
                ? v.pagos.filter(p => !p.anulado && enRangoFechas(p.fecha || v.fecha, mesHoy.desde, mesHoy.hasta)).reduce((s, p) => s + Number(p.valor || 0), 0)
                : (enRangoFechas(v.fecha, mesHoy.desde, mesHoy.hasta) ? Number(v.totalVenta || 0) : 0)), 0);
        const comprasEsperadas = leer("compras").filter(c => !c.anulada && enRangoFechas(c.fecha, mesHoy.desde, mesHoy.hasta)).reduce((t, c) => t + Number(c.total || 0), 0);
        ok(cerca(f0.cobrado, cobradoEsperado) && cerca(f0.comprasInsumos + f0.comprasCanecas, comprasEsperadas) && cerca(f0.flujo, f0.cobrado - f0.egresos),
            "Finanzas: cobrado y compras del mes cuadran con ventas y compras; flujo = cobrado − salidas");

        // Equipos: compra de EUCAS y aporte de un socio
        mostrarSeccion("equipos");
        ok($("fechaEquipo").value === hoy && [...$("personaEquipo").options].some(o => o.textContent === "PAULA"),
            "Equipos: el formulario trae la fecha de hoy y la lista de socios");
        escribir("nombreEquipo", "ahumador");
        escribir("categoriaEquipo", "HERRAMIENTA");
        escribir("cantidadEquipo", 2);
        escribir("valorEquipo", "180.000");
        escribir("origenEquipo", "COMPRA");
        escribir("personaEquipo", String(paula.id));
        ok($("ayudaValorEquipo").textContent.includes("90.000"), "Equipos: muestra el valor de cada uno ($90.000)");
        registrarEquipo();
        const ahumador = buscar("equipos", "AHUMADOR");
        ok(ahumador && ahumador.valor === 180000 && ahumador.cantidad === 2 && ahumador.origen === "COMPRA" && ahumador.persona === "PAULA" && ahumador.estado === "EN USO",
            "Equipos: compra registrada con valor, cantidad, socio y estado EN USO");

        escribir("nombreEquipo", "TRAJE DE APICULTOR");
        escribir("valorEquipo", "250.000");
        escribir("origenEquipo", "APORTE");
        escribir("personaEquipo", "");
        registrarEquipo();
        ok(!buscar("equipos", "TRAJE DE APICULTOR") && ultimoAviso().includes("socio que lo aportó"), "Equipos: un aporte exige el socio que lo aportó");
        escribir("personaEquipo", String(alex.id));
        registrarEquipo();
        ok(buscar("equipos", "TRAJE DE APICULTOR").origen === "APORTE", "Equipos: aporte de un socio registrado");

        const f1 = finMes();
        ok(cerca(f1.equipos - f0.equipos, 180000) && cerca(f1.aportes - f0.aportes, 250000) && cerca(f1.flujo, f0.flujo - 180000) && cerca(f1.ganancia, f0.ganancia),
            "Finanzas: la compra de EUCAS sale de la caja; el aporte no; la ganancia de ventas no cambia");

        // Gastos
        mostrarSeccion("gastos");
        escribir("categoriaGasto", "ENVASADO");
        escribir("descripcionGasto", "envasado caneca c001");
        escribir("valorGasto", "90.000");
        escribir("pagadoConGasto", "CAJA");
        registrarGasto();
        escribir("categoriaGasto", "TRANSPORTE");
        escribir("descripcionGasto", "ENVÍO A BOGOTÁ");
        escribir("valorGasto", "25.000");
        escribir("pagadoConGasto", "APORTE");
        escribir("personaGasto", "");
        registrarGasto();
        const sinSocio = leer("gastos").length === 1;
        escribir("personaGasto", String(paula.id));
        registrarGasto();
        const gastoEnvasado = leer("gastos").find(g => g.descripcion === "ENVASADO CANECA C001");
        ok(sinSocio && gastoEnvasado && gastoEnvasado.valor === 90000 && leer("gastos").length === 2 && $("etiquetaPersonaGasto").textContent.includes("opcional"),
            "Gastos: de la caja sin socio; un aporte exige el socio");

        const f2 = finMes();
        ok(cerca(f2.gastos - f1.gastos, 90000) && cerca(f2.gastosPorCategoria.ENVASADO - f1.gastosPorCategoria.ENVASADO, 90000) &&
           cerca(f2.aportes - f1.aportes, 25000) && cerca(f2.flujo, f1.flujo - 90000),
            "Finanzas: el gasto de caja sale del flujo; el pagado por un socio cuenta como aporte");

        mostrarSubpestana("gastos", "panelGastoHistorial");
        escribir("filtroPagadoGastos", "APORTE");
        ok($("tablaGastos").rows.length === 1 && $("tablaGastos").textContent.includes("BOGOT") && $("resumenGastos").textContent.includes("25.000"),
            "Gastos: el historial filtra por cómo se pagó y muestra el total");
        escribir("filtroPagadoGastos", "TODOS");

        respuestaPrompt = "VALOR EQUIVOCADO";
        anularGasto(gastoEnvasado.id);
        respuestaPrompt = "PRUEBA AUTOMÁTICA";
        const f3 = finMes();
        ok(leer("gastos").find(g => g.id === gastoEnvasado.id).anulada && cerca(f3.flujo, f2.flujo + 90000) && $("tablaGastos").textContent.includes("ANULADO") === false,
            "Gastos: anular devuelve el flujo y el gasto sale de la lista de activos");

        // Dar de baja y anular equipos
        darDeBajaEquipo(ahumador.id);
        escribir("cantidadBajaEquipo", 2);
        escribir("motivoBajaEquipo", "DAÑO");
        confirmarBajaEquipo();
        mostrarFinanzas();
        ok(leer("equipos").find(e => e.id === ahumador.id).estado === "DADO DE BAJA" && cerca(finMes().equipos, f3.equipos) &&
           $("tablaFinHoy").textContent.includes(formatoMoneda(250000)),
            "Equipos: dar de baja no cambia la inversión del mes, pero sale de lo que hay en uso");
        volverAUsoEquipo(ahumador.id);
        ok(leer("equipos").find(e => e.id === ahumador.id).estado === "EN USO", "Equipos: un equipo dado de baja puede volver a estar en uso");

        // Bajas por unidades: 5 guantes, se daña 1
        mostrarSeccion("equipos", "panelEquipoRegistro");
        escribir("nombreEquipo", "GUANTES DE APICULTOR");
        escribir("categoriaEquipo", "EQUIPO");
        escribir("cantidadEquipo", 5);
        escribir("valorEquipo", "50.000");
        escribir("origenEquipo", "COMPRA");
        escribir("personaEquipo", String(paula.id));
        registrarEquipo();
        const guantes = buscar("equipos", "GUANTES DE APICULTOR");
        const inversionAntes = finMes().equipos;
        darDeBajaEquipo(guantes.id);
        ok(!$("formularioBajaEquipo").hidden && $("ayudaCantidadBaja").textContent.includes("5 de 5"), "Equipos: «Dar de baja» abre el formulario con las unidades en uso (5 de 5)");
        escribir("cantidadBajaEquipo", 1);
        escribir("motivoBajaEquipo", "PÉRDIDA");
        escribir("detalleBajaEquipo", "se quedó en el apiario");
        confirmarBajaEquipo();
        let g = leer("equipos").find(e => e.id === guantes.id);
        ok(g.cantidad === 5 && unidadesEnUso(g) === 4 && estadoEquipo(g) === "EN USO" && g.bajas.length === 1 && g.bajas[0].motivo === "PÉRDIDA" && $("formularioBajaEquipo").hidden,
            "Equipos: dar de baja 1 de 5 guantes deja 4 en uso (la cantidad ingresada sigue en 5)");
        mostrarSeccion("equipos", "panelEquipoLista");
        const filaGuantes = [...$("tablaEquipos").rows].find(r => r.textContent.includes("GUANTES"));
        ok(filaGuantes.textContent.includes("En uso: 4") && filaGuantes.textContent.includes("1 por pérdida") && filaGuantes.textContent.includes("Deshacer baja") && filaGuantes.textContent.includes("Dar de baja"),
            "Equipos: la tabla muestra 4 en uso, la baja con su motivo y los botones");
        ok(cerca(finMes().equipos, inversionAntes) && cerca(valorEnUso(g), 40000) && $("resumenEquipos").textContent.includes("Dadas de baja"),
            "Equipos: la inversión del mes no cambia; lo que sigue en uso vale $40.000");
        darDeBajaEquipo(guantes.id);
        escribir("cantidadBajaEquipo", 5);
        confirmarBajaEquipo();
        ok(unidadesEnUso(leer("equipos").find(e => e.id === guantes.id)) === 4 && ultimoAviso().includes("Solo hay 4 en uso"), "Equipos: no deja dar de baja más unidades de las que hay en uso");
        escribir("cantidadBajaEquipo", 4);
        confirmarBajaEquipo();
        g = leer("equipos").find(e => e.id === guantes.id);
        ok(estadoEquipo(g) === "DADO DE BAJA" && unidadesEnUso(g) === 0, "Equipos: con todas las unidades de baja queda DADO DE BAJA");
        volverAUsoEquipo(guantes.id);
        g = leer("equipos").find(e => e.id === guantes.id);
        ok(unidadesEnUso(g) === 4 && g.bajas.length === 1, "Equipos: «Deshacer baja» quita solo la última baja");
        editarEquipo(guantes.id);
        escribir("cantidadEquipo", 0.5);
        registrarEquipo();
        ok(leer("equipos").find(e => e.id === guantes.id).cantidad === 5 && ultimoAviso().includes("no puede ser menor"), "Equipos: al editar, la cantidad no puede quedar por debajo de lo dado de baja");
        cancelarEdicionEquipo();

        const traje = buscar("equipos", "TRAJE DE APICULTOR");
        anularEquipo(traje.id);
        ok(leer("equipos").find(e => e.id === traje.id).anulada && cerca(finMes().aportes, f3.aportes - 250000),
            "Equipos: anular un registro equivocado lo saca de Finanzas");

        // Saldo inicial de caja y pantallas de Finanzas
        mostrarSeccion("finanzas");
        mostrarSubpestana("finanzas", "panelFinanzasAnual");
        escribir("saldoInicialCaja", "500.000");
        escribir("fechaSaldoInicial", mesHoy.desde);
        guardarSaldoInicial();
        const caja = JSON.parse(localStorage.getItem("cajaInicial"));
        const saldoEsperado = 500000 + finMes().flujo;
        mostrarSubpestana("finanzas", "panelFinanzasMes");
        ok(caja && caja.valor === 500000 && cerca(saldoDeCajaAl(datosFinancieros(), mesHoy.hasta), saldoEsperado) && $("finSaldo").textContent === textoConSigno(saldoEsperado),
            "Finanzas: saldo de caja = saldo inicial + flujo del mes");
        ok($("finFlujo").textContent === textoConSigno(finMes().flujo) && $("tablaFinEgresos").textContent.includes("Equipos y materiales comprados"),
            "Finanzas: el resumen del mes muestra el flujo y el detalle de salidas de caja");

        mostrarSubpestana("finanzas", "panelFinanzasAnual");
        ok($("tablaFinMeses").rows.length === 13 && $("tablaFinMeses").textContent.includes("Total " + hoy.slice(0, 4)) && $("graficoFinanzas").querySelector("svg"),
            "Finanzas: tabla de los 12 meses con total del año y gráfico");

        mostrarSubpestana("finanzas", "panelFinanzasAportes");
        const filaPaula = [...$("tablaAportes").rows].find(r => r.textContent.includes("PAULA"));
        ok(filaPaula && filaPaula.textContent.includes("$230.000") && filaPaula.textContent.includes("$25.000") && ![...$("tablaAportes").rows].some(r => r.textContent.includes("ALEX")),
            "Finanzas: aportes y compras por socio (lo anulado no cuenta)");

        // Respaldo con los módulos nuevos
        const respaldoNuevo = construirRespaldo();
        ok(respaldoNuevo.datos.equipos.length === 3 && respaldoNuevo.datos.gastos.length === 2 && respaldoNuevo.datos.cajaInicial.valor === 500000,
            "Respaldo: incluye equipos, gastos y el saldo inicial de caja");
        localStorage.removeItem("cajaInicial");
        aplicarRespaldo(JSON.parse(JSON.stringify(respaldoNuevo)));
        ok(JSON.parse(localStorage.getItem("cajaInicial")).valor === 500000 && leer("equipos").length === 3 && leer("equipos").find(e => e.nombre === "GUANTES DE APICULTOR").bajas.length === 1, "Respaldo: al importarlo vuelven equipos, gastos y saldo inicial");
        mostrarSeccion("inicio");


        // Detalles de abejas
        ok(getComputedStyle(document.querySelector(".encabezado-pagina"), "::after").backgroundImage.includes("data:image/svg") &&
           getComputedStyle(document.querySelector(".barra-lateral > header"), "::after").backgroundImage.includes("data:image/svg"),
            "Diseño: abejas en el menú y en el título de cada pantalla");

        // Productos registrados por categoría
        mostrarSeccion("inventario");
        escribir("filtroCategoriaProductos", "VELAS");
        ok($("tablaProductosGestion").textContent.includes("VELAS DE CERA DE ABEJAS") && !$("tablaProductosGestion").textContent.includes("MIEL DE PÁRAMO ANDINO") &&
           [...$("filtroCategoriaProductos").options].some(o => o.textContent === "Velas (1)"),
            "Productos: filtro por categoría (solo velas) con el conteo de cada una");
        escribir("filtroCategoriaProductos", "TODAS");

        // Inventario actual por categoría
        mostrarSeccion("inicio");
        escribir("filtroInventario", "INSUMOS");
        ok($("tablaInventario").textContent.includes("TARRO") && !$("tablaInventario").textContent.includes("MIEL (CANECA)") && !$("tablaInventario").textContent.includes("MIEL DE PÁRAMO ANDINO"),
            "Inicio: el inventario actual se filtra por insumos");
        escribir("filtroInventario", "ROPA");
        ok($("tablaInventario").textContent.includes("CAMISA EUCAS HOMBRE L CREMA") && !$("tablaInventario").textContent.includes("TARRO"), "Inicio: el inventario actual se filtra por categoría (ropa)");
        escribir("filtroInventario", "CANECAS");
        ok($("tablaInventario").textContent.includes("MIEL (CANECA)") && !$("tablaInventario").textContent.includes("CAMISA"), "Inicio: el inventario actual muestra solo las canecas");
        escribir("filtroInventario", "TODO");

        // Terceros: descripción y filtro por tipo
        escribir("nombreTercero", "TIENDA NATURAL CHIA");
        escribir("telefonoTercero", "3110000000");
        escribir("contactoTercero", "LAURA");
        escribir("tipoTercero", "DISTRIBUIDOR");
        escribir("descripcionTercero", "Tienda naturista en Chía, paga a 30 días");
        registrarTercero();
        ok(buscar("terceros", "TIENDA NATURAL CHIA").descripcion === "Tienda naturista en Chía, paga a 30 días" && $("tablaTerceros").textContent.includes("paga a 30 días") && $("descripcionTercero").value === "",
            "Terceros: cada tercero guarda y muestra su descripción");
        editarTercero(buscar("terceros", "TIENDA NATURAL CHIA").id);
        ok($("descripcionTercero").value.includes("Chía"), "Terceros: al editar se carga la descripción");
        escribir("descripcionTercero", "Tienda naturista en Chía");
        registrarTercero();
        ok(buscar("terceros", "TIENDA NATURAL CHIA").descripcion === "Tienda naturista en Chía", "Terceros: la descripción se puede corregir");
        escribir("filtroTerceros", "PROVEEDOR");
        ok($("tablaTerceros").textContent.includes("APIARIOS DEL PARAMO") && !$("tablaTerceros").textContent.includes("TIENDA NATURAL CHIA") &&
           [...$("filtroTerceros").options].some(o => o.textContent.startsWith("Distribuidores (")),
            "Terceros: filtro por tipo (solo proveedores)");
        escribir("filtroTerceros", "TODOS");

        // Historial de producción: categoría, búsqueda y fechas
        mostrarSeccion("produccion", "panelProduccionHistorial");
        escribir("filtroCategoriaProduccion", "VELAS");
        ok([...$("tablaProduccion").rows].every(r => r.textContent.includes("VELAS DE CERA DE ABEJAS")) && $("tablaProduccion").rows.length >= 1, "Producción: el historial se filtra por categoría (velas)");
        escribir("filtroCategoriaProduccion", "TODAS");
        const loteBuscado = leer("producciones").find(p => p.producto === "CAMISA EUCAS HOMBRE L CREMA").lote;
        escribir("buscarProduccion", loteBuscado);
        ok($("tablaProduccion").rows.length === 1 && $("tablaProduccion").textContent.includes("CAMISA EUCAS"), "Producción: se puede buscar por lote o producto");
        escribir("buscarProduccion", "");
        escribir("periodoProduccion", "MES_ANTERIOR");
        ok($("tablaProduccion").textContent.includes("No hay registros con este filtro"), "Producción: filtro de fechas (el mes anterior no tiene producciones)");
        escribir("periodoProduccion", "RANGO");
        ok(!$("rangoProduccion").hidden && $("desdeProduccion").value !== "" && $("tablaProduccion").rows.length === leer("producciones").length,
            "Producción: 'Elegir fechas' muestra desde/hasta y propone el mes actual");
        escribir("periodoProduccion", "TODO");
        ok($("rangoProduccion").hidden, "Producción: con 'Todas las fechas' se ocultan desde/hasta");

        // Historial de ventas por fecha (los totales siguen al filtro)
        // Notas cortas antes de usar cada sección
        ok(document.querySelectorAll(".nota-guia").length >= 12 &&
           $("panelCanecasLista").querySelector(".nota-guia").textContent.includes("más antigua") &&
           $("panelCanecasLista").querySelector(".nota-guia").textContent.includes("$3,75") &&
           $("panelProduccionHistorial").querySelector(".nota-guia").textContent.includes("envasado"),
            "Notas: cada sección explica lo que hay que saber antes (uso de canecas, envasado, costos)");

        mostrarSeccion("ventas", "panelVentaHistorial");
        const totalTodas = $("totalVentasRegistradas").textContent;
        escribir("periodoVentas", "MES_ANTERIOR");
        ok($("tablaVentas").textContent.includes("No hay ventas") && $("totalVentasRegistradas").textContent === "$0" && $("notaTotalesVentas").textContent.includes("historial"),
            "Ventas: filtro por fecha; los totales son solo del periodo elegido");
        escribir("periodoVentas", "HOY");
        ok($("totalVentasRegistradas").textContent === totalTodas && $("tablaVentas").rows.length === leer("ventas").length, "Ventas: el filtro 'Hoy' muestra las ventas de hoy");
        escribir("periodoVentas", "RANGO");
        escribir("desdeVentas", hoy);
        escribir("hastaVentas", hoy);
        $("hastaVentas").dispatchEvent(new Event("change"));
        ok($("tablaVentas").rows.length === leer("ventas").length, "Ventas: rango de fechas a elección (desde / hasta)");
        escribir("periodoVentas", "TODO");
        ok($("notaTotalesVentas").textContent.includes("todas las ventas"), "Ventas: sin filtros, los totales son de todas las ventas");
        mostrarSeccion("inicio");


        /* ======================================================
           19. DISEÑO
        ====================================================== */

        mostrarSeccion("ventas");
        const pestanaActiva = document.querySelector("nav button.activo");
        ok(pestanaActiva && pestanaActiva.textContent.trim() === "Ventas", "Diseño: el menú marca la sección abierta");
        ok($("tablaVentas").querySelector(".estado-ok, .estado-pendiente, .estado-inactivo") !== null, "Diseño: los estados de pago se muestran como etiquetas de color");

        const fondo = getComputedStyle(document.body).backgroundColor;
        ok(fondo === "rgb(254, 243, 218)", "Diseño: estilos.css cargado con la paleta del manual (fondo crema #FEF3DA)");

        ok($("tituloSeccion").textContent === "Ventas" && $("descripcionSeccion").textContent.length > 10, "Diseño: cada pantalla muestra su título y una explicación");

        const avisosAntes = $("avisos").children.length;
        mostrarAviso("Mensaje de prueba registrado correctamente.");
        const avisoNuevo = $("avisos").lastElementChild;
        ok($("avisos").children.length === Math.min(avisosAntes + 1, 3) && avisoNuevo.classList.contains("aviso-exito"), "Diseño: los mensajes aparecen dentro de la página");
        avisoNuevo.remove();

        escribir("productoVenta", "MIEL DE PÁRAMO ANDINO");
        escribir("cantidadVenta", 2);
        escribir("precioVenta", "25.000");
        ok($("resumenVenta").textContent.includes("Total a cobrar") && $("resumenVenta").textContent.includes(formatoMoneda(50000)), "Diseño: el resumen de la venta muestra el total en pesos ($50.000)");

        const menu = [...document.querySelectorAll("nav button")].map(b => b.textContent.trim());
        ok(menu.indexOf("Compras") < menu.indexOf("Producción") && menu.indexOf("Producción") < menu.indexOf("Ventas") && menu.includes("Recetas"), "Diseño: el menú sigue el orden de trabajo (comprar → producir → vender) y tiene Recetas");

        mostrarSeccion("ventas");
        ok($("barraSubpestanas").querySelectorAll("button").length === 3 && $("panelVentaRegistro").style.display === "block" && $("panelVentaHistorial").style.display === "none", "Diseño: Ventas se divide en pestañas (nueva venta, historial, por cobrar)");
        mostrarSubpestana("ventas", "panelVentaHistorial");
        ok($("panelVentaHistorial").style.display === "block" && $("panelVentaRegistro").style.display === "none", "Diseño: al cambiar de pestaña se ve el historial sin bajar por la página");

        mostrarSeccion("recetas");
        ok($("seccionRecetas").style.display === "block" && $("seccionProduccion").style.display === "none" && $("barraSubpestanas").querySelectorAll("button").length === 5, "Diseño: Recetas tiene su propia opción en el menú, aparte de Producción, con pestañas por categoría");


        /* ======================================================
           21. AUDITORÍA: HACER Y DESHACER
           Registra de todo, lo anula en dos órdenes distintos y
           revisa que existencias, costos, canecas, kardex y
           finanzas vuelvan exactamente a como estaban.
        ====================================================== */

        const resultadoAuditoria =
        (function auditoriaEUCAS() {

            const resultados = [];
            const ok = (condicion, descripcion, detalle) =>
                resultados.push({ ok: Boolean(condicion), descripcion, detalle: condicion ? "" : (detalle || "") });

            const avisos = [];
            let respuestaConfirm = true;
            let respuestaPrompt = "AUDITORIA";
            window.alert = m => avisos.push(String(m));
            window.confirm = m => { avisos.push(String(m)); return respuestaConfirm; };
            window.prompt = () => respuestaPrompt;

            const $ = id => document.getElementById(id);
            const escribir = (id, valor) => {
                const campo = $(id);
                if (!campo) throw new Error("No existe el campo " + id);
                campo.value = valor;
                campo.dispatchEvent(new Event(campo.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
            };
            const leer = clave => JSON.parse(localStorage.getItem(clave) || "[]");
            const ultimo = () => avisos[avisos.length - 1] || "";
            const cerca = (a, b, tolerancia = 0.01) => Math.abs(Number(a) - Number(b)) <= tolerancia;
            const porNombre = (clave, nombre) => leer(clave).find(r => mismoNombre(r.nombre, nombre));
            const hoy = obtenerFechaActual();

            /* ---------- Fotografía del estado ---------- */

            const foto = () => ({
                productos: Object.fromEntries(leer("productos").map(p => [p.id, { nombre: p.nombre, stock: Number(p.stock || 0), costo: Number(p.costoUnitario || 0), activo: estaActivo(p) }])),
                insumos: Object.fromEntries(leer("insumos").map(i => [i.id, { nombre: i.nombre, stock: Number(i.stock || 0), costo: Number(i.costoPromedio || 0), activo: estaActivo(i) }])),
                canecas: Object.fromEntries(leer("canecas").map(c => [c.id, { nombre: c.id, stock: Number(c.pesoDisponible || 0), costo: Number(c.costoGramo || 0), activo: estaActivo(c) }]))
            });

            // Diferencias en existencias y costos (el costo solo importa si hay existencias)
            const diferencias = (antes, despues) => {
                const lista = [];
                ["productos", "insumos", "canecas"].forEach(grupo => {
                    Object.keys(antes[grupo]).forEach(id => {
                        const a = antes[grupo][id];
                        const d = despues[grupo][id];
                        if (!d) { lista.push(`${grupo} ${a.nombre}: desapareció`); return; }
                        if (!cerca(a.stock, d.stock, 0.000001)) lista.push(`${grupo} ${a.nombre}: existencia ${a.stock} → ${d.stock}`);
                        if (a.stock > 0 && !cerca(a.costo, d.costo, 0.01)) lista.push(`${grupo} ${a.nombre}: costo ${a.costo} → ${d.costo}`);
                        if (a.activo !== d.activo) lista.push(`${grupo} ${a.nombre}: activo ${a.activo} → ${d.activo}`);
                    });
                });
                return lista;
            };

            // Saldo inicial que deduce el kardex: si una operación mueve existencias
            // sin dejar su movimiento (o al revés), este número cambia.
            const kardexBase = () => {
                const r = {};
                leer("productos").forEach(p => { r["P" + p.id] = obtenerKardex("PRODUCTO", p.id).saldoInicial; });
                leer("insumos").forEach(i => { r["I" + i.id] = obtenerKardex("INSUMO", i.id).saldoInicial; });
                return r;
            };
            const kardexCambios = base => {
                const ahora = kardexBase();
                return Object.keys(base).filter(k => !cerca(base[k], ahora[k], 0.000001)).map(k => `${k}: ${base[k]} → ${ahora[k]}`);
            };
            const canecasDescuadradas = () =>
                leer("canecas").map(c => {
                    const k = obtenerKardex("CANECA", c.id);
                    const final = k.filas.length ? k.filas[k.filas.length - 1].saldo : k.saldoInicial;
                    return cerca(final, k.saldoActual, 0.000001) ? null : `${c.id}: kardex ${final} / real ${k.saldoActual}`;
                }).filter(Boolean);
            const negativos = () =>
                leer("productos").concat(leer("insumos")).filter(r => Number(r.stock) < -0.000001).map(r => r.nombre)
                    .concat(leer("canecas").filter(c => Number(c.pesoDisponible) < -0.000001).map(c => c.id));

            const finanzas = () => {
                const r = resumenFinanciero(datosFinancieros(), "", "");
                return { ventas: r.ventas, cobrado: r.cobrado, egresos: r.egresos, flujo: r.flujo, ganancia: r.ganancia, aportes: r.aportes, sinCobrar: r.sinCobrar };
            };
            const finanzasIguales = (a, b) => Object.keys(a).filter(k => !cerca(a[k], b[k], 0.01)).map(k => `${k}: ${a[k]} → ${b[k]}`);

            const revisar = (etapa, base) => {
                const k = kardexCambios(base);
                ok(k.length === 0, `${etapa}: el kardex explica cada cambio de existencias`, k.join("; "));
                const c = canecasDescuadradas();
                ok(c.length === 0, `${etapa}: el kardex de cada caneca cuadra con su peso`, c.join("; "));
                const n = negativos();
                ok(n.length === 0, `${etapa}: ninguna existencia negativa`, n.join(", "));
            };

            /* ---------- Formularios (como los llena la persona) ---------- */

            const tercero = (nombre, tipo) => {
                if (porNombre("terceros", nombre)) return;
                mostrarSeccion("terceros");
                escribir("nombreTercero", nombre); escribir("telefonoTercero", "3000000000");
                escribir("contactoTercero", "AUDITORIA"); escribir("tipoTercero", tipo);
                registrarTercero();
            };
            const insumoNuevo = (nombre, stock, costo, unidad = "UNIDAD") => {
                mostrarSeccion("inventario");
                cancelarEdicionInsumo();
                escribir("nombreInsumo", nombre); escribir("unidadInsumo", unidad);
                escribir("stockInsumo", stock); escribir("stockMinimoInsumo", 0); escribir("costoInsumo", costo);
                registrarInsumo();
            };
            const compraInsumo = (nombre, cantidad, costo) => {
                mostrarSeccion("compras");
                escribir("fechaCompra", hoy); escribir("proveedorCompra", "AUD PROVEEDOR");
                escribir("tipoCompra", "INSUMO"); cargarInsumosCompra();
                escribir("insumoCompra", nombre); escribir("cantidadCompra", cantidad); escribir("costoUnitarioCompra", costo);
                registrarCompra();
                return leer("compras").slice(-1)[0];
            };
            const compraCaneca = (tipoMiel, kg, costoGramo, envasado) => {
                mostrarSeccion("compras");
                escribir("fechaCompra", hoy); escribir("proveedorCompra", "AUD PROVEEDOR");
                escribir("tipoCompra", "CANECA");
                escribir("idCanecaCompra", ""); escribir("tipoMielCompra", tipoMiel);
                escribir("pesoCanecaCompra", kg); escribir("costoGramoCompra", costoGramo);
                escribir("costoEnvasadoCompra", envasado);
                registrarCompra();
                return { compra: leer("compras").slice(-1)[0], caneca: leer("canecas").slice(-1)[0] };
            };
            const productoNuevo = (nombre, stock, costo) => {
                mostrarSeccion("inventario");
                cancelarEdicionProducto();
                escribir("nombreProducto", nombre); escribir("categoriaProducto", "");
                escribir("stockProducto", stock); escribir("stockMinimo", 0); escribir("costoProducto", costo);
                registrarProducto();
            };
            const receta = (producto, tipo, componente, cantidad) => {
                mostrarSeccion("inicio");   // sin pestaña de categoría: la lista trae todos los productos
                cargarOpcionesReceta();
                escribir("productoReceta", producto); escribir("tipoComponente", tipo);
                cargarComponentesReceta();
                escribir("componenteReceta", componente); escribir("cantidadReceta", cantidad);
                registrarReceta();
            };
            const producir = (producto, cantidad) => {
                mostrarSeccion("produccion");
                cargarProductosProduccion();
                escribir("fechaProduccion", hoy); escribir("productoProduccion", producto);
                escribir("cantidadProduccion", cantidad); escribir("loteProduccion", "");
                registrarProduccion();
                return leer("producciones").slice(-1)[0];
            };
            const ajuste = (tipoItem, id, tipo, cantidad) => {
                mostrarSeccion("ajustes");
                escribir("fechaAjuste", hoy); escribir("tipoItemAjuste", tipoItem);
                cargarItemsAjuste();
                escribir("itemAjuste", String(id)); escribir("tipoAjuste", tipo);
                escribir("cantidadAjuste", cantidad); escribir("observacionAjuste", "AUDITORIA");
                registrarAjuste();
                return leer("ajustes").slice(-1)[0];
            };
            const renombrarProducto = (nombre, nuevo) => {
                mostrarSeccion("inventario");
                editarProducto(porNombre("productos", nombre).id);
                escribir("nombreProducto", nuevo);
                registrarProducto();
            };

            let total = 0;

            try {

                /* ======================================================
                   PREPARACIÓN (antes de la foto inicial)
                ====================================================== */

                tercero("AUD PROVEEDOR", "PROVEEDOR");
                tercero("AUD CLIENTE", "DISTRIBUIDOR");
                tercero("AUD SOCIA", "SOCIO");

                insumoNuevo("AUD TARRO", 50, 900);
                insumoNuevo("AUD TAPA", 50, 300);
                insumoNuevo("AUD CAJA REGALO", 10, 1500);
                insumoNuevo("AUD CERA", 2000, 40, "GR");

                // Empaques de envío con existencias suficientes
                [["BOLSA", 500], ["CAJA DE ENVÍO", 2000]].forEach(([nombre, costo]) => {
                    const existente = leer("insumos").find(i => estaActivo(i) && buscarNombreEmpaque(i.nombre) === nombre);
                    if (!existente) insumoNuevo(nombre, 10, costo);
                    else if (Number(existente.stock) < 5) compraInsumo(existente.nombre, 10, costo);
                });

                const canA = compraCaneca("AUD MIEL", 2, 20, "9.000").caneca;
                const canB = compraCaneca("AUD MIEL", 3, 25, "").caneca;

                productoNuevo("AUD MIEL 500 G", 4, "12.000");
                productoNuevo("AUD CAJA X2", 0, "");
                productoNuevo("AUD VELA", 0, "");

                receta("AUD MIEL 500 G", "MIEL", "AUD MIEL", 500);
                receta("AUD MIEL 500 G", "INSUMO", "AUD TARRO", 1);
                receta("AUD MIEL 500 G", "INSUMO", "AUD TAPA", 1);
                receta("AUD CAJA X2", "PRODUCTO", "AUD MIEL 500 G", 2);
                receta("AUD CAJA X2", "INSUMO", "AUD CAJA REGALO", 1);
                receta("AUD VELA", "INSUMO", "AUD CERA", 150);

                ok(leer("recetas").filter(r => String(r.producto).startsWith("AUD")).length === 6, "Preparación: recetas de la auditoría registradas", ultimo());

                const S0 = foto();
                const K0 = kardexBase();
                const F0 = finanzas();
                revisar("Inicio", K0);


                /* ======================================================
                   RONDA 1: registrar de todo y deshacer en orden inverso
                ====================================================== */

                const ronda = (numero, ordenDeshacer) => {

                    const compraTarro = compraInsumo("AUD TARRO", 20, 1100);
                    ok(porNombre("insumos", "AUD TARRO").stock === 70 && cerca(porNombre("insumos", "AUD TARRO").costoPromedio, (50 * 900 + 20 * 1100) / 70),
                        `Ronda ${numero}: compra de tarros suma y promedia el costo`);

                    const { compra: compraC, caneca: canC } = compraCaneca("AUD MIEL", 1, 30, "");

                    const prodMiel = producir("AUD MIEL 500 G", 6);
                    const usadas = (prodMiel.canecasUsadas || []).map(u => `${u.id}:${u.gramos}`).join(",");
                    ok(usadas === `${canA.id}:2000,${canB.id}:1000`, `Ronda ${numero}: la producción usa primero la caneca más antigua y sigue con la otra`, usadas);
                    const costoEsperado = 2000 * 20 + 1000 * 25 + 9000 + 6 * ((50 * 900 + 20 * 1100) / 70) + 6 * 300;
                    ok(cerca(prodMiel.costoTotal, costoEsperado), `Ronda ${numero}: costo de producción = miel + envasado + insumos`, `${prodMiel.costoTotal} vs ${costoEsperado}`);

                    const prodCaja = producir("AUD CAJA X2", 2);
                    ok(prodCaja && !prodCaja.anulada && porNombre("productos", "AUD MIEL 500 G").stock === 6 && porNombre("productos", "AUD CAJA X2").stock === 2,
                        `Ronda ${numero}: la caja usa tarros ya producidos (10 → 6)`);

                    const prodVela = producir("AUD VELA", 4);
                    ok(porNombre("insumos", "AUD CERA").stock === 2000 - 600, `Ronda ${numero}: la vela descuenta la cera en gramos`);

                    renombrarProducto("AUD MIEL 500 G", "AUD MIEL 500 GR");
                    const prodExtra = producir("AUD MIEL 500 GR", 1);
                    ok(prodExtra && porNombre("productos", "AUD MIEL 500 GR").stock === 7, `Ronda ${numero}: tras renombrar, la receta sigue funcionando`, ultimo());

                    // Venta con dos productos, caja + bolsa, pendiente con abono
                    mostrarSeccion("ventas");
                    limpiarPedidoVenta();
                    cargarProductosVenta(); cargarTercerosVenta();
                    escribir("fechaVenta", hoy);
                    escribir("productoVenta", "AUD MIEL 500 GR"); escribir("cantidadVenta", 3); escribir("precioVenta", "25.000");
                    agregarLineaVenta();
                    escribir("productoVenta", "AUD CAJA X2"); escribir("cantidadVenta", 1); escribir("precioVenta", "60.000");
                    escribir("terceroVenta", "AUD CLIENTE");
                    escribir("empaqueVenta", "CAJA_BOLSA"); escribir("cantidadEmpaquesVenta", 1);
                    escribir("estadoPagoVenta", "PENDIENTE"); escribir("abonoInicialVenta", "30.000");
                    escribir("metodoPagoVenta", "EFECTIVO");
                    calcularTotalesVenta();
                    registrarVenta();
                    const venta = leer("ventas").slice(-1)[0];
                    ok(venta && venta.totalVenta === 135000 && saldoDeVenta(venta) === 105000 && porNombre("productos", "AUD MIEL 500 GR").stock === 4 && porNombre("productos", "AUD CAJA X2").stock === 1,
                        `Ronda ${numero}: venta de 2 productos descuenta stock y queda saldo pendiente`, ultimo());

                    // Abono con Bold (5 %), luego se anula ese abono
                    mostrarSeccion("ventas", "panelVentaCobrar");
                    escribir("abonoVenta" + venta.id, "105.000");
                    escribir("metodoAbono" + venta.id, "BOLD");
                    registrarPagoVenta(venta.id);
                    let v = leer("ventas").find(x => x.id === venta.id);
                    ok(saldoDeVenta(v) === 0 && cerca(comisionDeVenta(v), 5250), `Ronda ${numero}: el abono con Bold salda la venta y cobra 5 %`, ultimo());
                    anularPagoVenta(venta.id, v.pagos.length - 1);
                    v = leer("ventas").find(x => x.id === venta.id);
                    ok(saldoDeVenta(v) === 105000 && comisionDeVenta(v) === 0, `Ronda ${numero}: anular el abono devuelve el saldo y quita la comisión`);

                    const ajustesAntes = leer("ajustes").length;
                    const aj1 = ajuste("INSUMO", porNombre("insumos", "AUD TARRO").id, "ROTURA", 2);
                    const tapasAntes = porNombre("insumos", "AUD TAPA").stock;
                    const aj2 = ajuste("INSUMO", porNombre("insumos", "AUD TAPA").id, "CONTEO", tapasAntes + 3);
                    const aj3 = ajuste("CANECA", canC.id, "MERMA", "0.1");
                    ok(leer("ajustes").length === ajustesAntes + 3 && porNombre("insumos", "AUD TAPA").stock === tapasAntes + 3 && cerca(leer("canecas").find(c => c.id === canC.id).pesoDisponible, 0.9, 0.000001),
                        `Ronda ${numero}: ajustes de rotura, conteo y merma aplicados`, ultimo());

                    // Gasto y equipos
                    mostrarSeccion("gastos");
                    escribir("fechaGasto", hoy); escribir("categoriaGasto", "ENVASADO"); escribir("descripcionGasto", "AUD ENVASADO");
                    escribir("valorGasto", "50.000"); escribir("pagadoConGasto", "CAJA"); escribir("personaGasto", "");
                    registrarGasto();
                    const gasto = leer("gastos").slice(-1)[0];
                    mostrarSeccion("equipos");
                    const socia = porNombre("terceros", "AUD SOCIA");
                    escribir("nombreEquipo", "AUD CENTRIFUGA"); escribir("valorEquipo", "100.000"); escribir("cantidadEquipo", 1);
                    escribir("origenEquipo", "COMPRA"); escribir("personaEquipo", String(socia.id));
                    registrarEquipo();
                    const equipo1 = leer("equipos").slice(-1)[0];
                    escribir("nombreEquipo", "AUD TRAJE"); escribir("valorEquipo", "80.000");
                    escribir("origenEquipo", "APORTE"); escribir("personaEquipo", String(socia.id));
                    registrarEquipo();
                    const equipo2 = leer("equipos").slice(-1)[0];

                    const F1 = finanzas();
                    ok(cerca(F1.ventas - F0.ventas, 135000) && cerca(F1.cobrado - F0.cobrado, 30000) && cerca(F1.aportes - F0.aportes, 80000) && cerca(F1.flujo, F1.cobrado - F1.egresos),
                        `Ronda ${numero}: finanzas suman la venta, el cobro real y el aporte`, JSON.stringify(F1));

                    revisar(`Ronda ${numero} (con todo registrado)`, K0);


                    // ---------- Deshacer ----------
                    const pasos = {
                        equipos: () => { anularEquipo(equipo1.id); anularEquipo(equipo2.id); },
                        gasto: () => anularGasto(gasto.id),
                        ajustes: () => { anularAjuste(aj3.id); anularAjuste(aj2.id); anularAjuste(aj1.id); },
                        venta: () => anularVenta(venta.id),
                        prodExtra: () => anularProduccion(prodExtra.id),
                        prodVela: () => anularProduccion(prodVela.id),
                        prodCaja: () => anularProduccion(prodCaja.id),
                        prodMiel: () => anularProduccion(prodMiel.id),
                        compraC: () => anularCompra(compraC.id),
                        compraTarro: () => anularCompra(compraTarro.id),
                        nombre: () => renombrarProducto("AUD MIEL 500 GR", "AUD MIEL 500 G")
                    };

                    const anulados = {
                        venta: () => leer("ventas").find(x => x.id === venta.id).anulada,
                        prodExtra: () => leer("producciones").find(x => x.id === prodExtra.id).anulada,
                        prodVela: () => leer("producciones").find(x => x.id === prodVela.id).anulada,
                        prodCaja: () => leer("producciones").find(x => x.id === prodCaja.id).anulada,
                        prodMiel: () => leer("producciones").find(x => x.id === prodMiel.id).anulada,
                        compraC: () => leer("compras").find(x => x.id === compraC.id).anulada,
                        compraTarro: () => leer("compras").find(x => x.id === compraTarro.id).anulada
                    };

                    ordenDeshacer.forEach(paso => {
                        pasos[paso]();
                        if (anulados[paso]) {
                            ok(anulados[paso](), `Ronda ${numero}: se pudo anular ${paso}`, ultimo());
                        }
                        revisar(`Ronda ${numero} tras deshacer ${paso}`, K0);
                    });

                    const dif = diferencias(S0, foto());
                    ok(dif.length === 0, `Ronda ${numero}: al deshacer todo, existencias y costos quedan exactamente como estaban`, dif.join("; "));
                    const difF = finanzasIguales(F0, finanzas());
                    ok(difF.length === 0, `Ronda ${numero}: ventas, cobros, salidas, flujo, ganancia y aportes vuelven a sus valores`, difF.join("; "));
                    ok(!estaActivo(leer("canecas").find(c => c.id === canC.id)) && Number(leer("canecas").find(c => c.id === canC.id).pesoDisponible) === 0,
                        `Ronda ${numero}: la caneca de la compra anulada queda anulada y sin miel`);

                };

                // Orden inverso (lo último primero)
                ronda(1, ["equipos", "gasto", "ajustes", "venta", "prodExtra", "prodVela", "prodCaja", "prodMiel", "compraC", "compraTarro", "nombre"]);

                // Otro orden: compras y producciones intercaladas
                ronda(2, ["nombre", "venta", "compraTarro", "ajustes", "prodCaja", "gasto", "prodExtra", "compraC", "prodMiel", "equipos", "prodVela"]);


                /* ======================================================
                   BLOQUEOS: lo que no se debe poder deshacer
                ====================================================== */

                const prodB = producir("AUD MIEL 500 G", 2);
                mostrarSeccion("ventas");
                limpiarPedidoVenta(); cargarProductosVenta(); cargarTercerosVenta();
                escribir("fechaVenta", hoy);
                escribir("productoVenta", "AUD MIEL 500 G"); escribir("cantidadVenta", 6); escribir("precioVenta", "25.000");
                escribir("terceroVenta", "AUD CLIENTE"); escribir("empaqueVenta", "NINGUNO");
                escribir("estadoPagoVenta", "PAGADO"); escribir("metodoPagoVenta", "EFECTIVO");
                registrarVenta();
                const ventaB = leer("ventas").slice(-1)[0];
                const antesBloqueo = foto();
                anularProduccion(prodB.id);
                ok(!leer("producciones").find(p => p.id === prodB.id).anulada && diferencias(antesBloqueo, foto()).length === 0,
                    "Bloqueo: no deja anular una producción cuyas unidades ya se vendieron, y no toca nada", ultimo());
                anularVenta(ventaB.id);
                anularProduccion(prodB.id);
                ok(leer("producciones").find(p => p.id === prodB.id).anulada && diferencias(S0, foto()).length === 0,
                    "Bloqueo: anulando primero la venta, la producción sí se anula y todo vuelve al inicio", diferencias(S0, foto()).join("; "));

                // Vender más de lo que hay
                const antesExceso = foto();
                mostrarSeccion("ventas");
                limpiarPedidoVenta(); cargarProductosVenta();
                escribir("productoVenta", "AUD MIEL 500 G"); escribir("cantidadVenta", 999); escribir("precioVenta", "25.000");
                escribir("terceroVenta", "AUD CLIENTE"); escribir("estadoPagoVenta", "PAGADO");
                const ventasAntes = leer("ventas").length;
                registrarVenta();
                ok(leer("ventas").length === ventasAntes && diferencias(antesExceso, foto()).length === 0, "Bloqueo: no deja vender más de lo que hay", ultimo());
                limpiarPedidoVenta();

                // Producir sin suficiente miel
                const antesMiel = foto();
                const produccionesAntes = leer("producciones").length;
                producir("AUD MIEL 500 G", 100);
                ok(leer("producciones").length === produccionesAntes && diferencias(antesMiel, foto()).length === 0, "Bloqueo: sin miel suficiente no produce ni descuenta nada", ultimo());


                /* ======================================================
                   ELIMINAR, DESACTIVAR Y REACTIVAR
                ====================================================== */

                productoNuevo("AUD TEMPORAL", 0, "");
                const temporal = porNombre("productos", "AUD TEMPORAL");
                eliminarProducto(temporal.id);
                ok(!porNombre("productos", "AUD TEMPORAL"), "Eliminar: un producto sin movimientos se borra", ultimo());

                const miel = porNombre("productos", "AUD MIEL 500 G");
                const totalProductosAntes = Number($("totalProductosInicio") ? $("totalProductosInicio").textContent : 0);
                eliminarProducto(miel.id);
                mostrarSeccion("inicio");
                const mielInactivo = leer("productos").find(p => p.id === miel.id);
                ok(mielInactivo && !estaActivo(mielInactivo) && Number(mielInactivo.stock) === Number(miel.stock) && !cargarYVerProduccion("AUD MIEL 500 G"),
                    "Eliminar: un producto con movimientos queda inactivo, conserva su stock y no se ofrece para producir");
                reactivarRegistro("productos", miel.id);
                ok(estaActivo(porNombre("productos", "AUD MIEL 500 G")) && diferencias(S0, foto()).length === 0, "Reactivar: el producto vuelve con las mismas existencias y costo");

                const cajaRegalo = porNombre("insumos", "AUD CAJA REGALO");
                eliminarInsumo(cajaRegalo.id);
                const cajaInactiva = porNombre("insumos", "AUD CAJA REGALO");
                ok(!estaActivo(cajaInactiva) && cajaInactiva.stock === cajaRegalo.stock && avisos.some(a => a.includes("no se podrán producir")),
                    "Eliminar: un insumo con movimientos que está en una receta queda inactivo, conserva su stock y avisa que esa receta no se podrá producir");
                const antesCaja = foto();
                const produccionesCaja = leer("producciones").length;
                producir("AUD CAJA X2", 1);
                ok(leer("producciones").length === produccionesCaja && diferencias(antesCaja, foto()).length === 0,
                    "Eliminar: con el insumo inactivo, la producción se bloquea y no descuenta nada", ultimo());
                reactivarRegistro("insumos", cajaRegalo.id);
                ok(estaActivo(porNombre("insumos", "AUD CAJA REGALO")) && diferencias(S0, foto()).length === 0, "Reactivar: el insumo vuelve con su stock y costo");

                // Componente de receta usado en producción: queda inactivo y se puede reactivar
                const tapaReceta = leer("recetas").find(r => r.producto === "AUD MIEL 500 G" && r.componente === "AUD TAPA");
                eliminarReceta(tapaReceta.id);
                const tapaInactiva = leer("recetas").find(r => r.id === tapaReceta.id);
                ok(tapaInactiva && !estaActivo(tapaInactiva), "Recetas: un componente ya usado en producción queda inactivo (no se borra)", ultimo());
                const tapasAntesSin = porNombre("insumos", "AUD TAPA").stock;
                const sinTapa = producir("AUD MIEL 500 G", 1);
                ok(porNombre("insumos", "AUD TAPA").stock === tapasAntesSin, "Recetas: con el componente inactivo, la producción ya no lo descuenta");
                anularProduccion(sinTapa.id);
                reactivarReceta(tapaReceta.id);
                ok(estaActivo(leer("recetas").find(r => r.id === tapaReceta.id)) && diferencias(S0, foto()).length === 0, "Recetas: reactivar el componente y anular deja todo como estaba");

                // Caneca de existencia inicial sin uso: se elimina; con uso: queda inactiva
                mostrarSeccion("canecas");
                cancelarEdicionCaneca();
                escribir("idCaneca", "AUDX1"); escribir("tipoMielCaneca", "AUD MIEL INICIAL");
                escribir("pesoCaneca", 1); escribir("costoGramo", 10); escribir("proveedorCaneca", "AUD PROVEEDOR");
                registrarCaneca();
                ok(leer("canecas").some(c => c.id === "AUDX1"), "Canecas: registro directo de una caneca inicial", ultimo());
                eliminarCaneca("AUDX1");
                ok(!leer("canecas").some(c => c.id === "AUDX1"), "Eliminar: una caneca inicial sin uso se borra", ultimo());
                eliminarCaneca(canA.id);
                const canAInactiva = leer("canecas").find(c => c.id === canA.id);
                ok(canAInactiva && !estaActivo(canAInactiva) && cerca(canAInactiva.pesoDisponible, 2, 0.000001), "Eliminar: una caneca usada en producción queda inactiva y conserva su miel", ultimo());
                reactivarRegistro("canecas", canA.id);
                ok(estaActivo(leer("canecas").find(c => c.id === canA.id)) && diferencias(S0, foto()).length === 0, "Reactivar: la caneca vuelve con su miel");

                revisar("Final", K0);
                ok(finanzasIguales(F0, finanzas()).length === 0, "Final: las finanzas quedan iguales al inicio", finanzasIguales(F0, finanzas()).join("; "));

            }

            catch (error) {
                ok(false, "La auditoría se detuvo por un error", String(error && error.stack || error));
            }

            function cargarYVerProduccion(nombre) {
                cargarProductosProduccion();
                return [...$("productoProduccion").options].some(o => o.value === nombre);
            }

            function buscarNombreEmpaque(nombre) {
                const n = normalizarNombre(nombre);
                if (n === "BOLSA") return "BOLSA";
                if (n === "CAJA DE ENVIO") return "CAJA DE ENVÍO";
                return "";
            }

            total = resultados.length;
            return {
                total: total,
                fallas: resultados.filter(r => !r.ok),
                resultados: resultados
            };

        })();

        resultadoAuditoria.resultados.forEach(r =>
            ok(r.ok, "Auditoría — " + r.descripcion + (r.detalle ? " (" + r.detalle.slice(0, 200) + ")" : ""))
        );

        // La auditoría usa sus propios avisos; se vuelven a los de la prueba
        window.alert = m => { avisos.push(String(m)); };
        window.confirm = m => { avisos.push(String(m)); return respuestaConfirm; };
        window.prompt = () => respuestaPrompt;

    }

    catch (error) {

        resultados.push({ ok: false, descripcion: "Error inesperado: " + error.message });
        console.error(error);

    }

    finally {

        if (DEJAR_DATOS_DE_PRUEBA) {

            /* ---------- Dejar los datos de la prueba para revisarlos ---------- */

            // La venta "antigua" de la prueba de compatibilidad no movió el
            // inventario; se quita para que los datos queden coherentes.
            localStorage.setItem("ventas", JSON.stringify(leer("ventas").filter(v => v.id !== 1)));

            // El recordatorio de respaldo vuelve a como estaba
            if (datosOriginales.ultimoRespaldo === null) localStorage.removeItem("ultimoRespaldo");
            else localStorage.setItem("ultimoRespaldo", datosOriginales.ultimoRespaldo);

        }

        else {

            /* ---------- Restaurar datos reales ---------- */

            CLAVES.forEach(k => {
                if (datosOriginales[k] === null) localStorage.removeItem(k);
                else localStorage.setItem(k, datosOriginales[k]);
            });

            if (copiaDuranteLaPrueba) localStorage.removeItem("eucasDatosAntesDePrueba");

        }

        try {

            limpiarPedidoVenta();
            cancelarEdicionProducto();
            cancelarEdicionInsumo();
            cancelarEdicionCaneca();
            cancelarEdicionReceta();
            cancelarEdicionTercero();
            limpiarFormularioCompra();

            ["productoVenta", "terceroVenta", "cantidadVenta", "precioVenta",
             "cantidadProduccion", "loteProduccion", "vencimientoProduccion",
             "cantidadAjuste", "observacionAjuste", "desdeKardex", "hastaKardex"]
                .forEach(id => { if ($(id)) $(id).value = ""; });

            $("empaqueVenta").value = "NINGUNO";
            $("cantidadEmpaquesVenta").value = "1";
            $("estadoPagoVenta").value = "PAGADO";
            cambiarEstadoPagoVenta();

            refrescarTodo();
            mostrarSeccion("inicio");

        }

        catch (error) {
            console.error(error);
        }

        Object.assign(window, funcionesOriginales);

    }


    /* ---------- Mostrar resultados ---------- */

    const fallidas = resultados.filter(r => !r.ok);

    console.log("%cEUCAS - RESULTADO DE LAS PRUEBAS", "font-size: 16px; font-weight: bold;");

    resultados.forEach(r => {
        console.log((r.ok ? "✅ " : "❌ ") + r.descripcion);
    });

    console.log(
        fallidas.length === 0
            ? `%c✅ TODAS LAS PRUEBAS PASARON (${resultados.length} de ${resultados.length})`
            : `%c❌ FALLARON ${fallidas.length} DE ${resultados.length} PRUEBAS`,
        `font-size: 14px; font-weight: bold; color: ${fallidas.length === 0 ? "green" : "red"};`
    );

    if (DEJAR_DATOS_DE_PRUEBA) {

        console.log("%cLos datos de la prueba quedaron cargados para que los revise en cada pantalla.", "font-weight: bold;");

        if (copiaNueva && habiaDatos) {
            console.log("Sus datos anteriores se descargaron en: eucas-datos-antes-de-prueba-" + obtenerFechaActual() + ".json (carpeta Descargas).");
        }

        console.log("%cPara volver a sus datos cuando termine de revisar:", "font-weight: bold;");
        console.log("  - Ahora mismo, escriba aquí:  restaurarDatosAntesDePrueba()");
        console.log("  - Más tarde (después de cerrar o recargar la página): pegue en la consola el archivo restaurar-datos.js");
        console.log("Vuelva a sus datos antes de registrar información real.");

    }

    else {

        console.log(
            habiaDatos
                ? "%c\u2705 Sus datos quedaron exactamente como estaban antes de la prueba."
                : "%c\u2705 Antes de la prueba no había datos; el sistema quedó vacío como estaba.",
            "font-weight: bold; color: green;"
        );

    }

    return fallidas.length === 0
        ? `OK: ${resultados.length} pruebas`
        : `FALLAS: ${fallidas.length}`;

})();
