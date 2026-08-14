const DEFAULT_VISIBLE_COUNT = 5;

export const useCappedList = <T>(
  items: T[] | undefined,
  visibleCount = DEFAULT_VISIBLE_COUNT
) => {
  const hasMore = Boolean(items && items.length > visibleCount);
  const visibleItems = items?.slice(0, visibleCount);

  return { visibleItems, hasMore };
};
