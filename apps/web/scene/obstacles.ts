import layout from "@world/layout.json";
import { colliders } from "@world/navigation";
export const {
  trees: { points: trees },
  palms: { points: palms },
  benches: { points: benches },
  posts: { points: posts },
} = layout.props;
export const obstacles = colliders(layout);
export const walls = layout.buildings.map((b) => b.rect);
