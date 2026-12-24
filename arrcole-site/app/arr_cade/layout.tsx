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
  description: "Mini arcade games from arrcole. Cabinet 01 is Sky Pilot. Cabinet 02 is Alien Outpost.",
};

export default function ArrCadeLayout({ children }: { children: ReactNode }) {
  return <div className={pixel.variable}>{children}</div>;
}
