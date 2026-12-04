import { React } from "../compatibility/contracts";
import { Icon } from "./icons";
export function Art({
  src,
  fallback,
  name,
  kind = "",
  eager = false,
  onImage,
}: {
  src?: string;
  fallback?: string;
  name: string;
  kind?: string;
  eager?: boolean;
  onImage?: (img: HTMLImageElement) => void;
}) {
  const [failed, setFailed] = React.useState<string[]>([]);
  const url = [src, fallback].find((u) => u && !failed.includes(u));
  if (!url)
    return kind === "logo" ? null : (
      <span className={"sn-art-empty " + kind} aria-hidden="true">
        <Icon name="image" size={26} />
        {kind === "cover" && <span>{name}</span>}
      </span>
    );
  return (
    <img
      src={url}
      alt={kind === "logo" ? name : ""}
      className={"sn-art " + kind}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      onLoad={(e) => onImage?.(e.currentTarget)}
      onError={() => setFailed((old) => (old.includes(url) ? old : [...old, url]))}
    />
  );
}
