
import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  Menu,
  X,
} from "lucide-react";
import { logout, restoreSession } from "../../lib/api";

const NAV_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Study Library", href: "#library" },
];

export default function StudyLensNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeLink, setActiveLink] = useState("#home");

  const reduceMotion = useReducedMotion();
  const [loggedIn, setLoggedIn] = useState(false);

  // The refresh cookie tells us whether a session exists.
  useEffect(() => {
    restoreSession().then(
      () => setLoggedIn(true),
      () => setLoggedIn(false)
    );
  }, []);

  const handleLogout = async () => {
    try {
      await logout();
      setLoggedIn(false);
      setMenuOpen(false);
    } catch (error) {
      console.error("Logout failed:", error.message);
    }
  };

  // Navbar shadow on scroll
  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close menu with Escape
  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  // Close menu when clicking outside
  useEffect(() => {
    if (!menuOpen) return;

    const handlePointerDown = (event) => {
      if (!event.target.closest("[data-studylens-navbar]")) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  // Close menu when switching to desktop
  useEffect(() => {
    const mediaQuery = window.matchMedia("(min-width: 768px)");

    const handleResize = (event) => {
      if (event.matches) {
        setMenuOpen(false);
      }
    };

    mediaQuery.addEventListener("change", handleResize);

    return () => {
      mediaQuery.removeEventListener("change", handleResize);
    };
  }, []);

  // Track visible sections
  useEffect(() => {
    const sectionIds = NAV_LINKS
      .map((link) => link.href.slice(1))
      .filter((id) => document.getElementById(id));

    if (!sectionIds.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSection = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => b.intersectionRatio - a.intersectionRatio
          )[0];

        if (visibleSection) {
          setActiveLink(`#${visibleSection.target.id}`);
        }
      },
      {
        rootMargin: "-30% 0px -60% 0px",
        threshold: [0, 0.2, 0.5, 1],
      }
    );

    sectionIds.forEach((id) => {
      const section = document.getElementById(id);

      if (section) observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  const handleNavigation = (href) => {
    setActiveLink(href);
    setMenuOpen(false);
  };

  const loginClasses =
    "group inline-flex h-10 items-center justify-center gap-2 rounded-full border border-white/[0.14] bg-white/[0.035] px-5 text-[13px] font-medium text-white/90 transition-all duration-200 hover:border-white/25 hover:bg-white/[0.09] hover:text-white active:scale-[0.97]";

  const navLinkClass = (href) =>
    `relative rounded-full px-4 py-2 text-[13px] font-medium transition-colors duration-200 ${
      activeLink === href
        ? "text-white"
        : "text-white/55 hover:text-white"
    }`;

  return (
    <header
      data-studylens-navbar
      className="fixed inset-x-0 top-4 z-[100] flex justify-center px-4"
    >
      <motion.nav
        initial={reduceMotion ? false : { y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : {
                type: "spring",
                stiffness: 260,
                damping: 25,
              }
        }
        aria-label="Main navigation"
        className={`relative flex w-full max-w-6xl items-center justify-between rounded-full border px-3 py-2 backdrop-blur-2xl backdrop-saturate-150 transition-all duration-300 sm:px-4 ${
          scrolled
            ? "border-white/[0.12] bg-[#101116]/95 shadow-[0_12px_40px_rgba(0,0,0,0.35)]"
            : "border-white/[0.09] bg-[#101116]/75 shadow-[0_8px_30px_rgba(0,0,0,0.16)]"
        }`}
      >
        {/* Brand / Logo */}
        <a
          href="#home"
          onClick={() => handleNavigation("#home")}
          aria-label="StudyLens home"
          className="flex shrink-0 items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white/40"
        >
          {/* Minimal book logo */}
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.045] text-[#EEEEEE] transition-colors duration-200 hover:bg-white/[0.09]">
            <BookOpen
              size={21}
              strokeWidth={1.8}
            />
          </span>

          {/* Brand name */}
          <span className="text-[17px] font-semibold tracking-[-0.055em] text-[#EEEEEE]">
            StudyLens
            <span className="ml-[2px] text-[#f29f32]">.</span>
          </span>
        </a>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => handleNavigation(link.href)}
              className={navLinkClass(link.href)}
            >
              {activeLink === link.href && (
                <motion.span
                  layoutId="studylens-nav-active"
                  className="absolute inset-0 -z-10 rounded-full bg-white/[0.08]"
                  transition={
                    reduceMotion
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 400,
                          damping: 32,
                        }
                  }
                />
              )}

              {link.label}
            </a>
          ))}
        </div>

        {/* Desktop Login */}
        <div className="hidden md:flex">
          {loggedIn ? (
            <button type="button" onClick={handleLogout} className={loginClasses}>
              Logout
              <ArrowUpRight
                size={14}
                className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </button>
          ) : (
            <a href="/login" className={loginClasses}>
              Login
              <ArrowUpRight
                size={14}
                className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              />
            </a>
          )}
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 md:hidden"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={menuOpen ? "close" : "menu"}
              initial={{ opacity: 0, rotate: -45, scale: 0.8 }}
              animate={{ opacity: 1, rotate: 0, scale: 1 }}
              exit={{ opacity: 0, rotate: 45, scale: 0.8 }}
              transition={{ duration: 0.15 }}
              className="flex items-center justify-center"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </motion.span>
          </AnimatePresence>
        </button>

        {/* Mobile Dropdown */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -8, scale: 0.98 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: -8, scale: 0.98 }
              }
              transition={{
                duration: reduceMotion ? 0.1 : 0.2,
              }}
              className="absolute inset-x-0 top-[calc(100%+10px)] overflow-hidden rounded-[24px] border border-white/[0.1] bg-[#111218]/[0.98] p-2 shadow-[0_18px_50px_rgba(0,0,0,0.45)] backdrop-blur-2xl md:hidden"
            >
              <div className="flex flex-col gap-1">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => handleNavigation(link.href)}
                    className={`rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      activeLink === link.href
                        ? "bg-white/[0.08] text-white"
                        : "text-white/60 hover:bg-white/[0.05] hover:text-white"
                    }`}
                  >
                    {link.label}
                  </a>
                ))}
              </div>

              {/* Mobile Login */}
              <div className="mt-2 border-t border-white/[0.08] p-2 pt-3">
                {loggedIn ? (
                  <button type="button" onClick={handleLogout} className={`${loginClasses} w-full`}>
                    Logout
                    <ArrowUpRight size={15} />
                  </button>
                ) : (
                  <a
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className={`${loginClasses} w-full`}
                  >
                    Login
                    <ArrowUpRight size={15} />
                  </a>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.nav>
    </header>
  );
}