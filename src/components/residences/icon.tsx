const paths = {
  back: "m14 5-7 7 7 7",
  next: "m9 5 7 7-7 7",
  arrow: "M4 12h15m-6-6 6 6-6 6",
  diagonal: "M6 18 18 6M7 6h11v11",
  save: "M6 3h12v18l-6-4-6 4z",
  compare: "M3 5h7v15H3zM14 5h7v15h-7z",
  map: "M3 4h18v16H3zM11 4v10H3m8-5h10m-5 0v11",
  search: "M15.5 15.5 21 21M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  expand: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  close: "m5 5 14 14m0-14L5 19",
  share: "M12 15V2m-5 5 5-5 5 5M5 12v8h14v-8",
  layers: "m12 3 10 5-10 5L2 8zm-9 10 9 5 9-5m-18 5 9 5 9-5",
  filter: "M3 7h7m4 0h7M3 17h12m4 0h2M10 4v6m5 4v6",
  check: "m4 12 5 5L20 6",
  calc: "M5 2h14v20H5zM8 6h8M8 11h2m4 0h2m-8 4h2m4 0h2",
  home: "m2 11 10-8 10 8M5 10v11h14V10",
  cube: "m12 2 9 5v10l-9 5-9-5V7zm-9 5 9 5 9-5m-9 5v10",
};
export function Icon({
  name,
  size = 18,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
