"use client";

import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { itemSchema, type ItemFormValues } from "../schemas/item.schema";
import { FormField } from "@/ui/forms/FormField";
import { Input } from "@/ui/forms/Input";
import { Textarea } from "@/ui/forms/Textarea";
import { Button } from "@/ui/primitives/Button";
import type { Item } from "../types/item.types";

interface ItemFormProps {
  defaultValues?: Partial<Item>;
  onSubmit: (data: ItemFormValues) => Promise<void>;
  onCancel: () => void;
  isPending: boolean;
}

export function ItemForm({ defaultValues, onSubmit, onCancel, isPending }: ItemFormProps) {
  const methods = useForm<ItemFormValues>({
    resolver: zodResolver(itemSchema),
    defaultValues: {
      title: defaultValues?.title ?? "",
      description: defaultValues?.description ?? "",
      imageUrl: defaultValues?.imageUrl ?? "",
    },
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={methods.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        <FormField name="title" label="Title" required>
          <Input
            id="title"
            {...methods.register("title")}
            error={!!methods.formState.errors.title}
          />
        </FormField>
        <FormField name="description" label="Description" required>
          <Textarea
            id="description"
            rows={4}
            {...methods.register("description")}
            error={!!methods.formState.errors.description}
          />
        </FormField>
        <FormField name="imageUrl" label="Image URL" hint="Optional public image URL">
          <Input
            id="imageUrl"
            type="url"
            placeholder="https://"
            {...methods.register("imageUrl")}
            error={!!methods.formState.errors.imageUrl}
          />
        </FormField>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            {defaultValues?.id ? "Save changes" : "Create item"}
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}
