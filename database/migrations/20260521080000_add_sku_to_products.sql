-- Migration: Add SKU column to products table
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sku TEXT;
