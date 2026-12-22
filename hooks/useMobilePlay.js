"use client";

import { useEffect, useState } from "react";

const MOBILE_PLAY_QUERY = "(max-width: 900px)";

export default function useMobilePlay() {
  const [mobile, setMobile] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(MOBILE_PLAY_QUERY);
    const sync = () => setMobile(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return mobile;
}
