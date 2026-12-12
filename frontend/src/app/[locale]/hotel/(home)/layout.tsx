import { AppHeader } from "@/components/layout/app-header";

/** The hotel picker and the join form sit in the ordinary app frame. */
export default function HotelHomeLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main id="main" tabIndex={-1} className="container max-w-3xl flex-1 py-6 md:py-8">
        {children}
      </main>
    </div>
  );
}
