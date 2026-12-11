export interface CategorySummary {
  id: string;
  name: string;
  slug: string;
  /** The Sabtou reward for this category, in whole DZD. Fixed by the
   *  platform so that every claim on an object carries the same amount. */
  reward_dzd: number;
}

/** Category node from `GET /categories` (nested tree). */
export interface Category extends CategorySummary {
  parent_id: string | null;
  children: Category[];
}
