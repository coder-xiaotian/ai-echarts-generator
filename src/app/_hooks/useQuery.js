import { useQuery as Query, useQueryClient } from "@tanstack/react-query";

export default function useQuery(queryKey, options) {
  queryKey = Array.isArray(queryKey) ? queryKey : [queryKey];
  const client = useQueryClient();
  const query = Query({
    queryKey,
    ...options,
  });
  query.setData = (data) => {
    client.setQueryData(queryKey, data);
  };
  return query;
}
