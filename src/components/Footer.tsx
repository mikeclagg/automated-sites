export default function Footer() {
  return (
    <footer className="bg-slate-900 text-white py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Contact Information */}
          <div>
            <h3 className="text-xl font-semibold mb-4">Contact Us</h3>
            <p className="mb-2">Meghan Miller, Esq. at RJ Peters & Associates PC</p>
            <p className="mb-2">1422 N 2nd St suite 100, Phoenix, AZ 85004</p>
            <p className="mb-2">Phoenix, AZ 85004</p>
            <p className="mb-2">Phone: (602) 256-7575</p>
            <p>Email: meghan@milleresq.com</p>
          </div>

          {/* Practice Areas */}
          <div>
            <h3 className="text-xl font-semibold mb-4">Practice Areas</h3>
            <ul className="space-y-2">
              <li>Personal Injury</li>
              <li>Family Law</li>
              <li>Criminal Defense</li>
              <li>Estate Planning</li>
              <li>Business Law</li>
            </ul>
          </div>

          {/* Office Hours */}
          <div>
            <h3 className="text-xl font-semibold mb-4">Office Hours</h3>
            <ul className="space-y-2">
              <li>Monday: 8:00 AM - 4:00 PM</li>
              <li>Tuesday: 8:00 AM - 4:00 PM</li>
              <li>Wednesday: 8:00 AM - 4:00 PM</li>
              <li>Thursday: 8:00 AM - 4:00 PM</li>
              <li>Friday: 8:00 AM - 3:00 PM</li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-8 border-t border-gray-700 text-center">
          <p>© {new Date().getFullYear()} Meghan Miller, Esq. All rights reserved.</p>
          <p className="mt-2 text-sm text-gray-400">
            Licensed to practice law in the State of Arizona
          </p>
        </div>
      </div>
    </footer>
  );
}
