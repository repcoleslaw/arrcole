import type { Metadata } from "next";
import { Press_Start_2P } from "next/font/google";
import type { ReactNode } from "react";
import "./arr-cade.css";

const pixel = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-arr-cade",
});

export const metadata: Metadata = {
  title: "arr_cade",
  description: "Mini arcade games from arrcole. Cabinets are empty for now.",
};

export default function ArrCadeLayout({ children }: { children: ReactNode }) {
  return <div className={pixel.variable}>{children}</div>;
}
