"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FahrplanPrintButton() {
  return (
    <Button type="button" variant="secondary" onClick={() => window.print()}>
      <Printer className="h-4 w-4" aria-hidden="true" /> Poster drucken
    </Button>
  );
}
