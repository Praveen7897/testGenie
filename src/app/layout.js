import './globals.css';
import { AppProviders } from './providers';

export const metadata = {
  title: 'TestGenie AI',
  description: 'AI-powered test case generation platform',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-gray-100">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
