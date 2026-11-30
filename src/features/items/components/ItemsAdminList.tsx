"use client";

import { useState } from "react";
import { useItemsList, useCreateItem, useUpdateItem, useDeleteItem } from "../api/items.queries";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/ui/data-display/Table";
import { Button } from "@/ui/primitives/Button";
import { Dialog, DialogTrigger, DialogContent } from "@/ui/overlay/Dialog";
import { ItemForm } from "./ItemForm";
import { EmptyState } from "@/ui/data-display/EmptyState";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { useNotificationStore } from "@/store/notification.store";
import type { Item } from "../types/item.types";
import type { ItemFormValues } from "../schemas/item.schema";

export function ItemsAdminList() {
  const { data, isError, isLoading } = useItemsList();
  const addNotification = useNotificationStore((s) => s.addNotification);

  const [createOpen, setCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<Item | null>(null);

  const createMutation = useCreateItem();
  const updateMutation = useUpdateItem(editItem?.id ?? "");
  const deleteMutation = useDeleteItem();

  async function handleCreate(values: ItemFormValues) {
    await createMutation.mutateAsync(values);
    addNotification({ title: "Item created", type: "success" });
    setCreateOpen(false);
  }

  async function handleUpdate(values: ItemFormValues) {
    await updateMutation.mutateAsync(values);
    addNotification({ title: "Item updated", type: "success" });
    setEditItem(null);
  }

  async function handleDelete(id: string) {
    await deleteMutation.mutateAsync(id);
    addNotification({ title: "Item deleted", type: "success" });
  }

  if (isError) {
    return <ErrorState title="Failed to load items" description="Please refresh and try again." />;
  }

  const items = data?.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Items</h1>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button>New item</Button>
          </DialogTrigger>
          <DialogContent title="Create item" description="Add a new item to the catalog.">
            <ItemForm
              onSubmit={handleCreate}
              onCancel={() => setCreateOpen(false)}
              isPending={createMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </div>

      {!isLoading && items.length === 0 ? (
        <EmptyState title="No items yet" description="Create your first item above." />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Title</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="font-medium">{item.title}</TableCell>
                <TableCell className="text-muted-foreground font-mono text-xs">
                  {item.slug}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {new Date(item.updatedAt).toLocaleDateString()}
                </TableCell>
                <TableCell className="flex justify-end gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditItem(item)}>
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    loading={deleteMutation.isPending && deleteMutation.variables === item.id}
                    onClick={() => handleDelete(item.id)}
                  >
                    Delete
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <Dialog open={!!editItem} onOpenChange={(o) => !o && setEditItem(null)}>
        <DialogContent title="Edit item">
          {editItem && (
            <ItemForm
              defaultValues={editItem}
              onSubmit={handleUpdate}
              onCancel={() => setEditItem(null)}
              isPending={updateMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
