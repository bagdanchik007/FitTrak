import motions from "./motions.json";
export function getClip(key?: string | null) {
  if (!key || !Object.prototype.hasOwnProperty.call(motions, key)) return;
  const id = motions[key as keyof typeof motions];
  return {
    src: "/movements.glb#" + id,
    phases: ["WalkingLunge", "BirdDog", "DeadBug"].includes(id)
      ? [0, 0.25, 0.5]
      : [0, 0.5, 0.999],
    credit: "KinemIQ · CC0 · FitTrack",
  };
}
