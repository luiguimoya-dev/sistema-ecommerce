/// Logo (en assets/programas) y usos de los programas conocidos, buscados por el nombre
const _programas = [
  ('office', 'office', 'Tareas, cartas, planillas y presentaciones'),
  ('acrobat', 'acrobat', 'Leer, firmar e imprimir documentos'),
  ('nitro', 'nitro', 'Unir, editar y convertir archivos PDF'),
  ('chrome', 'chrome', 'Navegar, correo y trámites en línea'),
  ('firefox', 'firefox', 'Navegar con más privacidad'),
  ('edge', 'edge', 'Navegar y leer archivos PDF'),
  ('whatsapp', 'whatsapp', 'Chatear y enviar archivos desde la PC'),
  ('chatgpt', 'chatgpt', 'Resolver dudas, redactar y estudiar'),
  ('tiktok', 'tiktok', 'Entretenimiento y promoción de tu negocio'),
  ('zoom', 'zoom', 'Clases virtuales y reuniones de trabajo'),
  ('teams', 'teams', 'Clases, reuniones y trabajo en grupo'),
  ('canva', 'canva', 'Afiches, invitaciones y redes sociales'),
  ('capcut', 'capcut', 'Videos para redes y recuerdos familiares'),
  ('youtube', 'youtube', 'Aprender, escuchar música y entretenerte'),
  ('netflix', 'netflix', 'Series y películas en pantalla grande'),
  ('spotify', 'spotify', 'Música y podcasts mientras trabajas'),
  ('vlc', 'vlc', 'Ver cualquier video sin instalar nada más'),
  ('aimp', 'aimp', 'Escuchar y ordenar tu colección de música'),
  ('winrar', 'winrar', 'Abrir descargas y enviar carpetas completas'),
  ('lightshot', 'lightshot', 'Guardar comprobantes y capturas rápidas'),
  ('hwinfo', 'hwinfo', 'Revisar el estado y la temperatura del equipo'),
  ('wu10man', 'wu10man', 'Pausar o activar las actualizaciones'),
];

(String logo, String usos)? infoPrograma(String nombre) {
  final n = nombre.toLowerCase();
  for (final (clave, logo, usos) in _programas) {
    if (n.contains(clave)) return ('assets/programas/$logo.webp', usos);
  }
  return null;
}
