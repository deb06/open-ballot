import React from 'react'
import { Link } from 'react-router-dom'

const faqs = [
  {
    question: 'How do I vote?',
    answer: 'Create an account, open a published election, choose your candidate or ranking, and confirm. Your ballot is recorded separately from your identity.',
  },
  {
    question: 'What is a receipt code?',
    answer: 'After voting you receive a unique receipt code. It proves your ballot was included in the tally without revealing how you voted. Keep it somewhere safe.',
  },
  {
    question: 'Can anyone see how I voted?',
    answer: 'No. Participation records who voted, while ballots record what was chosen without a voter id or timestamp. Public receipt verification does not reveal your choice.',
  },
  {
    question: 'How is one person, one vote enforced?',
    answer: 'A unique database constraint on the participation table rejects a second ballot from the same voter in the same election, even under concurrent requests.',
  },
  {
    question: 'Can I verify my ballot later?',
    answer: 'Yes. Enter your receipt code on the verification page to confirm inclusion. If you are signed in, you can explicitly view your own recorded choice.',
  },
  {
    question: 'Is Open Ballot free?',
    answer: 'Yes. Account creation, voting, receipt verification, and organization management are free.',
  },
]

export default function Help() {
  return (
    <main className="max-w-4xl mx-auto px-4 py-10">
      <header className="max-w-3xl mb-8">
        <p className="eyebrow">Help & FAQ</p>
        <h1 className="type-display text-text mb-4">Questions, answered</h1>
        <p className="type-body text-text-secondary">How voting, receipts, privacy, and verification work on Open Ballot.</p>
      </header>

      <div className="space-y-3">
        {faqs.map((item) => (
          <details key={item.question} className="surface-quiet">
            <summary className="type-h3 text-text cursor-pointer">{item.question}</summary>
            <p className="type-card text-text-secondary mt-3 mb-0">{item.answer}</p>
          </details>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        <Link to="/verify" className="btn btn-primary btn-sm">Verify a receipt</Link>
        <Link to="/elections" className="btn btn-outline btn-sm">Browse elections</Link>
        <Link to="/audit" className="btn btn-ghost btn-sm">Public audit chain</Link>
      </div>
    </main>
  )
}
