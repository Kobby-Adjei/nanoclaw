import type { Track } from '@devlingo/core';
import { chest, lesson, opts, practice, trophy, unit } from '../builders.js';

/** Shared architecture palette, so components look identical across exercises. */
const C = {
  client: { id: 'client', label: 'Client', icon: '💻' },
  dns: { id: 'dns', label: 'DNS', icon: '🧭' },
  cdn: { id: 'cdn', label: 'CDN', icon: '🌍' },
  lb: { id: 'lb', label: 'Load balancer', icon: '⚖️' },
  app: { id: 'app', label: 'App servers', icon: '🖥️' },
  cache: { id: 'cache', label: 'Cache (Redis)', icon: '⚡' },
  sql: { id: 'sql', label: 'SQL database', icon: '🗄️' },
  queue: { id: 'queue', label: 'Message queue', icon: '📬' },
  worker: { id: 'worker', label: 'Workers', icon: '⚙️' },
  blob: { id: 'blob', label: 'Object storage', icon: '🪣' },
  search: { id: 'search', label: 'Search index', icon: '🔎' },
} as const;

/**
 * System design.
 *
 * Interview prep material tends to be a wall of diagrams to memorise. The bet
 * here is that the underlying judgements -- what is slow, what is expensive,
 * what breaks under load -- drill well as fast, repeated decisions.
 */
export const systemDesignTrack: Track = {
  id: 'system-design',
  title: 'System Design',
  subtitle: 'Scale, storage and trade-offs, one decision at a time',
  icon: '🏗️',
  color: 'indigo',
  concepts: [
    { id: 'sd.latency', name: 'Latency numbers' },
    { id: 'sd.estimate.qps', name: 'Estimating QPS' },
    { id: 'sd.estimate.storage', name: 'Estimating storage' },
    { id: 'sd.scale.vertical', name: 'Vertical vs horizontal scaling' },
    { id: 'sd.stateless', name: 'Stateless services' },
    { id: 'sd.lb', name: 'Load balancers' },
    { id: 'sd.lb.algo', name: 'Load-balancing algorithms', prerequisites: ['sd.lb'] },
    { id: 'sd.lb.l4l7', name: 'L4 vs L7 balancing', prerequisites: ['sd.lb'] },
    { id: 'sd.cache.aside', name: 'Cache-aside' },
    { id: 'sd.cache.write', name: 'Write-through vs write-back', prerequisites: ['sd.cache.aside'] },
    { id: 'sd.cache.evict', name: 'Eviction policies' },
    { id: 'sd.cache.hit', name: 'Hit ratio and effective latency', prerequisites: ['sd.latency'] },
    { id: 'sd.cdn', name: 'CDNs' },
    { id: 'sd.async', name: 'Queues and async work' },
    { id: 'sd.sql.nosql', name: 'SQL vs NoSQL' },
    { id: 'sd.acid', name: 'ACID' },
    { id: 'sd.replication', name: 'Replication' },
    { id: 'sd.replication.lag', name: 'Replication lag', prerequisites: ['sd.replication'] },
    { id: 'sd.sharding', name: 'Sharding' },
    { id: 'sd.shard.key', name: 'Choosing a shard key', prerequisites: ['sd.sharding'] },
    { id: 'sd.consistent.hash', name: 'Consistent hashing', prerequisites: ['sd.sharding'] },
    { id: 'sd.cap', name: 'CAP theorem' },
    { id: 'sd.consistency', name: 'Consistency models', prerequisites: ['sd.cap'] },
    { id: 'sd.urlshort', name: 'Designing a URL shortener' },
    { id: 'sd.idgen', name: 'ID generation' },
  ],
  units: [
    // =====================================================================
    unit({
      id: 'sd.u1',
      index: 1,
      title: 'Scaling Fundamentals',
      description: 'Latency, load balancing and caching',
      color: 'indigo',
      nodes: [
        lesson('sd.u1.l1', 'Numbers every engineer knows', [
          {
            id: 'sd.u1.l1.e1', kind: 'rank', conceptIds: ['sd.latency'], difficulty: 'medium',
            prompt: 'Rank these from fastest to slowest',
            axis: { low: 'Fastest', high: 'Slowest' },
            solution: [
              'L1 cache reference',
              'Main memory (RAM) read',
              'SSD random read',
              'Round trip within one datacenter',
              'Spinning disk seek',
              'Round trip US to Europe',
            ],
            explanation: 'Each step is roughly one to three orders of magnitude: ~1 ns, ~100 ns, ~100 us, ~500 us, ~10 ms, ~150 ms. The shape matters more than the digits -- memory is ~1000x faster than SSD, and the network across an ocean dwarfs everything local.',
          },
          {
            id: 'sd.u1.l1.e2', kind: 'choice', conceptIds: ['sd.latency'], difficulty: 'easy',
            prompt: 'Roughly how much slower is reading from main memory than from L1 cache?',
            options: opts('About 2x', 'About 100x', 'About 100,000x', 'The same'),
            correctOptionId: 'b',
            explanation: 'L1 is around 1 ns and RAM around 100 ns. That gap is why data locality and cache-friendly access patterns matter even before any I/O is involved.',
          },
          {
            id: 'sd.u1.l1.e3', kind: 'numeric', conceptIds: ['sd.estimate.qps'], difficulty: 'easy',
            prompt: 'A service gets 86.4 million requests per day, spread evenly. What is the average requests per second?',
            answer: 1000,
            tolerance: 5,
            unit: 'QPS',
            explanation: 'A day has 86,400 seconds, so 86.4M / 86,400 = 1,000 QPS. Memorise 86,400 -- or round it to ~100,000 for fast estimates, which gets you within 15%.',
          },
          {
            id: 'sd.u1.l1.e4', kind: 'numeric', conceptIds: ['sd.estimate.qps'], difficulty: 'medium',
            prompt: 'That service averages 1,000 QPS, and peak traffic is about 3x the average. What peak QPS should you provision for?',
            answer: 3000,
            tolerance: 0,
            unit: 'QPS',
            explanation: 'Capacity is sized for the peak, not the average. Real traffic is bursty and diurnal, so systems sized for the mean fall over every evening.',
          },
          {
            id: 'sd.u1.l1.e5', kind: 'true_false', conceptIds: ['sd.latency'], difficulty: 'medium',
            claim: 'Reading 1 MB sequentially from memory is faster than a single round trip across the Atlantic.',
            isTrue: true,
            explanation: 'A sequential 1 MB memory read is on the order of microseconds; a transatlantic round trip is ~150 ms, limited by the speed of light in fibre. No amount of hardware fixes physics, which is why CDNs and regional deployments exist.',
          },
          {
            id: 'sd.u1.l1.e6', kind: 'numeric', conceptIds: ['sd.estimate.storage'], difficulty: 'medium',
            prompt: 'You store 1 million new records per day at 500 bytes each. How many GB is that per year? (Use 1 GB = 1,000,000,000 bytes.)',
            answer: 182.5,
            tolerance: 1,
            unit: 'GB',
            explanation: '1M x 500 B = 500 MB per day. 500 MB x 365 = 182,500 MB = 182.5 GB. Small enough for one machine -- a useful conclusion in an interview, since it tells you storage is not the hard part.',
          },
        ]),

        lesson('sd.u1.l2', 'Scaling out', [
          {
            id: 'sd.u1.l2.e1', kind: 'match_pairs', conceptIds: ['sd.scale.vertical'], difficulty: 'easy',
            prompt: 'Match each strategy to its trade-off',
            pairs: [
              { id: 'a', left: 'Vertical scaling', right: 'Simple, but hits a hardware ceiling' },
              { id: 'b', left: 'Horizontal scaling', right: 'Near-unlimited, but adds coordination' },
              { id: 'c', left: 'Single server', right: 'One failure takes everything down' },
            ],
            explanation: 'Vertical scaling (a bigger box) is often the right first move -- it is just limited. Horizontal scaling (more boxes) removes the ceiling and the single point of failure, at the cost of distributed-systems problems.',
          },
          {
            id: 'sd.u1.l2.e2', kind: 'choice', conceptIds: ['sd.stateless'], difficulty: 'medium',
            prompt: 'Why should app servers behind a load balancer be stateless?',
            options: opts(
              'So any server can handle any request, and servers can be added or lost freely',
              'Because stateless code runs faster',
              'So the load balancer can cache responses',
              'Because databases cannot store sessions',
            ),
            correctOptionId: 'a',
            explanation: 'If a session lives in one server\'s memory, that user is pinned to that server and loses everything when it dies. Moving state to a shared store (Redis, the database) makes servers interchangeable.',
          },
          {
            id: 'sd.u1.l2.e3', kind: 'match_pairs', conceptIds: ['sd.lb.algo'], difficulty: 'medium',
            prompt: 'Match each algorithm to when it fits best',
            pairs: [
              { id: 'a', left: 'Round robin', right: 'Similar servers, similar requests' },
              { id: 'b', left: 'Least connections', right: 'Requests vary a lot in duration' },
              { id: 'c', left: 'Consistent hashing', right: 'Same key should hit the same server' },
              { id: 'd', left: 'Weighted', right: 'Servers have different capacity' },
            ],
            explanation: 'Round robin ignores load, which is fine when every request costs the same. When some requests take 10 ms and others 10 s, least connections stops a server drowning in slow ones.',
          },
          {
            id: 'sd.u1.l2.e4', kind: 'multi_choice', conceptIds: ['sd.lb.l4l7'], difficulty: 'hard',
            prompt: 'Which of these need a Layer 7 (HTTP-aware) load balancer? Select all that apply.',
            options: opts(
              'Route /api/* and /images/* to different services',
              'Spread raw TCP connections across servers',
              'Route by a cookie or header value',
              'Terminate TLS and inspect the request path',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'L4 balancers see IPs and ports only, which makes them fast but blind. Anything that depends on the URL, headers or cookies needs L7, which has to parse -- and usually decrypt -- the HTTP request.',
          },
          {
            id: 'sd.u1.l2.e5', kind: 'true_false', conceptIds: ['sd.lb'], difficulty: 'medium',
            claim: 'Adding a single load balancer in front of your servers removes every single point of failure.',
            isTrue: false,
            explanation: 'The load balancer is now the single point of failure. Production setups run balancers in redundant pairs (active-passive with a floating IP) or use a managed, multi-zone balancer.',
          },
        ]),

        chest('sd.u1.c1'),

        lesson('sd.u1.l3', 'Caching', [
          {
            id: 'sd.u1.l3.e1', kind: 'order_lines', conceptIds: ['sd.cache.aside'], difficulty: 'easy',
            prompt: 'Order the steps of a cache-aside read',
            solution: [
              'Look up the key in the cache',
              'On a miss, read from the database',
              'Write the result into the cache',
              'Return the result',
            ],
            explanation: 'In cache-aside the application owns the cache: it checks first, falls back to the database, then populates the cache so the next read hits. The cache never talks to the database itself.',
          },
          {
            id: 'sd.u1.l3.e2', kind: 'numeric', conceptIds: ['sd.cache.hit'], difficulty: 'hard',
            prompt: 'Cache hits take 1 ms and misses take 100 ms. With a 90% hit ratio, what is the average latency in ms?',
            answer: 10.9,
            tolerance: 0.05,
            unit: 'ms',
            explanation: '0.9 x 1 + 0.1 x 100 = 0.9 + 10 = 10.9 ms. Misses dominate: even at 90% hits, almost all the latency comes from the 10% of misses. Going from 90% to 99% hits cuts average latency nearly 5x.',
            hint: 'Weight each latency by how often it happens.',
          },
          {
            id: 'sd.u1.l3.e3', kind: 'match_pairs', conceptIds: ['sd.cache.write'], difficulty: 'medium',
            prompt: 'Match each write strategy to its behaviour',
            pairs: [
              { id: 'a', left: 'Write-through', right: 'Write cache and DB together; slower writes, never stale' },
              { id: 'b', left: 'Write-back', right: 'Write cache now, DB later; fast, can lose data' },
              { id: 'c', left: 'Write-around', right: 'Write DB only; cache fills on next read' },
            ],
            explanation: 'Write-back is the fastest and the riskiest: if the cache node dies before flushing, those writes are gone. That trade is acceptable for view counters and unacceptable for payments.',
          },
          {
            id: 'sd.u1.l3.e4', kind: 'choice', conceptIds: ['sd.cache.evict'], difficulty: 'easy',
            prompt: 'The cache is full. Which eviction policy removes the entry that has gone unused the longest?',
            options: opts('LRU', 'LFU', 'FIFO', 'Random'),
            correctOptionId: 'a',
            explanation: 'Least Recently Used evicts by time since last access. LFU (Least Frequently Used) evicts by access count instead, which protects items that are popular but bursty.',
          },
          {
            id: 'sd.u1.l3.e5', kind: 'true_false', conceptIds: ['sd.cache.aside'], difficulty: 'hard',
            claim: 'When a popular cache key expires, every concurrent request may miss and hit the database at once.',
            isTrue: true,
            explanation: 'This is a cache stampede, or thundering herd. Fixes include a lock so only one request rebuilds the value, serving slightly stale data while refreshing, and jittering TTLs so keys do not all expire together.',
          },
          {
            id: 'sd.u1.l3.e6', kind: 'design_build', conceptIds: ['sd.cdn', 'sd.cache.aside'], difficulty: 'medium',
            prompt: 'Users upload profile photos. Store them durably and serve them fast and cheaply worldwide. Tap the components you need.',
            palette: [C.app, C.blob, C.cdn, C.sql, C.queue, { id: 'blobdb', label: 'Images as DB BLOBs', icon: '🧱' }],
            requiredIds: ['app', 'blob', 'cdn'],
            trapIds: ['blobdb'],
            explanation: 'Images belong in object storage (S3, GCS), which is cheap, durable and built for large files, fronted by a CDN that caches them near users. Storing them as database BLOBs bloats backups and makes your most expensive tier serve your largest, dumbest bytes.',
          },
        ]),

        practice('sd.u1.p1'),

        lesson('sd.u1.l4', 'Async work', [
          {
            id: 'sd.u1.l4.e1', kind: 'design_build', conceptIds: ['sd.async'], difficulty: 'medium',
            prompt: 'After signup, send a welcome email -- without making the signup request wait for the email provider. Tap what you need.',
            palette: [C.app, C.queue, C.worker, C.search, { id: 'inline', label: 'Send email in the request', icon: '⏳' }],
            requiredIds: ['app', 'queue', 'worker'],
            trapIds: ['inline'],
            explanation: 'The app enqueues a "send welcome email" job and responds immediately; a worker pulls from the queue and talks to the slow third party. If the provider is down, jobs wait in the queue instead of signups failing.',
          },
          {
            id: 'sd.u1.l4.e2', kind: 'multi_choice', conceptIds: ['sd.async'], difficulty: 'medium',
            prompt: 'Which jobs are good candidates to move onto a queue? Select all that apply.',
            options: opts(
              'Generating a PDF report',
              'Checking the password at login',
              'Transcoding an uploaded video',
              'Sending push notifications',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'Queue work that is slow and that the user does not need the result of right now. A login check gates the response itself, so it has to happen inline.',
          },
          {
            id: 'sd.u1.l4.e3', kind: 'true_false', conceptIds: ['sd.async'], difficulty: 'hard',
            claim: 'Most message queues deliver each message exactly once, so consumers do not need to handle duplicates.',
            isTrue: false,
            explanation: 'The practical guarantee is at-least-once: a worker can crash after doing the work but before acknowledging, and the message is redelivered. Make consumers idempotent -- processing the same message twice must be harmless.',
          },
          {
            id: 'sd.u1.l4.e4', kind: 'choice', conceptIds: ['sd.async'], difficulty: 'medium',
            prompt: 'Producers enqueue 1,000 jobs/s; workers finish 800 jobs/s. What happens?',
            options: opts(
              'The queue grows without bound until something gives',
              'The queue drops 200 jobs/s automatically',
              'Producers slow down to 800 jobs/s on their own',
              'Nothing; queues absorb any imbalance',
            ),
            correctOptionId: 'a',
            explanation: 'A queue absorbs bursts, not a sustained deficit. Backlog grows by 200 jobs every second. You need more workers, back-pressure on producers, or both -- and an alert on queue depth.',
          },
        ]),

        trophy('sd.u1.t', 'Scaling Fundamentals complete'),
      ],
    }),

    // =====================================================================
    unit({
      id: 'sd.u2',
      index: 2,
      title: 'Data at Scale',
      description: 'Databases, replication, sharding and CAP',
      color: 'teal',
      nodes: [
        lesson('sd.u2.l1', 'Choosing a database', [
          {
            id: 'sd.u2.l1.e1', kind: 'match_pairs', conceptIds: ['sd.acid'], difficulty: 'medium',
            prompt: 'Match each ACID property to its meaning',
            pairs: [
              { id: 'a', left: 'Atomicity', right: 'All of the transaction happens, or none' },
              { id: 'b', left: 'Consistency', right: 'Constraints hold before and after' },
              { id: 'c', left: 'Isolation', right: 'Concurrent transactions do not interfere' },
              { id: 'd', left: 'Durability', right: 'Committed data survives a crash' },
            ],
            explanation: 'Atomicity is the one that saves you in a transfer: debit and credit either both land or both roll back. The C in ACID is about your constraints, and is a different idea from the C in CAP.',
          },
          {
            id: 'sd.u2.l1.e2', kind: 'choice', conceptIds: ['sd.sql.nosql', 'sd.acid'], difficulty: 'easy',
            prompt: 'A bank ledger must move money between accounts with no partial transfers. Best default choice?',
            options: opts(
              'A relational database with transactions',
              'A key-value cache',
              'A document store with no transactions',
              'Flat files in object storage',
            ),
            correctOptionId: 'a',
            explanation: 'Multi-row, all-or-nothing updates are exactly what relational transactions are for. Choosing a store without them means rebuilding ACID guarantees in application code, badly.',
          },
          {
            id: 'sd.u2.l1.e3', kind: 'multi_choice', conceptIds: ['sd.sql.nosql'], difficulty: 'medium',
            prompt: 'Which are genuine reasons to pick a NoSQL store over SQL? Select all that apply.',
            options: opts(
              'Massive write throughput across many machines',
              'NoSQL is always faster',
              'Highly variable, schema-less documents',
              'Simple key-based access with no joins',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: '"Always faster" is not a reason -- a well-indexed Postgres is very fast. NoSQL earns its place when you need horizontal write scale, flexible shapes, or access patterns that are only ever lookups by key.',
          },
          {
            id: 'sd.u2.l1.e4', kind: 'true_false', conceptIds: ['sd.sql.nosql'], difficulty: 'medium',
            claim: 'Relational databases cannot scale beyond a single machine.',
            isTrue: false,
            explanation: 'They scale reads with replicas and writes with sharding (Vitess, Citus), and distributed SQL databases (Spanner, CockroachDB) scale natively. It is harder than with some NoSQL stores, not impossible.',
          },
        ]),

        lesson('sd.u2.l2', 'Replication and sharding', [
          {
            id: 'sd.u2.l2.e1', kind: 'choice', conceptIds: ['sd.replication', 'sd.replication.lag'], difficulty: 'medium',
            prompt: 'A user updates their profile, then refreshes and sees the old version. Reads go to replicas. Most likely cause?',
            options: opts(
              'Replication lag: the replica has not received the write yet',
              'The write failed silently',
              'The cache is too large',
              'The load balancer is round robin',
            ),
            correctOptionId: 'a',
            explanation: 'Asynchronous replication means replicas trail the leader by milliseconds to seconds. A common fix is read-your-writes: route a user\'s reads to the leader for a short window after they write.',
          },
          {
            id: 'sd.u2.l2.e2', kind: 'true_false', conceptIds: ['sd.replication'], difficulty: 'medium',
            claim: 'Adding read replicas increases how many writes per second the database can handle.',
            isTrue: false,
            explanation: 'Every replica must still apply every write, so replicas scale reads only. To scale writes you split the data so different machines own different writes -- sharding.',
          },
          {
            id: 'sd.u2.l2.e3', kind: 'choice', conceptIds: ['sd.shard.key'], difficulty: 'hard',
            prompt: 'You shard a social app\'s posts table. Which shard key is most likely to create a hot shard?',
            options: opts('country', 'user_id', 'post_id', 'hash(user_id)'),
            correctOptionId: 'a',
            explanation: 'Country has few values and wildly uneven sizes -- one shard gets most of the traffic. A good shard key has high cardinality, spreads load evenly, and keeps data you query together on one shard.',
          },
          {
            id: 'sd.u2.l2.e4', kind: 'choice', conceptIds: ['sd.consistent.hash'], difficulty: 'hard',
            prompt: 'Keys are assigned with hash(key) % N. You grow from 4 to 5 servers. Roughly what fraction of keys move?',
            options: opts('About 20%', 'About 50%', 'About 80%', 'None'),
            correctOptionId: 'c',
            explanation: 'A key stays put only if hash % 4 equals hash % 5, which holds for about 1 in 5 keys -- so ~80% move, a cache-wide miss storm. Consistent hashing moves only ~1/N of keys when a node joins.',
            hint: 'For how many values of k is k % 4 equal to k % 5?',
          },
          {
            id: 'sd.u2.l2.e5', kind: 'multi_choice', conceptIds: ['sd.sharding'], difficulty: 'medium',
            prompt: 'Which become harder after you shard? Select all that apply.',
            options: opts(
              'Joins across shards',
              'Transactions spanning shards',
              'Single-key lookups',
              'Rebalancing when a shard fills',
            ),
            correctOptionIds: ['a', 'b', 'd'],
            explanation: 'Lookups by shard key stay fast -- that is the point. What hurts is anything spanning shards: joins become scatter-gather queries and transactions need coordination such as two-phase commit.',
          },
        ]),

        chest('sd.u2.c1'),

        lesson('sd.u2.l3', 'CAP and consistency', [
          {
            id: 'sd.u2.l3.e1', kind: 'true_false', conceptIds: ['sd.cap'], difficulty: 'hard',
            claim: 'CAP means a distributed system can freely choose any two of Consistency, Availability and Partition tolerance.',
            isTrue: false,
            explanation: 'Partitions are not optional -- networks fail. The real choice is what to do during a partition: refuse some requests to stay consistent (CP), or answer with possibly stale data to stay available (AP).',
          },
          {
            id: 'sd.u2.l3.e2', kind: 'match_pairs', conceptIds: ['sd.cap'], difficulty: 'medium',
            prompt: 'Match each system to the side it should favour during a partition',
            pairs: [
              { id: 'a', left: 'Bank balance', right: 'Consistency' },
              { id: 'b', left: 'Social media like count', right: 'Availability' },
              { id: 'c', left: 'Seat booking', right: 'Consistency' },
              { id: 'd', left: 'Product catalogue', right: 'Availability' },
            ],
            explanation: 'Ask what a wrong answer costs. A like count that is briefly off by three costs nothing; selling the same seat twice costs real money. Favour consistency where stale reads cause harm.',
          },
          {
            id: 'sd.u2.l3.e3', kind: 'rank', conceptIds: ['sd.consistency'], difficulty: 'hard',
            prompt: 'Rank these consistency models from weakest to strongest',
            axis: { low: 'Weakest', high: 'Strongest' },
            solution: ['Eventual consistency', 'Read-your-writes', 'Causal consistency', 'Linearizability'],
            explanation: 'Eventual only promises convergence someday. Read-your-writes adds "you see your own writes". Causal adds "everyone sees cause before effect". Linearizable behaves like one copy updated instantly -- the strongest, and the most expensive.',
          },
          {
            id: 'sd.u2.l3.e4', kind: 'choice', conceptIds: ['sd.consistency'], difficulty: 'medium',
            prompt: 'In a quorum system with N = 3 replicas, which setting guarantees every read sees the latest write?',
            options: opts('W = 2, R = 2', 'W = 1, R = 1', 'W = 1, R = 2', 'W = 3, R = 0'),
            correctOptionId: 'a',
            explanation: 'When W + R > N, every read quorum overlaps every write quorum in at least one replica. 2 + 2 = 4 > 3. W = 1, R = 1 is fast but can read a replica that missed the write.',
          },
        ]),

        practice('sd.u2.p1'),

        lesson('sd.u2.l4', 'Design a URL shortener', [
          {
            id: 'sd.u2.l4.e1', kind: 'design_build', conceptIds: ['sd.urlshort', 'sd.cache.aside', 'sd.lb'], difficulty: 'hard',
            prompt: 'Build the read path for short-link redirects. It is heavily read-dominated. Tap the components in request order, from the user inward.',
            palette: [C.client, C.lb, C.app, C.cache, C.sql, C.queue, C.search],
            requiredIds: ['client', 'lb', 'app', 'cache', 'sql'],
            orderedSolution: ['client', 'lb', 'app', 'cache', 'sql'],
            explanation: 'Redirects outnumber creations by 100:1 or more, so the hot path must be cheap: balancer to stateless app servers, which check a cache before the database. Most redirects never touch the database at all.',
          },
          {
            id: 'sd.u2.l4.e2', kind: 'order_lines', conceptIds: ['sd.urlshort'], difficulty: 'medium',
            prompt: 'Order what happens when someone opens a short link',
            solution: [
              'Receive GET /abc123',
              'Look up abc123 in the cache',
              'On a miss, query the database',
              'Respond with a redirect to the long URL',
            ],
            explanation: 'The response is an HTTP redirect: 301 (permanent, browsers cache it) or 302 (temporary). 302 costs more traffic, but every click reaches you, which is what lets you count them.',
          },
          {
            id: 'sd.u2.l4.e3', kind: 'choice', conceptIds: ['sd.idgen', 'sd.urlshort'], difficulty: 'medium',
            prompt: 'Short codes use 7 characters from [a-zA-Z0-9]. Roughly how many unique codes is that?',
            options: opts('About 3.5 thousand', 'About 3.5 million', 'About 3.5 trillion', 'About 3.5 quadrillion'),
            correctOptionId: 'c',
            explanation: 'That alphabet has 62 characters, and 62^7 is about 3.5 x 10^12. At 1,000 new links per second that lasts over 100 years -- which is why 7 characters is the usual choice.',
          },
          {
            id: 'sd.u2.l4.e4', kind: 'choice', conceptIds: ['sd.idgen'], difficulty: 'hard',
            prompt: 'Why might you avoid generating codes by hashing the long URL and taking the first 7 characters?',
            options: opts(
              'Different URLs can collide on the same 7 characters',
              'Hashing is too slow for web traffic',
              'Hashes cannot be encoded in base62',
              'The same URL would get different codes each time',
            ),
            correctOptionId: 'a',
            explanation: 'Truncating a hash discards the bits that made collisions unlikely, so two URLs can map to one code and you need collision checks and retries. A distributed counter or ID service, base62-encoded, is collision-free by construction.',
          },
          {
            id: 'sd.u2.l4.e5', kind: 'rank', conceptIds: ['sd.urlshort', 'sd.estimate.qps'], difficulty: 'medium',
            prompt: 'For a typical URL shortener, rank these from least to most frequent',
            axis: { low: 'Least frequent', high: 'Most frequent' },
            solution: ['Deleting a link', 'Creating a link', 'Redirecting a link'],
            explanation: 'Each link is created once and clicked many times, so redirects dwarf creations. That read-to-write ratio is the single most important input to the design: it says to optimise the read path above all.',
          },
          {
            id: 'sd.u2.l4.e6', kind: 'explain', conceptIds: ['sd.urlshort', 'sd.idgen', 'sd.cache.aside'], difficulty: 'hard',
            prompt: 'Walk me through how you would design a URL shortener like bit.ly.',
            keyPoints: [
              'Clarify scale first: reads vastly outnumber writes',
              'Generate short codes without collisions (counter or ID service, base62)',
              'Serve redirects from a cache in front of the database',
              'Choose 301 vs 302 deliberately (caching vs click analytics)',
              'Estimate storage and QPS to size the system',
            ],
            modelAnswer: 'I would start with requirements and scale: links are created rarely and clicked often, so the read path dominates. For creation, I would issue unique IDs from a counter or ID service and base62-encode them; 7 characters gives about 3.5 trillion codes with no collisions to check. Redirects hit stateless app servers behind a load balancer, which check a cache like Redis before the database, so most clicks never touch the database. I would pick 302 if we want to count every click, or 301 to let browsers cache. A quick estimate of QPS and storage tells me whether one database is enough before I reach for sharding.',
            followUp: 'How would you stop one celebrity link from overloading a single cache node?',
            explanation: 'The structure interviewers look for: requirements and scale, then the write path, then the read path, then trade-offs. Saying the read-to-write ratio out loud early shows you design from the numbers.',
          },
        ]),

        trophy('sd.u2.t', 'Data at Scale complete'),
      ],
    }),
  ],
};
