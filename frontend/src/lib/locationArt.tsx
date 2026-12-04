import {
  createLucideIcon,
  Ambulance, Anchor, Baby, Backpack, BadgePercent, Bath, BedDouble, BedSingle, Beef, Beer, Biohazard, Bird, Bone, BookOpen,
  Brain, BrickWall, BriefcaseMedical, BusFront, Carrot, CarFront, Castle, ChefHat, Church, Clapperboard,
  Coffee, ConciergeBell, Croissant, Crown, Dices, Drama, Droplet, Egg, Factory, Fence, FerrisWheel, FireExtinguisher, Fish,
  FlaskConical, FlaskRound, Fuel, Gamepad2, Gavel, Gem, Ghost, Gift, Goal, GraduationCap, Guitar, HardHat, Headset,
  HeartPulse, IceCreamCone, Landmark, Languages, LibraryBig, Luggage, MapPin, Martini, Medal, Megaphone, Microscope,
  MountainSnow, Newspaper, NotebookPen, Orbit, Palette, PawPrint, PersonStanding, Pickaxe, Pill, Pizza, Plane,
  PlaneTakeoff, Pyramid, Radar, Radiation, Rocket, Sailboat, Sandwich, Satellite, Scale, Scissors, Shell, Ship,
  ShoppingBag, ShoppingCart, Shovel, Signpost, Siren, Skull, Snowflake, Stamp, Sun, Swords, Syringe, Tags, Tent,
  TestTubes, TicketsPlane, ToyBrick, Tractor, TrainFrontTunnel, TreePalm, Trees, Truck, Turtle, Tv, Umbrella,
  University, Vault, Volleyball, WandSparkles, Warehouse, Wrench,
  House as HomeIcon, Apple, Award, Axe, Bike, Binoculars, Building2, CircleDot, CloudFog, Cog, Compass, Cross, Drum, Drumstick, Droplets,
  Dumbbell, Feather, FishSymbol, Flag, Flame, Flashlight, Flower, Footprints, Gauge, Leaf, Moon, Mountain, PartyPopper,
  Shield, Shirt, Sparkles, Sprout, SunMedium, Sunrise, Sword, Target, TentTree, ThermometerSnowflake, Timer, Trophy,
  Waves, Wind, Worm,
  Eye, Globe,
  type LucideIcon,
} from 'lucide-react';

/*
 * Arte dos locais: cada local tem um ícone e cada categoria tem paleta e
 * padrão próprios. Ícones que não existem na biblioteca foram desenhados
 * aqui, na mesma grade de 24 px e traço de 2 px, para manter o estilo.
 */

const Tooth = createLucideIcon('Tooth', [
  ['path', { d: 'M7 3c-2 0-4 2-4 5 0 2 1 4 1.5 6s.5 7 2.5 7 2-4 3-6c.5-1 1.5-1 2 0 1 2 1 6 3 6s2-5 2.5-7S21 10 21 8c0-3-2-5-4-5-1.5 0-2.5 1-5 1S8.5 3 7 3z', key: 't1' }],
]);
const Helicopter = createLucideIcon('Helicopter', [
  ['path', { d: 'M3 3h16', key: 'h1' }],
  ['path', { d: 'M11 3v4', key: 'h2' }],
  ['rect', { x: '4', y: '7', width: '12', height: '8', rx: '4', key: 'h3' }],
  ['path', { d: 'M16 11h5', key: 'h4' }],
  ['path', { d: 'M21 9v4', key: 'h5' }],
  ['path', { d: 'M6 19h10', key: 'h6' }],
  ['path', { d: 'M8 15v4', key: 'h7' }],
  ['path', { d: 'M14 15v4', key: 'h8' }],
]);
const Cactus = createLucideIcon('Cactus', [
  ['path', { d: 'M9 21V6a3 3 0 0 1 6 0v15', key: 'c1' }],
  ['path', { d: 'M9 14H7a3 3 0 0 1-3-3V9', key: 'c2' }],
  ['path', { d: 'M15 12h2a3 3 0 0 0 3-3V7', key: 'c3' }],
  ['path', { d: 'M5 21h14', key: 'c4' }],
]);
const Submarine = createLucideIcon('Submarine', [
  ['rect', { x: '2', y: '10', width: '18', height: '8', rx: '4', key: 's1' }],
  ['path', { d: 'M8 10V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v3', key: 's2' }],
  ['path', { d: 'M10.5 6V3h3', key: 's3' }],
  ['path', { d: 'M20 14h2', key: 's4' }],
  ['path', { d: 'M22 11.5v5', key: 's5' }],
  ['circle', { cx: '7', cy: '14', r: '1', key: 's6' }],
  ['circle', { cx: '12', cy: '14', r: '1', key: 's7' }],
]);
const Ufo = createLucideIcon('Ufo', [
  ['path', { d: 'M8 10a4 4 0 0 1 8 0', key: 'u1' }],
  ['ellipse', { cx: '12', cy: '12', rx: '10', ry: '3', key: 'u2' }],
  ['path', { d: 'm8.5 15-1.5 5', key: 'u3' }],
  ['path', { d: 'm15.5 15 1.5 5', key: 'u4' }],
  ['path', { d: 'M12 15v2', key: 'u5' }],
]);
const BowlingPin = createLucideIcon('BowlingPin', [
  ['path', { d: 'M8 2c-1.1 0-2 .9-2 2 0 1.2.6 2.1.8 3.2C6 8.9 4.5 10.6 4.5 14c0 3.2 1.2 5.6 2 7h3c.8-1.4 2-3.8 2-7 0-3.4-1.5-5.1-2.3-6.8.2-1.1.8-2 .8-3.2 0-1.1-.9-2-2-2z', key: 'b1' }],
  ['path', { d: 'M6.8 7.2h2.4', key: 'b2' }],
  ['circle', { cx: '17.5', cy: '17', r: '4.5', key: 'b3' }],
  ['path', { d: 'M16.5 15.5h.01', key: 'b4' }],
  ['path', { d: 'M18.8 15.2h.01', key: 'b5' }],
]);
const Tombstone = createLucideIcon('Tombstone', [
  ['path', { d: 'M6 21V9a6 6 0 0 1 12 0v12', key: 'g1' }],
  ['path', { d: 'M4 21h16', key: 'g2' }],
  ['path', { d: 'M12 8v7', key: 'g3' }],
  ['path', { d: 'M9.5 10.5h5', key: 'g4' }],
]);

/** Ícone de cada local, agrupado pela categoria (id) a que pertence. */
const ICONS: Record<string, Record<string, LucideIcon>> = {
  publicos: {
    'praca-central': Bird, 'biblioteca-municipal': LibraryBig, 'estacao-metro': TrainFrontTunnel, 'parque-urbano': Trees,
    'praia-lotada': Umbrella, rodoviaria: BusFront, delegacia: Siren, 'feira-livre': Carrot, cemiterio: Tombstone,
    prefeitura: Landmark,
  },
  empresas: {
    startup: Rocket, banco: Vault, 'agencia-publicidade': Megaphone, 'redacao-jornal': Newspaper, 'call-center': Headset,
    'fabrica-automoveis': Factory, 'escritorio-advocacia': Scale, 'estudio-games': Gamepad2, 'canteiro-obras': HardHat,
    'emissora-tv': Tv,
  },
  comercio: {
    supermercado: ShoppingCart, shopping: ShoppingBag, farmacia: Pill, barbearia: Scissors, 'posto-gasolina': Fuel,
    'loja-departamentos': Tags, joalheria: Gem, livraria: BookOpen, 'pet-shop': Bone, 'oficina-mecanica': Wrench,
  },
  saude: {
    'pronto-socorro': Ambulance, 'centro-cirurgico': Syringe, maternidade: Baby, 'clinica-odontologica': Tooth,
    'hospital-psiquiatrico': Brain, 'laboratorio-analises': TestTubes, 'hospital-veterinario': PawPrint,
    fisioterapia: PersonStanding, uti: HeartPulse, 'hospital-campanha': BriefcaseMedical,
  },
  educacao: {
    'escola-primaria': Backpack, universidade: University, cursinho: NotebookPen, 'escola-idiomas': Languages,
    internato: BedSingle, 'lab-quimica': FlaskConical, formatura: GraduationCap, 'ginasio-escola': Volleyball,
    creche: ToyBrick, autoescola: CarFront,
  },
  restaurantes: {
    pizzaria: Pizza, churrascaria: Beef, 'restaurante-japones': Fish, 'food-truck': Truck, cafeteria: Coffee,
    'lanchonete-estrada': Sandwich, 'restaurante-estrelado': ChefHat, padaria: Croissant, sorveteria: IceCreamCone,
    boteco: Beer,
  },
  aeroportos: {
    'terminal-embarque': TicketsPlane, 'torre-controle': Radar, 'aviao-comercial': Plane, 'jato-particular': PlaneTakeoff,
    alfandega: Stamp, hangar: Warehouse, 'esteira-bagagens': Luggage, 'sala-vip': Martini, heliporto: Helicopter,
    'free-shop': BadgePercent,
  },
  hoteis: {
    'hotel-cinco-estrelas': ConciergeBell, 'pousada-praia': TreePalm, resort: Sun, hostel: BedDouble,
    'motel-estrada': Signpost, 'hotel-fazenda': Fence, cruzeiro: Ship, 'hotel-gelo': Snowflake, spa: Bath,
    'chale-esqui': MountainSnow,
  },
  historicos: {
    coliseu: Swords, piramides: Pyramid, 'castelo-medieval': Castle, 'navio-pirata': Sailboat, 'muralha-china': BrickWall,
    'transatlantico-1912': Anchor, trincheira: Shovel, mosteiro: Church, saloon: Cactus, 'corte-versalhes': Crown,
  },
  profissionais: {
    'plataforma-petroleo': Droplet, 'estacao-espacial': Satellite, submarino: Submarine, quartel: Medal,
    bombeiros: FireExtinguisher, tribunal: Gavel, 'mina-carvao': Pickaxe, fazenda: Tractor,
    'laboratorio-pesquisa': Microscope, 'usina-nuclear': Radiation,
  },
  ficticios: {
    'base-vilao': Skull, 'escola-magia': WandSparkles, 'nave-alienigena': Ufo, 'cidade-submersa': Shell,
    'castelo-assombrado': Ghost, 'lab-cientista-maluco': FlaskRound, 'vila-noel': Gift, 'colonia-marte': Orbit,
    'reino-dragoes': Egg, bunker: Biohazard,
  },
  entretenimento: {
    cinema: Clapperboard, estadio: Goal, 'show-rock': Guitar, circo: Tent, 'parque-diversoes': FerrisWheel,
    cassino: Dices, 'museu-arte': Palette, teatro: Drama, boliche: BowlingPin, zoologico: Turtle,
  },
  brasil: {
    'cristo-redentor': Cross, sapucai: PartyPopper, maracana: Trophy, mercadao: Apple, pelourinho: Drum,
    'avenida-paulista': Building2, 'festa-junina': Flame, 'reveillon-copacabana': Sparkles, 'churrasco-laje': Drumstick,
    'cataratas-iguacu': Droplets,
  },
  esportes: {
    vestiario: Shirt, 'ringue-boxe': Award, 'quadra-tenis': CircleDot, 'piscina-olimpica': Waves, 'box-formula-1': Gauge,
    academia: Dumbbell, velodromo: Bike, 'campo-golfe': Flag, 'pista-atletismo': Timer, maratona: Footprints,
  },
  natureza: {
    'floresta-amazonica': Leaf, acampamento: TentTree, vulcao: Mountain, deserto: SunMedium, 'recife-corais': FishSymbol,
    caverna: Flashlight, safari: Binoculars, 'ilha-deserta': Compass, pantanal: Feather, 'estacao-antartica': ThermometerSnowflake,
  },
  lol: {
    'summoners-rift': Sword, 'abismo-uivante': Wind, piltover: Cog, zaun: CloudFog, demacia: Shield, noxus: Target,
    ionia: Flower, 'aguas-de-sentina': Worm, freljord: Axe, 'ilha-das-sombras': Moon, shurima: Sunrise, bandopolis: Sprout,
  },
};

/** Padrões em SVG (traço branco; a opacidade é aplicada por quem desenha). */
const svgUrl = (body: string, w: number, h: number) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`)}")`;

const PATTERNS = {
  dots: svgUrl("<circle cx='2' cy='2' r='1.15' fill='white'/>", 10, 10),
  grid: svgUrl("<path d='M12 0H0V12' fill='none' stroke='white' stroke-width='1'/>", 12, 12),
  stripes: svgUrl("<path d='M-2 2l4-4M0 8l8-8M6 10l4-4' stroke='white' stroke-width='1.3'/>", 8, 8),
  plus: svgUrl("<path d='M7 4v6M4 7h6' stroke='white' stroke-width='1.5' stroke-linecap='round'/>", 14, 14),
  lines: svgUrl("<path d='M0 8.5h10' stroke='white' stroke-width='1'/>", 10, 9),
  checker: svgUrl("<path d='M0 0h6v6H0zM6 6h6v6H6z' fill='white'/>", 12, 12),
  chevrons: svgUrl("<path d='M1 7l5-4 5 4' fill='none' stroke='white' stroke-width='1.3' stroke-linecap='round' stroke-linejoin='round'/>", 12, 10),
  waves: svgUrl("<path d='M0 6c3.3-4 6.7-4 10 0s6.7 4 10 0' fill='none' stroke='white' stroke-width='1.3'/>", 20, 10),
  hatch: svgUrl("<path d='M0 0l8 8M8 0L0 8' stroke='white' stroke-width='.9'/>", 8, 8),
  rings: svgUrl("<circle cx='7' cy='7' r='3.4' fill='none' stroke='white' stroke-width='1.1'/>", 14, 14),
  stars: svgUrl("<path d='M5 3l.8 1.9 1.9.8-1.9.8L5 8.4l-.8-1.9-1.9-.8 1.9-.8zM14 11.5l.6 1.3 1.3.6-1.3.6-.6 1.3-.6-1.3-1.3-.6 1.3-.6z' fill='white'/>", 20, 20),
  diamond: svgUrl("<path d='M8 2l6 6-6 6-6-6z' fill='none' stroke='white' stroke-width='1.2'/>", 16, 16),
  tracks: svgUrl("<path d='M0 3h14M0 6h14' stroke='white' stroke-width='1'/>", 14, 12),
  leaves: svgUrl("<path d='M4 10c0-4 3-6 6-6 0 4-3 6-6 6zM14 18c0-3 2-5 5-5 0 3-2 5-5 5z' fill='white'/>", 22, 22),
  hex: svgUrl("<path d='M7 1l6 3.5v7L7 15l-6-3.5v-7z' fill='none' stroke='white' stroke-width='1.1'/>", 14, 16),
  zigzag: svgUrl("<path d='M0 7l4-4 4 4 4-4 4 4' fill='none' stroke='white' stroke-width='1.3' stroke-linejoin='round'/>", 16, 10),
} as const;

export interface Palette {
  /** Cor principal (contraste ≥ 3:1 com o ícone branco). */
  base: string;
  /** Realce no topo do degradê. */
  light: string;
  /** Sombra do degradê e fundo atrás de textos. */
  deep: string;
  /** "Degrau" inferior, como nos botões do jogo. */
  step: string;
  pattern: string;
}

const PALETTES: Record<string, Palette> = {
  publicos: { base: '#2f9e5f', light: '#4fc27f', deep: '#1f7445', step: '#155433', pattern: PATTERNS.dots },
  empresas: { base: '#3f68d6', light: '#6a8cf0', deep: '#2c4cab', step: '#1f3880', pattern: PATTERNS.grid },
  comercio: { base: '#c97418', light: '#eb9a3f', deep: '#9a5810', step: '#70400b', pattern: PATTERNS.stripes },
  saude: { base: '#d94a5c', light: '#f07282', deep: '#a8334a', step: '#7d2334', pattern: PATTERNS.plus },
  educacao: { base: '#b8860b', light: '#dcab2e', deep: '#8a6408', step: '#634806', pattern: PATTERNS.lines },
  restaurantes: { base: '#d65a2f', light: '#f17d52', deep: '#a8431f', step: '#7c3016', pattern: PATTERNS.checker },
  aeroportos: { base: '#2b8fc9', light: '#52b0e6', deep: '#1f6c9c', step: '#154e72', pattern: PATTERNS.chevrons },
  hoteis: { base: '#1f9a8e', light: '#3fbdb0', deep: '#15756b', step: '#0e554e', pattern: PATTERNS.waves },
  historicos: { base: '#9a6b3f', light: '#bf8d5c', deep: '#74502d', step: '#54391f', pattern: PATTERNS.hatch },
  profissionais: { base: '#4f6a8f', light: '#7590b5', deep: '#3a5070', step: '#293a52', pattern: PATTERNS.rings },
  ficticios: { base: '#7a55d6', light: '#9d7bf0', deep: '#5b3db0', step: '#422c85', pattern: PATTERNS.stars },
  brasil: { base: '#5f9a16', light: '#83c23a', deep: '#447010', step: '#2f4f0b', pattern: PATTERNS.diamond },
  esportes: { base: '#b8392f', light: '#dc5e50', deep: '#8c2a22', step: '#641d18', pattern: PATTERNS.tracks },
  natureza: { base: '#2e7d32', light: '#4fa553', deep: '#215c24', step: '#164118', pattern: PATTERNS.leaves },
  lol: { base: '#0f6377', light: '#2a95ab', deep: '#0a4655', step: '#06303b', pattern: PATTERNS.hex },
  sala: { base: '#a8781a', light: '#d39f3a', deep: '#7c5812', step: '#583e0c', pattern: PATTERNS.stars },
  entretenimento: { base: '#c9479a', light: '#e76db8', deep: '#9c3376', step: '#742557', pattern: PATTERNS.zigzag },
};

const NEUTRAL: Palette = { base: '#4b5578', light: '#6b769c', deep: '#363e5a', step: '#262c42', pattern: PATTERNS.dots };

/** Nome exibido da categoria → id (o servidor envia o nome em algumas telas). */
const CATEGORY_BY_NAME: Record<string, string> = {
  'Lugares públicos': 'publicos',
  Empresas: 'empresas',
  'Estabelecimentos comerciais': 'comercio',
  'Hospitais e saúde': 'saude',
  Escolas: 'educacao',
  Restaurantes: 'restaurantes',
  'Aeroportos e aviação': 'aeroportos',
  'Hotéis e hospedagem': 'hoteis',
  'Locais históricos': 'historicos',
  'Ambientes profissionais': 'profissionais',
  'Lugares fictícios': 'ficticios',
  Entretenimento: 'entretenimento',
  Brasil: 'brasil',
  Esportes: 'esportes',
  Natureza: 'natureza',
  'League of Legends (fã)': 'lol',
  'Locais da sala': 'sala',
};

const INDEX = new Map<string, { icon: LucideIcon; categoryId: string }>();
for (const [categoryId, items] of Object.entries(ICONS)) {
  for (const [id, icon] of Object.entries(items)) INDEX.set(id, { icon, categoryId });
}

/** Regiões que só aparecem no modo "Campeão secreto" (não são locais do jogo). */
const CHAMPION_ONLY_REGIONS: Record<string, LucideIcon> = {
  targon: MountainSnow,
  vazio: Eye,
  ixtal: TreePalm,
  runeterra: Globe,
};

export interface LocationArtInfo {
  icon: LucideIcon;
  palette: Palette;
  categoryId: string | null;
}

/**
 * Arte de um local pelo id. Locais cadastrados direto no banco (fora do
 * catálogo) usam a paleta da categoria, se conhecida, e um alfinete.
 */
export function locationArt(id: string, categoryName?: string): LocationArtInfo {
  // Campeões (modo "Campeão secreto"): arte da região de origem, no id.
  if (id.startsWith('champ-')) {
    const regions = { ...ICONS.lol!, ...CHAMPION_ONLY_REGIONS };
    const region = Object.keys(regions).find((r) => id.startsWith(`champ-${r}-`));
    if (region) return { icon: regions[region]!, palette: PALETTES.lol!, categoryId: 'lol' };
  }
  const known = INDEX.get(id);
  if (known) return { icon: known.icon, palette: PALETTES[known.categoryId] ?? NEUTRAL, categoryId: known.categoryId };
  const categoryId = id.startsWith('sala-') ? 'sala' : categoryName ? (CATEGORY_BY_NAME[categoryName] ?? null) : null;
  return { icon: categoryId === 'sala' ? HomeIcon : MapPin, palette: (categoryId && PALETTES[categoryId]) || NEUTRAL, categoryId };
}

/** Para testes: quantos locais têm arte própria. */
export const LOCATION_ART_COUNT = INDEX.size;
