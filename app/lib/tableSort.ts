"use client";

import { useState } from "react";
import { type SortConfig } from "@/app/components/DataTable";
import { logAction } from "@/app/lib/experimentCollection";

// A table's sort, with each click in the session log as
// "sort:<table>:<column>:ascending|descending" or "sort:<table>:reset".
export function useLoggedSort(table: string) {
  const [sortConfig, setSortConfig] = useState<SortConfig>(null);

  const sortBy = (column: string) => {
    const direction =
      sortConfig?.column === column && sortConfig.direction === "ascending" ? "descending" : "ascending";

    setSortConfig({ column, direction });
    logAction(`sort:${table}:${column}:${direction}`);
  };
  const resetSort = () => {
    setSortConfig(null);
    logAction(`sort:${table}:reset`);
  };

  return { sortConfig, sortBy, resetSort };
}
