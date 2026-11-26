import { useRouter } from "next/router";
import { useEffect } from "react";
import { PROTOTYPE_HOME } from "@/config/prototype";

/**
 * The prototype opens on the inbox. Redirecting client-side rather than through
 * getServerSideProps keeps the static export (GitHub Pages) buildable.
 */
const Home = () => {
  const router = useRouter();

  useEffect(() => {
    void router.replace(PROTOTYPE_HOME);
  }, [router]);

  return null;
};

export default Home;
