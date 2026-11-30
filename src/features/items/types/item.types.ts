export interface Item {
  id: string;
  slug: string;
  title: string;
  description: string;
  imageUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ItemsListResponse {
  success: true;
  data: Item[];
  total: number;
  page: number;
  limit: number;
}

export interface ItemResponse {
  success: true;
  data: Item;
}
