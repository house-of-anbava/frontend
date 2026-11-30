import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";
import { getItemBySlugServer } from "@/features/items/api/items.server";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItemBySlugServer(slug);
  if (!item) return buildMetadata({ title: "Item" });
  return buildMetadata({ title: item.title, description: item.description });
}

export default async function ItemDetailPage({ params }: Props) {
  const { slug } = await params;
  const item = await getItemBySlugServer(slug);
  if (!item) notFound();

  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-h1 mb-4 font-bold">{item.title}</h1>
      {item.description && <p className="text-muted-foreground mb-6 text-lg">{item.description}</p>}
      <dl className="grid gap-2 text-sm">
        <div className="flex gap-2">
          <dt className="text-muted-foreground font-medium">Slug:</dt>
          <dd>{item.slug}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-muted-foreground font-medium">Created:</dt>
          <dd>{new Date(item.createdAt).toLocaleDateString()}</dd>
        </div>
      </dl>
    </div>
  );
}
