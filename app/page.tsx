import Hero from "./heropage/page";
import TechnicalOverview from "../components/TechnicalOverview";
import TechnicalSkillCards from "../components/TechnicalSkillCards";
import Experience from "../components/Experience";
import FeaturedWorks from "../components/FeaturedWorks";
import Credentials from "../components/Credentials";
import Testimonials from "../components/Testimonials";
import ContactSection from "../components/ContactSection";

export default function Home() {
  return (
    <main>
      <Hero/>
      <TechnicalOverview />
      <TechnicalSkillCards />
      <Experience />
      <FeaturedWorks />
      <Credentials />
      <Testimonials />
      <ContactSection />
    </main>
  );
}
