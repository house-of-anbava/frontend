import Link from "next/link";
import { buildMetadata } from "@/lib/seo";
import { PRODUCT_NAME } from "@/config/constants";

export const metadata = buildMetadata({ title: "Home" });

export default function HomePage() {
  return (
    <div className="container mx-auto px-4 py-24 text-center">
      <h1 className="text-h1 mb-4 font-bold">{PRODUCT_NAME}</h1>
      <p className="text-muted-foreground mb-8 text-lg">Your new product starts here.</p>
      <Link
        href="/items"
        className="bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-6 py-3 text-sm font-medium"
      >
        Browse items
      </Link>
    </div>
  );
}
