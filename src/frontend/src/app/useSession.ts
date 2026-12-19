import { useQuery } from "@tanstack/react-query";
import { api } from "../services/api";

export function useSession() {
  const init = useQuery({
    queryKey: ["init"],
    queryFn: api.init,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    retry: 1,
  });
  return init;
}
