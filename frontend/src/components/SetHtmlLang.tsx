"use client";

import { useEffect } from "react";

export default function SetHtmlLang({ lang }: { lang: "en" | "hi" }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return null;
}
