import AdsFlow from "./AdsFlow";
import "./ads.css";

export const metadata = { title: "Write ads · Fastcut" };

export default function Ads() {
  return (
    <div className="wrap">
      <AdsFlow />
    </div>
  );
}
