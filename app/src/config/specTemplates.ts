/**
 * Plantillas de especificaciones por categoría (basadas en las fichas de la tienda).
 * En el panel, al elegir la categoría aparecen estos campos con un ejemplo; los que queden vacíos no se guardan.
 * Para agregar un campo nuevo a todas las laptops, añádelo aquí.
 */
export type SpecField = { key: string; example: string }

/** Campo especial: se muestra como regalo destacado junto al precio */
export const GIFT_KEY = 'Regalo por tu compra'

const computer: SpecField[] = [
  { key: 'Modelo', example: 'BF9Z9AT' },
  { key: 'Procesador', example: 'AMD Ryzen 7 7445HS' },
  { key: 'Núcleos / Hilos', example: '6 Núcleos / 12 Hilos' },
  { key: 'Tarjeta gráfica', example: 'NVIDIA RTX 3050' },
  { key: 'Tipo de gráfica', example: 'Dedicada, Integrada o Mixta' },
  { key: 'Memoria de video', example: '4 GB o 512 MB' },
  { key: 'Memoria RAM', example: '8 GB' },
  { key: 'Tipo de RAM', example: 'DDR4 o DDR5' },
  { key: 'Velocidad de RAM', example: '5600 MHz' },
  { key: 'Almacenamiento', example: '512 GB SSD NVMe' },
]

const closing: SpecField[] = [
  { key: 'Sistema operativo', example: 'Windows 11 Pro' },
  { key: GIFT_KEY, example: 'Microsoft 365' },
  { key: 'Garantía', example: '1 año en software y hardware' },
]

export const SPEC_TEMPLATES: Record<string, SpecField[]> = {
  laptops: [
    ...computer,
    { key: 'Pantalla', example: '15.6 pulgadas' },
    { key: 'Resolución', example: 'Full HD (1920 x 1080)' },
    { key: 'Pantalla táctil', example: 'Sí / No' },
    ...closing,
  ],
  'all-in-one': [
    ...computer,
    { key: 'Pantalla', example: '23.8 pulgadas' },
    { key: 'Resolución', example: 'Full HD (1920 x 1080)' },
    { key: 'Pantalla táctil', example: 'Sí / No' },
    ...closing,
  ],
  desktops: [...computer, ...closing],
  tablets: [
    { key: 'Modelo', example: 'Código del fabricante' },
    { key: 'Pantalla', example: '10.1 pulgadas HD' },
    { key: 'Procesador', example: 'Octa-core' },
    { key: 'Memoria RAM', example: '4 GB' },
    { key: 'Almacenamiento (ROM)', example: '64 GB' },
    { key: 'Cámara trasera', example: '8 MP' },
    { key: 'Cámara frontal', example: '5 MP' },
    { key: 'Batería', example: '6000 mAh' },
    { key: 'Conectividad', example: 'LTE 4G / Wi-Fi' },
    { key: 'Sistema operativo', example: 'Android 14' },
    { key: 'Incluye', example: 'Funda y protector de pantalla' },
    { key: GIFT_KEY, example: 'Funda protectora' },
    { key: 'Garantía', example: '1 año de fábrica' },
  ],
  projectors: [
    { key: 'Modelo', example: 'Código del fabricante' },
    { key: 'Tecnología', example: '3LCD' },
    { key: 'Brillo', example: '3600 lúmenes (blanco y color)' },
    { key: 'Resolución', example: 'XGA (1024 x 768)' },
    { key: 'Contraste', example: '15.000:1' },
    { key: 'Tamaño de proyección', example: '15" a 350"' },
    { key: 'Conexiones', example: 'HDMI, 2x VGA, USB-B, RCA' },
    { key: 'Vida de la lámpara', example: '6.000 h (normal) / 12.000 h (Eco)' },
    { key: 'Altavoz integrado', example: '5 W' },
    { key: GIFT_KEY, example: 'Cable HDMI' },
    { key: 'Garantía', example: '1 año de fábrica' },
  ],
  printers: [
    { key: 'Modelo', example: 'Código del fabricante' },
    { key: 'Tipo', example: 'Sistema de tinta continua' },
    { key: 'Funciones', example: 'Imprime, copia y escanea' },
    { key: 'Velocidad de impresión', example: '33 ppm negro / 15 ppm color' },
    { key: 'Resolución de impresión', example: '5760 x 1440 dpi' },
    { key: 'Conectividad', example: 'USB, Wi-Fi' },
    { key: 'Rendimiento de tinta', example: '4.500 páginas negro / 7.500 color' },
    { key: GIFT_KEY, example: 'Kit de tintas extra' },
    { key: 'Garantía', example: '1 año de fábrica' },
  ],
}
