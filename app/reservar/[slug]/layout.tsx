import type { ReactNode } from "react";

export default function SlugLayout({ children }: { children: ReactNode }) {
  return (
    <div className="-mx-4 -my-5 min-h-screen bg-[#fbfaf8] md:-mx-6 lg:-mx-8">
      {children}
    </div>
  );
}
