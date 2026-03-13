import "./globals.css";

export const metadata = {
  title: "MongoDB GUI",
  description: "A modern MongoDB GUI combining the best of Robo3T and MongoDB Compass",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
