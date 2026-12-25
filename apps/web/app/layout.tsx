import "./style.css";
import "@fontsource-variable/inter";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
export const metadata = {
  icons: { icon: "/logo.jpg" },
  title: "STONIC — Starknet Privacy & Developer Infrastructure",
  description: "The advanced privacy and developer toolkit for Starknet.",
};
import { Studio } from "./studio";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Studio />
        {children}
      </body>
    </html>
  );
}
