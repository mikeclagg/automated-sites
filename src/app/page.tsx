import Header from '@/components/Header'
import Footer from '@/components/Footer'

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col">
      <Header />
      
      {/* Hero Section */}
      <section className="relative h-[60vh] bg-slate-800 flex items-center" style={{ backgroundImage: 'url(/milleresq-hero-bg.png)', backgroundSize: 'cover', backgroundPosition: 'center' }}>
        <div className="absolute inset-0 bg-black/50 z-10"></div>
        <div className="container mx-auto px-4 relative z-20 text-white">
          <h1 className="text-4xl md:text-6xl font-bold mb-4">
            Dedicated Legal Representation in Arizona
          </h1>
          <p className="text-xl md:text-2xl mb-8 max-w-2xl">
            Protecting your rights with experience, integrity, and commitment to justice
          </p>
          <button className="bg-yellow-600 hover:bg-yellow-700 text-white px-8 py-3 rounded-md text-lg font-semibold transition-colors">
            Schedule a Consultation
          </button>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <h2
            className="text-3xl font-bold mb-8 text-center"
            style={{ color: '#7A1C1C' }}
          >
            About Our Firm
          </h2>
          <div className="max-w-3xl mx-auto text-lg text-gray-700">
            <p className="mb-6">
              With over 20 years of experience serving the Arizona community, Meghan Miller, Esq.
              has established herself as a trusted name in legal representation. Our commitment
              to excellence and client satisfaction sets us apart in the legal field.
            </p>
            <p>
              We understand that legal challenges can be overwhelming. That&apos;s why we provide
              personalized attention to each case, ensuring our clients receive the dedicated
              representation they deserve.
            </p>
          </div>
        </div>
      </section>

      {/* Practice Areas */}
      <section id="practice-areas" className="py-16 bg-slate-900 text-white">
        <div className="container mx-auto px-4">
          <h2
            className="text-3xl font-bold mb-12 text-center text-yellow-600"
          >
            Our Practice Areas
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                title: "Custody / Visitation",
                description: "We Fight For Your Rights as a Parent. Work with a child custody lawyer and visitation attorney that believes the most important aspect of custody, rather than deciding what legal term to use, is to decide how both parents will share responsibility for the children."
              },
              {
                title: "Family Law",
                description: "Navigating the complexities of family law with compassion and expertise. Handling family matters with care, including divorce, custody, and support issues."
              },
              {
                title: "Divorce / Annulment",
                description: "Protecting your rights in divorce. Divorce (dissolution) is the legal process that resolves the very important issues involved when a marriage ends"
              },
              {
                title: "Child Support",
                description: "Both parents are responsible for the support and well-being of their children. For the non-custodial parent, that includes making regular child support payments. The amount is determined by Arizona child support guidelines."
              },
              {
                title: "Adoption and Guardianships",
                description: "We help families navigate the legal requirements to ensure a smooth transition.  If you are planning to adopt, talk to one of our family law attorneys today."
              },
              {
                title: "Wills & Trusts",
                description: "Supporting families with estate planning and asset protection. We help you secure your family's future through proper planning. This includes creating wills, trusts, and other estate planning documents to ensure your wishes are honored."
              }
            ].map((area, index) => (
              <div key={index} className="bg-white p-6 rounded-lg shadow-md">
                <h3 className="text-xl font-semibold mb-3" style={{ color: '#0A1A2F' }}>{area.title}</h3>
                <p className="text-gray-600">{area.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact Section */}
      <section id="contact" className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <h2
            className="text-3xl font-bold mb-8 text-center"
            style={{ color: '#7A1C1C' }}
          >
            Contact Us
          </h2>
          <div className="bg-white p-6 rounded-lg shadow-md"><h3 className="text-xl font-semibold mb-3" style={{ color: '#0A1A2F' }}>Custody / Visitation</h3><p className="text-gray-600">We Fight For Your Rights as a Parent. Work with a child custody lawyer and visitation attorney that believes the most important aspect of custody, rather than deciding what legal term to use, is to decide how both parents will share responsibility for the children.</p></div>
          <div className="max-w-xl mx-auto">
            <form className="space-y-6">
              <div>
                <label htmlFor="name" className="block mb-2 font-medium" style={{ color: '#0A1A2F' }}>
                  Name
                </label>
                <input
                  type="text"
                  id="name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-600"
                />
              </div>
              <div>
                <label htmlFor="email" className="block mb-2 font-medium" style={{ color: '#0A1A2F' }}>
                  Email
                </label>
                <input
                  type="email"
                  id="email"
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-600"
                />
              </div>
              <div>
                <label htmlFor="message" className="block mb-2 font-medium" style={{ color: '#0A1A2F' }}>
                  Message
                </label>
                <textarea
                  id="message"
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-600"
                ></textarea>
              </div>
              <button
                type="submit"
                className="w-full bg-yellow-600 hover:bg-yellow-700 text-white px-6 py-3 rounded-md font-semibold transition-colors"
              >
                Send Message
              </button>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}
