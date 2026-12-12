import SectionIntro from "@/components/SectionIntro";
import ComingNext from "@/components/ComingNext";

export const metadata = { title: "Test an ad · Fastcut" };

export default function Test() {
  return (
    <div className="wrap">
      <SectionIntro title="Test an ad" time="About 2 minutes"
        steps={["Paste a YouTube link or a script.", "Say what the ad was meant to do.", "Get the score, where it loses people, and three fixes."]} />
      <ComingNext title="A score, the moments that lose people, and three fixes."
        body="Optionally next to one rival's ad, scored the same way."
        mockup="/mockups/app.html#test-report" />
    </div>
  );
}
