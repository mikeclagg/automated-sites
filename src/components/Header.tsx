import Link from 'next/link';

export default function Header() {
  return (
    <header className="bg-slate-900 text-white py-4">
      <div className="container mx-auto px-4">
        <nav className="flex justify-between items-center">
          <Link href="/" className="text-xl font-semibold">
            Meghan Miller, Esq | RJ Peters & Associates PC
          </Link>
          <div className="space-x-6">
            <Link href="/#about" className="hover:text-gray-300 transition-colors">
              About
            </Link>
            <Link href="/#practice-areas" className="hover:text-gray-300 transition-colors">
              Practice Areas
            </Link>
            <Link href="/#contact" className="hover:text-gray-300 transition-colors">
              Contact
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
