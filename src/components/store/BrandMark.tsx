import { getSite } from "@/lib/site";

// The site name as a two-color wordmark ("Auto" + "Synaptik"), or plain when brandParts isn't set.
export default function BrandMark({ className = "" }: { className?: string }) {
  const site = getSite();
  const [a, b] = site.brandParts ?? [site.name, ""];
  return (
    <span className={`font-heading ${className}`}>
      {a}
      {b && <span className="text-accent">{b}</span>}
    </span>
  );
}
