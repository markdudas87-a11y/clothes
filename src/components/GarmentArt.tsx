import { useId, type ReactNode } from 'react';
import { garmentColors, type GarmentColors, type Palette } from '../lib/colors';
import type { GarmentSpec, TopSpec } from '../lib/garment';

interface Props {
  spec: GarmentSpec;
  palette: Palette;
  className?: string;
}

/** Flat-lay drawing of a garment in its real colours, used until the item has a photo. */
export function GarmentArt({ spec, palette, className }: Props) {
  // useId contains characters that break url(#id) references, so keep only safe ones.
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const colors = garmentColors(palette);
  const ids = { fill: `${uid}-fill`, texture: `${uid}-tex`, clip: `${uid}-clip` };
  const fill = palette.pattern === 'solid' ? colors.fill : `url(#${ids.fill})`;
  const paint: Paint = { colors, fill, ids, patterned: palette.pattern !== 'solid' };

  return (
    <svg
      viewBox={spec.kind === 'shoe' ? '14 78 172 88' : '0 0 200 200'}
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {palette.pattern === 'stripes' && (
          <pattern id={ids.fill} width="16" height="16" patternUnits="userSpaceOnUse">
            <rect width="16" height="8" fill={colors.fill} />
            <rect y="8" width="16" height="8" fill={colors.accent} />
          </pattern>
        )}
        {palette.pattern === 'multi' && (
          <pattern id={ids.fill} width="56" height="56" patternUnits="userSpaceOnUse">
            <rect width="56" height="56" fill={colors.fill} />
            <Flower x={14} y={14} petal={colors.accent} center={colors.accent2} />
            <Flower x={42} y={40} petal={colors.accent2} center={colors.accent} />
          </pattern>
        )}
        <pattern id={ids.texture} width="7" height="7" patternUnits="userSpaceOnUse">
          <path d="M0 0H7M0 0V7" stroke={colors.detail} strokeWidth="1" opacity="0.55" />
        </pattern>
      </defs>
      {renderGarment(spec, paint)}
    </svg>
  );
}

interface Paint {
  colors: GarmentColors;
  fill: string;
  ids: { fill: string; texture: string; clip: string };
  patterned: boolean;
}

const OUTLINE = { strokeWidth: 2, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

function renderGarment(spec: GarmentSpec, paint: Paint): ReactNode {
  switch (spec.kind) {
    case 'top':
      return <Top spec={spec} paint={paint} />;
    case 'vest':
      return <Vest chest={spec.chest} paint={paint} />;
    case 'coat':
      return <Coat long={spec.long} paint={paint} />;
    case 'pants':
      return <Pants {...spec} paint={paint} />;
    case 'shoe':
      return <Shoe {...spec} paint={paint} />;
  }
}

function Flower({ x, y, petal, center }: { x: number; y: number; petal: string; center: string }) {
  const offsets = [
    [0, -6],
    [6, 0],
    [0, 6],
    [-6, 0],
  ] as const;
  return (
    <g>
      {offsets.map(([dx, dy]) => (
        <circle key={`${dx}${dy}`} cx={x + dx} cy={y + dy} r="5" fill={petal} />
      ))}
      <circle cx={x} cy={y} r="3.5" fill={center} />
    </g>
  );
}

/** A silhouette with details clipped to its shape. */
function Body({ d, paint, children }: { d: string; paint: Paint; children?: ReactNode }) {
  return (
    <g>
      <clipPath id={paint.ids.clip}>
        <path d={d} />
      </clipPath>
      <path d={d} fill={paint.fill} />
      <g clipPath={`url(#${paint.ids.clip})`}>{children}</g>
      <path d={d} fill="none" stroke={paint.colors.outline} {...OUTLINE} />
    </g>
  );
}

const TOP_SHORT =
  'M80 30 Q100 44 120 30 L146 40 L172 70 L154 88 L138 76 L138 168 L62 168 L62 76 L46 88 L28 70 L54 40 Z';
const TOP_LONG =
  'M80 30 Q100 44 120 30 L146 40 Q160 58 166 100 L170 152 L150 156 L144 104 L138 84 L138 168 L62 168 L62 84 L56 104 L50 156 L30 152 L34 100 Q40 58 54 40 Z';

function Top({ spec, paint }: { spec: TopSpec; paint: Paint }) {
  const { colors } = paint;
  const shape = spec.sleeve === 'long' ? TOP_LONG : TOP_SHORT;
  return (
    <g>
      <Body d={shape} paint={paint}>
        {spec.texture === 'waffle' && <path d={shape} fill={`url(#${paint.ids.texture})`} />}
        {spec.knit && <Ribbing sleeve={spec.sleeve} colors={colors} />}
        {spec.texture === 'cable' && <Cables open={spec.neck === 'cardigan'} colors={colors} />}
        {!paint.patterned && spec.chest === 'small' && (
          <circle cx="121" cy="66" r="5.5" fill={colors.detail} />
        )}
        {!paint.patterned && spec.chest === 'print' && (
          <rect x="82" y="64" width="36" height="32" rx="7" fill={colors.detail} opacity="0.6" />
        )}
      </Body>
      <Neckline neck={spec.neck} paint={paint} />
    </g>
  );
}

function Ribbing({ sleeve, colors }: { sleeve: TopSpec['sleeve']; colors: GarmentColors }) {
  const lines = Array.from({ length: 19 }, (_, i) => 64 + i * 4);
  const cuffs =
    sleeve === 'long'
      ? ['M30 152 L50 156 L51.3 145 L30.8 141 Z', 'M170 152 L150 156 L148.7 145 L169.2 141 Z']
      : ['M28 70 L46 88 L51 83 L33 65 Z', 'M172 70 L154 88 L149 83 L167 65 Z'];
  return (
    <g>
      <rect x="58" y="156" width="84" height="14" fill={colors.detail} opacity="0.35" />
      {lines.map((x) => (
        <path key={x} d={`M${x} 158 V168`} stroke={colors.detail} strokeWidth="1" />
      ))}
      {cuffs.map((d) => (
        <path key={d} d={d} fill={colors.detail} opacity="0.35" />
      ))}
    </g>
  );
}

function cablePath(x: number, from: number, to: number, flip: boolean): string {
  let d = `M${x} ${from}`;
  let bend = flip ? -6 : 6;
  for (let y = from; y + 12 <= to; y += 12) {
    d += ` q${bend} 6 0 12`;
    bend = -bend;
  }
  return d;
}

function Cables({ open, colors }: { open: boolean; colors: GarmentColors }) {
  const [left, right, from] = open ? [78, 122, 62] : [82, 118, 50];
  return (
    <g fill="none" stroke={colors.detail} strokeWidth="2" opacity="0.75">
      {[left, right].map((x) => (
        <g key={x}>
          <path d={cablePath(x, from, 154, false)} />
          <path d={cablePath(x, from, 154, true)} />
        </g>
      ))}
    </g>
  );
}

function Neckline({ neck, paint }: { neck: TopSpec['neck']; paint: Paint }) {
  const { colors, fill } = paint;
  const edge = { stroke: colors.outline, ...OUTLINE };
  switch (neck) {
    case 'crew':
      return (
        <path
          d="M82 32 Q100 47 118 32"
          fill="none"
          stroke={colors.detail}
          strokeWidth="4"
          strokeLinecap="round"
        />
      );
    case 'v':
      return (
        <g>
          <path d="M80 30 L100 64 L120 30 Z" fill={colors.shade} {...edge} />
          <path d="M84 32 L100 59 L116 32" fill="none" stroke={colors.detail} strokeWidth="3" />
        </g>
      );
    case 'cardigan':
      return (
        <g>
          <path d="M80 30 L100 78 L120 30 Z" fill={colors.shade} {...edge} />
          <path d="M100 78 V168" fill="none" {...edge} strokeWidth={1.5} />
          {[94, 112, 130, 148].map((y) => (
            <circle key={y} cx="106" cy={y} r="3" fill={colors.detail} />
          ))}
        </g>
      );
    case 'polo':
      return (
        <g>
          <rect
            x="95.5"
            y="42"
            width="9"
            height="28"
            rx="2"
            fill="none"
            stroke={colors.detail}
            strokeWidth="1.5"
          />
          <circle cx="100" cy="52" r="2.2" fill={colors.detail} />
          <circle cx="100" cy="62" r="2.2" fill={colors.detail} />
          <path d="M80 30 L99 42 L89 57 L75 35 Z" fill={fill} {...edge} />
          <path d="M120 30 L101 42 L111 57 L125 35 Z" fill={fill} {...edge} />
        </g>
      );
    case 'shirt':
      return (
        <g>
          <path d="M100 46 V168" fill="none" {...edge} strokeWidth={1.5} />
          {[70, 92, 114, 136, 156].map((y) => (
            <circle key={y} cx="104" cy={y} r="2.4" fill={colors.detail} />
          ))}
          <path
            d="M70 74 H90 V92 Q90 95 87 95 H73 Q70 95 70 92 Z"
            fill="none"
            stroke={colors.detail}
            strokeWidth="1.5"
          />
          <path d="M80 30 L100 46 L87 62 L73 36 Z" fill={fill} {...edge} />
          <path d="M120 30 L100 46 L113 62 L127 36 Z" fill={fill} {...edge} />
        </g>
      );
  }
}

const VEST = 'M78 28 L122 28 L142 40 Q132 64 140 88 L142 168 L58 168 L60 88 Q68 64 58 40 Z';

function Vest({ chest, paint }: { chest: boolean; paint: Paint }) {
  const { colors } = paint;
  return (
    <g>
      <Body d={VEST} paint={paint}>
        {[60, 84, 108, 132, 156].map((y) => (
          <path key={y} d={`M50 ${y} H150`} stroke={colors.detail} strokeWidth="1.5" />
        ))}
        {chest && <circle cx="122" cy="72" r="5.5" fill={colors.detail} />}
      </Body>
      <path
        d="M80 28 L120 28 L117 17 L83 17 Z"
        fill={paint.fill}
        stroke={colors.outline}
        {...OUTLINE}
      />
      <path d="M100 17 V168" stroke={colors.outline} strokeWidth="1.5" />
    </g>
  );
}

function Coat({ long, paint }: { long: boolean; paint: Paint }) {
  const { colors } = paint;
  const hem = long ? 190 : 166;
  const shape = `M80 22 L120 22 L148 34 Q162 56 166 100 L170 150 L150 154 L144 104 L140 86 L142 ${hem} L58 ${hem} L60 86 L56 104 L50 154 L30 150 L34 100 Q38 56 52 34 Z`;
  const pocketY = long ? 146 : 134;
  const edge = { stroke: colors.outline, ...OUTLINE };
  return (
    <g>
      <Body d={shape} paint={paint}>
        <path d={`M66 ${pocketY} H86 M114 ${pocketY} H134`} {...edge} />
      </Body>
      <path d="M80 22 L100 72 L120 22 Z" fill={colors.shade} {...edge} />
      <path
        d="M80 22 L91 56 L84 61 L100 92 M120 22 L109 56 L116 61 L100 92"
        fill="none"
        {...edge}
      />
      <path d={`M100 92 V${hem}`} {...edge} strokeWidth={1.5} />
      {(long ? [112, 136, 160] : [112, 136]).map((y) => (
        <circle key={y} cx="107" cy={y} r="3.2" fill={colors.detail} />
      ))}
    </g>
  );
}

interface PantsProps {
  wide: boolean;
  pleats: boolean;
  jeans: boolean;
  crease: boolean;
  paint: Paint;
}

const STITCH = '#c98b3f';

function Pants({ wide, pleats, jeans, crease, paint }: PantsProps) {
  const { colors } = paint;
  const shape = wide
    ? 'M64 22 L136 22 L156 188 L108 188 L100 86 L92 188 L44 188 Z'
    : 'M64 22 L136 22 L142 188 L106 188 L100 82 L94 188 L58 188 Z';
  const edge = { stroke: colors.outline, ...OUTLINE };
  const stitch = { stroke: STITCH, strokeWidth: 1.4, strokeDasharray: '3 3', fill: 'none' };
  return (
    <Body d={shape} paint={paint}>
      <rect x="40" y="22" width="120" height="12" fill={colors.detail} opacity="0.3" />
      <path d="M40 34 H160" {...edge} strokeWidth={1.5} />
      {[74, 98, 122].map((x) => (
        <rect key={x} x={x} y="20" width="4" height="16" rx="1" fill={colors.detail} />
      ))}
      {jeans ? (
        <g>
          <path d="M66 36 Q78 48 88 34 M134 36 Q122 48 112 34" {...stitch} />
          <path d="M104 34 V60 Q104 68 97 70" {...stitch} />
          <path d={wide ? 'M46 180 H92 M108 180 H154' : 'M59 180 H94 M106 180 H141'} {...stitch} />
        </g>
      ) : (
        <g>
          <path d="M68 36 L76 60 M132 36 L124 60" fill="none" {...edge} strokeWidth={1.5} />
          <path d="M100 34 V66" fill="none" {...edge} strokeWidth={1.5} />
        </g>
      )}
      {pleats && <path d="M84 34 L86 76 M116 34 L114 76" fill="none" {...edge} strokeWidth={1.5} />}
      {crease && (
        <path
          d={wide ? 'M78 34 L68 188 M122 34 L132 188' : 'M79 34 L76 188 M121 34 L124 188'}
          stroke={colors.detail}
          strokeWidth="1.2"
        />
      )}
    </Body>
  );
}

interface ShoeProps {
  runner: boolean;
  whiteSole: boolean;
  paint: Paint;
}

function Shoe({ runner, whiteSole, paint }: ShoeProps) {
  const { colors, fill } = paint;
  const sole = whiteSole ? '#f3f2ee' : '#ebe7de';
  const edge = { stroke: colors.outline, ...OUTLINE };
  const laces = (
    <path
      d="M86 98 L94 92 M94 102 L102 96 M102 106 L110 100"
      stroke={colors.detail}
      strokeWidth="2.4"
      strokeLinecap="round"
    />
  );

  if (runner) {
    return (
      <g>
        <path d="M24 132 H178 Q182 152 164 156 H38 Q20 156 24 132 Z" fill={sole} {...edge} />
        <path d="M28 145 H176" stroke={colors.detail} strokeWidth="1.5" opacity="0.6" />
        <path
          d="M30 134 L30 114 Q32 100 48 98 L76 96 Q94 88 114 98 L146 110 Q170 116 172 130 L172 134 Z"
          fill={fill}
          {...edge}
        />
        <path d="M30 114 Q30 104 44 100 L50 134 H30 Z" fill={colors.detail} opacity="0.55" />
        <path
          d="M146 110 Q166 118 172 130 L150 133 Q151 120 146 110 Z"
          fill={colors.detail}
          opacity="0.55"
        />
        <path
          d="M58 133 Q78 110 116 104 L132 112 Q102 118 88 133 Z"
          fill={colors.detail}
          opacity="0.75"
        />
        {laces}
      </g>
    );
  }

  return (
    <g>
      <path d="M26 138 H176 Q178 150 166 152 H36 Q24 152 26 138 Z" fill={sole} {...edge} />
      <path
        d="M30 140 L30 118 Q31 104 46 101 L76 98 Q92 90 112 100 L148 114 Q172 119 173 134 L173 140 Z"
        fill={fill}
        {...edge}
      />
      <path d="M46 101 Q60 110 78 98" fill="none" {...edge} strokeWidth={1.5} />
      <path d="M150 116 Q162 128 172 133" fill="none" stroke={colors.detail} strokeWidth="1.5" />
      {laces}
    </g>
  );
}
