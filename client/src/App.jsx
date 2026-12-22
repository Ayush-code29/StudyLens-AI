
import React from "react";
import { Routes, Route } from "react-router-dom";

import StudyLensNavbar from "./components/layout/StudyLensNavbar";
import InkOrbitHero from "./components/sections/InkOrbitHero";
import StudyLensFlashNetwork from "./components/sections/StudyLensFlashNetwork";
import StudyLensFeatures from "./components/sections/StudyLensFeatures";
import WhyStudyLens from "./components/sections/WhyStudyLens";
import StudyLensPricing from "./components/sections/StudyLensPricing";
import StudyLensFooter from "./components/sections/StudyLensFooter";
import AIWorkspacePage from "./pages/AIWorkspacePage";
import Login from "./pages/Login";

const Home = () => {
  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  return (
    <main className="min-h-screen bg-[#0B0B0B] text-[#EEEEEE]">
      <StudyLensNavbar />

      {/* Hero Section */}
      <section id="home">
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
      </section>

      {/* Flash Network */}
      <StudyLensFlashNetwork />

      {/* Features */}
      <StudyLensFeatures />

      {/* Why StudyLens */}
      <WhyStudyLens />

      {/* Pricing */}
      <StudyLensPricing />

      {/* Footer */}
      <StudyLensFooter />
    </main>
  );
};

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/ai" element={<AIWorkspacePage />} />
    </Routes>
  );
};

export default App;
