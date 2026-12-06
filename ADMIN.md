# Panel de administrador — AnalogixTech

## Cómo entrar
1. Ve a **Cuenta → Iniciar sesión** con el correo del administrador y su contraseña.
2. Aparece el botón **Admin** en la cabecera (y «Panel de administrador» en tu cuenta). También puedes ir directo a `/admin`.
3. Cualquier otra persona que abra `/admin` ve «Acceso restringido»; el botón Admin solo se muestra a administradores.

> La contraseña **no está escrita en el código**: solo se guarda su hash con sal. Cámbiala por una más larga antes de publicar la tienda.

Todos los precios están en **pesos dominicanos (RD$)**.

## Qué incluye
| Pestaña | Para qué sirve |
|---|---|
| **Resumen** | Ingresos, pedidos, unidades y ticket promedio (con % vs. período anterior); **total vendido de todo el tiempo**, producto estrella, mejor día y pedidos por atender; gráficos de ingresos por día, **top productos**, categorías, día de la semana, estado de pedidos, método de pago y provincias; tabla de **cuánto se vendió de cada producto** (con % y stock), mejores clientes y alertas de stock bajo. |
| **Productos** | Buscar/filtrar, **agregar celulares y otros productos** (con foto), **cambiar precios**, precio **por almacenamiento**, stock (cada producto arranca con un stock automático y se descuenta con cada compra) y ocultar. |
| **Ofertas** | **Oferta producto por producto**: buscas el modelo, eliges el % (o el precio) y se publica en el inicio y en la página de su categoría. Lista de ofertas activas para editarlas o quitarlas. |
| **Pedidos** | Lista de compras, **cambio de estado** y **exportar CSV**. |
| **Mi negocio** | Datos de la página **Quiénes somos y contacto**: descripción, dirección (también es la de «Recogida en tienda»), horario, teléfono, WhatsApp, correo y redes. |
| **Ajustes** | Copia de seguridad (JSON), ventas de ejemplo y restaurar catálogo. |

## Precio según almacenamiento
El precio de un producto es el de su tamaño más pequeño. Cada tamaño mayor sube **+12 %** automáticamente (redondeado a 10 pesos), y la oferta se escala igual. En **Productos → Editar** puedes poner el precio exacto de cualquier tamaño. El carrito guarda el precio del tamaño elegido.

## Compras y stock
- Para **finalizar una compra** el cliente debe haber iniciado sesión (o crear una cuenta); el carrito se conserva mientras tanto.
- Cada producto tiene **stock**: se muestra en la tienda («N unidades disponibles», «¡Solo quedan N!» o «Agotado»), no se puede comprar más de lo que hay y se descuenta al confirmar el pedido.
- En **Productos → Editar** puedes fijar el stock exacto de cualquier producto.
