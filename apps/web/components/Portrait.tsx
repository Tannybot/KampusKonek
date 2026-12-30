import { portraitSource } from "@/lib/guides";

export function Portrait({ id }: { id: string }) {
  return (
    <img
      className="portrait"
      src={portraitSource(id)}
      alt=""
      draggable={false}
      width={366}
      height={512}
    />
  );
}
