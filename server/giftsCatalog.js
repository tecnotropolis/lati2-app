/**
 * ============================================================================
 * LATI2 — PROPIEDAD INTELECTUAL Y TITULARIDAD EXCLUSIVA
 * ----------------------------------------------------------------------------
 * Toda esta idea, código fuente, diseño, derechos de propiedad intelectual,
 * derechos de autor y el 100% de sus ganancias e ingresos pertenecen de forma
 * exclusiva a:
 *   Marlon Julio Pérez Gómez — C.I. V-17.440.055 — Venezolano.
 * Copyright (c) 2026 Marlon Julio Pérez Gómez. Todos los derechos reservados.
 * ============================================================================
 */

// 100 Curated Boutique Gifts — Tiered pricing from $0.20 USD up to $5.00 USD
// Categories: Detalles ($0.20–$0.50), Románticos ($0.60–$1.00), Especiales ($1.20–$2.50), VIP Lujo ($3.00–$5.00)
const RAW_GIFTS = [
  // ================= TIER 1: DETALLES ($0.20 – $0.50) — 25 gifts =================
  ['carta-lacrada', 'Carta Lacrada', 'Detalles', '💌', '#E11D48', 0.20, 'Sobre de algodón con sello de lacre rojo.'],
  ['destello-dulce', 'Destello Dulce', 'Detalles', '✨', '#F59E0B', 0.20, 'Un toque de brillo instantáneo para su corazón.'],
  ['nota-musical', 'Nota Musical', 'Detalles', '🎵', '#EC4899', 0.20, 'Una melodía suave dedicada a su perfil.'],
  ['globos-corazon', 'Globos de Corazón', 'Detalles', '🎈', '#E11D48', 0.25, 'Ramillete de globos rubí que elevan el ánimo.'],
  ['cafe-manana', 'Café de Mañana', 'Detalles', '☕', '#92400E', 0.25, 'Un espresso artesanal para empezar el día.'],
  ['cupcake-rosa', 'Cupcake Rosa', 'Detalles', '🧁', '#EC4899', 0.25, 'Glaseado de vainilla y fresa recién horneado.'],
  ['rosa-eterna', 'Rosa Eterna', 'Detalles', '🌹', '#BE123C', 0.30, 'Una rosa carmesí de terciopelo que no se marchita.'],
  ['mariposa-cristal', 'Mariposa Cristal', 'Detalles', '🦋', '#3B82F6', 0.30, 'Alas tornasoladas que iluminan su galería.'],
  ['flor-cerezo', 'Flor de Cerezo', 'Detalles', '🌸', '#F472B6', 0.30, 'Pétalos delicados de primavera eterna.'],
  ['beso-estelar', 'Beso Estelar', 'Detalles', '💋', '#E11D48', 0.35, 'Un gesto audaz que deja huella en su corazón.'],
  ['corazon-azucar', 'Corazón Dulce', 'Detalles', '🍬', '#FB7185', 0.35, 'Caramelo artesanal con nota secreta.'],
  ['girasol-oro', 'Girasol de Sol', 'Detalles', '🌻', '#D97706', 0.35, 'Luz y buena energía directo a su perfil.'],
  ['trebol-suerte', 'Trébol Dorado', 'Detalles', '🍀', '#059669', 0.40, 'Buena fortuna para llegar al Top Latidos.'],
  ['helado-fresa', 'Gelato de Fresa', 'Detalles', '🍨', '#EC4899', 0.40, 'Un gusto dulce y refrescante de verano.'],
  ['lazo-seda', 'Lazo de Seda', 'Detalles', '🎀', '#F43F5E', 0.40, 'Cinta satinada de edición especial.'],
  ['fresas-chocolate', 'Fresas con Cacao', 'Detalles', '🍓', '#BE123C', 0.45, 'Fresas bañadas en chocolate oscuro fino.'],
  ['vela-aromatica', 'Vela de Vainilla', 'Detalles', '🕯️', '#EA580C', 0.45, 'Aroma cálido de ámbar y rosas blancas.'],
  ['coctel-tropical', 'Cóctel Tropical', 'Detalles', '🍹', '#F97316', 0.45, 'Brindis fresco con toque caribeño.'],
  ['galleta-fortuna', 'Galleta Fortuna', 'Detalles', '🥠', '#B45309', 0.45, 'Mensaje sorpresa de fama y éxito.'],
  ['bombones-belgas', 'Bombones Belgas', 'Detalles', '🍫', '#78350F', 0.50, 'Caja de trufas oscuras y praliné artesanal.'],
  ['estrella-fugaz', 'Estrella Fugaz', 'Detalles', '🌠', '#6366F1', 0.50, 'Pide un deseo mientras sube su corazón.'],
  ['gema-rubi', 'Gema Rubí', 'Detalles', '♦️', '#DC2626', 0.50, 'Pequeño destello precioso de admiración.'],
  ['poema-secreto', 'Poema Secreto', 'Detalles', '📜', '#B45309', 0.50, 'Versos escritos especialmente para su perfil.'],
  ['paleta-amor', 'Paleta Corazón', 'Detalles', '🍭', '#EC4899', 0.50, 'Dulce detalle lleno de color.'],
  ['selfie-brillo', 'Flash de Fama', 'Detalles', '📸', '#18181B', 0.50, 'Un foco de celebridad para su galería.'],

  // ================= TIER 2: ROMÁNTICOS ($0.60 – $1.00) — 25 gifts =================
  ['ramo-tulipanes', 'Ramo Tulipanes', 'Románticos', '🌷', '#DB2777', 0.60, 'Tulipanes frescos atados con cinta marfil.'],
  ['carta-botella', 'Carta en Botella', 'Románticos', '🍾', '#0EA5E9', 0.60, 'Mensaje viajero sin fronteras.'],
  ['caja-macarons', 'Caja Macarons', 'Románticos', '🧁', '#F472B6', 0.60, 'Pastelería francesa de frambuesa y pistacho.'],
  ['flecha-cupido', 'Flecha de Cupido', 'Románticos', '💘', '#E11D48', 0.65, 'Un flechazo dorado imposible de ignorar.'],
  ['orquidea-real', 'Orquídea Real', 'Románticos', '🌺', '#A855F7', 0.65, 'Elegancia botánica de colección.'],
  ['disco-vinilo', 'Vinilo Romántico', 'Románticos', '💿', '#18181B', 0.65, 'Canción dedicada en edición clásica.'],
  ['candado-amor', 'Candado del Amor', 'Románticos', '🔐', '#B45309', 0.70, 'Grabado con sus iniciales en el puente.'],
  ['copa-rose', 'Copa Vino Rosé', 'Románticos', '🍷', '#BE123C', 0.70, 'Brindis elegante al caer la tarde.'],
  ['lluvia-petalos', 'Lluvia de Pétalos', 'Románticos', '🌹', '#E11D48', 0.70, 'Cascada suave de rosas rojas.'],
  ['llave-corazon', 'Llave del Corazón', 'Románticos', '🗝️', '#D97706', 0.75, 'Llave antigua bañada en oro rosa.'],
  ['atardecer-playa', 'Atardecer Playa', 'Románticos', '🌅', '#F97316', 0.75, 'Cielo dorado frente al mar.'],
  ['reloj-arena', 'Reloj de Arena', 'Románticos', '⏳', '#B45309', 0.75, 'Tiempo eterno compartido en Lati2.'],
  ['serenata-nocturna', 'Serenata Nocturna', 'Románticos', '🎶', '#7C3AED', 0.80, 'Acordes bajo la luz de la luna.'],
  ['pulsera-perlas', 'Pulsera Perlas', 'Románticos', '📿', '#64748B', 0.80, 'Perlas nacaradas de estilo clásico.'],
  ['paseo-gondola', 'Paseo en Góndola', 'Románticos', '🛶', '#0284C7', 0.80, 'Recorrido romántico por Venecia.'],
  ['baile-luna', 'Baile bajo Luna', 'Románticos', '🌙', '#4F46E5', 0.85, 'Una pieza mágica a medianoche.'],
  ['aretes-zafiro', 'Aretes de Zafiro', 'Románticos', '💎', '#2563EB', 0.85, 'Destello azul profundo de joyería.'],
  ['oso-vip', 'Oso Peluche VIP', 'Románticos', '🧸', '#B45309', 0.90, 'Peluche gigante con lazo satinado.'],
  ['ramo-12-rosas', 'Ramo 12 Rosas', 'Románticos', '💐', '#E11D48', 0.90, 'Docena clásica de rosas de exportación.'],
  ['collar-corazon', 'Collar Corazón', 'Románticos', '💖', '#DB2777', 0.95, 'Dije fino de oro rosado brillante.'],
  ['globo-aerostatico', 'Globo en el Cielo', 'Románticos', '🎈', '#EA580C', 0.95, 'Vuelo panorámico sobre las nubes.'],
  ['perfume-paris', 'Perfume París', 'Románticos', '🧴', '#B45309', 1.00, 'Fragancia floral de alta perfumería.'],
  ['brindis-champan', 'Brindis Champán', 'Románticos', '🥂', '#D97706', 1.00, 'Dos copas espumosas para celebrar su fama.'],
  ['cena-velas', 'Cena con Velas', 'Románticos', '🍽️', '#C2410C', 1.00, 'Mesa reservada en terraza panorámica.'],
  ['corazon-cristal', 'Corazón Cristal', 'Románticos', '💗', '#EC4899', 1.00, 'Escultura tallada con reflejo prismático.'],

  // ================= TIER 3: ESPECIALES ($1.20 – $2.50) — 25 gifts =================
  ['anillo-promesa', 'Anillo Promesa', 'Especiales', '💍', '#D97706', 1.20, 'Aro dorado con piedra rubí engastada.'],
  ['lentes-lujo', 'Lentes de Lujo', 'Especiales', '🕶️', '#18181B', 1.20, 'Gafas de sol edición pasarela.'],
  ['camara-leica', 'Cámara Retro Pro', 'Especiales', '📷', '#3F3F46', 1.25, 'Captura los mejores momentos VIP.'],
  ['microfono-oro', 'Micrófono de Oro', 'Especiales', '🎤', '#CA8A04', 1.30, 'Para voces que brillan en el escenario.'],
  ['guitarra-vip', 'Guitarra VIP', 'Especiales', '🎸', '#DC2626', 1.35, 'Solo estelar con energía eléctrica.'],
  ['fuegos-gala', 'Fuegos de Gala', 'Especiales', '🎆', '#E11D48', 1.40, 'Espectáculo nocturno iluminando su perfil.'],
  ['ticket-concierto', 'Pase VIP Gala', 'Especiales', '🎟️', '#7C3AED', 1.45, 'Acceso primera fila al gran evento.'],
  ['violin-concierto', 'Violín Concierto', 'Especiales', '🎻', '#92400E', 1.50, 'Sinfonía exclusiva para un perfil top.'],
  ['botella-moet', 'Champán Dorado', 'Especiales', '🍾', '#B45309', 1.50, 'Reserva especial lista para destapar.'],
  ['diamante-rosa', 'Diamante Rosa', 'Especiales', '💎', '#EC4899', 1.60, 'Joya rara que eleva cualquier corazón.'],
  ['zapatos-cristal', 'Tacones Cristal', 'Especiales', '👠', '#E11D48', 1.65, 'Elegancia de gala y alfombra roja.'],
  ['ramo-50-rosas', 'Ramo 50 Rosas', 'Especiales', '🌹', '#BE123C', 1.70, 'Bouquet monumental que roba miradas.'],
  ['corona-corazones', 'Corona Corazones', 'Especiales', '👑', '#D97706', 1.80, 'Diadema real digna del Top Latidos.'],
  ['bolso-disenador', 'Bolso Boutique', 'Especiales', '👜', '#9F1239', 1.85, 'Cartera de piel edición limitada.'],
  ['tiara-princesa', 'Tiara Estelar', 'Especiales', '👑', '#A855F7', 1.90, 'Brillo de cristal en cada latido.'],
  ['latido-infinito', 'Latido Infinito', 'Especiales', '❤️‍🔥', '#E11D48', 2.00, 'El obsequio insignia de fuego y fama.'],
  ['reloj-suizo', 'Reloj Clásico', 'Especiales', '⌚', '#1E293B', 2.00, 'Precisión suiza con bisel pulido.'],
  ['collar-esmeraldas', 'Collar Esmeralda', 'Especiales', '💚', '#059669', 2.10, 'Piedras verdes talladas a mano.'],
  ['caballo-blanco', 'Corcel Real', 'Especiales', '🦄', '#6366F1', 2.20, 'Símbolo noble de elegancia y fuerza.'],
  ['moto-deportiva', 'Moto Deportiva', 'Especiales', '🏍️', '#DC2626', 2.25, 'Adrenalina pura a toda velocidad.'],
  ['escultura-cupido', 'Ángel de Oro', 'Especiales', '👼', '#D97706', 2.30, 'Obra dorada de admiración total.'],
  ['cofre-tesoro', 'Cofre del Tesoro', 'Especiales', '🧰', '#B45309', 2.35, 'Repleto de brillo y sorpresas VIP.'],
  ['estatuilla-fama', 'Estrella Fama', 'Especiales', '🌟', '#EAB308', 2.40, 'Reconocimiento al talento destacado.'],
  ['corona-zafiros', 'Corona Zafiros', 'Especiales', '👑', '#1D4ED8', 2.45, 'Realeza azul zafiro de colección.'],
  ['anillo-rubi', 'Anillo Rubí Real', 'Especiales', '💍', '#BE123C', 2.50, 'Rubí intenso engastado en platino.'],

  // ================= TIER 4: VIP LUJO ($3.00 – $5.00) — 25 gifts =================
  ['auto-deportivo', 'Deportivo Rojo', 'VIP Lujo', '🏎️', '#DC2626', 3.00, 'Motor rugiendo directo a la cima.'],
  ['collar-diamantes', 'Collar Diamantes', 'VIP Lujo', '💎', '#0EA5E9', 3.00, 'Gargantilla de alta joyería brillante.'],
  ['alfombra-roja', 'Alfombra Roja', 'VIP Lujo', '🎬', '#B91C1C', 3.20, 'Entrada triunfal de celebridad mundial.'],
  ['trofeo-top', 'Trofeo Top Latidos', 'VIP Lujo', '🏆', '#CA8A04', 3.25, 'Copa dorada para campeones sin fronteras.'],
  ['fenix-rubi', 'Fénix de Rubí', 'VIP Lujo', '🔥', '#EA580C', 3.40, 'Renacer imparable de fama y luz.'],
  ['castillo-rosas', 'Castillo de Rosas', 'VIP Lujo', '🏰', '#E11D48', 3.50, 'Palacio cubierto en rosas reales.'],
  ['viaje-paris', 'Escapada a París', 'VIP Lujo', '🗼', '#7C3AED', 3.50, 'Noche iluminada frente a la Torre Eiffel.'],
  ['reloj-tourbillon', 'Reloj Oro 24K', 'VIP Lujo', '⌚', '#B45309', 3.60, 'Alta relojería bañada en oro sólido.'],
  ['dragon-cristal', 'Dragón de Cristal', 'VIP Lujo', '🐉', '#059669', 3.75, 'Guardián legendario de los corazones Top.'],
  ['supercar-cabrio', 'Cabrio Dorado', 'VIP Lujo', '🚗', '#D97706', 3.80, 'Paseo descapotable por la costa VIP.'],
  ['lluvia-estrellas', 'Lluvia Estelar', 'VIP Lujo', '🌌', '#4338CA', 3.90, 'Constelación completa dedicada a su perfil.'],
  ['anillo-solitario', 'Solitario VIP', 'VIP Lujo', '💍', '#0284C7', 4.00, 'Diamante talla princesa de máximo brillo.'],
  ['diamante-24k', 'Corazón Oro 24K', 'VIP Lujo', '💛', '#CA8A04', 4.00, 'Corazón esculpido en oro puro.'],
  ['villa-mar', 'Villa en la Playa', 'VIP Lujo', '🏖️', '#0EA5E9', 4.20, 'Residencia privada frente al mar turquesa.'],
  ['crucero-lujo', 'Crucero Imperial', 'VIP Lujo', '🛳️', '#1D4ED8', 4.25, 'Travesía de cinco estrellas por el océano.'],
  ['penthouse-ny', 'Penthouse Cielo', 'VIP Lujo', '🏙️', '#1E293B', 4.40, 'Vista 360° desde lo más alto de la ciudad.'],
  ['corona-imperial', 'Corona Imperial', 'VIP Lujo', '👑', '#B45309', 4.50, 'Símbolo máximo de prestigio en Lati2.'],
  ['mansion-ensueno', 'Mansión VIP', 'VIP Lujo', '🏛️', '#78350F', 4.50, 'Arquitectura de lujo y jardines reales.'],
  ['cetro-real', 'Cetro de Oro', 'VIP Lujo', '🔱', '#CA8A04', 4.60, 'Poder y distinción en el Top Latidos.'],
  ['helicoptero-vip', 'Helicóptero VIP', 'VIP Lujo', '🚁', '#0F172A', 4.75, 'Llegada aérea exclusiva sin esperas.'],
  ['isla-privada', 'Isla Privada', 'VIP Lujo', '🏝️', '#059669', 4.80, 'Paraíso exclusivo rodeado de cristal.'],
  ['galaxia-latidos', 'Galaxia Latidos', 'VIP Lujo', '🪐', '#6D28D9', 4.90, 'Un universo entero latiendo por su perfil.'],
  ['jet-privado', 'Jet Privado Lati2', 'VIP Lujo', '✈️', '#1E293B', 5.00, 'Vuelo privado de lujo alrededor del mundo.'],
  ['yate-caribe', 'Yate en el Caribe', 'VIP Lujo', '🛥️', '#0369A1', 5.00, 'Megayate privado navegando aguas turquesa.'],
  ['corona-suprema', 'Corona Suprema', 'VIP Lujo', '👑', '#D97706', 5.00, 'La joya más prestigiosa y codiciada de Lati2.'],
];

const VALENTINE_GIFTS = RAW_GIFTS.map(([slug, name, category, emoji, accent, price_usd, description]) => ({
  slug,
  name,
  category,
  emoji,
  accent,
  description,
  price_usd,
  animation_type: price_usd >= 3 ? 'crown' : price_usd >= 1.2 ? 'burst' : price_usd >= 0.6 ? 'sparkle' : 'float',
}));

module.exports = { VALENTINE_GIFTS };
