export interface CoffeeLog {
  id: string
  name: string
  roast: string
  origin: string | null
  region: string | null
  processing_method: string | null
  notes: string | null
  rating: number | null
  drink_type: string | null
  temperature: string | null
  brew_location_type: string | null
  location_name: string | null
  location_link: string | null
  image_url: string | null
  media_urls?: string[] | null
  created_at: string
}

export interface Comment {
  id: string
  coffee_id: string
  reviewer_name: string
  rating: number
  comment_text: string
  likes_count: number
  created_at: string
}
