import { useRef, useState } from "react";
import { ArchitectureSection } from "./components/landing/ArchitectureSection";
import { Background3D } from "./components/landing/Background3D";
import { DemoSection, type DemoSectionHandle } from "./components/landing/DemoSection";
import { FeatureStrip } from "./components/landing/FeatureStrip";
import { HeroSection } from "./components/landing/HeroSection";
import { ManifestoSection } from "./components/landing/ManifestoSection";
import { Navbar } from "./components/landing/Navbar";
import { RegistryModal } from "./components/landing/RegistryModal";
import { SafeguardsFooter } from "./components/landing/SafeguardsFooter";
import { SmoothScroll } from "./components/landing/SmoothScroll";
import { TrustStrip } from "./components/landing/TrustStrip";
import { WalkthroughSection } from "./components/landing/WalkthroughSection";

export function App() {
  const [registryOpen, setRegistryOpen] = useState(false);
  const demoRef = useRef<DemoSectionHandle>(null);

  const handleWatchDemo = () => {
    const demoEl = document.getElementById("demo");
    if (demoEl) {
      demoEl.scrollIntoView({ behavior: "smooth" });
    }
    demoRef.current?.playFromStart();
  };

  return (
    <SmoothScroll>
      <div className="architectural-grid min-h-screen text-white relative">
        <Background3D />

        <Navbar onLaunchRegistry={() => setRegistryOpen(true)} />

        <main className="relative z-10">
          <HeroSection
            onLaunchRegistry={() => setRegistryOpen(true)}
            onWatchDemo={handleWatchDemo}
          />
          <TrustStrip />
          <ManifestoSection />
          <DemoSection ref={demoRef} />
          <WalkthroughSection />
          <FeatureStrip />
          <ArchitectureSection />
          <SafeguardsFooter />
        </main>

        <RegistryModal
          open={registryOpen}
          onClose={() => setRegistryOpen(false)}
        />
      </div>
    </SmoothScroll>
  );
}

export default App;
