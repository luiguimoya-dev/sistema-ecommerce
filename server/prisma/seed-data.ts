import type { Category, Product, Review, VariantGroup } from './seed-types'

/**
 * DATOS DE EJEMPLO. Reemplázalos por tu inventario real o conéctalos a un backend
 * (ver src/services/catalog.ts). Precios en bolivianos (Bs).
 */

export const CATEGORIES: Category[] = [
  { id: 'laptops', name: 'Laptops', description: 'Potencia que va contigo', color: '#0094b3' },
  { id: 'tablets', name: 'Tablets', description: 'Ligeras, táctiles y siempre contigo', color: '#00d1c1' },
  { id: 'desktops', name: 'Computadoras de escritorio', description: 'Rendimiento sin límites', color: '#0b2d5b' },
  { id: 'all-in-one', name: 'All in One', description: 'Todo en una sola pantalla', color: '#0094b3' },
  { id: 'printers', name: 'Impresoras', description: 'Imprime más, gasta menos', color: '#0b2d5b' },
  { id: 'projectors', name: 'Proyectores', description: 'Imágenes grandes y brillantes', color: '#0094b3' },
  { id: 'accessories', name: 'Accesorios', description: 'Completa tu setup', color: '#00d1c1' },
]

const ram = (base: number): VariantGroup => ({
  name: 'Memoria RAM',
  options: [
    { label: `${base} GB`, priceDelta: 0 },
    { label: `${base * 2} GB`, priceDelta: base === 8 ? 450 : 750 },
  ],
})
const size = (gb: number) => (gb >= 1024 ? `${gb / 1024} TB` : `${gb} GB`)
const ssd = (base: number): VariantGroup => ({
  name: 'Almacenamiento',
  options: [
    { label: `${size(base)} SSD`, priceDelta: 0 },
    { label: `${size(base * 2)} SSD`, priceDelta: base >= 1024 ? 690 : 380 },
  ],
})

const REVIEW_POOL: Omit<Review, 'date'>[] = [
  { author: 'Carla M.', rating: 5, title: 'Llegó al día siguiente', body: 'Excelente atención, me asesoraron por WhatsApp y el equipo llegó sellado con su garantía. Muy recomendados.', verified: true },
  { author: 'Jorge R.', rating: 5, title: 'Rinde muchísimo', body: 'Lo uso para trabajar y estudiar, enciende rapidísimo y la batería dura toda la jornada.', verified: true },
  { author: 'Daniela P.', rating: 4, title: 'Muy buena relación precio/calidad', body: 'Cumple todo lo que promete. Le pongo 4 porque me hubiera gustado más colores, pero el equipo es top.', verified: true },
  { author: 'Luis A.', rating: 5, title: 'Compra segura', body: 'Pagué con QR y me enviaron la factura al instante. Segunda vez que compro aquí.', verified: true },
  { author: 'Andrea V.', rating: 5, title: 'El mejor soporte', body: 'Tuve una duda con la configuración y me ayudaron sin costo. Eso da mucha confianza.', verified: false },
  { author: 'Miguel T.', rating: 4, title: 'Recomendado', body: 'Buen empaque, entrega puntual y el producto es original. Volvería a comprar.', verified: true },
]
const reviews = (offset: number): Review[] =>
  [0, 1, 2].map((i) => ({ ...REVIEW_POOL[(i + offset) % REVIEW_POOL.length], date: `2026-${String(10 - i).padStart(2, '0')}-${String(12 + i * 4)}` }))

export const PRODUCTS: Product[] = [
  {
    id: 'p1', slug: 'lenovo-ideapad-slim-5', name: 'IdeaPad Slim 5 14"', brand: 'Lenovo', category: 'laptops',
    price: 5490, compareAtPrice: 6190, rating: 4.8, reviewCount: 412, stock: 14, badges: ['Más vendido'],
    useCases: ['estudio', 'oficina', 'hogar'], colors: ['#8a94a6', '#2b2f3a'],
    shortDescription: 'Ultraligera, pantalla OLED y batería para todo el día. La favorita de estudiantes y profesionales.',
    highlights: ['Pantalla 14" OLED 2.8K', 'Hasta 14 h de batería', 'Solo 1,4 kg', 'Carga rápida 65 W'],
    specs: { Procesador: 'Intel Core Ultra 5 125H', Pantalla: '14" OLED 2.8K 120 Hz', Gráficos: 'Intel Arc', Batería: '75 Wh', Peso: '1,4 kg', Sistema: 'Windows 11 Home' },
    variants: [ram(16), ssd(512), { name: 'Color', options: [{ label: 'Gris nube', priceDelta: 0 }, { label: 'Azul abismo', priceDelta: 0 }] }],
    reviews: reviews(0), createdAt: '2026-06-01',
  },
  {
    id: 'p2', slug: 'asus-rog-strix-g16', name: 'ROG Strix G16 Gaming', brand: 'ASUS', category: 'laptops',
    price: 12990, compareAtPrice: 14500, rating: 4.9, reviewCount: 238, stock: 4, badges: ['Elección del experto', 'Últimas unidades'],
    useCases: ['gaming', 'diseno'], colors: ['#1d1f2b', '#ff3d6e'],
    shortDescription: 'RTX de última generación y pantalla de 240 Hz. Juega en ultra, transmite y crea sin pausas.',
    highlights: ['NVIDIA RTX 4070 8 GB', 'Pantalla 16" 240 Hz', 'Refrigeración Tri-Fan', 'Teclado RGB por tecla'],
    specs: { Procesador: 'Intel Core i9-14900HX', Pantalla: '16" QHD+ 240 Hz', Gráficos: 'NVIDIA GeForce RTX 4070', Batería: '90 Wh', Peso: '2,5 kg', Sistema: 'Windows 11 Home' },
    variants: [ram(16), ssd(1024)], reviews: reviews(1), createdAt: '2026-09-10',
  },
  {
    id: 'p3', slug: 'hp-15-essential', name: 'HP 15 Essential', brand: 'HP', category: 'laptops',
    price: 3690, rating: 4.6, reviewCount: 530, stock: 30, badges: ['Oferta'],
    useCases: ['estudio', 'hogar', 'oficina'], colors: ['#c9ced6', '#3a3f4b'],
    shortDescription: 'La laptop esencial para clases, tareas y teletrabajo. Confiable, rápida y a un precio imbatible.',
    highlights: ['Pantalla 15,6" Full HD', 'SSD ultrarrápido', 'Teclado numérico', 'Webcam HD con privacidad'],
    specs: { Procesador: 'AMD Ryzen 5 7520U', Pantalla: '15,6" FHD antirreflejo', Gráficos: 'AMD Radeon', Batería: '41 Wh', Peso: '1,6 kg', Sistema: 'Windows 11 Home' },
    variants: [ram(8), ssd(512)], reviews: reviews(2), createdAt: '2026-03-15',
  },
  {
    id: 'p4', slug: 'apple-macbook-air-m3', name: 'MacBook Air 13" M3', brand: 'Apple', category: 'laptops',
    price: 9890, rating: 4.9, reviewCount: 301, stock: 9, badges: ['Nuevo'],
    useCases: ['diseno', 'estudio', 'oficina'], colors: ['#d9dbe0', '#2e3a4f'],
    shortDescription: 'Increíblemente delgada, silenciosa y potente. Hasta 18 horas de batería con el chip M3.',
    highlights: ['Chip Apple M3', 'Pantalla Liquid Retina', 'Hasta 18 h de batería', 'Sin ventiladores: 0 ruido'],
    specs: { Procesador: 'Apple M3 8 núcleos', Pantalla: '13,6" Liquid Retina', Gráficos: 'GPU 10 núcleos', Batería: 'Hasta 18 h', Peso: '1,24 kg', Sistema: 'macOS' },
    variants: [ram(8), ssd(256), { name: 'Color', options: [{ label: 'Plata', priceDelta: 0 }, { label: 'Medianoche', priceDelta: 0 }] }],
    reviews: reviews(3), createdAt: '2026-10-20',
  },
  {
    id: 'p5', slug: 'dell-inspiron-desktop', name: 'Inspiron Desktop 3030', brand: 'Dell', category: 'desktops',
    price: 4890, compareAtPrice: 5390, rating: 4.7, reviewCount: 188, stock: 12, badges: ['Más vendido'],
    useCases: ['oficina', 'empresa', 'hogar'], colors: ['#2b2f3a', '#0094b3'],
    shortDescription: 'Torre compacta y silenciosa para oficina y hogar. Ampliable cuando la necesites.',
    highlights: ['Intel Core i5 de 14ª gen', 'Wi-Fi 6 y Bluetooth', 'Teclado y mouse incluidos', 'Fácil de ampliar'],
    specs: { Procesador: 'Intel Core i5-14400', Gráficos: 'Intel UHD 730', Puertos: '6x USB, HDMI, DP', Fuente: '300 W', Sistema: 'Windows 11 Pro' },
    variants: [ram(8), ssd(512)], reviews: reviews(4), createdAt: '2026-05-02',
  },
  {
    id: 'p6', slug: 'novatech-gamer-pro', name: 'PC Gamer Pro RTX', brand: 'NovaTech', category: 'desktops',
    price: 11490, rating: 4.9, reviewCount: 97, stock: 6, badges: ['Elección del experto'],
    useCases: ['gaming', 'diseno'], colors: ['#14151d', '#22d3ee'],
    shortDescription: 'Armada y probada por nuestros técnicos. RGB, refrigeración líquida y 3 años de garantía en mano de obra.',
    highlights: ['RTX 4070 Super 12 GB', 'Refrigeración líquida 240 mm', 'Probada 24 h antes de enviar', 'Gabinete vidrio templado'],
    specs: { Procesador: 'AMD Ryzen 7 7800X3D', Gráficos: 'NVIDIA RTX 4070 Super', Placa: 'B650 Wi-Fi', Fuente: '750 W 80+ Gold', Sistema: 'Windows 11 Home' },
    variants: [ram(16), ssd(1024)], reviews: reviews(5), createdAt: '2026-08-08',
  },
  {
    id: 'p7', slug: 'hp-elitedesk-mini', name: 'EliteDesk 800 Mini', brand: 'HP', category: 'desktops',
    price: 5990, rating: 4.7, reviewCount: 64, stock: 20, badges: [],
    useCases: ['empresa', 'oficina'], colors: ['#3a3f4b', '#9aa3b2'],
    shortDescription: 'Del tamaño de un libro, potencia de una torre. Ideal para empresas que cuidan cada centímetro.',
    highlights: ['Formato ultracompacto 1 L', 'Seguridad HP Wolf', 'Montaje VESA detrás del monitor', 'Consumo eficiente'],
    specs: { Procesador: 'Intel Core i7-13700T', Gráficos: 'Intel UHD 770', Puertos: '5x USB, 2x DP, HDMI', Sistema: 'Windows 11 Pro' },
    variants: [ram(16), ssd(512)], reviews: reviews(0), createdAt: '2026-02-11',
  },
  {
    id: 'p8', slug: 'lenovo-ideacentre-aio-24', name: 'IdeaCentre AIO 24"', brand: 'Lenovo', category: 'all-in-one',
    price: 6290, compareAtPrice: 6990, rating: 4.7, reviewCount: 143, stock: 8, badges: ['Oferta'],
    useCases: ['hogar', 'oficina', 'estudio'], colors: ['#e8e9ee', '#0094b3'],
    shortDescription: 'Pantalla de 24" sin bordes con todo integrado. Menos cables, más espacio, más estilo.',
    highlights: ['Pantalla 23,8" FHD sin bordes', 'Cámara emergente', 'Sonido JBL', 'Teclado inalámbrico'],
    specs: { Procesador: 'AMD Ryzen 5 7530U', Pantalla: '23,8" FHD IPS', Audio: '2x 3 W', Conectividad: 'Wi-Fi 6', Sistema: 'Windows 11 Home' },
    variants: [ram(8), ssd(512)], reviews: reviews(1), createdAt: '2026-07-19',
  },
  {
    id: 'p9', slug: 'hp-aio-27', name: 'HP All-in-One 27"', brand: 'HP', category: 'all-in-one',
    price: 8490, rating: 4.8, reviewCount: 76, stock: 3, badges: ['Nuevo', 'Últimas unidades'],
    useCases: ['diseno', 'hogar', 'empresa'], colors: ['#f2f2f4', '#f97362'],
    shortDescription: 'Una pantalla enorme de 27" QHD que transforma tu escritorio en un estudio creativo.',
    highlights: ['Pantalla 27" QHD', 'Cámara 5 MP con IA', 'Carga inalámbrica en la base', 'Audio Bang & Olufsen'],
    specs: { Procesador: 'Intel Core i7-1355U', Pantalla: '27" QHD IPS', Audio: 'B&O 2x 5 W', Conectividad: 'Wi-Fi 6E', Sistema: 'Windows 11 Home' },
    variants: [ram(16), ssd(1024)], reviews: reviews(2), createdAt: '2026-10-01',
  },
  {
    id: 'p10', slug: 'epson-ecotank-l3250', name: 'EcoTank L3250', brand: 'Epson', category: 'printers',
    price: 1590, compareAtPrice: 1790, rating: 4.8, reviewCount: 621, stock: 25, badges: ['Más vendido'],
    useCases: ['hogar', 'estudio', 'oficina'], colors: ['#2b2f3a', '#f5b83d'],
    shortDescription: 'Imprime hasta 4.500 páginas con las tintas incluidas. Wi-Fi y app para imprimir desde el celular.',
    highlights: ['Sistema de tanques de tinta', 'Imprime, copia y escanea', 'Wi-Fi Direct', 'Tintas incluidas'],
    specs: { Tipo: 'Multifuncional tinta continua', Conectividad: 'USB, Wi-Fi', Rendimiento: '4.500 negro / 7.500 color', Velocidad: '10 ppm' },
    variants: [], reviews: reviews(3), createdAt: '2026-01-20',
  },
  {
    id: 'p11', slug: 'hp-laserjet-pro-m404', name: 'LaserJet Pro 4003dw', brand: 'HP', category: 'printers',
    price: 2890, rating: 4.6, reviewCount: 112, stock: 10, badges: [],
    useCases: ['empresa', 'oficina'], colors: ['#f2f2f4', '#0ea5a4'],
    shortDescription: 'Láser rápida, dúplex automático y seguridad empresarial. Hecha para oficinas exigentes.',
    highlights: ['40 páginas por minuto', 'Dúplex automático', 'Red y Wi-Fi', 'Seguridad integrada'],
    specs: { Tipo: 'Láser monocromática', Conectividad: 'USB, Ethernet, Wi-Fi', Velocidad: '40 ppm', 'Ciclo mensual': '80.000 páginas' },
    variants: [], reviews: reviews(4), createdAt: '2026-04-04',
  },
  {
    shape: 'mouse', id: 'p12', slug: 'logitech-mx-master-3s', name: 'MX Master 3S', brand: 'Logitech', category: 'accessories',
    price: 890, rating: 4.9, reviewCount: 845, stock: 40, badges: ['Más vendido'],
    useCases: ['oficina', 'diseno', 'empresa'], colors: ['#3a3f4b', '#00d1c1'],
    shortDescription: 'El mouse favorito de los profesionales. Clics silenciosos y precisión en cualquier superficie.',
    highlights: ['Sensor 8.000 DPI', 'Clics silenciosos', 'Hasta 70 días de batería', 'Multi-dispositivo'],
    specs: { Conexión: 'Bluetooth / receptor USB', Batería: 'Recargable USB-C', Compatibilidad: 'Windows, macOS, Linux' },
    variants: [{ name: 'Color', options: [{ label: 'Grafito', priceDelta: 0 }, { label: 'Gris pálido', priceDelta: 0 }] }],
    reviews: reviews(5), createdAt: '2026-02-28',
  },
  {
    shape: 'keyboard', id: 'p13', slug: 'logitech-mk470-combo', name: 'Combo Teclado + Mouse MK470', brand: 'Logitech', category: 'accessories',
    price: 420, compareAtPrice: 490, rating: 4.7, reviewCount: 390, stock: 50, badges: ['Oferta'],
    useCases: ['oficina', 'hogar', 'estudio'], colors: ['#e8e9ee', '#0094b3'],
    shortDescription: 'Diseño slim y silencioso. Libera tu escritorio de cables con un solo receptor.',
    highlights: ['Inalámbrico 2,4 GHz', 'Teclas silenciosas', 'Diseño ultradelgado', '18 meses de batería'],
    specs: { Conexión: 'Receptor USB', Distribución: 'Español latino', Batería: 'Pilas AA/AAA' },
    variants: [], reviews: reviews(0), createdAt: '2026-05-25',
  },
  {
    shape: 'headset', id: 'p14', slug: 'hyperx-cloud-iii', name: 'Audífonos Cloud III', brand: 'HyperX', category: 'accessories',
    price: 790, rating: 4.8, reviewCount: 267, stock: 18, badges: ['Nuevo'],
    useCases: ['gaming', 'hogar'], colors: ['#14151d', '#ff3d6e'],
    shortDescription: 'Comodidad legendaria y sonido espacial para jugar horas sin cansarte.',
    highlights: ['Drivers de 53 mm', 'Micrófono con cancelación de ruido', 'Espuma viscoelástica', 'Sonido espacial DTS'],
    specs: { Conexión: 'USB-C / 3,5 mm', Compatibilidad: 'PC, PS5, Xbox, Switch', Peso: '310 g' },
    variants: [], reviews: reviews(1), createdAt: '2026-09-30',
  },
  {
    shape: 'monitor', id: 'p15', slug: 'samsung-monitor-27-curvo', name: 'Monitor Curvo 27" 165 Hz', brand: 'Samsung', category: 'accessories',
    price: 1890, compareAtPrice: 2190, rating: 4.7, reviewCount: 158, stock: 11, badges: ['Oferta'],
    useCases: ['gaming', 'diseno', 'oficina'], colors: ['#1d1f2b', '#22d3ee'],
    shortDescription: 'Inmersión total con curvatura 1000R y 165 Hz. Ideal para segundo monitor o gaming.',
    highlights: ['27" QHD curvo 1000R', '165 Hz, 1 ms', 'AMD FreeSync Premium', 'Modo cuidado de la vista'],
    specs: { Resolución: '2560 x 1440', Panel: 'VA', Puertos: 'HDMI, DisplayPort' },
    variants: [], reviews: reviews(2), createdAt: '2026-08-21',
  },
  {
    shape: 'bag', id: 'p16', slug: 'mochila-tech-urban', name: 'Mochila Tech Urban 15,6"', brand: 'Targus', category: 'accessories',
    price: 350, rating: 4.6, reviewCount: 204, stock: 35, badges: [],
    useCases: ['estudio', 'oficina'], colors: ['#2b2f3a', '#f5b83d'],
    shortDescription: 'Protección acolchada, puerto USB de carga y tela repelente al agua. Tu laptop siempre segura.',
    highlights: ['Hasta 15,6"', 'Repelente al agua', 'Puerto de carga USB', 'Bolsillo antirrobo'],
    specs: { Capacidad: '25 L', Material: 'Poliéster 600D', Garantía: '12 meses' },
    variants: [], reviews: reviews(3), createdAt: '2026-03-03',
  },
]

/** Combos sugeridos: se muestran en la ficha del producto y en la home. */
export const BUNDLES = [
  { id: 'b1', name: 'Kit Universitario', productIds: ['p1', 'p13', 'p16'], discountPct: 10, description: 'Laptop + combo inalámbrico + mochila' },
  { id: 'b2', name: 'Setup Gamer', productIds: ['p6', 'p15', 'p14'], discountPct: 8, description: 'PC Gamer + monitor curvo + audífonos' },
  { id: 'b3', name: 'Oficina en casa', productIds: ['p8', 'p10', 'p12'], discountPct: 7, description: 'All in One + impresora + mouse pro' },
]

export const BRANDS = Array.from(new Set(PRODUCTS.map((p) => p.brand))).sort()
