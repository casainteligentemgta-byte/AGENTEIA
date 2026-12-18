import { getBrand } from "@/lib/brand";

export default function CentrosLayout({ children }: { children: React.ReactNode }) {
  if (getBrand().id === "jac") {
    return (
      <div className="fixed inset-0 z-20 overflow-y-auto bg-[#f3f4f8] text-[#1c1c22]">
        {children}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-20 mx-auto max-w-lg overflow-hidden bg-zinc-100">
      {children}
    </div>
  );
}
