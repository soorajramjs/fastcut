import SectionIntro from "@/components/SectionIntro";
import ComingNext from "@/components/ComingNext";

export const metadata = { title: "Write messages · Fastcut" };

export default function Messages() {
  return (
    <div className="wrap">
      <SectionIntro title="Write messages" time="About a minute"
        steps={["Answer a few questions.", "One message per channel, to that channel's rules.", "Copy or export."]} />
      <ComingNext title="WhatsApp, email, SMS and push."
        body="Each message is written to the rules of its inbox, with the reason it's written that way."
        mockup="/mockups/app.html#msg" />
    </div>
  );
}
