// Square frames in the active world's local coordinates. Render refs such as "taxi" also have a sponsor entry.
const taxi = { eye: [121, 2.35, 3.15], look: [124.6, 1, -1.25], fov: 48 };
const dining = { zone: "dans-house", eye: [1.5, 2.18, 1.6], look: [1.5, 0.9, -1.5] };
const surfSchool = { eye: [-94.15, 2.5, -68.85], look: [-100, 1.3, -66.35], fov: 47 };
const poolHall = { zone: "pool-hall", eye: [-3.3, 2.7, 2.7], look: [0, 1, -2.5], fov: 53 };

export const adRenderViews = {
  "harbor-surf": surfSchool,
  surf: { eye: [-99.6, 2.6, -68], look: [-94.5, 0.15, -73.4], fov: 43 },
  airport: { eye: [155, 6.5, 27], look: [176, 2.6, 42], fov: 49 },
  hotel: { zone: "hotel", eye: [4.4, 2.25, 1.1], look: [0.1, 1.15, -4.6], fov: 49 },
  museum: { film: true },
  lighthouse: { eye: [77.5, 3.6, -80.5], look: [91.3, 1.5, -85.05], island: true, fov: 51 },
  library: { zone: "library", eye: [-1.6, 2.3, 1.6], look: [3.25, 1.2, -0.85], fov: 54,
    fallback: { eye: [23, 3.1, 39.5], look: [22, 2.45, 49] } },
  "sunny-cup": { zone: "sunny-cup", eye: [-3.15, 2.1, -0.3], look: [-1.63, 1.38, -3.12], fov: 48 },
  pharmacy: { zone: "pharmacy", eye: [2.4, 2.45, 0.4], look: [-0.8, 1.35, -3.6], fov: 50 },
  "pool-hall": poolHall,
  road: { eye: [-135, 3.9, -4.7], look: [-169, 1.8, -8], fov: 59 },
  station: { zone: "station", eye: [5.65, 2.35, 0.7], look: [11.4, 1.6, -3.52], fov: 55 },
  "car-rental": { eye: [91.25, 2.55, -3.4], look: [90, 1.15, 0.1], fov: 51 },
  "post-office": { zone: "post-office", eye: [3.1, 2.2, 0.8], look: [-0.7, 1.15, -3.35], fov: 48 },
  threads: { zone: "threads", eye: [4.55, 2.3, 0.95], look: [7.85, 1.72, -1], fov: 49 },
  bank: { eye: [7.45, 2.3, -3.7], look: [7.9, 1.28, -0.02], fov: 46 },
  "town-square": { eye: [22.3, 3.35, -20.8], look: [30, 1.05, -30], fov: 54 },
  "taxi-stand": taxi,
  taxi,
  salon: { zone: "salon", eye: [-2.3, 2.7, 1.9], look: [1.4, 1.15, -2.7], fov: 50 },
  gym: { zone: "gym", eye: [3.3, 2.65, 0.55], look: [4.35, 1, -4.25], fov: 53 },
  radio: { radio: true },
  "bus-stop": { eye: [-16.4, 2.65, 39.3], look: [-9.8, 1.3, 44.1], fov: 50 },
  "dans-house": dining,
  gofish: { ...dining, card: "pancake" },
  "town-hall": { zone: "town-hall", eye: [-1.75, 2.5, 2.25], look: [0.4, 1.2, -0.8], fov: 53 },
  pier: { eye: [-11.5, 3.8, -69.7], look: [-17.15, 0.6, -75] },
};
