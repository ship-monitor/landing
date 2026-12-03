export interface LinkItemImage {
  id: string;
}

export interface LinkItem {
  id: number;
  url: string;
  display_name?: string | null;
  sort?: number | null;
  image?: string | LinkItemImage | null;
}

export interface LinkItemsResponse {
  data: LinkItem[];
}
