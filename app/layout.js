import "./globals.css";

export const metadata = {
  title: "Pencarian Data",
  description: "Pencarian data berdasarkan Nomor ID",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
