import SectionIntro from "@/components/SectionIntro";
import ComingNext from "@/components/ComingNext";

export const metadata = { title: "Write ads · Fastcut" };

export default function Ads() {
  return (
    <div className="wrap">
      <SectionIntro title="Write ads" time="About 3 minutes"
        steps={["Answer Fastcut's questions. Most are a tap.", "It reads your category and writes.", "Flip, read and export your takes."]} />
      <ComingNext title="The chat, the category scan and your takes."
        body="Up to 15 questions, then Fastcut reads the live ads of the six most visible brands in your category and writes takes second by second."
        mockup="/mockups/app.html#ads" />
    </div>
  );
}
