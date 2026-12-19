import { useEffect, useState } from 'react';
import { fetchCategories } from '../api/expenses.js';
import { CATEGORIES } from '../constants.js';

/**
 * Categories from the API. Starts with the built-in list, so the dropdowns are
 * never empty, and keeps it if the request fails.
 */
export function useCategories() {
  const [categories, setCategories] = useState(CATEGORIES);

  useEffect(() => {
    const controller = new AbortController();
    fetchCategories(controller.signal)
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) setCategories(data);
      })
      .catch(() => {}); // keep the built-in list
    return () => controller.abort();
  }, []);

  return categories;
}
