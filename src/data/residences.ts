import mapping from "../tower-b-mapping.json";

export const floors = mapping.tower.floors.map(({ id, floor }) => ({
  id,
  number: floor,
}));
export type Availability = "Available" | "Reserved" | "Booked" | "Sold";
export type Layout = {
  key: string;
  bedrooms: number;
  bathrooms: number;
  balconies: number;
  drawingLabel: number;
  outline: string;
  plan: string;
  planRatio: number;
  isometric?: string;
  type: string;
  rooms?: [string, string][];
};
// Unit boundaries from page 10 of the client's conceptual plan, in SVG coordinates.
export const towerPlanBox = { x: 64, y: 240, width: 1810, height: 918 };
const planData: [
  number,
  number,
  number,
  string,
  { type: string; bathrooms: number; balconies: number },
][] = [
  [
    4,
    2930,
    410 / 835,
    "M1642 325H1864V1149H1615V1115H1475V910H1550V791H1554V721H1516V396H1642Z",
    { type: "Type 11", bathrooms: 4, balconies: 2 },
  ],
  [
    2,
    1365,
    1155 / 792,
    "M999 785H1047V827H1155V790H1220V910H1342V790H1410V910H1475V1115H999Z",
    { type: "Type 5", bathrooms: 2, balconies: 1 },
  ],
  [
    2,
    1390,
    1150 / 792,
    "M519 785H567V825H774V910H896V825H999V1115H519Z",
    { type: "Type 6", bathrooms: 2, balconies: 1 },
  ],
  [
    3,
    1770,
    764 / 752,
    "M73 708H311V678H424V825H474V785H519V1115H245V1085H73Z",
    { type: "Type 7", bathrooms: 3, balconies: 1 },
  ],
  [
    2,
    1340,
    1192 / 774,
    "M383 261H770V325H887V582H568V454H383Z",
    { type: "Type 4", bathrooms: 2, balconies: 1 },
  ],
  [
    2,
    1300,
    1122 / 801,
    "M887 325H1000V252H1098V249H1360V543H1256V451H1138V543H1046V582H887Z",
    { type: "Type 2", bathrooms: 2, balconies: 1 },
  ],
];
export const layouts: Layout[] = planData.map(
  ([bedrooms, drawingLabel, planRatio, outline, specifications], index) => {
    const key = String(index + 1).padStart(2, "0");
    return {
      key,
      bedrooms,
      drawingLabel,
      outline,
      planRatio,
      plan: `/plans/layout-${key}.svg`,
      ...specifications,
    };
  },
);
Object.assign(layouts[5], {
  plan: "/plans/type-2-plan.svg",
  isometric: "/plans/type-2-isometric.webp",
  rooms: [
    ["Living room", "10′0″ × 16′0″"],
    ["Kitchen", "7′0″ × 10′0″"],
    ["Bedroom 1", "9′0″ × 10′0″"],
    ["Bedroom 2", "10′0″ × 13′0″"],
    ["Balcony", "9′1″ × 4′0″"],
    ["Bathrooms (2)", "7′0″ × 4′6″ each"],
  ],
});

export type Flat = {
  id: string;
  number: string;
  floorId: string;
  layoutKey: string;
  availability?: Availability;
  price?: number;
  carpetSqFt?: number;
  facing?: string;
  charges?: { name: string; amount: number }[];
  updated?: string;
};
export type Item = { id: string; title: string; layout: Layout; flat?: Flat };
// Add only signed-off flat records here. Floor IDs must match the Tower B SVG.
export const verifiedFlats: Flat[] = [];
export const references: Item[] = layouts.map((layout) => ({
  id: `b-plan-${layout.key}`,
  title: `Layout ${layout.key}`,
  layout,
}));
export const inventory: Item[] = verifiedFlats.flatMap((flat) => {
  const layout = layouts.find((candidate) => candidate.key === flat.layoutKey);
  return layout && floors.some((floor) => floor.id === flat.floorId)
    ? [{ id: flat.id, title: `Flat ${flat.number}`, flat, layout }]
    : [];
});
export const items = [...inventory, ...references];
export const getItem = (id: string | null) =>
  items.find((item) => item.id === id);
export const formatNumber = (value: number) =>
  new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(value);
export const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
export const getFloor = (id?: string | null) =>
  floors.find((floor) => floor.id === id);
export const describe = (item: Item) => `${item.layout.bedrooms} BHK · Tower B`;
export const getCaption = (item: Item) =>
  item.flat
    ? `Floor ${getFloor(item.flat.floorId)?.number} · ${item.flat.availability ?? "Availability unconfirmed"}`
    : "Reference layout";
