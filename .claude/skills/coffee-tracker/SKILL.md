---
name: coffee-tracker-architecture
description: Master guidelines for the CoffeeTracker database schema, UI conventions, and Next.js/Supabase architecture. Must be strictly followed for all code generation.
---

# CoffeeTracker Project Architecture & Rules

## 1. Database Schema (Supabase)
Never invent column names. Strictly adhere to these tables and columns:

**Table: `coffee_logs`**
* `id` (UUID, Primary Key)
* `media_urls` (text array - holds multiple image/video URLs)
* `temperature` (text - e.g., 'Hot', 'Iced', 'Cold Brew')
* `rating` (integer 1-10)
* *(Assume standard other columns like beans_name, origin, roast, etc.)*

**Table: `comments`**
* `id` (BIGINT, Primary Key)
* `coffee_id` (UUID, Foreign Key linking to coffee_logs)
* `reviewer_name` (text - STRICTLY use this, do NOT use 'name')
* `comment_text` (text - STRICTLY use this, do NOT use 'comment')
* `rating` (integer 1-10)
* `likes_count` (integer)

## 2. UI / UX Conventions (Tailwind + React)
* **Ratings:** ALWAYS use the custom 10-point `CoffeeBeanRating` component. Never use 5-star systems. Always append the numerical rating next to the beans (e.g., `(7/10)`).
* **Carousels:** NEVER use default browser scrollbars for media galleries. Always implement absolute-positioned floating left/right chevron arrows over the images for navigation, optimized for both touch (mobile) and click (desktop).
* **Admin Security:** Admin routes must be strictly confined to `/admin`.