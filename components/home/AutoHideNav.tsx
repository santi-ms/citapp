"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Funciones", href: "#features" },
  { label: "Cómo funciona", href: "#how" },
  { label: "Testimonios", href: "#testimonials" },
  { label: "Precios", href: "#precios" },
];

export function AutoHideNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 60);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={cn(
        "fixed left-0 right-0 top-0 z-40 flex justify-center transition-all duration-500 ease-out",
        // At top: full width, no padding, no transform offset
        !scrolled && "px-0 pt-0",
        // Scrolled: shrink to pill with padding
        scrolled && "px-4 pt-3"
      )}
    >
      <div
        className={cn(
          "w-full transition-all duration-500 ease-out",
          !scrolled && "max-w-full",
          scrolled && "max-w-4xl"
        )}
      >
        {/* ── Header bar ── */}
        <header
          className={cn(
            "flex items-center justify-between transition-all duration-500 ease-out",
            // At top: transparent, no border, no shadow — blends with hero
            !scrolled &&
              "rounded-none border-b border-transparent bg-transparent px-4 py-2.5 shadow-none md:px-6 md:py-3",
            // Scrolled: pill, glass, floating
            scrolled &&
              "rounded-2xl border border-gray-200/80 bg-white/85 px-3 py-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.08)] backdrop-blur-2xl ring-1 ring-black/[0.04] md:py-2"
          )}
        >
          {/* Logo */}
          <Link
            href="/"
            className={cn(
              "flex-shrink-0 transition-all duration-500",
              !scrolled && "pl-0",
              scrolled && "pl-1"
            )}
          >
            <Image
              src="/LogoCitalo.png"
              alt="Citalo"
              width={scrolled ? 120 : 132}
              height={scrolled ? 40 : 44}
              className="object-contain transition-all duration-500"
            />
          </Link>

          {/* Nav links — desktop */}
          <nav className="hidden md:flex items-center gap-0.5">
            {NAV_LINKS.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                className={cn(
                  "rounded-xl text-[13.5px] font-medium text-gray-500 transition-all duration-200 hover:text-gray-900",
                  !scrolled && "px-4 py-2 hover:bg-gray-50",
                  scrolled && "px-3.5 py-2 hover:bg-gray-100/80"
                )}
              >
                {label}
              </a>
            ))}
          </nav>

          {/* Right actions — desktop */}
          <div className="hidden md:flex items-center gap-1.5 pr-1">
            <Link
              href="/login"
              className={cn(
                "rounded-xl text-[13.5px] font-medium text-gray-500 transition-all duration-200 hover:text-gray-900",
                !scrolled && "px-4 py-2 hover:bg-gray-50",
                scrolled && "px-3.5 py-2 hover:bg-gray-100/80"
              )}
            >
              Ingresar
            </Link>
            <Link
              href="/registro"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-md shadow-primary/25 transition-all duration-200 hover:bg-primary-container hover:scale-[1.02] active:scale-[0.98]"
            >
              Registrarse
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Hamburger — mobile */}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden mr-1 flex h-9 w-9 items-center justify-center rounded-xl text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900"
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        {/* ── Mobile dropdown ── */}
        <div
          className={cn(
            "overflow-hidden transition-all duration-200 ease-out md:hidden",
            mobileOpen ? "max-h-96 opacity-100 mt-2" : "max-h-0 opacity-0"
          )}
        >
          <div className="rounded-2xl border border-white/20 bg-white/10 p-2.5 shadow-[0_8px_32px_rgba(0,0,0,0.08)] backdrop-blur-2xl mx-1">
            <nav className="flex flex-col">
              {NAV_LINKS.map(({ label, href }) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-medium text-gray-800 transition-colors hover:bg-black/5"
                >
                  {label}
                </a>
              ))}
            </nav>
            <div className="mt-1.5 border-t border-white/20 pt-1.5 flex flex-col gap-1">
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-4 py-3 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
              >
                Ingresar
              </Link>
              <Link
                href="/registro"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-center gap-1.5 rounded-full bg-primary py-3 text-sm font-semibold text-white shadow-md shadow-primary/20"
              >
                Registrarse
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

