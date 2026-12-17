
import React from "react";
import InkOrbitHero from "./components/sections/InkOrbitHero";

const App = () => {
  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <main className="min-h-screen bg-[#0B0B0B] text-[#EEEEEE]">
      {/* Hero Section */}
      <InkOrbitHero
        theme="dark"
        titleTop="Learn Smarter With"
        titleAccent={[
          "AI-Powered Learning",
          "Your Personal Study AI",
          "Intelligent Notes",
        ]}
        description="Turn lectures into knowledge, understand complex PDFs, and explore any topic with your personal AI learning companion."
        primaryCta="Get Started"
        onPrimary={scrollToFeatures}
        secondaryCta="Explore Features"
        onSecondary={scrollToFeatures}
        demoSteps={[]}
        proof={null}
        sculptureLabel="STUDYLENS · AI"
        sculptureHint="Drag to explore"
        sculptureSeed={29}
        minHeight="min(680px, 100svh)"
      />

      {/* Features Section */}
      <section
        id="features"
        className="min-h-screen bg-[#0B0B0B] px-6 py-24 text-center"
      >
        
      </section>
    </main>
  );
};

export default App;
