import Link from 'next/link'

export const metadata = { title: 'About Us — CloudBot' }

export default function AboutPage() {
  return (
    <div className="flex min-h-screen bg-gray-900">
      <aside className="fixed left-0 top-0 h-screen w-64 bg-gray-800 border-r border-gray-700 p-4 flex flex-col">
        <Link href="/" className="font-bold text-white text-lg mb-6 block">CloudBot</Link>
        <nav className="space-y-1">
          <Link href="/" className="block px-3 py-2 rounded text-sm text-gray-300 hover:bg-gray-700 hover:text-white">Home</Link>
          <Link href="/about" className="block px-3 py-2 rounded text-sm bg-gray-700 text-white">About Us</Link>
          <Link href="/methodology" className="block px-3 py-2 rounded text-sm text-gray-300 hover:bg-gray-700 hover:text-white">Methodology</Link>
        </nav>
      </aside>
      <main className="ml-64 flex-1 p-8 max-w-3xl">
        <h1 className="text-2xl font-bold text-white mb-6">About Us</h1>

        <section className="mb-6">
          <h2 className="text-lg font-semibold text-indigo-400 mb-2">The Problem</h2>
          <p className="text-gray-300 text-sm leading-relaxed">
            Government Commercial Cloud (GCC) users face a reactive, manual, and time-consuming cloud security evaluation process. Teams wait for periodic audits, CloudScape compliance reports, and tool alerts — often discovering issues only after breaches or audit findings. The sheer volume of AWS security controls and IM8 compliance clauses makes continuous evaluation impractical.
          </p>
        </section>

        <section className="mb-6">
          <h2 className="text-lg font-semibold text-indigo-400 mb-2">Our Solution</h2>
          <p className="text-gray-300 text-sm leading-relaxed">
            CloudBot automates AWS cloud security evaluation by combining <strong className="text-white">agentic AI systems</strong> with <strong className="text-white">Retrieval-Augmented Generation (RAG)</strong>. It synthesizes AWS Security Hub controls, CloudSCAPE compliance reports, and live AWS account data into actionable remediation recommendations — in a single click.
          </p>
        </section>

        <section className="mb-6">
          <h2 className="text-lg font-semibold text-indigo-400 mb-2">How It Works</h2>
          <ul className="text-gray-300 text-sm leading-relaxed space-y-2 list-disc list-inside">
            <li>Three specialized AI agents analyze security controls, audit compliance, and generate remediation plans</li>
            <li>A RAG-powered chatbot lets you query your cloud security posture in natural language</li>
            <li>Interactive visualizations show compliance status and resource topology at a glance</li>
            <li>Works with mock data or live AWS account credentials</li>
          </ul>
        </section>

        <section className="mb-6">
          <h2 className="text-lg font-semibold text-indigo-400 mb-2">Data Classification</h2>
          <div className="bg-yellow-900/20 border border-yellow-700/40 rounded-lg px-4 py-3">
            <p className="text-yellow-300 text-sm">
              ⚠️ This tool is designed for data classified up to <strong>OFFICIAL(CLOSED)/NON-SENSITIVE</strong> only. Do not input data classified above this level.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-indigo-400 mb-2">Technology</h2>
          <p className="text-gray-300 text-sm leading-relaxed">
            Built with Next.js, OpenAI GPT-4o-mini, AWS SDK v3, React Flow for topology visualization, and Recharts for compliance dashboards. The vector store uses OpenAI embeddings with cosine similarity search for semantic RAG queries.
          </p>
        </section>
      </main>
    </div>
  )
}
