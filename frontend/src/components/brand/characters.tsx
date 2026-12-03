import type { ReactNode } from 'react';
import type { AvatarId } from '@kaizze/shared';

/**
 * Personagens do KAIZZE — ilustrações originais em SVG (viewBox 64×64).
 * Cada um é um busto: rosto + ombros, apoiado na borda inferior,
 * para funcionar tanto como avatar quanto em cenas (fila de suspeitos).
 */

const INK = '#162225';
/** Fundo de ficha policial, igual para todos: a cor de cada um vem da placa do jogador. */
export const PORTRAIT_BG = '#1C2858';
const SNOW = '#F4F7FC';
const SNOW_SHADE = '#D6E1F0';
const COAL = '#22232F';
const SKIN = { light: '#F5CDA8', mid: '#E2A97E', tan: '#C98B5E' };

function Eye({ x, y, r = 2.2, color = INK }: { x: number; y: number; r?: number; color?: string }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.78} fill={color} />
    </g>
  );
}

function Shoulders({ fill, top = 52 }: { fill: string; top?: number }) {
  return <path d={`M6 64 C7 ${top + 3} 17 ${top - 1} 32 ${top - 1} C47 ${top - 1} 57 ${top + 3} 58 64Z`} fill={fill} />;
}

/** Bochechas rosadas saíram no traço adulto; mantido para não mexer em cada desenho. */
function Cheeks(_props: { y?: number; dx?: number; color?: string }) {
  return null;
}

function Sparkle({ x, y, s = 1, fill = '#E8B85A' }: { x: number; y: number; s?: number; fill?: string }) {
  return (
    <path
      d={`M${x} ${y - 3 * s} L${x + s} ${y - s} L${x + 3 * s} ${y} L${x + s} ${y + s} L${x} ${y + 3 * s} L${x - s} ${y + s} L${x - 3 * s} ${y} L${x - s} ${y - s}Z`}
      fill={fill}
    />
  );
}

export interface Character {
  name: string;
  group: 'ET' | 'Boneco de neve' | 'Campeão' | 'Agente';
  bg: string;
  art: ReactNode;
  /** Já desenhado com plano de sombra próprio (não recebe a sombra automática). */
  shaded?: boolean;
}

/**
 * Traço "retrato de suspeito": luz única do alto à esquerda. Cada desenho
 * recebe um plano de sombra recortado no lado direito, aplicado só dentro
 * da silhueta (o próprio desenho serve de máscara).
 */
function withShadow(id: string, art: ReactNode): ReactNode {
  const clip = `kz-shade-${id}`;
  return (
    <>
      <defs>
        <clipPath id={clip}>{art}</clipPath>
      </defs>
      {art}
      <path d="M36.5 0H64V64H30.5L33.5 40Z" fill="#0A0F2A" opacity=".3" clipPath={`url(#${clip})`} />
    </>
  );
}

const RAW: Record<AvatarId | 'agente', Character> = {
  /* ───────────────────────── ETs ───────────────────────── */
  'et-verde': {
    name: 'Zorg',
    group: 'ET',
    bg: PORTRAIT_BG,
    art: (
      <>
        <rect x="28" y="46" width="8" height="8" fill="#4F9A5F" />
        <Shoulders fill="#4F9A5F" top={55} />
        <path d="M32 8C47 8 54 18 52 30C50 42 41 51 32 51C23 51 14 42 12 30C10 18 17 8 32 8Z" fill="#6FB57D" />
        <path d="M45 13C51 18 53 24 52 30C50 42 41 51 32 51C38 46 45 38 46 28C47 22 46 17 45 13Z" fill="#5BA86A" />
        <ellipse cx="23" cy="31" rx="7.4" ry="4.4" fill={INK} transform="rotate(28 23 31)" />
        <ellipse cx="41" cy="31" rx="7.4" ry="4.4" fill={INK} transform="rotate(-28 41 31)" />
        <path d="M28.5 42.5Q32 45 35.5 42.5" stroke="#2F6B3A" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  'et-ciclope': {
    name: 'Olhudo',
    group: 'ET',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#6A53C4" top={56} />
        <path d="M25 22L19 8M39 22L45 8" stroke="#8C78E0" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="19" cy="8" r="3.4" fill="#E8B85A" />
        <circle cx="45" cy="8" r="3.4" fill="#E8B85A" />
        <circle cx="32" cy="36" r="18" fill="#8C78E0" />
        <path d="M46 25C49 29 50 32 50 36C50 46 42 54 32 54C40 50 46 43 46 34Z" fill="#7461D2" />
        <circle cx="32" cy="33" r="9.5" fill="#EEE6D4" />
        <circle cx="33" cy="34" r="5.2" fill="#2A1B4A" />
        <circle cx="35" cy="31.8" r="1.9" fill="#EEE6D4" />
        <path d="M24 44Q32 51 40 44" stroke="#3A2A70" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <rect x="30.4" y="46" width="3.2" height="2.8" rx=".6" fill="#EEE6D4" />
      </>
    ),
  },
  'et-polvo': {
    name: 'Tentáculo',
    group: 'ET',
    bg: PORTRAIT_BG,
    art: (
      <>
        <path
          d="M12 40C12 52 17 56 20 48C21 58 26 58 27 50C28 60 36 60 37 50C38 58 43 58 44 48C47 56 52 52 52 40Z"
          fill="#C9603F"
        />
        <path d="M12 40C12 22 20 12 32 12C44 12 52 22 52 40Z" fill="#D97A5E" />
        <path d="M45 17C50 23 52 31 52 40H44C46 32 47 24 45 17Z" fill="#CC6545" />
        <circle cx="21" cy="21" r="2.2" fill="#C9603F" />
        <circle cx="41" cy="19" r="1.6" fill="#C9603F" />
        <circle cx="46" cy="29" r="2" fill="#C9603F" />
        <circle cx="25" cy="32" r="5.2" fill="#EEE6D4" />
        <circle cx="39" cy="32" r="5.2" fill="#EEE6D4" />
        <Eye x={26} y={33} r={2.7} />
        <Eye x={40} y={33} r={2.7} />
        <Cheeks y={40} dx={13} color="#C9486A" />
        <path d="M29 40.5Q32 43.5 35 40.5" stroke="#8A2E1E" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  'et-astronauta': {
    name: 'Cosmonauta',
    group: 'ET',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#E7EBF3" top={53} />
        <ellipse cx="32" cy="53.5" rx="14" ry="4" fill="#A5AEC2" />
        <rect x="24" y="57" width="16" height="5" rx="1.5" fill="#C2343A" />
        <circle cx="27" cy="59.5" r="1" fill="#EEE6D4" />
        <circle cx="32" cy="32" r="21" fill="#8EA3E0" opacity=".16" />
        <path d="M32 15C43 15 48 22 47 30C46 39 39 47 32 47C25 47 18 39 17 30C16 22 21 15 32 15Z" fill="#BCC5D4" />
        <path d="M43 18C47 22 48 26 47 30C46 39 39 47 32 47C38 42 43 35 44 28C44 24 44 21 43 18Z" fill="#A9B3C5" />
        <ellipse cx="25.5" cy="31" rx="5.6" ry="3.4" fill={INK} transform="rotate(30 25.5 31)" />
        <ellipse cx="38.5" cy="31" rx="5.6" ry="3.4" fill={INK} transform="rotate(-30 38.5 31)" />
        <path d="M30.5 40.5H33.5" stroke="#6E7890" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="32" cy="32" r="21" fill="none" stroke="#EEE6D4" strokeOpacity=".6" strokeWidth="1.6" />
        <path d="M17 24A17 17 0 0 1 27 13.5" stroke="#EEE6D4" strokeOpacity=".85" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  'et-tres-olhos': {
    name: 'Trino',
    group: 'ET',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#2E9E93" top={55} />
        <path d="M21 19L16 7L28 15Z" fill="#E8B85A" />
        <path d="M43 19L48 7L36 15Z" fill="#E8B85A" />
        <rect x="13" y="13" width="38" height="39" rx="17" fill="#45B5AA" />
        <path d="M44 16C49 20 51 26 51 32V35C51 45 45 52 34 52C42 47 47 40 47 31C47 25 46 20 44 16Z" fill="#36A79C" />
        <circle cx="21.5" cy="30" r="4.2" fill="#EEE6D4" />
        <circle cx="32" cy="25.5" r="4.6" fill="#EEE6D4" />
        <circle cx="42.5" cy="30" r="4.2" fill="#EEE6D4" />
        <Eye x={22} y={30.5} r={2.1} color="#13202A" />
        <Eye x={32.5} y={26} r={2.3} color="#13202A" />
        <Eye x={43} y={30.5} r={2.1} color="#13202A" />
        <path d="M21 38Q32 50 43 38Z" fill="#13202A" />
        <ellipse cx="32" cy="43.6" rx="4.4" ry="2.2" fill="#D45E78" />
        <rect x="26" y="38.4" width="3" height="2.4" rx=".5" fill="#EEE6D4" />
        <rect x="35" y="38.4" width="3" height="2.4" rx=".5" fill="#EEE6D4" />
      </>
    ),
  },

  /* ───────────────────────── Bonecos de neve ───────────────────────── */
  'neve-cartola': {
    name: 'Floco',
    group: 'Boneco de neve',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill={SNOW} top={53} />
        <circle cx="32" cy="59" r="1.8" fill={COAL} />
        <circle cx="32" cy="37" r="15.5" fill={SNOW} />
        <path d="M43 26C46 29 47.5 33 47.5 37C47.5 45.5 40.5 52.5 32 52.5C39 49 44 43 44 36C44 32 43.7 29 43 26Z" fill={SNOW_SHADE} />
        <rect x="15" y="21" width="34" height="4.4" rx="2.2" fill={COAL} />
        <rect x="21" y="4" width="22" height="18" rx="2.5" fill={COAL} />
        <rect x="21" y="16.5" width="22" height="3.6" fill="#C2343A" />
        <circle cx="27" cy="34" r="2.3" fill={COAL} />
        <circle cx="37" cy="34" r="2.3" fill={COAL} />
        <path d="M32 37.5L45 40.2L32 42Z" fill="#D47A3F" />
        <g fill={COAL}>
          <circle cx="25.5" cy="44.5" r="1.2" />
          <circle cx="28.6" cy="46.6" r="1.2" />
          <circle cx="32" cy="47.4" r="1.2" />
          <circle cx="35.4" cy="46.6" r="1.2" />
          <circle cx="38.5" cy="44.5" r="1.2" />
        </g>
        <Cheeks y={40} dx={10} />
      </>
    ),
  },
  'neve-gorro': {
    name: 'Nevasca',
    group: 'Boneco de neve',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill={SNOW} top={53} />
        <path d="M38 52L44 64H51L44 51Z" fill="#A8303A" />
        <circle cx="32" cy="36" r="15.5" fill={SNOW} />
        <path d="M43 25C46 28 47.5 32 47.5 36C47.5 44.5 40.5 51.5 32 51.5C39 48 44 42 44 35C44 31 43.7 28 43 25Z" fill={SNOW_SHADE} />
        <rect x="14" y="47" width="36" height="7.5" rx="3.75" fill="#C2343A" />
        <path d="M20 47V54.5M26 47V54.5M32 47V54.5M38 47V54.5M44 47V54.5" stroke="#EEE6D4" strokeOpacity=".5" strokeWidth="1.2" />
        <path d="M16.5 30C16.5 16 23.5 10.5 32 10.5C40.5 10.5 47.5 16 47.5 30Z" fill="#2E9E93" />
        <path d="M24 13V27M32 11V27M40 13V27" stroke="#237F76" strokeWidth="1.4" />
        <rect x="14.5" y="26.5" width="35" height="6.4" rx="3.2" fill="#237F76" />
        <circle cx="32" cy="9" r="4.4" fill={SNOW} />
        <path d="M25 38Q27 35.6 29 38M35 38Q37 35.6 39 38" stroke={COAL} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M32 39.5L41.5 41.6L32 43.4Z" fill="#D47A3F" />
        <path d="M28 45.5Q32 48.2 36 45.5" stroke={COAL} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <Cheeks y={41.5} dx={10.5} />
      </>
    ),
  },
  'neve-galhos': {
    name: 'Gravetinho',
    group: 'Boneco de neve',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill={SNOW} top={53} />
        <circle cx="32" cy="58" r="1.8" fill={COAL} />
        <path
          d="M28 23L23 9M24.5 14L19 12.5M36 23L41 8M39.6 12.5L45 11M32 22V11"
          stroke="#7A4E2D"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="32" cy="36.5" r="15.5" fill={SNOW} />
        <path d="M43 25.5C46 28.5 47.5 32.5 47.5 36.5C47.5 45 40.5 52 32 52C39 48.5 44 42.5 44 35.5C44 31.5 43.7 28.5 43 25.5Z" fill={SNOW_SHADE} />
        <ellipse cx="26.5" cy="33" rx="2.4" ry="3" fill={COAL} />
        <ellipse cx="37.5" cy="33" rx="2.4" ry="3" fill={COAL} />
        <path d="M32 37.5L42 41L32 42.4Z" fill="#D47A3F" />
        <circle cx="32" cy="46.4" r="2.2" fill={COAL} />
        <Cheeks y={41} dx={10.5} color="#5C93D6" />
      </>
    ),
  },

  /* ───────────────────────── Campeões (originais) ───────────────────────── */
  cavaleira: {
    name: 'Cavaleira',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#7D879E" top={54} />
        <path d="M7 64C8 58 13 55 20 54L22 64Z" fill="#9AA4BA" />
        <path d="M57 64C56 58 51 55 44 54L42 64Z" fill="#9AA4BA" />
        <path d="M34 11C43 2 55 7 53 20C49 13 43 12 37 14Z" fill="#C2343A" />
        <path d="M36 13C43 8 50 10 51 16" stroke="#9A2A33" strokeWidth="1.4" fill="none" />
        <path d="M16 32C16 18 23 10.5 32 10.5C41 10.5 48 18 48 32V46C48 50 44.5 53.5 40.5 53.5H23.5C19.5 53.5 16 50 16 46Z" fill="#BCC5D7" />
        <path d="M40 13.5C45 18 48 24 48 32V46C48 50 44.5 53.5 40.5 53.5H38V13Z" fill="#A2ACC1" />
        <rect x="31" y="10.5" width="2" height="17" fill="#DDE3EE" />
        <rect x="19.5" y="29" width="25" height="4.4" rx="2.2" fill="#151726" />
        <rect x="29.8" y="29" width="4.4" height="15" rx="2.2" fill="#151726" />
        <circle cx="24.5" cy="31.2" r="1.3" fill="#6FB6D6" />
        <circle cx="39.5" cy="31.2" r="1.3" fill="#6FB6D6" />
        <circle cx="20" cy="45" r="1.1" fill="#6C7690" />
        <circle cx="44" cy="45" r="1.1" fill="#6C7690" />
      </>
    ),
  },
  mago: {
    name: 'Arcano',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#3B4BB5" top={53} />
        <path d="M18 36C18 50 25 60 32 63C39 60 46 50 46 36Z" fill="#EEF0F5" />
        <path d="M32 63C39 60 46 50 46 36H42C42 48 37 57 32 63Z" fill="#D7DBE6" />
        <ellipse cx="32" cy="34" rx="11.5" ry="11" fill={SKIN.light} />
        <ellipse cx="32" cy="25.5" rx="19.5" ry="4.6" fill="#2E3C9E" />
        <path d="M17.5 25.5C22 18 26 6 39 1.5C35.5 9 40 16 46.5 25.5Z" fill="#3B4BB5" />
        <path d="M39 1.5C35.5 9 40 16 46.5 25.5H41C36 18 34 10 39 1.5Z" fill="#33429F" />
        <Sparkle x={29} y={16} s={1.1} />
        <Sparkle x={36} y={10.5} s={0.8} />
        <Sparkle x={38} y={20} s={0.6} />
        <path d="M23 30Q26 27.4 29 30M35 30Q38 27.4 41 30" stroke="#F6F7FA" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <Eye x={26} y={33} r={1.8} />
        <Eye x={38} y={33} r={1.8} />
        <ellipse cx="32" cy="37.4" rx="2.8" ry="2.4" fill="#E3A57E" />
        <path d="M23.5 41.5C27.5 38.4 31 39.4 32 41.4C33 39.4 36.5 38.4 40.5 41.5C36.5 42.8 33.5 42.6 32 42C30.5 42.6 27.5 42.8 23.5 41.5Z" fill="#EEE6D4" />
      </>
    ),
  },
  raposa: {
    name: 'Kitsu',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    shaded: true,
    art: (
      <>
        <path d="M4 64C5 56 15 52 32 52C49 52 59 56 60 64Z" fill="#2E474D" />
        <path d="M32 52C49 52 59 56 60 64H37Z" fill="#20353A" />
        <path d="M26.5 52L32 59.5L37.5 52Z" fill="#E6D8BF" />
        <path d="M13.5 27L17 5L28.5 18Z" fill="#D47A3F" />
        <path d="M17.2 21.5L18.6 11L24.6 18Z" fill="#3A2820" />
        <path d="M50.5 27L47 5L35.5 18Z" fill="#9E5530" />
        <path d="M46.8 21.5L45.4 11L39.4 18Z" fill="#26190F" />
        <path d="M32 14C44 14 51 23 51 33C51 43 42 52.5 32 52.5C22 52.5 13 43 13 33C13 23 20 14 32 14Z" fill="#D47A3F" />
        <path d="M32 14C44 14 51 23 51 33C51 43 42 52.5 32 52.5L35.5 41L37.5 25.5Z" fill="#9E5530" />
        <path d="M13 34C16 44.5 24 50.5 32 50.5C40 50.5 48 44.5 51 34C46 40 40 40.5 32 44.5C24 40.5 18 40 13 34Z" fill="#E6D8BF" />
        <path d="M32 44.5C40 40.5 46 40 51 34C48 44.5 40 50.5 32 50.5Z" fill="#BCA788" />
        <path d="M30.4 20.6L32 18.2L33.6 20.6L32 23Z" fill="#E6D8BF" opacity=".7" />
        <path d="M19.5 27.6L27.8 29.4M44.5 27.6L36.2 29.4" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
        <path d="M20.4 32.6Q24 30.4 27.6 32.4Q24 34.4 20.4 32.6Z" fill={INK} />
        <path d="M36.4 32.4Q40 30.4 43.6 32.6Q40 34.4 36.4 32.4Z" fill={INK} />
        <path d="M29 39.5H35L32 42.6Z" fill={INK} />
        <path d="M29.6 45.4Q32 46.2 34.4 45.2" stroke={INK} strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  ninja: {
    name: 'Sombra',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#232737" top={54} />
        <path d="M47 27C52 25 56 21 60 19C58 24 55 27 51 29C55 29 58 31 61 34C56 34 51 33 47 31Z" fill="#C2343A" />
        <circle cx="32" cy="34" r="17.5" fill="#2B3044" />
        <path d="M44 22C48 26 49.5 30 49.5 34C49.5 43.7 41.7 51.5 32 51.5C40 47 45 41 45 33C45 29 44.6 25.5 44 22Z" fill="#242838" />
        <rect x="14.5" y="23.5" width="35" height="5.4" rx="2.4" fill="#C2343A" />
        <rect x="17.5" y="30" width="29" height="9.6" rx="4.8" fill="#E9B48A" />
        <path d="M20.5 35.4Q24.5 32 28.6 35.4Q24.5 37 20.5 35.4Z" fill={INK} />
        <path d="M35.4 35.4Q39.5 32 43.5 35.4Q39.5 37 35.4 35.4Z" fill={INK} />
        <path d="M20.5 31.8L28 33.4M43.5 31.8L36 33.4" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
        <path d="M23 45Q32 48 41 45" stroke="#1E2232" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  orc: {
    name: 'Grom',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#6B4A2F" top={54} />
        <path d="M10 60C14 52 22 51 32 51C42 51 50 52 54 60C46 56 40 57 32 57C24 57 18 56 10 60Z" fill="#9C8B78" />
        <path d="M27.5 15C25 6 39 6 36.5 15Z" fill="#1E1A1A" />
        <rect x="28" y="12" width="8" height="2.6" rx="1" fill="#D4AA3A" />
        <path d="M15 30L6 25L15 38Z" fill="#51833A" />
        <path d="M49 30L58 25L49 38Z" fill="#51833A" />
        <path d="M15 30C15 19 22 13 32 13C42 13 49 19 49 30C49 34 50 40 47 45C44 51 38 53.5 32 53.5C26 53.5 20 51 17 45C14 40 15 34 15 30Z" fill="#5E9444" />
        <path d="M43 16C47 20 49 25 49 30C49 34 50 40 47 45C44 51 38 53.5 32 53.5C39 49 44 42 44 32C44 26 44 21 43 16Z" fill="#51833A" />
        <path d="M18.5 29C24 25.6 28 26.6 31 30H33C36 26.6 40 25.6 45.5 29V31.4H18.5Z" fill="#4C8233" />
        <circle cx="25" cy="34" r="2.2" fill="#E8B85A" />
        <circle cx="39" cy="34" r="2.2" fill="#E8B85A" />
        <circle cx="25.3" cy="34.2" r="1" fill={INK} />
        <circle cx="38.7" cy="34.2" r="1" fill={INK} />
        <path d="M29 38Q32 36 35 38Q35.4 41 32 41Q28.6 41 29 38Z" fill="#4C8233" />
        <path d="M23 46Q32 49 41 46" stroke="#2E4A20" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M24.6 47L26 39.6L28.6 46.6Z" fill="#F5F0E1" />
        <path d="M39.4 47L38 39.6L35.4 46.6Z" fill="#F5F0E1" />
        <path d="M40.5 25L43.5 36" stroke="#93B57B" strokeWidth="1.2" strokeLinecap="round" />
      </>
    ),
  },
  elfa: {
    name: 'Lyra',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    art: (
      <>
        <path d="M13 34C11 20 20 11 32 11C44 11 53 20 51 34L53 58H42V40H22V58H11Z" fill="#EDE0B0" />
        <Shoulders fill="#2F7A55" top={54} />
        <path d="M29 57.5C30 54 34 54 35 57.5C34 61 30 61 29 57.5Z" fill="#86B65C" />
        <path d="M32 16C41 16 47 23 47 32C47 42 40 50 32 50C24 50 17 42 17 32C17 23 23 16 32 16Z" fill={SKIN.light} />
        <path d="M12 36C12 17 21 8.5 32 8.5C43 8.5 52 17 52 36V42C50 27 44 18.5 32 18.5C20 18.5 14 27 12 42Z" fill="#2F7A55" />
        <path d="M17.5 29C19 21 25 17 32 17C39 17 45 21 46.5 29C42 24.5 37 23.5 32 25C27 23.5 22 24.5 17.5 29Z" fill="#EDE0B0" />
        <path d="M17.5 32L5.5 23.5L17.5 39Z" fill={SKIN.light} />
        <path d="M46.5 32L58.5 23.5L46.5 39Z" fill={SKIN.light} />
        <path d="M16 32.5L9.5 27.5L16 36.5Z" fill="#E8B590" />
        <path d="M48 32.5L54.5 27.5L48 36.5Z" fill="#E8B590" />
        <ellipse cx="26" cy="34" rx="2.4" ry="2.8" fill="#2F7A55" />
        <ellipse cx="38" cy="34" rx="2.4" ry="2.8" fill="#2F7A55" />
        <path d="M23 31L26 30.2M41 31L38 30.2" stroke="#9E8A50" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M29.5 43Q32 45 34.5 43" stroke="#C7735E" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <Cheeks y={40} dx={9.5} />
      </>
    ),
  },
  robo: {
    name: 'Unidade K-7',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#5C6B85" top={55} />
        <circle cx="16" cy="59" r="1.4" fill="#3E4A60" />
        <circle cx="48" cy="59" r="1.4" fill="#3E4A60" />
        <rect x="27" y="47" width="10" height="7" fill="#3E4A60" />
        <path d="M32 14V6" stroke="#9AA6BC" strokeWidth="2.2" />
        <circle cx="32" cy="5" r="3.2" fill="#D0566E" />
        <rect x="10" y="26" width="5" height="11" rx="2" fill="#8592AA" />
        <rect x="49" y="26" width="5" height="11" rx="2" fill="#8592AA" />
        <rect x="14" y="14" width="36" height="35" rx="9" fill="#BAC6DA" />
        <path d="M42 14H41C46 14 50 18 50 23V40C50 45 46 49 41 49H38C43 46 45 41 45 35V22C45 18 44 15.5 42 14Z" fill="#A4B1C7" />
        <rect x="18" y="22" width="28" height="16" rx="6" fill="#18203A" />
        <rect x="22" y="27" width="7" height="6" rx="3" fill="#5CB8D6" />
        <rect x="35" y="27" width="7" height="6" rx="3" fill="#5CB8D6" />
        <rect x="23" y="28" width="2.4" height="2" rx="1" fill="#DCEBF0" />
        <rect x="36" y="28" width="2.4" height="2" rx="1" fill="#DCEBF0" />
        <g fill="#5C6B85">
          <rect x="23" y="41.5" width="2.2" height="4.4" rx="1" />
          <rect x="27.4" y="41.5" width="2.2" height="4.4" rx="1" />
          <rect x="31.8" y="41.5" width="2.2" height="4.4" rx="1" />
          <rect x="36.2" y="41.5" width="2.2" height="4.4" rx="1" />
        </g>
        <circle cx="17.5" cy="17.5" r="1.1" fill="#8592AA" />
        <circle cx="46.5" cy="17.5" r="1.1" fill="#8592AA" />
      </>
    ),
  },
  pirata: {
    name: 'Capitã Vela',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#6B2B33" top={54} />
        <circle cx="24" cy="60" r="1.4" fill="#C99A3A" />
        <circle cx="40" cy="60" r="1.4" fill="#C99A3A" />
        <circle cx="32" cy="35" r="15.5" fill={SKIN.mid} />
        <path d="M16.5 37C17.5 50 25 54.5 32 54.5C39 54.5 46.5 50 47.5 37C44 43.5 38.5 43.5 32 45.5C25.5 43.5 20 43.5 16.5 37Z" fill="#4A2F22" />
        <path d="M7.5 22.5C15.5 26.5 22 18.5 32 18.5C42 18.5 48.5 26.5 56.5 22.5C52.5 12 44 7.5 32 7.5C20 7.5 11.5 12 7.5 22.5Z" fill="#24202A" />
        <path d="M7.5 22.5C15.5 26.5 22 18.5 32 18.5C42 18.5 48.5 26.5 56.5 22.5" stroke="#C99A3A" strokeWidth="1.6" fill="none" />
        <circle cx="32" cy="12.6" r="2.7" fill="#F4F1E8" />
        <circle cx="31" cy="12.3" r=".7" fill="#24202A" />
        <circle cx="33" cy="12.3" r=".7" fill="#24202A" />
        <path d="M17.5 27.5L46.5 38" stroke="#16171F" strokeWidth="1.5" />
        <ellipse cx="38.5" cy="33" rx="4.3" ry="3.8" fill="#16171F" />
        <Eye x={26} y={33} r={1.9} />
        <path d="M24.5 30L28 29.4" stroke="#4A2F22" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M24 41C27.5 38.6 30.5 39.4 32 41C33.5 39.4 36.5 38.6 40 41C36 41.6 34 41.6 32 41.4C30 41.6 28 41.6 24 41Z" fill="#3A241A" />
        <path d="M28 45.2Q32 47.6 36 45.2" stroke="#2A1A12" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <rect x="33" y="45.6" width="2" height="1.8" rx=".4" fill="#C99A3A" />
        <circle cx="16.5" cy="40.5" r="2" fill="none" stroke="#C99A3A" strokeWidth="1.2" />
      </>
    ),
  },
  bruxa: {
    name: 'Morgana Lua',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    art: (
      <>
        <path d="M15 29C13 44 16 54 19.5 58.5H44.5C48 54 51 44 49 29Z" fill="#7A48B4" />
        <Shoulders fill="#4B2E73" top={55} />
        <ellipse cx="32" cy="36" rx="12.5" ry="13.5" fill={SKIN.light} />
        <ellipse cx="32" cy="25.5" rx="23" ry="4.6" fill="#2A1F3D" />
        <path d="M20 25.5C24 16 28 4 44.5 2C38 8 40 16 44 25.5Z" fill="#2A1F3D" />
        <path d="M21.6 21.8H42.6L44 25.5H20.2Z" fill="#C99A3A" />
        <rect x="29.5" y="21" width="5" height="5" rx="1" fill="none" stroke="#2A1F3D" strokeWidth="1.2" />
        <path d="M19.5 28C22 34 26 32 28 28C30 33 34 33 36 28C38 32 42 34 44.5 28Z" fill="#7A48B4" />
        <Eye x={26.5} y={36} r={2} />
        <Eye x={37.5} y={36} r={2} />
        <path d="M24 34.5Q26.5 33 29 34.6M35 34.6Q37.5 33 40 34.5" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M28 44Q33 46.2 37 42.4" stroke="#A5455A" strokeWidth="1.7" fill="none" strokeLinecap="round" />
        <circle cx="38" cy="46.4" r=".9" fill="#5A3A3A" />
        <Sparkle x={52} y={10} s={0.8} fill="#AE97E6" />
      </>
    ),
  },
  samurai: {
    name: 'Kenji',
    group: 'Campeão',
    bg: PORTRAIT_BG,
    art: (
      <>
        <Shoulders fill="#B33A3A" top={54} />
        <path d="M10 58H54M12 61.5H52" stroke="#8C2B2B" strokeWidth="1.2" />
        <path d="M9 37L14 28H50L55 37L49 42H15Z" fill="#3A3E50" />
        <path d="M11 37H53" stroke="#2A2D3A" strokeWidth="1.2" />
        <path d="M19 28H45V40C45 47 39 51.5 32 51.5C25 51.5 19 47 19 40Z" fill="#E8B38A" />
        <path d="M14 30C14 17 22 11 32 11C42 11 50 17 50 30Z" fill="#2A2D3A" />
        <path d="M42 14C47 18 50 23 50 30H45C45 23 44 18 42 14Z" fill="#23262F" />
        <path d="M20 12.5C24 2 40 2 44 12.5C40 7.5 24 7.5 20 12.5Z" fill="#C99A3A" />
        <path d="M16 28.5H48L45 32.5H19Z" fill="#2A2D3A" />
        <circle cx="32" cy="22" r="2.2" fill="#C99A3A" />
        <path d="M22 36.5Q25.5 34 29 36.5Q25.5 37.8 22 36.5Z" fill={INK} />
        <path d="M35 36.5Q38.5 34 42 36.5Q38.5 37.8 35 36.5Z" fill={INK} />
        <path d="M21.5 33.6L29 34.8M42.5 33.6L35 34.8" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        <path d="M25 43.5C28 41.6 31 42.4 32 43.6C33 42.4 36 41.6 39 43.5" stroke="#1E1A1A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M29.5 46.6H34.5" stroke="#8A4F3A" strokeWidth="1.4" strokeLinecap="round" />
      </>
    ),
  },

  /* ───────────────────────── O agente misterioso (espião) ───────────────────────── */
  agente: {
    name: 'Agente desconhecido',
    group: 'Agente',
    bg: PORTRAIT_BG,
    shaded: true,
    art: (
      <>
        <path d="M5 64C6 55 14 50 22 49L32 58L42 49C50 50 58 55 59 64Z" fill="#34484F" />
        <path d="M42 49C50 50 58 55 59 64H38L32 58Z" fill="#22333A" />
        <path d="M22 49L32 58L26 64H18Z" fill="#2B3D43" />
        <path d="M42 49L32 58L38 64H46Z" fill="#1A282D" />
        <path d="M29 51L32 58L35 51Z" fill="#C2343A" />
        <circle cx="32" cy="36" r="14" fill="#1C2A2E" />
        <path d="M32 22A14 14 0 0 1 32 50L34.5 36Z" fill="#121D20" />
        <ellipse cx="32" cy="26.5" rx="23" ry="5" fill="#0D1517" />
        <path d="M9.3 26C11 23.8 20 22 32 22V23.6C21 23.6 13 24.8 9.3 26Z" fill="#2C3E44" />
        <path d="M18 26.5C18 14 23 9 32 9C41 9 46 14 46 26.5Z" fill="#22323A" />
        <path d="M32 9C41 9 46 14 46 26.5H34.5Z" fill="#17242A" />
        <rect x="18" y="20.5" width="28" height="4.4" fill="#C2343A" />
        <rect x="34.5" y="20.5" width="11.5" height="4.4" fill="#8E252B" />
        <path d="M20.5 34.5H43.5V37C43.5 40 41 41.5 38.5 41.5C35.5 41.5 33.5 39.6 32 37.6C30.5 39.6 28.5 41.5 25.5 41.5C23 41.5 20.5 40 20.5 37Z" fill="#070C0D" />
        <path d="M23 35.6L26.6 36.6M41 35.6L37.4 36.6" stroke="#ECE4D3" strokeOpacity=".85" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M29 46.2H35" stroke="#33474D" strokeWidth="1.3" strokeLinecap="round" />
      </>
    ),
  },
};

export const CHARACTERS = Object.fromEntries(
  Object.entries(RAW).map(([id, c]) => [id, c.shaded ? c : { ...c, art: withShadow(id, c.art) }]),
) as Record<AvatarId | 'agente', Character>;
