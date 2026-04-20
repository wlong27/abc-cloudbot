import Link from 'next/link'
import Image from 'next/image'

export const metadata = { title: 'Methodology — CloudBot' }

const diagrams = [
  { src: '/images/overall_flow.png', caption: 'Overall data source selection flow' },
  { src: '/images/overall_flow_eg.png', caption: 'Example chatbot interaction' },
  { src: '/images/agentic_flow.png', caption: 'Three-agent orchestration architecture' },
  { src: '/images/agentic_flow_eg.png', caption: 'Example agent output and remediation plan' },
]

export default function MethodologyPage() {
  return (
    <div className="flex min-h-screen bg-gray-900">
      <aside className="fixed left-0 top-0 h-screen w-64 bg-gray-800 border-r border-gray-700 p-4 flex flex-col">
        <Link href="/" className="font-bold text-white text-lg mb-6 block">CloudBot</Link>
        <nav className="space-y-1">
          <Link href="/" className="block px-3 py-2 rounded text-sm text-gray-300 hover:bg-gray-700 hover:text-white">Home</Link>
          <Link href="/about" className="block px-3 py-2 rounded text-sm text-gray-300 hover:bg-gray-700 hover:text-white">About Us</Link>
          <Link href="/methodology" className="block px-3 py-2 rounded text-sm bg-gray-700 text-white">Methodology</Link>
        </nav>
      </aside>
      <main className="ml-64 flex-1 p-8 max-w-4xl">
        <h1 className="text-2xl font-bold text-white mb-2">Methodology</h1>
        <p className="text-gray-400 text-sm mb-8">Architecture and workflow diagrams for CloudBot.</p>

        <div className="space-y-8">
          {diagrams.map(({ src, caption }) => (
            <figure key={src} className="bg-gray-800 border border-gray-700 rounded-xl overflow-hidden">
              <div className="relative w-full" style={{ minHeight: 200 }}>
                <Image
                  src={src}
                  alt={caption}
                  width={900}
                  height={500}
                  className="w-full h-auto object-contain"
                  unoptimized
                />
              </div>
              <figcaption className="px-4 py-3 text-sm text-gray-400 border-t border-gray-700">
                {caption}
              </figcaption>
            </figure>
          ))}
        </div>
      </main>
    </div>
  )
}
