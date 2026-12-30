import { useCallback } from "react";
import { useRouter } from "next/navigation";
export { useParams } from "next/navigation";
export function useNavigate() {
  const router = useRouter();
  return useCallback(
    (url, opts) => (opts?.replace ? router.replace(url) : router.push(url)),
    [router],
  );
}
