import "./scan.css";
import "@fontsource-variable/inter";
import "./style.css";
export const metadata = { title: "LedgerLeaf | Invoice inbox" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
