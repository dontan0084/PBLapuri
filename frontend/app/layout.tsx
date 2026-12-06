import type { Metadata } from "next";
import type { ReactNode } from "react";

import { Provider } from "../components/ui/provider";
import Header from "../components/Header";

import "./globals.css";

export const metadata: Metadata = {
  title: "絵日記",
  
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="ja" className="light">
      <body>
        <Provider>
          <Header />

          <main>
            {children}
          </main>

          
        </Provider>
      </body>
    </html>
  );
}