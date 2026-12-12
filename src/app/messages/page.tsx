import MessagesFlow from "./MessagesFlow";
import "../ads/ads.css";
import "./messages.css";

export const metadata = { title: "Write messages · Fastcut" };

export default function Messages() {
  return (
    <div className="wrap">
      <MessagesFlow />
    </div>
  );
}
