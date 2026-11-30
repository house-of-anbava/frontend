import { PRODUCT_NAME } from "@/config/constants";

export function Footer() {
  return (
    <footer className="border-border border-t py-8">
      <div className="container mx-auto px-4 text-center">
        <p className="text-muted-foreground text-sm">
          © {new Date().getFullYear()} {PRODUCT_NAME}
        </p>
      </div>
    </footer>
  );
}
