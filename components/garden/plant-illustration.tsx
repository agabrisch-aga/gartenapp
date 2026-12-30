import type { ReactNode } from "react";
import { getPlantIllustrationVariant, type PlantIllustrationVariant } from "@/lib/plant-illustration";
import { cn } from "@/lib/utils";

const ink = "#31513F";
const stem = "#426859";
const leafDark = "#52765A";
const leafMid = "#6F8F72";
const leafLight = "#A9C58B";
const cream = "#F7F3E8";
const terra = "#C96F4A";
const gold = "#D9AE5F";
const purple = "#8A739E";

function Leaf({ x, y, rotate = 0, scale = 1, fill = leafMid }: { x: number; y: number; rotate?: number; scale?: number; fill?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <path d="M0 0C-28-10-38-36 0-66C38-36 28-10 0 0Z" fill={fill} stroke={ink} strokeWidth="2" strokeLinejoin="round" />
      <path d="M0-5V-54M0-28L-14-40M0-38L13-49" stroke={ink} strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
    </g>
  );
}

function Flower({ x, y, color = purple, scale = 1 }: { x: number; y: number; color?: string; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <ellipse key={angle} cx="0" cy="-12" rx="7" ry="14" transform={`rotate(${angle})`} fill={color} stroke={ink} strokeWidth="1.5" />
      ))}
      <circle r="6" fill={gold} stroke={ink} strokeWidth="1.5" />
    </g>
  );
}

type TomatoFruitShape = "round" | "pear" | "plum" | "oblate";

function TomatoFruit({
  x,
  y,
  scale = 1,
  color = terra,
  shape = "round",
  striped = false,
  stripeColor = gold,
  highlight = "#E9A17D",
}: {
  x: number;
  y: number;
  scale?: number;
  color?: string;
  shape?: TomatoFruitShape;
  striped?: boolean;
  stripeColor?: string;
  highlight?: string;
}) {
  const body = shape === "pear"
    ? <path d="M0-26C-16-26-22-8-18 10C-14 28 14 28 18 10C22-8 16-26 0-26Z" fill={color} stroke="#A94F35" strokeWidth="2" />
    : shape === "plum"
      ? <ellipse rx="16" ry="28" fill={color} stroke="#A94F35" strokeWidth="2" />
      : shape === "oblate"
        ? <ellipse rx="29" ry="21" fill={color} stroke="#A94F35" strokeWidth="2" />
        : <circle r="23" fill={color} stroke="#A94F35" strokeWidth="2" />;

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {body}
      {striped && (
        <g stroke={stripeColor} strokeWidth="3" strokeLinecap="round" opacity="0.85">
          <path d="M-18-12C-6-4 6-4 18-12" />
          <path d="M-20 2C-6 10 6 10 20 2" />
          <path d="M-14 16C-4 22 4 22 14 16" />
        </g>
      )}
      <path d="M0-21L-5-33M0-21L-18-27M0-21L17-28M0-21L4-35" stroke={stem} strokeWidth="3" strokeLinecap="round" />
      <path d="M-12-7C-18 2-14 13-5 17" stroke={highlight} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
    </g>
  );
}

function StrawberryFruit({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <path d="M0-19C-25-25-36-4-25 13C-17 26-5 34 0 38C5 34 17 26 25 13C36-4 25-25 0-19Z" fill="#C94F45" stroke="#A94F35" strokeWidth="2" strokeLinejoin="round" />
      <path d="M0-18L-15-27M0-18L15-27M0-18V-31" stroke={stem} strokeWidth="3" strokeLinecap="round" />
      {[[ -12, 0], [10, 2], [-5, 14], [13, 18], [0, 27]].map(([cx, cy]) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="2" fill="#F7D98B" />)}
    </g>
  );
}

function Soil() {
  return (
    <g>
      <ellipse cx="200" cy="254" rx="126" ry="22" fill="#D8C3A5" opacity="0.55" />
      <path d="M74 254C110 232 290 232 326 254V300H74V254Z" fill="#D8C3A5" opacity="0.65" />
      <path d="M74 254C110 232 290 232 326 254" stroke="#B99B78" strokeWidth="2" strokeLinecap="round" />
      <circle cx="102" cy="270" r="4" fill="#B99B78" opacity="0.65" />
      <circle cx="298" cy="278" r="5" fill="#B99B78" opacity="0.55" />
    </g>
  );
}

function Background() {
  return (
    <g>
      <rect width="400" height="300" fill={cream} />
      <path d="M52 242V134C52 70 104 28 200 28C296 28 348 70 348 134V242" fill="#E7EDDF" />
      <path d="M70 242V138C70 82 116 46 200 46C284 46 330 82 330 138V242" fill="#F0F2E5" opacity="0.7" />
      <circle cx="322" cy="62" r="34" fill="#E9D8B5" opacity="0.8" />
      <path d="M36 78H76M56 58V98" stroke={gold} strokeWidth="3" strokeLinecap="round" opacity="0.5" />
      <circle cx="70" cy="202" r="5" fill={terra} opacity="0.35" />
      <circle cx="344" cy="218" r="4" fill={leafMid} opacity="0.45" />
      <path d="M28 196C44 184 54 184 68 194M332 112C346 102 356 102 370 110" stroke={leafLight} strokeWidth="3" strokeLinecap="round" opacity="0.65" />
    </g>
  );
}

type TomatoVariant = "tomato" | "balkonzauber" | "yellow-pear" | "san-marzano" | "pineapple" | "green-zebra" | "black-cherry" | "tigerella" | "matina" | "mexican-honey" | "roma" | "golden-currant" | "red-marble";

type TomatoVariantConfig = {
  color: string;
  shape: TomatoFruitShape;
  scale: number;
  plantScale?: number;
  striped?: boolean;
  stripeColor?: string;
  highlight?: string;
  cluster?: boolean;
};

const tomatoVariantConfigs: Record<TomatoVariant, TomatoVariantConfig> = {
  tomato: { color: terra, shape: "round", scale: 1, highlight: "#E9A17D" },
  balkonzauber: { color: "#C94F45", shape: "round", scale: 0.7, plantScale: 0.8, highlight: "#E9A17D" },
  "yellow-pear": { color: gold, shape: "pear", scale: 0.75, highlight: "#F4D98B" },
  "san-marzano": { color: terra, shape: "plum", scale: 0.85, highlight: "#E9A17D" },
  pineapple: { color: "#F4D98B", shape: "oblate", scale: 1.15, striped: true, stripeColor: terra, highlight: "#F4D98B" },
  "green-zebra": { color: leafLight, shape: "round", scale: 0.85, striped: true, stripeColor: leafDark, highlight: "#DCE8D5" },
  "black-cherry": { color: "#6B3A46", shape: "round", scale: 0.6, cluster: true, highlight: "#C58A92" },
  tigerella: { color: "#D9825B", shape: "round", scale: 0.85, striped: true, stripeColor: gold, highlight: "#F4C18A" },
  matina: { color: "#C94F45", shape: "plum", scale: 0.85, highlight: "#E9A17D" },
  "mexican-honey": { color: "#E0A43A", shape: "oblate", scale: 0.8, highlight: "#F4D98B" },
  roma: { color: "#C94F45", shape: "round", scale: 0.65, plantScale: 0.85, highlight: "#E9A17D" },
  "golden-currant": { color: gold, shape: "round", scale: 0.5, cluster: true, highlight: "#F4D98B" },
  "red-marble": { color: "#C94F45", shape: "round", scale: 0.55, striped: true, stripeColor: cream, cluster: true, highlight: "#E9A17D" },
};

function getTomatoConfigFromText(text: string) {
  const normalized = text.trim().toLocaleLowerCase("de");
  if (!normalized) {
    return null;
  }
  if (normalized.includes("red marble") || normalized.includes("marble")) {
    return tomatoVariantConfigs["red-marble"];
  }
  if (normalized.includes("black") || normalized.includes("schwarz") || normalized.includes("dunkel") || normalized.includes("violett") || normalized.includes("purple")) {
    return tomatoVariantConfigs["black-cherry"];
  }
  if (normalized.includes("green") || normalized.includes("grün") || normalized.includes("zebra")) {
    return tomatoVariantConfigs["green-zebra"];
  }
  if (normalized.includes("pineapple") || normalized.includes("ananas")) {
    return tomatoVariantConfigs.pineapple;
  }
  if (normalized.includes("pear") || normalized.includes("birne")) {
    return tomatoVariantConfigs["yellow-pear"];
  }
  if (normalized.includes("san marzano") || normalized.includes("matina") || normalized.includes("plum") || normalized.includes("flasche") || normalized.includes("datterino")) {
    return tomatoVariantConfigs["san-marzano"];
  }
  if (normalized.includes("tiger") || normalized.includes("stripe") || normalized.includes("gestreift")) {
    return tomatoVariantConfigs.tigerella;
  }
  if (normalized.includes("currant") || normalized.includes("johannisbeere")) {
    return normalized.includes("red") || normalized.includes("rot") ? tomatoVariantConfigs.roma : tomatoVariantConfigs["golden-currant"];
  }
  if (normalized.includes("cherry") || normalized.includes("kirsch")) {
    return tomatoVariantConfigs.roma;
  }
  if (normalized.includes("ochsenherz") || normalized.includes("oxheart") || normalized.includes("beefsteak") || normalized.includes("fleisch")) {
    return { color: terra, shape: "oblate" as const, scale: 1.1, highlight: "#E9A17D" };
  }
  if (normalized.includes("yellow") || normalized.includes("gelb") || normalized.includes("honig") || normalized.includes("honey") || normalized.includes("golden")) {
    return tomatoVariantConfigs["mexican-honey"];
  }
  if (normalized.includes("roma")) {
    return tomatoVariantConfigs.roma;
  }
  return null;
}

function TomatoPlant({ variant = "tomato", variety }: { variant?: TomatoVariant; variety?: string | null }) {
  const config = (variety ? getTomatoConfigFromText(variety) : null) ?? tomatoVariantConfigs[variant];
  const fruitProps = {
    color: config.color,
    shape: config.shape,
    striped: config.striped,
    stripeColor: config.stripeColor,
    highlight: config.highlight,
  };
  const plantScale = config.plantScale ?? 1;

  return (
    <g transform={`translate(200 244) scale(${plantScale}) translate(-200 -244)`}>
      <path d="M200 244C196 202 204 150 198 82M200 174C168 154 148 132 136 104M201 142C232 126 254 104 264 78M199 208C170 196 148 184 134 164" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={198} y={156} rotate={-48} scale={0.85} fill={leafDark} />
      <Leaf x={200} y={132} rotate={45} scale={0.82} fill={leafMid} />
      <Leaf x={198} y={104} rotate={-35} scale={0.72} fill={leafLight} />
      <Leaf x={200} y={82} rotate={25} scale={0.7} fill={leafMid} />
      <Leaf x={137} y={106} rotate={-60} scale={0.62} fill={leafMid} />
      <Leaf x={263} y={80} rotate={55} scale={0.62} fill={leafDark} />
      <TomatoFruit x={154} y={174} scale={0.85 * config.scale} {...fruitProps} />
      <TomatoFruit x={246} y={154} scale={0.9 * config.scale} {...fruitProps} />
      <TomatoFruit x={202} y={202} scale={0.78 * config.scale} {...fruitProps} />
      {config.cluster && (
        <>
          <TomatoFruit x={134} y={196} scale={0.55 * config.scale} {...fruitProps} />
          <TomatoFruit x={174} y={214} scale={0.5 * config.scale} {...fruitProps} />
          <TomatoFruit x={264} y={184} scale={0.55 * config.scale} {...fruitProps} />
        </>
      )}
      <Flower x={264} y={78} color={gold} scale={0.65} />
    </g>
  );
}

function BasilPlant() {
  return (
    <g>
      <path d="M200 244C198 194 200 138 200 82M200 190L154 132M200 166L248 116M200 214L150 178M200 204L252 164" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={200} y={150} rotate={-58} scale={0.72} fill={leafMid} />
      <Leaf x={200} y={150} rotate={58} scale={0.72} fill={leafLight} />
      <Leaf x={200} y={112} rotate={-48} scale={0.68} fill={leafDark} />
      <Leaf x={200} y={112} rotate={48} scale={0.68} fill={leafMid} />
      <Leaf x={200} y={82} rotate={-20} scale={0.65} fill={leafLight} />
      <Leaf x={200} y={82} rotate={20} scale={0.65} fill={leafMid} />
      <Leaf x={154} y={132} rotate={-65} scale={0.62} fill={leafLight} />
      <Leaf x={248} y={116} rotate={65} scale={0.62} fill={leafDark} />
      <Flower x={200} y={70} color="#F7F3E8" scale={0.55} />
    </g>
  );
}

function CucumberPlant() {
  return (
    <g>
      <path d="M160 244C150 190 230 180 214 118C204 82 232 62 262 58M214 118C178 110 154 94 142 72" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={184} y={184} rotate={-55} scale={0.78} fill={leafDark} />
      <Leaf x={216} y={148} rotate={52} scale={0.75} fill={leafMid} />
      <Leaf x={202} y={108} rotate={-42} scale={0.7} fill={leafLight} />
      <Leaf x={142} y={74} rotate={-62} scale={0.62} fill={leafMid} />
      <path d="M142 142C124 164 130 204 148 218C164 200 166 164 142 142Z" fill={leafDark} stroke={ink} strokeWidth="2" />
      <path d="M246 154C230 174 234 208 252 220C266 202 268 174 246 154Z" fill={leafMid} stroke={ink} strokeWidth="2" />
      <path d="M142 154L148 204M246 166L252 206" stroke={leafLight} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      <Flower x={262} y={58} color={gold} scale={0.7} />
    </g>
  );
}

function LettucePlant() {
  return (
    <g>
      <Leaf x={200} y={244} rotate={-76} scale={1.12} fill={leafDark} />
      <Leaf x={200} y={244} rotate={76} scale={1.12} fill={leafMid} />
      <Leaf x={200} y={244} rotate={-48} scale={1.2} fill={leafLight} />
      <Leaf x={200} y={244} rotate={48} scale={1.2} fill={leafDark} />
      <Leaf x={200} y={244} rotate={-22} scale={1.12} fill={leafMid} />
      <Leaf x={200} y={244} rotate={22} scale={1.12} fill={leafLight} />
      <Leaf x={200} y={244} rotate={0} scale={0.95} fill="#B7C98E" />
      <path d="M164 236C180 218 220 218 236 236" stroke={ink} strokeWidth="2" strokeLinecap="round" opacity="0.45" />
    </g>
  );
}

function RadishPlant() {
  return (
    <g>
      <path d="M200 238V132M200 188L156 142M200 172L244 126M200 214L154 184M200 208L248 174" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={200} y={144} rotate={-42} scale={0.72} fill={leafMid} />
      <Leaf x={200} y={132} rotate={42} scale={0.72} fill={leafLight} />
      <Leaf x={156} y={142} rotate={-62} scale={0.62} fill={leafDark} />
      <Leaf x={244} y={126} rotate={62} scale={0.62} fill={leafMid} />
      <g transform="translate(154 224)">
        <path d="M0-20C-28-20-34 8-16 28C-8 38 0 46 0 46C0 46 8 38 16 28C34 8 28-20 0-20Z" fill={terra} stroke="#A94F35" strokeWidth="2" />
        <path d="M-12 30C-5 38 5 38 12 30L0 52Z" fill={cream} stroke="#A94F35" strokeWidth="1.5" />
      </g>
      <g transform="translate(246 232) scale(0.82)">
        <path d="M0-20C-28-20-34 8-16 28C-8 38 0 46 0 46C0 46 8 38 16 28C34 8 28-20 0-20Z" fill="#D9825B" stroke="#A94F35" strokeWidth="2" />
        <path d="M-12 30C-5 38 5 38 12 30L0 52Z" fill={cream} stroke="#A94F35" strokeWidth="1.5" />
      </g>
    </g>
  );
}

function CarrotPlant() {
  return (
    <g>
      <path d="M200 238V126M200 190L154 142M200 174L246 130M200 210L154 182M200 204L248 172" stroke={stem} strokeWidth="3" strokeLinecap="round" />
      <Leaf x={200} y={142} rotate={-38} scale={0.62} fill={leafMid} />
      <Leaf x={200} y={126} rotate={38} scale={0.62} fill={leafLight} />
      <Leaf x={154} y={142} rotate={-62} scale={0.55} fill={leafDark} />
      <Leaf x={246} y={130} rotate={62} scale={0.55} fill={leafMid} />
      <Leaf x={154} y={182} rotate={-70} scale={0.5} fill={leafLight} />
      <Leaf x={248} y={172} rotate={70} scale={0.5} fill={leafDark} />
      <path d="M154 202C132 224 140 258 156 278C170 254 174 224 154 202Z" fill="#D9824B" stroke="#A95F35" strokeWidth="2" />
      <path d="M246 208C226 228 234 258 248 276C262 254 266 228 246 208Z" fill="#E09A5B" stroke="#A95F35" strokeWidth="2" />
      <path d="M148 226L160 222M145 240L158 236M244 230L256 226M242 244L254 240" stroke="#F4C18A" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function PumpkinPlant() {
  return (
    <g>
      <path d="M200 244C190 204 204 164 198 122M200 184C164 170 142 146 136 118M200 164C234 150 258 126 266 98M198 122C178 104 172 84 178 66" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={198} y={150} rotate={-58} scale={0.9} fill={leafDark} />
      <Leaf x={200} y={132} rotate={58} scale={0.88} fill={leafMid} />
      <Leaf x={136} y={118} rotate={-68} scale={0.72} fill={leafLight} />
      <Leaf x={266} y={98} rotate={68} scale={0.72} fill={leafDark} />
      <path d="M178 66C158 52 158 32 176 28C194 24 198 44 184 48C174 50 170 40 178 36" stroke={stem} strokeWidth="3" strokeLinecap="round" />
      <g transform="translate(222 218)">
        <ellipse rx="64" ry="43" fill="#D9824B" stroke="#A95F35" strokeWidth="2" />
        <path d="M0-41C-28-24-28 24 0 41M0-41C28-24 28 24 0 41M-30-34C-48-12-48 12-30 34M30-34C48-12 48 12 30 34" stroke="#A95F35" strokeWidth="2" opacity="0.75" />
        <path d="M0-42V-58" stroke={stem} strokeWidth="6" strokeLinecap="round" />
        <path d="M-34-18C-42-4-40 10-32 20" stroke="#F4C18A" strokeWidth="4" strokeLinecap="round" opacity="0.75" />
      </g>
    </g>
  );
}

function BeanPlant() {
  return (
    <g>
      <path d="M166 244C154 194 230 176 214 116C204 80 232 60 264 56M214 116C180 108 154 90 142 68" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={184} y={184} rotate={-58} scale={0.72} fill={leafMid} />
      <Leaf x={216} y={148} rotate={58} scale={0.72} fill={leafLight} />
      <Leaf x={202} y={108} rotate={-42} scale={0.66} fill={leafDark} />
      <Leaf x={142} y={70} rotate={-62} scale={0.58} fill={leafMid} />
      <path d="M146 142C128 164 136 198 154 208C166 184 164 158 146 142Z" fill={leafLight} stroke={ink} strokeWidth="2" />
      <path d="M250 148C234 170 240 202 258 212C270 190 268 164 250 148Z" fill={leafMid} stroke={ink} strokeWidth="2" />
      <path d="M148 154L154 194M250 160L256 198" stroke={leafDark} strokeWidth="2" strokeLinecap="round" />
      <Flower x={264} y={56} color="#F7F3E8" scale={0.62} />
      <Flower x={142} y={68} color={gold} scale={0.55} />
    </g>
  );
}

function StrawberryPlant() {
  return (
    <g>
      <Leaf x={200} y={244} rotate={-72} scale={0.95} fill={leafDark} />
      <Leaf x={200} y={244} rotate={72} scale={0.95} fill={leafMid} />
      <Leaf x={200} y={244} rotate={-42} scale={1.02} fill={leafLight} />
      <Leaf x={200} y={244} rotate={42} scale={1.02} fill={leafDark} />
      <Leaf x={200} y={244} rotate={0} scale={0.82} fill={leafMid} />
      <path d="M200 238V150M200 188L154 154M200 176L246 142" stroke={stem} strokeWidth="3" strokeLinecap="round" />
      <Leaf x={154} y={154} rotate={-58} scale={0.62} fill={leafMid} />
      <Leaf x={246} y={142} rotate={58} scale={0.62} fill={leafLight} />
      <StrawberryFruit x={154} y={204} scale={0.72} />
      <StrawberryFruit x={248} y={214} scale={0.78} />
      <Flower x={200} y={148} color="#F7F3E8" scale={0.62} />
    </g>
  );
}

function LavenderPlant() {
  return (
    <g>
      {[150, 175, 200, 225, 250].map((x, index) => {
        const top = 76 + (index % 2) * 18;
        return (
          <g key={x}>
            <path d={`M200 244C${x} 206 ${x} 142 ${x} ${top}`} stroke={stem} strokeWidth="3" strokeLinecap="round" />
            <Leaf x={x} y={196 - index * 5} rotate={index % 2 ? 55 : -55} scale={0.48} fill={index % 2 ? leafLight : leafDark} />
            {[0, 1, 2, 3].map((step) => <ellipse key={step} cx={x + (step % 2 ? 5 : -5)} cy={top + step * 12} rx="8" ry="11" fill={step % 2 ? "#A58ABB" : purple} stroke={ink} strokeWidth="1.5" />)}
          </g>
        );
      })}
    </g>
  );
}

function ParsleyPlant() {
  return (
    <g>
      <path d="M200 244V112M200 188L150 136M200 172L250 120M200 210L148 178M200 204L252 164" stroke={stem} strokeWidth="3" strokeLinecap="round" />
      <Leaf x={200} y={130} rotate={-38} scale={0.62} fill={leafLight} />
      <Leaf x={200} y={112} rotate={38} scale={0.62} fill={leafMid} />
      <Leaf x={150} y={136} rotate={-62} scale={0.58} fill={leafDark} />
      <Leaf x={250} y={120} rotate={62} scale={0.58} fill={leafLight} />
      <Leaf x={148} y={178} rotate={-70} scale={0.52} fill={leafMid} />
      <Leaf x={252} y={164} rotate={70} scale={0.52} fill={leafDark} />
      <circle cx="200" cy="90" r="10" fill={leafLight} stroke={ink} strokeWidth="2" />
      <circle cx="184" cy="104" r="8" fill={leafMid} stroke={ink} strokeWidth="2" />
      <circle cx="216" cy="104" r="8" fill={leafMid} stroke={ink} strokeWidth="2" />
    </g>
  );
}

function KohlrabiPlant() {
  return (
    <g>
      <path d="M200 224V132M200 182L154 140M200 168L246 128M200 204L154 180M200 198L248 168" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={200} y={140} rotate={-42} scale={0.78} fill={leafMid} />
      <Leaf x={200} y={126} rotate={42} scale={0.78} fill={leafLight} />
      <Leaf x={154} y={140} rotate={-62} scale={0.62} fill={leafDark} />
      <Leaf x={246} y={128} rotate={62} scale={0.62} fill={leafMid} />
      <circle cx="200" cy="224" r="40" fill="#A58ABB" stroke={ink} strokeWidth="2" />
      <path d="M200 184V254M164 210C180 220 220 220 236 210" stroke={ink} strokeWidth="2" opacity="0.45" />
      <path d="M178 198C188 190 212 190 222 198" stroke="#D8C3E0" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
    </g>
  );
}

function HerbPlant() {
  return (
    <g>
      <path d="M200 244V104M200 188L150 134M200 170L250 118M200 210L148 178M200 202L252 160" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={200} y={142} rotate={-48} scale={0.78} fill={leafMid} />
      <Leaf x={200} y={126} rotate={48} scale={0.78} fill={leafLight} />
      <Leaf x={150} y={134} rotate={-62} scale={0.66} fill={leafDark} />
      <Leaf x={250} y={118} rotate={62} scale={0.66} fill={leafMid} />
      <Leaf x={148} y={178} rotate={-70} scale={0.58} fill={leafLight} />
      <Leaf x={252} y={160} rotate={70} scale={0.58} fill={leafDark} />
      <Flower x={200} y={102} color={gold} scale={0.55} />
    </g>
  );
}

function FlowerPlant() {
  return (
    <g>
      <path d="M200 244V110M200 194L150 142M200 178L250 126M200 212L154 184M200 206L248 170" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={200} y={158} rotate={-52} scale={0.72} fill={leafMid} />
      <Leaf x={200} y={140} rotate={52} scale={0.72} fill={leafLight} />
      <Leaf x={150} y={142} rotate={-62} scale={0.62} fill={leafDark} />
      <Leaf x={250} y={126} rotate={62} scale={0.62} fill={leafMid} />
      <Flower x={200} y={106} color={purple} scale={0.85} />
      <Flower x={150} y={140} color={terra} scale={0.68} />
      <Flower x={250} y={126} color={gold} scale={0.68} />
      <Flower x={154} y={184} color="#F7F3E8" scale={0.52} />
      <Flower x={248} y={170} color="#F7F3E8" scale={0.52} />
    </g>
  );
}

function FruitPlant() {
  return (
    <g>
      <path d="M200 244C196 194 204 142 198 82M200 168C164 150 142 124 136 96M200 142C234 126 258 102 266 74" stroke={stem} strokeWidth="5" strokeLinecap="round" />
      <Leaf x={198} y={144} rotate={-52} scale={0.82} fill={leafDark} />
      <Leaf x={200} y={122} rotate={52} scale={0.82} fill={leafMid} />
      <Leaf x={136} y={96} rotate={-62} scale={0.68} fill={leafLight} />
      <Leaf x={266} y={74} rotate={62} scale={0.68} fill={leafDark} />
      <circle cx="154" cy="172" r="25" fill={terra} stroke="#A94F35" strokeWidth="2" />
      <circle cx="246" cy="152" r="23" fill={gold} stroke="#A96F35" strokeWidth="2" />
      <circle cx="202" cy="202" r="22" fill="#A58ABB" stroke={ink} strokeWidth="2" />
      <path d="M154 146V136M246 128V118M202 180V170" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={154} y={140} rotate={-35} scale={0.42} fill={leafMid} />
      <Leaf x={246} y={122} rotate={35} scale={0.42} fill={leafLight} />
    </g>
  );
}

function VegetablePlant() {
  return (
    <g>
      <path d="M200 244V142M200 194L154 154M200 180L246 146M200 212L154 184M200 206L248 176" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={200} y={164} rotate={-52} scale={0.74} fill={leafDark} />
      <Leaf x={200} y={148} rotate={52} scale={0.74} fill={leafMid} />
      <Leaf x={154} y={154} rotate={-62} scale={0.62} fill={leafLight} />
      <Leaf x={246} y={146} rotate={62} scale={0.62} fill={leafDark} />
      <circle cx="200" cy="118" r="30" fill={leafDark} stroke={ink} strokeWidth="2" />
      <circle cx="176" cy="132" r="22" fill={leafMid} stroke={ink} strokeWidth="2" />
      <circle cx="224" cy="132" r="22" fill={leafMid} stroke={ink} strokeWidth="2" />
      <circle cx="188" cy="102" r="18" fill={leafLight} stroke={ink} strokeWidth="2" />
      <circle cx="216" cy="102" r="18" fill={leafLight} stroke={ink} strokeWidth="2" />
      <path d="M200 140V174M176 150L190 170M224 150L210 170" stroke={stem} strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function SproutPlant() {
  return (
    <g>
      <path d="M200 244V154" stroke={stem} strokeWidth="5" strokeLinecap="round" />
      <Leaf x={200} y={196} rotate={-52} scale={0.95} fill={leafMid} />
      <Leaf x={200} y={172} rotate={52} scale={0.95} fill={leafLight} />
      <Leaf x={200} y={148} rotate={-20} scale={0.65} fill={leafDark} />
      <circle cx="200" cy="132" r="10" fill={gold} stroke={ink} strokeWidth="2" />
      <path d="M200 112V102M200 152V162M180 132H170M230 132H220" stroke={gold} strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

function PotatoPlant() {
  return (
    <g>
      <path d="M200 238V132M200 184L154 142M200 168L246 130M200 208L154 182M200 202L248 170" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={200} y={144} rotate={-42} scale={0.72} fill={leafDark} />
      <Leaf x={200} y={128} rotate={42} scale={0.72} fill={leafMid} />
      <Leaf x={154} y={142} rotate={-62} scale={0.62} fill={leafLight} />
      <Leaf x={246} y={130} rotate={62} scale={0.62} fill={leafDark} />
      <Leaf x={154} y={182} rotate={-70} scale={0.54} fill={leafMid} />
      <Leaf x={248} y={170} rotate={70} scale={0.54} fill={leafLight} />
      <g transform="translate(154 232)">
        <ellipse rx="34" ry="22" fill="#B98A5A" stroke="#8A5A35" strokeWidth="2" />
        <circle cx="-12" cy="-4" r="2.5" fill="#8A5A35" />
        <circle cx="10" cy="6" r="2.5" fill="#8A5A35" />
        <circle cx="16" cy="-8" r="2" fill="#8A5A35" />
        <path d="M-20-8C-12-16 4-18 16-12" stroke="#D8B48A" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
      </g>
      <g transform="translate(238 238) scale(0.85)">
        <ellipse rx="34" ry="22" fill="#C49A6C" stroke="#8A5A35" strokeWidth="2" />
        <circle cx="-8" cy="4" r="2.5" fill="#8A5A35" />
        <circle cx="14" cy="-6" r="2.5" fill="#8A5A35" />
        <path d="M-18 6C-8-2 6-4 18 0" stroke="#E2C39D" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
      </g>
    </g>
  );
}

function OnionPlant() {
  return (
    <g>
      <path d="M200 238C190 190 182 130 176 82M200 238C200 184 204 126 210 74M200 238C214 190 230 138 242 96" stroke={leafDark} strokeWidth="10" strokeLinecap="round" />
      <path d="M200 238C190 190 182 130 176 82M200 238C200 184 204 126 210 74M200 238C214 190 230 138 242 96" stroke={leafLight} strokeWidth="3" strokeLinecap="round" opacity="0.65" />
      <g transform="translate(200 232)">
        <path d="M0-28C-34-28-44 2-28 26C-18 40 18 40 28 26C44 2 34-28 0-28Z" fill={cream} stroke={ink} strokeWidth="2" />
        <path d="M0-28V34M-18-22C-26 0-20 24-8 34M18-22C26 0 20 24 8 34" stroke={purple} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
        <path d="M-8 36L-12 48M0 38V52M8 36L12 48" stroke={gold} strokeWidth="2.5" strokeLinecap="round" />
      </g>
    </g>
  );
}

function GarlicPlant() {
  return (
    <g>
      <path d="M200 238C188 196 176 150 164 112M200 238C200 190 204 144 212 102M200 238C214 194 230 154 244 120" stroke={leafMid} strokeWidth="9" strokeLinecap="round" />
      <path d="M200 238C188 196 176 150 164 112M200 238C200 190 204 144 212 102M200 238C214 194 230 154 244 120" stroke={leafLight} strokeWidth="3" strokeLinecap="round" opacity="0.65" />
      <g transform="translate(200 232)">
        <path d="M0-26C-30-26-40 0-26 24C-16 38 16 38 26 24C40 0 30-26 0-26Z" fill="#F7F3E8" stroke={ink} strokeWidth="2" />
        <path d="M0-26V34M-14-20C-20 0-16 22-6 32M14-20C20 0 16 22 6 32" stroke="#D8C3A5" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M-8 36L-12 48M0 38V52M8 36L12 48" stroke={gold} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M-20-12C-12-20 12-20 20-12" stroke={purple} strokeWidth="3" strokeLinecap="round" opacity="0.55" />
      </g>
    </g>
  );
}

function BroccoliPlant() {
  return (
    <g>
      <path d="M200 238V174" stroke="#8A9A5B" strokeWidth="18" strokeLinecap="round" />
      <path d="M200 210L154 154M200 196L246 142" stroke={stem} strokeWidth="5" strokeLinecap="round" />
      <Leaf x={154} y={154} rotate={-62} scale={0.62} fill={leafMid} />
      <Leaf x={246} y={142} rotate={62} scale={0.62} fill={leafLight} />
      <g fill={leafDark} stroke={ink} strokeWidth="2">
        <circle cx="200" cy="112" r="34" />
        <circle cx="164" cy="132" r="26" />
        <circle cx="236" cy="132" r="26" />
        <circle cx="184" cy="88" r="24" />
        <circle cx="216" cy="88" r="24" />
      </g>
      <g fill={leafMid} opacity="0.75">
        <circle cx="190" cy="100" r="12" />
        <circle cx="218" cy="106" r="11" />
        <circle cx="174" cy="126" r="10" />
        <circle cx="226" cy="124" r="10" />
      </g>
    </g>
  );
}

function PepperPlant({ variety }: { variety?: string | null }) {
  const normalized = variety?.trim().toLocaleLowerCase("de") ?? "";
  const green = normalized.includes("grün") || normalized.includes("green") || normalized.includes("jalapeno") || normalized.includes("jalapeño");
  const yellow = normalized.includes("gelb") || normalized.includes("yellow");
  const primaryColor = green ? leafDark : yellow ? gold : terra;
  const secondaryColor = green ? leafMid : yellow ? "#E0A43A" : gold;
  const primaryHighlight = green ? "#A9C58B" : yellow ? "#F4D98B" : "#E9A17D";
  const secondaryHighlight = green ? leafLight : "#F4D98B";

  return (
    <g>
      <path d="M200 244V132M200 184L154 142M200 168L246 130M200 208L154 182M200 202L248 170" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={200} y={144} rotate={-42} scale={0.72} fill={leafDark} />
      <Leaf x={200} y={128} rotate={42} scale={0.72} fill={leafMid} />
      <Leaf x={154} y={142} rotate={-62} scale={0.62} fill={leafLight} />
      <Leaf x={246} y={130} rotate={62} scale={0.62} fill={leafDark} />
      <g transform="translate(154 176) rotate(-12)">
        <path d="M0-20C-18-12-20 16-6 34C2 44 14 38 16 24C20 4 12-14 0-20Z" fill={primaryColor} stroke="#A94F35" strokeWidth="2" />
        <path d="M0-20V-34" stroke={stem} strokeWidth="4" strokeLinecap="round" />
        <path d="M-8-6C-12 6-10 18-4 26" stroke={primaryHighlight} strokeWidth="3" strokeLinecap="round" opacity="0.75" />
      </g>
      <g transform="translate(246 152) rotate(12)">
        <path d="M0-20C-18-12-20 16-6 34C2 44 14 38 16 24C20 4 12-14 0-20Z" fill={secondaryColor} stroke="#A96F35" strokeWidth="2" />
        <path d="M0-20V-34" stroke={stem} strokeWidth="4" strokeLinecap="round" />
        <path d="M-8-6C-12 6-10 18-4 26" stroke={secondaryHighlight} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      </g>
      <Flower x={200} y={102} color="#F7F3E8" scale={0.5} />
    </g>
  );
}

function CornPlant() {
  return (
    <g>
      <path d="M200 244V70" stroke={stem} strokeWidth="8" strokeLinecap="round" />
      <path d="M200 210C160 190 140 160 136 126M200 180C240 160 260 130 264 96M200 150C164 132 150 104 148 76M200 120C236 104 252 76 254 48" stroke={leafMid} strokeWidth="12" strokeLinecap="round" />
      <path d="M200 210C164 194 146 168 142 140M200 180C236 164 254 138 258 110" stroke={leafLight} strokeWidth="4" strokeLinecap="round" opacity="0.7" />
      <g transform="translate(224 164) rotate(18)">
        <ellipse rx="18" ry="42" fill={gold} stroke="#A96F35" strokeWidth="2" />
        {[-24, -8, 8, 24].map((y) => [-6, 6].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill="#F4C18A" />))}
        <path d="M0-42V-58" stroke={leafDark} strokeWidth="4" strokeLinecap="round" />
      </g>
    </g>
  );
}

type ChiliFruitShape = "elongated" | "round";

function ChiliFruit({
  x,
  y,
  scale = 1,
  color = terra,
  shape = "elongated",
  highlight = "#E9A17D",
}: {
  x: number;
  y: number;
  scale?: number;
  color?: string;
  shape?: ChiliFruitShape;
  highlight?: string;
}) {
  const body = shape === "round"
    ? <circle r="20" fill={color} stroke="#A94F35" strokeWidth="2" />
    : <path d="M0-24C-16-16-18 12-6 32C2 42 14 36 16 22C20 2 12-16 0-24Z" fill={color} stroke="#A94F35" strokeWidth="2" />;

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {body}
      <path d="M0-24V-36" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <path d="M-8-6C-12 6-10 18-4 26" stroke={highlight} strokeWidth="3" strokeLinecap="round" opacity="0.75" />
    </g>
  );
}

type ChiliConfig = {
  color: string;
  secondaryColor: string;
  shape: ChiliFruitShape;
  scale: number;
  highlight: string;
};

function getChiliConfig(variety?: string | null): ChiliConfig {
  const normalized = variety?.trim().toLocaleLowerCase("de") ?? "";
  if (normalized.includes("jalapeno") || normalized.includes("jalapeño") || normalized.includes("grün") || normalized.includes("green")) {
    return { color: leafDark, secondaryColor: leafMid, shape: "elongated", scale: 0.9, highlight: "#A9C58B" };
  }
  if (normalized.includes("habanero") || normalized.includes("scotch") || normalized.includes("orange")) {
    return { color: "#E0A43A", secondaryColor: "#C96F4A", shape: "round", scale: 0.9, highlight: "#F4D98B" };
  }
  if (normalized.includes("cayenne") || normalized.includes("thai") || normalized.includes("rot") || normalized.includes("red")) {
    return { color: "#C94F45", secondaryColor: terra, shape: "elongated", scale: 0.8, highlight: "#E9A17D" };
  }
  if (normalized.includes("gelb") || normalized.includes("yellow")) {
    return { color: gold, secondaryColor: "#E0A43A", shape: "elongated", scale: 0.85, highlight: "#F4D98B" };
  }
  if (normalized.includes("schwarz") || normalized.includes("black") || normalized.includes("dunkel")) {
    return { color: "#6B3A46", secondaryColor: "#8A5A35", shape: "elongated", scale: 0.85, highlight: "#C58A92" };
  }
  return { color: terra, secondaryColor: gold, shape: "elongated", scale: 0.9, highlight: "#E9A17D" };
}

function ChiliPlant({ variety }: { variety?: string | null }) {
  const config = getChiliConfig(variety);
  return (
    <g>
      <path d="M200 244V132M200 184L154 142M200 168L246 130M200 208L154 182M200 202L248 170" stroke={stem} strokeWidth="4" strokeLinecap="round" />
      <Leaf x={200} y={144} rotate={-42} scale={0.72} fill={leafDark} />
      <Leaf x={200} y={128} rotate={42} scale={0.72} fill={leafMid} />
      <Leaf x={154} y={142} rotate={-62} scale={0.62} fill={leafLight} />
      <Leaf x={246} y={130} rotate={62} scale={0.62} fill={leafDark} />
      <ChiliFruit x={154} y={176} scale={0.9 * config.scale} color={config.color} shape={config.shape} highlight={config.highlight} />
      <ChiliFruit x={246} y={152} scale={0.85 * config.scale} color={config.secondaryColor} shape={config.shape} highlight={config.highlight} />
      <Flower x={200} y={102} color="#F7F3E8" scale={0.5} />
    </g>
  );
}

const tomatoVariantByIllustration: Partial<Record<PlantIllustrationVariant, TomatoVariant>> = {
  tomato: "tomato",
  "tomato-balkonzauber": "balkonzauber",
  "tomato-yellow-pear": "yellow-pear",
  "tomato-san-marzano": "san-marzano",
  "tomato-pineapple": "pineapple",
  "tomato-green-zebra": "green-zebra",
  "tomato-black-cherry": "black-cherry",
  "tomato-tigerella": "tigerella",
  "tomato-matina": "matina",
  "tomato-mexican-honey": "mexican-honey",
  "tomato-roma": "roma",
  "tomato-golden-currant": "golden-currant",
  "tomato-red-marble": "red-marble",
};

function PlantArtwork({ variant, variety }: { variant: PlantIllustrationVariant; variety?: string | null }) {
  if (variant.startsWith("tomato")) {
    return <TomatoPlant variant={tomatoVariantByIllustration[variant] ?? "tomato"} variety={variety} />;
  }

  switch (variant) {
    case "basil": return <BasilPlant />;
    case "cucumber": return <CucumberPlant />;
    case "lettuce": return <LettucePlant />;
    case "radish": return <RadishPlant />;
    case "carrot": return <CarrotPlant />;
    case "pumpkin": return <PumpkinPlant />;
    case "bean": return <BeanPlant />;
    case "strawberry": return <StrawberryPlant />;
    case "lavender": return <LavenderPlant />;
    case "parsley": return <ParsleyPlant />;
    case "kohlrabi": return <KohlrabiPlant />;
    case "potato": return <PotatoPlant />;
    case "onion": return <OnionPlant />;
    case "garlic": return <GarlicPlant />;
    case "broccoli": return <BroccoliPlant />;
    case "pepper": return <PepperPlant variety={variety} />;
    case "chili": return <ChiliPlant variety={variety} />;
    case "corn": return <CornPlant />;
    case "herb": return <HerbPlant />;
    case "flower": return <FlowerPlant />;
    case "fruit": return <FruitPlant />;
    case "vegetable": return <VegetablePlant />;
    case "sprout": return <SproutPlant />;
    default: return <SproutPlant />;
  }
}

function Frame({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 400 300" fill="none" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <Background />
      <Soil />
      {children}
    </svg>
  );
}

export function PlantIllustration({ emoji, plantName, variety, className }: { emoji: string; plantName?: string; variety?: string | null; className?: string }) {
  const variant = getPlantIllustrationVariant(plantName ?? "", emoji, variety);
  return (
    <div data-plant-illustration={variant} className={cn("relative overflow-hidden bg-[#F7F3E8]", className)} aria-hidden="true">
      <Frame>
        <PlantArtwork variant={variant} variety={variety} />
      </Frame>
    </div>
  );
}
