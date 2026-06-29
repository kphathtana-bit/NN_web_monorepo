export interface ProductReview {
  id: string;
  product_id: string;
  customer_name: string;
  rating: number; // 1 to 5
  comment: string;
  created_at: string;
}
