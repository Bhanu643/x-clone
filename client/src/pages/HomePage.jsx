import { useState } from 'react'
import PostComposer from '../components/PostComposer'
import PostFeed from '../components/PostFeed'

export default function HomePage() {
  const [feedKey, setFeedKey] = useState(0)

  return (
    <>
      <header className="page-header">
        <h1>Home</h1>
      </header>
      <PostComposer onCreated={() => setFeedKey((key) => key + 1)} />
      <PostFeed key={feedKey} />
    </>
  )
}
