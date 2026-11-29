import type { Track } from '@devlingo/core';
import { chest, lesson, opts, practice, py, trophy, unit } from '../builders.js';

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
 * what breaks under load -- drill well as fast, repeated decisions, each one
 * explained by what actually happens on the wire.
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
    { id: 'sd.index', name: 'Database indexes' },
    { id: 'sd.replication', name: 'Replication' },
    { id: 'sd.replication.lag', name: 'Replication lag', prerequisites: ['sd.replication'] },
    { id: 'sd.sharding', name: 'Sharding' },
    { id: 'sd.shard.key', name: 'Choosing a shard key', prerequisites: ['sd.sharding'] },
    { id: 'sd.consistent.hash', name: 'Consistent hashing', prerequisites: ['sd.sharding'] },
    { id: 'sd.cap', name: 'CAP theorem' },
    { id: 'sd.consistency', name: 'Consistency models', prerequisites: ['sd.cap'] },
    { id: 'sd.urlshort', name: 'Designing a URL shortener' },
    { id: 'sd.idgen', name: 'ID generation' },
    // Unit 3: reliability
    { id: 'sd.idempotency', name: 'Idempotency', prerequisites: ['sd.async'] },
    { id: 'sd.dlq', name: 'Dead-letter queues', prerequisites: ['sd.async'] },
    { id: 'sd.timeout', name: 'Timeouts' },
    { id: 'sd.retry', name: 'Retries with backoff and jitter', prerequisites: ['sd.timeout', 'sd.idempotency'] },
    { id: 'sd.ratelimit', name: 'Rate limiting' },
    { id: 'sd.backpressure', name: 'Back-pressure and load shedding', prerequisites: ['sd.async'] },
    { id: 'sd.circuit', name: 'Circuit breakers', prerequisites: ['sd.retry'] },
    { id: 'sd.health', name: 'Health checks', prerequisites: ['sd.lb'] },
    { id: 'sd.degrade', name: 'Graceful degradation', prerequisites: ['sd.circuit'] },
    // Unit 4: design walkthroughs
    { id: 'sd.interview', name: 'Structuring a design interview' },
    { id: 'sd.websocket', name: 'WebSockets and persistent connections' },
    { id: 'sd.chat', name: 'Designing a chat app', prerequisites: ['sd.websocket'] },
    { id: 'sd.feed', name: 'News-feed fan-out', prerequisites: ['sd.cache.aside', 'sd.async'] },
    { id: 'sd.notify', name: 'Notification systems', prerequisites: ['sd.async'] },
    { id: 'sd.latency.budget', name: 'Latency budgets', prerequisites: ['sd.latency'] },
    { id: 'sd.voice', name: 'Real-time voice pipelines', prerequisites: ['sd.websocket', 'sd.latency.budget'] },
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
            id: 'sd.u1.l1.e2', kind: 'choice', conceptIds: ['sd.latency'], difficulty: 'easy',
            prompt: 'Roughly how much slower is reading main memory (RAM) than the CPU\'s L1 cache?',
            options: opts('About 2x', 'About 100x', 'About 100,000x', 'The same'),
            correctOptionId: 'b',
            explanation: 'L1 sits on the CPU core (~1 ns); RAM is a trip across the motherboard (~100 ns). It is not "about the same": that 100x gap is why cache-friendly data layouts matter. 100,000x would be 100 us, which is an SSD read, not RAM.',
          },
          {
            id: 'sd.u1.l1.e3', kind: 'numeric', conceptIds: ['sd.estimate.qps'], difficulty: 'easy',
            prompt: 'A service gets 86.4 million requests per day, spread evenly. Average requests per second?',
            answer: 1000,
            tolerance: 5,
            unit: 'QPS',
            explanation: 'A day has 86,400 seconds, so 86.4M / 86,400 = 1,000 QPS. In interviews, round a day to ~100,000 seconds: the maths stays in your head and you land within 15%.',
          },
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
            explanation: 'Roughly 1 ns, 100 ns, 100 us, 500 us, 10 ms, 150 ms. Learn the shape, not the digits: memory beats SSD by ~1000x, and a disk seek is a moving arm, so it loses even to the local network.',
          },
          {
            id: 'sd.u1.l1.e5', kind: 'true_false', conceptIds: ['sd.latency'], difficulty: 'medium',
            claim: 'Reading 1 MB from memory is faster than one round trip across the Atlantic.',
            isTrue: true,
            explanation: 'Even at a full 100 ns per byte, 1 MB would take 100 ms; real memory streams it in well under 1 ms. Crossing the ocean and back takes ~150 ms because light in fibre is only so fast. No hardware upgrade beats physics, which is why CDNs and regional servers exist.',
            flow: {
              show: 'after',
              actors: [
                { id: 'us', label: 'US user', icon: '🙋' },
                { id: 'eu', label: 'EU server', icon: '🖥️' },
              ],
              steps: [
                { from: 'us', to: 'eu', label: 'Request crosses ocean (~75 ms)' },
                { from: 'eu', to: 'eu', label: 'Reads 1 MB (<1 ms)', tone: 'ok' },
                { from: 'eu', to: 'us', label: 'Response crosses back (~75 ms)' },
              ],
              caption: 'Almost all the time is distance, not work.',
            },
          },
          {
            id: 'sd.u1.l1.e4', kind: 'numeric', conceptIds: ['sd.estimate.qps'], difficulty: 'medium',
            prompt: 'Your service averages 1,000 QPS, and evening peaks run 3x the average. What QPS must your servers be able to handle?',
            answer: 3000,
            tolerance: 0,
            unit: 'QPS',
            explanation: 'Size for the peak, not the average: 3 x 1,000 = 3,000 QPS. Traffic follows the day, so a system sized for 1,000 QPS falls over every evening, exactly when most people are using it.',
          },
          {
            id: 'sd.u1.l1.e7', kind: 'numeric', conceptIds: ['sd.latency'], difficulty: 'medium',
            prompt: 'A page makes 4 calls, one after another, to a service in another region. Each round trip is 80 ms. Minimum page latency in ms?',
            answer: 320,
            tolerance: 0,
            unit: 'ms',
            explanation: 'Sequential round trips add: 4 x 80 = 320 ms before any real work. A faster server would not help, because the time is spent travelling. Run independent calls in parallel (~80 ms total) or move the service closer.',
            flow: {
              show: 'after',
              actors: [
                { id: 'page', label: 'Page', icon: '📄' },
                { id: 'svc', label: 'Remote service', icon: '🌐' },
              ],
              steps: [
                { from: 'page', to: 'svc', label: 'Call 1: 80 ms' },
                { from: 'page', to: 'svc', label: 'Call 2: 80 ms' },
                { from: 'page', to: 'svc', label: 'Call 3: 80 ms' },
                { from: 'page', to: 'svc', label: 'Call 4: 80 ms' },
                { from: 'page', to: 'page', label: 'Total: 320 ms waiting', tone: 'bad' },
              ],
            },
          },
          {
            id: 'sd.u1.l1.e6', kind: 'numeric', conceptIds: ['sd.estimate.storage'], difficulty: 'medium',
            prompt: 'You store 1 million new 500-byte records per day. How many GB is that per year? (1 GB = 1 billion bytes.)',
            answer: 182.5,
            tolerance: 1,
            unit: 'GB',
            explanation: '1M x 500 B = 500 MB a day, x 365 = 182.5 GB a year. That fits on one machine, which is the real point: in an interview it tells you storage is not the hard part of this design.',
          },
        ], [
          'Latencies: L1 cache 1 ns, RAM 100 ns, SSD read 100 µs, datacenter round trip 0.5 ms, disk seek 10 ms, US–Europe 150 ms.',
          '1 ms = 1,000 µs (microseconds), and 1 µs = 1,000 ns (nanoseconds). Calls made one after another add their times.',
          'QPS means requests per second. A day has 86,400 seconds; round it to 100,000 for quick mental estimates.',
          'Size a system for its peak traffic, not its average.',
        ]),

        lesson('sd.u1.l2', 'Scaling out', [
          {
            id: 'sd.u1.l2.e1', kind: 'match_pairs', conceptIds: ['sd.scale.vertical'], difficulty: 'easy',
            prompt: 'Match each term to what it means',
            pairs: [
              { id: 'a', left: 'Vertical scaling', right: 'A bigger machine: simple, but capped' },
              { id: 'b', left: 'Horizontal scaling', right: 'More machines: no ceiling, more coordination' },
              { id: 'c', left: 'Single point of failure', right: 'One part whose failure stops everything' },
            ],
            explanation: 'A bigger box is often the right first move; it just has a ceiling, and it is still one machine whose failure stops everything. More boxes remove the ceiling and that single point of failure, at the price of keeping many machines in agreement.',
          },
          {
            id: 'sd.u1.l2.e7', kind: 'choice', conceptIds: ['sd.scale.vertical'], difficulty: 'easy',
            prompt: 'Your only database server sits at 70% CPU and traffic grows slowly. What is the sensible first move?',
            options: opts('Move to a bigger machine', 'Split the data across 10 machines', 'Rewrite the app in a faster language', 'Do nothing until it crashes'),
            correctOptionId: 'a',
            explanation: 'A bigger machine buys years of growth with zero code changes. Splitting the data first is tempting because it sounds scalable, but queries that span machines and moving data around are costs you do not need yet. A rewrite is months of work for an unknown gain. Scale out when you approach the ceiling.',
          },
          {
            id: 'sd.u1.l2.e2', kind: 'choice', conceptIds: ['sd.stateless'], difficulty: 'medium',
            prompt: 'Why should app servers behind a load balancer keep no session data (who is logged in, what is in the cart) in their own memory?',
            options: opts(
              'So any server can handle any request',
              'Because stateless code runs faster',
              'So the load balancer can cache responses',
              'Because databases cannot store sessions',
            ),
            correctOptionId: 'a',
            explanation: 'If a session lives in one server\'s memory, that user is tied to that server and loses everything when it dies. Put sessions in a shared store like Redis and servers become interchangeable. Speed has nothing to do with it.',
            flow: {
              show: 'after',
              actors: [
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'lb', label: 'Load balancer', icon: '⚖️' },
                { id: 'srv', label: 'Any server', icon: '🖥️' },
                { id: 'redis', label: 'Session store', icon: '⚡' },
              ],
              steps: [
                { from: 'user', to: 'lb', label: 'Request with session id' },
                { from: 'lb', to: 'srv', label: 'Routes to any server' },
                { from: 'srv', to: 'redis', label: 'Load session by id' },
                { from: 'redis', to: 'srv', label: 'Session data', tone: 'ok' },
                { from: 'srv', to: 'user', label: 'Response', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u1.l2.e6', kind: 'choice', conceptIds: ['sd.stateless', 'sd.lb'], difficulty: 'medium',
            prompt: 'The load balancer pins each user to one server, which keeps sessions in memory. Server A crashes. What happens to its users?',
            options: opts(
              'They lose their sessions and are logged out',
              'The balancer copies their sessions elsewhere',
              'Nothing; another server has a copy',
              'Their requests wait until A restarts',
            ),
            correctOptionId: 'a',
            explanation: 'Sticky sessions hide state rather than removing it. The balancer reroutes the users, but their session data died with A. The balancer only forwards traffic; it never sees or copies what is in a server\'s memory.',
            flow: {
              show: 'before',
              actors: [
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'lb', label: 'Load balancer', icon: '⚖️' },
                { id: 'a', label: 'Server A', icon: '🖥️' },
              ],
              steps: [
                { from: 'user', to: 'lb', label: 'Request' },
                { from: 'lb', to: 'a', label: 'Always to Server A' },
                { from: 'a', to: 'a', label: 'Crashes', tone: 'bad' },
              ],
            },
          },
          {
            id: 'sd.u1.l2.e5', kind: 'true_false', conceptIds: ['sd.lb'], difficulty: 'medium',
            claim: 'Putting one load balancer in front of your servers removes every single point of failure.',
            isTrue: false,
            explanation: 'The load balancer itself is now the single point of failure. Production setups run balancers in redundant pairs that share a floating IP, or use a managed balancer spread across zones.',
          },
          {
            id: 'sd.u1.l2.e3', kind: 'match_pairs', conceptIds: ['sd.lb.algo'], difficulty: 'medium',
            prompt: 'Match each balancing algorithm to when it fits best',
            pairs: [
              { id: 'a', left: 'Round robin', right: 'Similar servers, similar requests' },
              { id: 'b', left: 'Least connections', right: 'Requests vary a lot in duration' },
              { id: 'c', left: 'Consistent hashing', right: 'Same key should hit the same server' },
              { id: 'd', left: 'Weighted', right: 'Servers have different capacity' },
            ],
            explanation: 'Round robin ignores load, which is fine when every request costs the same. When some take 10 ms and others 10 s, round robin keeps feeding a server already stuck on slow ones; least connections notices and steers away.',
          },
          {
            id: 'sd.u1.l2.e4', kind: 'multi_choice', conceptIds: ['sd.lb.l4l7'], difficulty: 'hard',
            prompt: 'Which of these need a Layer 7 (HTTP-aware) load balancer? Select all that apply.',
            options: opts(
              'Send /api and /images to different services',
              'Spread raw TCP connections across servers',
              'Route by a cookie or header',
              'Decrypt HTTPS traffic and read the path',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'An L4 balancer sees only IP addresses and ports, which makes it fast but blind to content. Anything that depends on the URL path, headers or cookies needs L7, which must decrypt and parse the HTTP request. Spreading raw TCP (network) connections is plain L4 work.',
          },
        ], [
          'Vertical scaling moves to a bigger machine: simple, but capped. Horizontal scaling adds machines behind a load balancer, which spreads requests across them.',
          'Session data (who is logged in, what is in the cart) can sit in one server\'s memory or in a shared store like Redis.',
          'Balancing rules: round robin takes servers in turn; least connections picks the least busy; hashing always sends the same key to the same server.',
          'A Layer 4 balancer sees only IP addresses and ports. A Layer 7 balancer reads the HTTP request: path, headers and cookies.',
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
            explanation: 'In cache-aside the application owns the cache: check it first, fall back to the database, then fill the cache so the next read hits. The cache never talks to the database itself.',
            flow: {
              show: 'after',
              actors: [
                { id: 'app', label: 'App', icon: '🖥️' },
                { id: 'cache', label: 'Cache', icon: '⚡' },
                { id: 'db', label: 'Database', icon: '🗄️' },
              ],
              steps: [
                { from: 'app', to: 'cache', label: 'GET user:42' },
                { from: 'cache', to: 'app', label: 'Miss', tone: 'bad' },
                { from: 'app', to: 'db', label: 'SELECT user 42' },
                { from: 'db', to: 'app', label: 'Row', tone: 'ok' },
                { from: 'app', to: 'cache', label: 'SET user:42 with TTL' },
              ],
            },
          },
          {
            id: 'sd.u1.l3.e7', kind: 'choice', conceptIds: ['sd.cache.aside'], difficulty: 'medium',
            prompt: 'With cache-aside, a user renames themselves and you update the database. What should you do with the cached copy?',
            options: opts('Delete the cached key', 'Nothing; the TTL will expire it', 'Update the cache before the database', 'Clear the whole cache'),
            correctOptionId: 'a',
            explanation: 'Deleting the key makes the next read fetch the fresh row. Waiting for the TTL serves the old name until it expires. Writing the cache first is worse: if the database write fails, the cache shows a name that never existed.',
          },
          {
            id: 'sd.u1.l3.e4', kind: 'choice', conceptIds: ['sd.cache.evict'], difficulty: 'easy',
            prompt: 'The cache is full. Which eviction policy removes the entry that has gone unused the longest?',
            options: opts('LRU', 'LFU', 'FIFO', 'Random'),
            correctOptionId: 'a',
            explanation: 'Least Recently Used evicts by time since last access. LFU (Least Frequently Used) evicts by how often an item is used, and FIFO by when it was added, even if it is read every second.',
          },
          {
            id: 'sd.u1.l3.e3', kind: 'match_pairs', conceptIds: ['sd.cache.write'], difficulty: 'medium',
            prompt: 'Match each write strategy to its behaviour',
            pairs: [
              { id: 'a', left: 'Write-through', right: 'Cache and DB together; slower, never stale' },
              { id: 'b', left: 'Write-back', right: 'Cache now, DB later; fast, can lose data' },
              { id: 'c', left: 'Write-around', right: 'DB only; cache fills on the next read' },
            ],
            explanation: 'Write-back is fastest and riskiest: if the cache node dies before flushing, those writes are gone. That is fine for view counters and unacceptable for payments.',
          },
          {
            id: 'sd.u1.l3.e6', kind: 'design_build', conceptIds: ['sd.cdn', 'sd.cache.aside'], difficulty: 'medium',
            prompt: 'Users upload profile photos through your app. Store the image files durably and serve them fast and cheaply worldwide. Tap the components you need.',
            palette: [C.app, C.blob, C.cdn, C.search, C.queue, { id: 'blobdb', label: 'Images inside the database', icon: '🧱' }],
            requiredIds: ['app', 'blob', 'cdn'],
            trapIds: ['blobdb'],
            explanation: 'The app takes the upload, object storage keeps the file cheaply and durably, and a CDN caches it near viewers. Putting images in the database feels simpler, but it bloats backups and makes your priciest tier serve your largest bytes. Nothing here needs searching or background jobs.',
            flow: {
              show: 'after',
              actors: [
                { id: 'user', label: 'Viewer', icon: '🙋' },
                { id: 'cdn', label: 'CDN edge', icon: '🌍' },
                { id: 'blob', label: 'Object storage', icon: '🪣' },
              ],
              steps: [
                { from: 'user', to: 'cdn', label: 'GET photo.jpg' },
                { from: 'cdn', to: 'blob', label: 'First miss: fetch once' },
                { from: 'blob', to: 'cdn', label: 'Photo bytes' },
                { from: 'cdn', to: 'user', label: 'Served from nearby edge', tone: 'ok' },
              ],
              caption: 'Every later viewer in that region is served by the edge.',
            },
          },
          {
            id: 'sd.u1.l3.e2', kind: 'numeric', conceptIds: ['sd.cache.hit'], difficulty: 'hard',
            prompt: 'Cache hits take 1 ms and misses take 100 ms. 90% of reads are hits. What is the average read latency in ms?',
            answer: 10.9,
            tolerance: 0.05,
            unit: 'ms',
            explanation: '0.9 x 1 + 0.1 x 100 = 10.9 ms. The 10% of misses cause over 90% of the latency, so going from 90% to 99% hits cuts the average about 5x. Hit ratio matters far more than how fast a hit is.',
            hint: 'Weight each latency by how often it happens.',
          },
          {
            id: 'sd.u1.l3.e5', kind: 'choice', conceptIds: ['sd.cache.aside'], difficulty: 'hard',
            prompt: 'A hot cache key expires and 1,000 requests miss at once, flooding the database. Best fix?',
            options: opts(
              'Let one request rebuild it; others wait or get stale data',
              'Buy a bigger cache',
              'Shorten the TTL',
              'Switch to LFU eviction',
            ),
            correctOptionId: 'a',
            explanation: 'This is a cache stampede: every miss goes to the database at once. A lock lets one request rebuild while the rest wait or briefly get the old value. A bigger cache or new eviction policy does nothing, because the key expired rather than being evicted.',
            flow: {
              show: 'before',
              actors: [
                { id: 'users', label: 'Users', icon: '👥' },
                { id: 'app', label: 'App', icon: '🖥️' },
                { id: 'cache', label: 'Cache', icon: '⚡' },
                { id: 'db', label: 'Database', icon: '🗄️' },
              ],
              steps: [
                { from: 'cache', to: 'cache', label: 'Hot key expires' },
                { from: 'users', to: 'app', label: '1,000 requests arrive' },
                { from: 'app', to: 'cache', label: '1,000 lookups miss', tone: 'bad' },
                { from: 'app', to: 'db', label: '1,000 identical queries', tone: 'bad' },
              ],
            },
          },
        ], [
          'Cache-aside: the app checks the cache first; on a miss it reads the database, then stores the result with a TTL (expiry time).',
          'A full cache evicts entries: LRU drops the least recently used, LFU the least often used, FIFO the oldest added.',
          'Write-through writes cache and database together. Write-back writes the cache now, the database later. Write-around writes only the database.',
          'A CDN keeps copies of files on servers near users. Object storage keeps big files, like photos, cheaply and durably.',
        ]),

        practice('sd.u1.p1'),

        lesson('sd.u1.l4', 'Async work', [
          {
            id: 'sd.u1.l4.e2', kind: 'multi_choice', conceptIds: ['sd.async'], difficulty: 'easy',
            prompt: 'Which jobs are good candidates to move onto a queue? Select all that apply.',
            options: opts(
              'Generating a PDF report',
              'Checking the password at login',
              'Transcoding an uploaded video',
              'Sending push notifications',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'Queue work that is slow and whose result the user does not need right now. The password check decides the login response itself, so the user has to wait for it anyway.',
          },
          {
            id: 'sd.u1.l4.e1', kind: 'design_build', conceptIds: ['sd.async'], difficulty: 'medium',
            prompt: 'After signup, send a welcome email without making the signup wait for the email provider. Tap what you need.',
            palette: [C.app, C.queue, C.worker, C.search, { id: 'inline', label: 'Send email in the request', icon: '⏳' }],
            requiredIds: ['app', 'queue', 'worker'],
            trapIds: ['inline'],
            explanation: 'The app drops a job on the queue and answers at once; a worker deals with the slow provider. Sending inline ties signup to the provider: if it is slow, signups are slow, and if it is down, signups fail.',
            flow: {
              show: 'after',
              actors: [
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'app', label: 'App', icon: '🖥️' },
                { id: 'queue', label: 'Queue', icon: '📬' },
                { id: 'worker', label: 'Worker', icon: '⚙️' },
              ],
              steps: [
                { from: 'user', to: 'app', label: 'Sign up' },
                { from: 'app', to: 'queue', label: 'Enqueue welcome email' },
                { from: 'app', to: 'user', label: 'Done! (instantly)', tone: 'ok', together: true },
                { from: 'queue', to: 'worker', label: 'Worker pulls job' },
                { from: 'worker', to: 'worker', label: 'Calls email provider' },
              ],
            },
          },
          {
            id: 'sd.u1.l4.e5', kind: 'numeric', conceptIds: ['sd.async', 'sd.estimate.qps'], difficulty: 'medium',
            prompt: 'Jobs arrive at 1,000 per second. One worker finishes 50 per second. How many workers do you need, at minimum, to keep up?',
            answer: 20,
            tolerance: 0,
            unit: 'workers',
            explanation: '1,000 / 50 = 20 workers just to break even. In practice you add headroom for peaks and for workers that crash, because at exactly 20 any hiccup starts a backlog that never drains.',
          },
          {
            id: 'sd.u1.l4.e4', kind: 'choice', conceptIds: ['sd.async', 'sd.backpressure'], difficulty: 'medium',
            prompt: 'Producers enqueue 1,000 jobs/s; workers finish 800 jobs/s. What happens?',
            options: opts(
              'The queue grows until something gives',
              'The queue drops 200 jobs/s by itself',
              'Producers slow down on their own',
              'Nothing; queues absorb any imbalance',
            ),
            correctOptionId: 'a',
            explanation: 'A queue absorbs bursts, not a lasting shortfall: the backlog grows by 200 jobs every second. Queues do not drop or throttle by themselves, so you need more workers, back-pressure on producers, and an alert on queue depth.',
          },
          {
            id: 'sd.u1.l4.e6', kind: 'choice', conceptIds: ['sd.async'], difficulty: 'medium',
            prompt: 'An "order placed" event must reach billing, email and analytics, each working on its own. Which setup?',
            options: opts(
              'A topic, with one subscription per service',
              'One shared queue all three read from',
              'Billing calls the other two directly',
              'A database table they each poll',
            ),
            correctOptionId: 'a',
            explanation: 'On a shared queue each message goes to only one consumer, so two of the three services would miss every order. Publish-subscribe gives each service its own copy, and a slow analytics service never holds up billing.',
            flow: {
              show: 'after',
              actors: [
                { id: 'orders', label: 'Orders', icon: '🛒' },
                { id: 'topic', label: 'Topic', icon: '📣' },
                { id: 'billing', label: 'Billing', icon: '💳' },
                { id: 'email', label: 'Email', icon: '✉️' },
              ],
              steps: [
                { from: 'orders', to: 'topic', label: 'Publish OrderPlaced' },
                { from: 'topic', to: 'billing', label: 'Copy for billing', tone: 'ok' },
                { from: 'topic', to: 'email', label: 'Copy for email', tone: 'ok', together: true },
              ],
              caption: 'Analytics gets its own copy too.',
            },
          },
          {
            id: 'sd.u1.l4.e3', kind: 'true_false', conceptIds: ['sd.async'], difficulty: 'hard',
            claim: 'Most message queues deliver each message exactly once, so consumers never see duplicates.',
            isTrue: false,
            explanation: 'The practical guarantee is at-least-once. A worker can finish the work and crash before acknowledging, so the queue delivers the message again. Consumers must be idempotent: handling a message twice has to be harmless.',
            flow: {
              show: 'after',
              actors: [
                { id: 'queue', label: 'Queue', icon: '📬' },
                { id: 'worker', label: 'Worker', icon: '⚙️' },
              ],
              steps: [
                { from: 'queue', to: 'worker', label: 'Deliver message' },
                { from: 'worker', to: 'worker', label: 'Does the work', tone: 'ok' },
                { from: 'worker', to: 'worker', label: 'Crashes before acknowledging', tone: 'bad' },
                { from: 'queue', to: 'worker', label: 'Delivers it again' },
              ],
            },
          },
        ], [
          'A message queue holds jobs. The app adds a job and replies at once; workers take jobs off and do the slow part later.',
          'Workers needed = jobs arriving per second ÷ jobs one worker finishes per second.',
          'Each queue message goes to one worker. A topic (publish-subscribe) gives every subscribing service its own copy.',
          'A worker acknowledges a message once finished. If it crashes before acknowledging, the queue delivers that message again.',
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
            id: 'sd.u2.l1.e2', kind: 'choice', conceptIds: ['sd.sql.nosql', 'sd.acid'], difficulty: 'easy',
            prompt: 'A bank ledger moves money between accounts and must never record half a transfer. Best default choice?',
            options: opts(
              'A relational database with transactions',
              'A key-value cache',
              'A document store without transactions',
              'Files in object storage',
            ),
            correctOptionId: 'a',
            explanation: 'Debiting one row and crediting another as a single all-or-nothing step is exactly what transactions are for. A store without them forces you to rebuild that guarantee in app code, and that is where money goes missing.',
          },
          {
            id: 'sd.u2.l1.e1', kind: 'match_pairs', conceptIds: ['sd.acid'], difficulty: 'medium',
            prompt: 'Match each ACID property to its meaning',
            pairs: [
              { id: 'a', left: 'Atomicity', right: 'All of the transaction happens, or none' },
              { id: 'b', left: 'Consistency', right: 'Constraints hold before and after' },
              { id: 'c', left: 'Isolation', right: 'Concurrent transactions do not interfere' },
              { id: 'd', left: 'Durability', right: 'Committed data survives a crash' },
            ],
            explanation: 'Atomicity saves a transfer: debit and credit both land or both roll back. The C in ACID is about your own rules, such as "balance is never negative", and has nothing to do with the C in CAP.',
          },
          {
            id: 'sd.u2.l1.e5', kind: 'choice', conceptIds: ['sd.acid'], difficulty: 'medium',
            prompt: 'Two buyers both read "1 in stock" and both complete checkout. Which ACID property was too weak here?',
            options: opts('Isolation', 'Atomicity', 'Durability', 'Consistency of the schema'),
            correctOptionId: 'a',
            explanation: 'Each checkout succeeded on its own, so atomicity held; they just saw each other\'s world too late. That is an isolation problem. Lock the row (SELECT ... FOR UPDATE) or write "UPDATE ... SET stock = stock - 1 WHERE stock > 0" and check one row changed.',
            flow: {
              show: 'before',
              actors: [
                { id: 'a', label: 'Buyer A', icon: '🙋' },
                { id: 'b', label: 'Buyer B', icon: '🙋‍♂️' },
                { id: 'db', label: 'Database', icon: '🗄️' },
              ],
              steps: [
                { from: 'a', to: 'db', label: 'Read stock = 1' },
                { from: 'b', to: 'db', label: 'Read stock = 1', together: true },
                { from: 'a', to: 'db', label: 'Write stock = 0' },
                { from: 'b', to: 'db', label: 'Write stock = 0' },
                { from: 'db', to: 'db', label: 'Two sold, one item', tone: 'bad' },
              ],
            },
          },
          {
            id: 'sd.u2.l1.e6', kind: 'choice', conceptIds: ['sd.index'], difficulty: 'medium',
            prompt: 'This query on a 50-million-row table takes 4 seconds. What is the first fix?',
            code: { language: 'sql', source: 'SELECT * FROM orders WHERE customer_id = 42;' },
            options: opts('Add an index on customer_id', 'Add read replicas', 'Shard the table', 'Move to a NoSQL store'),
            correctOptionId: 'a',
            explanation: 'Without an index the database reads all 50M rows to find a handful. An index lets it jump straight to them, often in milliseconds. Replicas only run the same full scan on more machines, and sharding is a huge change for a missing index.',
          },
          {
            id: 'sd.u2.l1.e7', kind: 'true_false', conceptIds: ['sd.index'], difficulty: 'medium',
            claim: 'Adding more indexes to a table makes inserts slower.',
            isTrue: true,
            explanation: 'Every insert must also update every index on the table, and each index takes disk and memory. So you index the columns you actually filter or join on, not every column "just in case".',
          },
          {
            id: 'sd.u2.l1.e3', kind: 'multi_choice', conceptIds: ['sd.sql.nosql'], difficulty: 'medium',
            prompt: 'Which are genuine reasons to pick a NoSQL store over SQL? Select all that apply.',
            options: opts(
              'Huge write volume across many machines',
              'NoSQL is always faster',
              'Records with very different shapes',
              'Only ever looked up by key, no joins',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: '"Always faster" is a myth: a well-indexed Postgres is very fast. NoSQL earns its place when you need to spread writes across many machines, store very different shapes, or only ever look things up by key.',
          },
          {
            id: 'sd.u2.l1.e4', kind: 'true_false', conceptIds: ['sd.sql.nosql'], difficulty: 'medium',
            claim: 'Relational databases cannot scale beyond a single machine.',
            isTrue: false,
            explanation: 'They scale reads with replicas and writes with sharding layers, and distributed SQL databases scale out natively. It takes more work than with some NoSQL stores, but it is far from impossible.',
          },
        ], [
          'A transaction groups several writes so that all of them happen or none do. Relational (SQL) databases provide transactions.',
          'ACID: Atomic (all or nothing), Consistent (your rules hold), Isolated (simultaneous transactions do not interfere), Durable (committed data survives crashes).',
          'An index lets the database jump to matching rows instead of reading every row, but every insert must update each index.',
          'NoSQL stores drop joins and fixed tables to spread easily across machines and hold differently shaped records. SQL can spread too, with effort.',
        ]),

        lesson('sd.u2.l2', 'Replication and sharding', [
          {
            id: 'sd.u2.l2.e2', kind: 'true_false', conceptIds: ['sd.replication'], difficulty: 'easy',
            claim: 'Adding read replicas increases how many writes per second the database can handle.',
            isTrue: false,
            explanation: 'Every replica must still apply every write, so replicas only add read capacity. To scale writes you split the data so different machines own different writes, which is sharding.',
          },
          {
            id: 'sd.u2.l2.e1', kind: 'choice', conceptIds: ['sd.replication', 'sd.replication.lag'], difficulty: 'medium',
            prompt: 'A user saves their profile, refreshes, and sees the old version. Reads go to replicas. Most likely cause?',
            options: opts(
              'Replication lag: the replica lacks the write',
              'The write failed silently',
              'The cache is too large',
              'The load balancer uses round robin',
            ),
            correctOptionId: 'a',
            explanation: 'Replicas copy the leader asynchronously, trailing by milliseconds to seconds. The write did succeed; the replica just has not heard yet. A common fix is read-your-writes: send a user\'s reads to the leader for a short while after they write.',
            flow: {
              show: 'after',
              actors: [
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'leader', label: 'Leader', icon: '👑' },
                { id: 'replica', label: 'Replica', icon: '🗄️' },
              ],
              steps: [
                { from: 'user', to: 'leader', label: 'Save profile' },
                { from: 'leader', to: 'user', label: 'OK', tone: 'ok' },
                { from: 'user', to: 'replica', label: 'Read profile' },
                { from: 'replica', to: 'user', label: 'Old version', tone: 'bad' },
                { from: 'leader', to: 'replica', label: 'Write arrives late' },
              ],
            },
          },
          {
            id: 'sd.u2.l2.e6', kind: 'choice', conceptIds: ['sd.replication'], difficulty: 'hard',
            prompt: 'The leader dies and a replica is promoted. Replication was asynchronous. What can be lost?',
            options: opts(
              'Writes the leader confirmed but had not yet copied',
              'Nothing; replicas hold every write',
              'Only writes still in progress',
              'The whole database',
            ),
            correctOptionId: 'a',
            explanation: 'Async means the leader says OK before replicas have the data. If it dies in that gap, the new leader never saw those writes, even though clients were told they succeeded. Synchronous replication to at least one replica closes the gap, at the cost of slower writes.',
            flow: {
              show: 'after',
              actors: [
                { id: 'client', label: 'Client', icon: '💻' },
                { id: 'leader', label: 'Leader', icon: '👑' },
                { id: 'replica', label: 'Replica', icon: '🗄️' },
              ],
              steps: [
                { from: 'client', to: 'leader', label: 'Write' },
                { from: 'leader', to: 'client', label: 'OK', tone: 'ok' },
                { from: 'leader', to: 'leader', label: 'Crashes before copying', tone: 'bad' },
                { from: 'replica', to: 'replica', label: 'Promoted to leader' },
                { from: 'client', to: 'replica', label: 'Read: write is gone', tone: 'bad' },
              ],
            },
          },
          {
            id: 'sd.u2.l2.e5', kind: 'multi_choice', conceptIds: ['sd.sharding'], difficulty: 'medium',
            prompt: 'Which problems does sharding bring? Select all that apply.',
            options: opts(
              'Joins across shards',
              'Transactions spanning shards',
              'Slow lookups by the shard key',
              'Moving data when a shard fills up',
            ),
            correctOptionIds: ['a', 'b', 'd'],
            explanation: 'Lookups by shard key stay fast; the key says exactly which shard to ask, which is the point of sharding. What hurts is anything that spans shards: a join must ask every shard and merge, a cross-shard transaction needs a coordination protocol such as two-phase commit, and a full shard means copying data to a new machine.',
          },
          {
            id: 'sd.u2.l2.e3', kind: 'choice', conceptIds: ['sd.shard.key'], difficulty: 'hard',
            prompt: 'You shard a social app\'s posts table by hashing a shard key. Which key most likely leaves one shard overloaded?',
            options: opts('country', 'user_id', 'post_id'),
            correctOptionId: 'a',
            explanation: 'Country has only about 200 values with wildly uneven sizes: every post from the largest country lands on one shard, however good the hash. user_id and post_id have millions of values, so hashing spreads them evenly. user_id is a common choice because it also keeps one person\'s posts together.',
          },
          {
            id: 'sd.u2.l2.e4', kind: 'choice', conceptIds: ['sd.consistent.hash'], difficulty: 'hard',
            prompt: 'Each key goes to server hash(key) % N, the remainder after dividing the hash by N servers. You grow from 4 to 5 servers. Roughly what fraction of keys move?',
            options: opts('About 20%', 'About 50%', 'About 80%', 'None'),
            correctOptionId: 'c',
            explanation: 'A key stays only if hash % 4 equals hash % 5. In every run of 20 hashes that holds for 4 (0, 1, 2, 3), so 1 in 5 stay and ~80% move. It is not the 20% you might guess, which is how much the new server should take. For a cache that is a near-total miss storm; consistent hashing moves only ~1/N.',
            hint: 'For how many values of k is k % 4 equal to k % 5?',
          },
          {
            id: 'sd.u2.l2.e7', kind: 'choice', conceptIds: ['sd.consistent.hash'], difficulty: 'hard',
            prompt: 'Why does a consistent-hashing ring place each server at many points ("virtual nodes") instead of just one?',
            options: opts(
              'To spread keys evenly and share a lost server\'s load',
              'To store extra copies of each key',
              'To make hashing faster',
              'To encrypt the keys',
            ),
            correctOptionId: 'a',
            explanation: 'With one point each, servers get uneven arcs of the ring, and a dead server dumps its whole arc on one neighbour. Many small points even out the arcs and scatter a failed server\'s keys across all the others. Copies are replication, a separate idea.',
          },
        ], [
          'Replication copies a leader database to replicas. The leader takes every write; replicas serve reads, and each must apply every write too.',
          'Replication is usually asynchronous: the leader confirms a write before replicas have copied it, so replicas can lag seconds behind.',
          'Sharding splits data across machines by a shard key. A good key has many values and spreads traffic evenly.',
          'Consistent hashing puts servers and keys on a ring; each key belongs to the next server clockwise, so adding a server moves few keys.',
        ]),

        chest('sd.u2.c1'),

        lesson('sd.u2.l3', 'CAP and consistency', [
          {
            id: 'sd.u2.l3.e5', kind: 'choice', conceptIds: ['sd.cap'], difficulty: 'easy',
            prompt: 'The link between two datacenters fails. Each still accepts bookings. Two people book seat 12A, one on each side. What goes wrong?',
            options: opts('The seat is sold twice', 'Both bookings fail', 'One booking waits safely', 'Nothing; they merge cleanly'),
            correctOptionId: 'a',
            explanation: 'Neither side can see the other, so both say yes. Staying available during a partition means accepting conflicting writes. To prevent it, one side must refuse bookings until the link is back: that is choosing consistency over availability.',
            flow: {
              show: 'before',
              actors: [
                { id: 'alice', label: 'Alice', icon: '🙋' },
                { id: 'east', label: 'East DC', icon: '🏢' },
                { id: 'west', label: 'West DC', icon: '🏢' },
                { id: 'bob', label: 'Bob', icon: '🙋‍♂️' },
              ],
              steps: [
                { from: 'east', to: 'west', label: 'Link goes down', tone: 'bad' },
                { from: 'alice', to: 'east', label: 'Book seat 12A' },
                { from: 'bob', to: 'west', label: 'Book seat 12A', together: true },
              ],
            },
          },
          {
            id: 'sd.u2.l3.e1', kind: 'true_false', conceptIds: ['sd.cap'], difficulty: 'medium',
            claim: 'CAP means a distributed system can freely pick any two of Consistency, Availability and Partition tolerance.',
            isTrue: false,
            explanation: 'Partitions are not optional; networks fail. The real choice is what to do during one: refuse some requests to stay consistent (CP), or answer with possibly stale data to stay available (AP).',
          },
          {
            id: 'sd.u2.l3.e2', kind: 'match_pairs', conceptIds: ['sd.cap'], difficulty: 'medium',
            prompt: 'Match each feature to the side it should favour during a partition',
            pairs: [
              { id: 'a', left: 'Bank balance', right: 'Consistency' },
              { id: 'b', left: 'Like count', right: 'Availability' },
              { id: 'c', left: 'Seat booking', right: 'Consistency' },
              { id: 'd', left: 'Product catalogue', right: 'Availability' },
            ],
            explanation: 'Ask what a wrong answer costs. A like count off by three for a minute costs nothing; selling one seat twice costs money and trust. Favour consistency where a stale read causes harm.',
          },
          {
            id: 'sd.u2.l3.e4', kind: 'choice', conceptIds: ['sd.consistency'], difficulty: 'medium',
            prompt: 'A quorum system has N = 3 replicas. Which setting guarantees every read sees the latest write?',
            options: opts('W = 2, R = 2', 'W = 1, R = 1', 'W = 1, R = 2', 'W = 3, R = 0'),
            correctOptionId: 'a',
            explanation: 'When W + R > N, any read group overlaps any write group in at least one replica, which has the new value. 2 + 2 = 4 > 3. W = 1, R = 1 is fast but can read only replicas that missed the write.',
            flow: {
              show: 'after',
              actors: [
                { id: 'client', label: 'Client', icon: '💻' },
                { id: 'r1', label: 'Replica 1', icon: '🗄️' },
                { id: 'r2', label: 'Replica 2', icon: '🗄️' },
                { id: 'r3', label: 'Replica 3', icon: '🗄️' },
              ],
              steps: [
                { from: 'client', to: 'r1', label: 'Write v2' },
                { from: 'client', to: 'r2', label: 'Write v2', together: true },
                { from: 'client', to: 'r2', label: 'Read: v2', tone: 'ok' },
                { from: 'client', to: 'r3', label: 'Read: v1', together: true },
                { from: 'client', to: 'client', label: 'Newest version wins', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u2.l3.e6', kind: 'numeric', conceptIds: ['sd.consistency'], difficulty: 'hard',
            prompt: 'N = 5 replicas, and each write waits for W = 3 of them. What is the smallest R that guarantees reading the latest write?',
            answer: 3,
            tolerance: 0,
            explanation: 'You need W + R > N, so R > 2, and the smallest is 3. With R = 2, a read could pick exactly the two replicas the write skipped. Lowering W speeds up writes but forces R up, so you trade write speed for read speed.',
          },
          {
            id: 'sd.u2.l3.e3', kind: 'rank', conceptIds: ['sd.consistency'], difficulty: 'hard',
            prompt: 'Rank these consistency models from weakest to strongest',
            axis: { low: 'Weakest', high: 'Strongest' },
            solution: ['Eventual consistency', 'Read-your-writes', 'Causal consistency', 'Linearizability'],
            explanation: 'Eventual only promises copies agree someday. Read-your-writes adds "you see your own changes". Causal adds "everyone sees a cause before its effect". Linearizable acts like one copy updated instantly: the strongest, and the costliest.',
          },
        ], [
          'A partition is a network break that stops machines reaching each other. Networks do fail, so distributed systems must handle partitions.',
          'During a partition, each side either refuses requests to stay consistent, or keeps answering with possibly stale data to stay available.',
          'Writes wait for W of N copies; reads ask R copies. If W + R > N, every read reaches the newest write.',
          'Consistency models, weakest first: eventual (copies agree someday), read-your-writes (you see your changes), causal (causes before effects), linearizable (like one copy).',
        ]),

        practice('sd.u2.p1'),

        lesson('sd.u2.l4', 'Design a URL shortener', [
          {
            id: 'sd.u2.l4.e5', kind: 'rank', conceptIds: ['sd.urlshort', 'sd.estimate.qps'], difficulty: 'easy',
            prompt: 'For a typical URL shortener, rank these from least to most frequent',
            axis: { low: 'Least frequent', high: 'Most frequent' },
            solution: ['Deleting a link', 'Creating a link', 'Redirecting a link'],
            explanation: 'Each link is created once and clicked many times. That read-to-write ratio is the most important input to the design: it says to make the read path cheap above everything else.',
          },
          {
            id: 'sd.u2.l4.e3', kind: 'choice', conceptIds: ['sd.idgen', 'sd.urlshort'], difficulty: 'medium',
            prompt: 'Short codes use 7 characters from a-z, A-Z and 0-9. Roughly how many unique codes is that?',
            options: opts('About 3.5 thousand', 'About 3.5 million', 'About 3.5 trillion', 'About 3.5 quadrillion'),
            correctOptionId: 'c',
            explanation: 'That is 62 characters per position, and 62^7 is about 3.5 x 10^12. At 1,000 new links a second, that lasts over 100 years, which is why 7 characters is the usual choice.',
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
            explanation: 'The answer is an HTTP redirect. 301 (permanent) lets browsers remember it and skip you next time; 302 (temporary) sends every click back to you, which costs traffic but lets you count clicks.',
            flow: {
              show: 'after',
              actors: [
                { id: 'user', label: 'Browser', icon: '🌐' },
                { id: 'app', label: 'App', icon: '🖥️' },
                { id: 'cache', label: 'Cache', icon: '⚡' },
                { id: 'db', label: 'Database', icon: '🗄️' },
              ],
              steps: [
                { from: 'user', to: 'app', label: 'GET /abc123' },
                { from: 'app', to: 'cache', label: 'Look up abc123' },
                { from: 'cache', to: 'app', label: 'Miss', tone: 'bad' },
                { from: 'app', to: 'db', label: 'Query abc123' },
                { from: 'app', to: 'user', label: '302 to long URL', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u2.l4.e1', kind: 'design_build', conceptIds: ['sd.urlshort', 'sd.cache.aside', 'sd.lb'], difficulty: 'hard',
            prompt: 'Build the read path for short-link redirects, which vastly outnumber creations. Tap the components in request order, from the user inward.',
            palette: [C.client, C.lb, C.app, C.cache, C.sql, C.queue, C.search],
            requiredIds: ['client', 'lb', 'app', 'cache', 'sql'],
            orderedSolution: ['client', 'lb', 'app', 'cache', 'sql'],
            explanation: 'Redirects outnumber creations 100 to 1 or more, so the hot path must be cheap: a balancer, stateless app servers, then a cache before the database. A queue or search index adds nothing to a simple key lookup.',
          },
          {
            id: 'sd.u2.l4.e4', kind: 'choice', conceptIds: ['sd.idgen'], difficulty: 'hard',
            prompt: 'Why avoid making codes by hashing the long URL and keeping the first 7 characters?',
            options: opts(
              'Different URLs can collide on those 7 characters',
              'Hashing is too slow for web traffic',
              'Hashes cannot be written in base62',
              'The same URL gets a new code each time',
            ),
            correctOptionId: 'a',
            explanation: 'Truncating a hash throws away the bits that made collisions unlikely, so two URLs can share a code and you need checks and retries. Hashing itself is fast and repeatable. A counter or ID service, base62-encoded, cannot collide.',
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
            explanation: 'Interviewers look for this shape: requirements and scale, then the write path, then the read path, then trade-offs. Saying the read-to-write ratio out loud early shows you design from the numbers.',
          },
        ], [
          'Each short link is created once and clicked many times, so the redirect (read) path must be cheap above all.',
          'With k possible characters in each of n positions there are k^n codes. Base62 uses a–z, A–Z and 0–9.',
          'Opening a short link returns an HTTP redirect: 301 is permanent (browsers remember it), 302 is temporary (every click comes back).',
          'A hash turns any text into a fixed-length value. Keeping fewer characters of it leaves fewer possible values.',
        ]),

        trophy('sd.u2.t', 'Data at Scale complete'),
      ],
    }),

    // =====================================================================
    unit({
      id: 'sd.u3',
      index: 3,
      title: 'Reliability',
      description: 'Idempotency, retries, rate limits and failing gracefully',
      color: 'orange',
      nodes: [
        lesson('sd.u3.l1', 'Idempotency', [
          {
            id: 'sd.u3.l1.e1', kind: 'choice', conceptIds: ['sd.idempotency'], difficulty: 'easy',
            prompt: 'Which request is safe to send twice by accident?',
            options: opts('Set email to a@x.com', 'Add $10 to the balance', 'Append a comment', 'Increase the view count by 1'),
            correctOptionId: 'a',
            explanation: 'Setting a value twice leaves the same result as once; that is idempotency. Adding, appending and counting all change the result again on every repeat, so a duplicate means a double charge or a double post.',
          },
          {
            id: 'sd.u3.l1.e2', kind: 'choice', conceptIds: ['sd.idempotency'], difficulty: 'medium',
            prompt: 'The first charge succeeded, but the reply was lost, so the phone retried. How do you prevent a double charge?',
            options: opts(
              'Send an idempotency key; repeat the first result',
              'Never retry payments',
              'Use a longer timeout',
              'Refund duplicates in a nightly job',
            ),
            correctOptionId: 'a',
            explanation: 'The phone cannot tell "never arrived" from "reply lost", so it must retry. With a unique key per payment, the server spots the repeat and returns the saved result instead of charging again. Never retrying would drop payments that truly failed.',
            flow: {
              show: 'before',
              actors: [
                { id: 'phone', label: 'Phone', icon: '📱' },
                { id: 'api', label: 'API', icon: '🖥️' },
                { id: 'pay', label: 'Card network', icon: '💳' },
              ],
              steps: [
                { from: 'phone', to: 'api', label: 'Pay $20' },
                { from: 'api', to: 'pay', label: 'Charge $20', tone: 'ok' },
                { from: 'api', to: 'phone', label: 'Reply lost', tone: 'bad' },
                { from: 'phone', to: 'api', label: 'Retry: pay $20' },
              ],
            },
          },
          {
            id: 'sd.u3.l1.e3', kind: 'order_lines', conceptIds: ['sd.idempotency'], difficulty: 'medium',
            prompt: 'Order how a server handles a request carrying an idempotency key',
            solution: [
              'Read the idempotency key from the request',
              'Look the key up in the store',
              'If found, return the saved response',
              'Otherwise, do the work',
              'Save the response under the key',
            ],
            explanation: 'The lookup must come before the work, or a retry repeats it. Saving the response, not just "seen", means the retry gets the same answer as the original, so the client cannot tell anything went wrong.',
            flow: {
              show: 'after',
              actors: [
                { id: 'client', label: 'Client', icon: '📱' },
                { id: 'api', label: 'API', icon: '🖥️' },
                { id: 'store', label: 'Key store', icon: '🗝️' },
              ],
              steps: [
                { from: 'client', to: 'api', label: 'Pay, key K1' },
                { from: 'api', to: 'store', label: 'Seen K1?' },
                { from: 'store', to: 'api', label: 'No' },
                { from: 'api', to: 'api', label: 'Charge card', tone: 'ok' },
                { from: 'api', to: 'store', label: 'Save response under K1' },
                { from: 'client', to: 'api', label: 'Retry, key K1' },
                { from: 'api', to: 'client', label: 'Same saved response', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u3.l1.e4', kind: 'predict_output', conceptIds: ['sd.idempotency', 'sd.async'], difficulty: 'medium',
            prompt: 'The queue delivered message m1 twice. What balance does this consumer end with?',
            code: py(`
              seen = set()
              balance = 0
              for msg_id, amount in [("m1", 10), ("m2", 5), ("m1", 10)]:
                  if msg_id in seen:
                      continue
                  seen.add(msg_id)
                  balance += amount
              print(balance)
            `),
            options: opts('15', '25', '10', '5'),
            correctOptionId: 'a',
            explanation: 'Remembering processed message IDs turns "add 10" into a safe operation: the second m1 is skipped, so 10 + 5 = 15. Without the check it would be 25. In production, record the ID in the same database transaction as the balance change.',
          },
          {
            id: 'sd.u3.l1.e6', kind: 'choice', conceptIds: ['sd.dlq'], difficulty: 'medium',
            prompt: 'One malformed message crashes the worker every time it is delivered. What stops it blocking the queue forever?',
            options: opts(
              'After a few failures, move it to a dead-letter queue',
              'Retry it until it works',
              'Add more workers',
              'Purge the whole queue',
            ),
            correctOptionId: 'a',
            explanation: 'A "poison" message fails the same way every time, so retrying forever just burns workers. After a set number of attempts, park it in a dead-letter queue, alert someone, and keep the rest flowing. Purging would throw away good messages too.',
            flow: {
              show: 'after',
              actors: [
                { id: 'queue', label: 'Queue', icon: '📬' },
                { id: 'worker', label: 'Worker', icon: '⚙️' },
                { id: 'dlq', label: 'Dead letters', icon: '🪦' },
              ],
              steps: [
                { from: 'queue', to: 'worker', label: 'Deliver bad message' },
                { from: 'worker', to: 'worker', label: 'Crashes', tone: 'bad' },
                { from: 'queue', to: 'worker', label: 'Deliver again (try 3)' },
                { from: 'worker', to: 'worker', label: 'Crashes again', tone: 'bad' },
                { from: 'queue', to: 'dlq', label: 'Park it for a human', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u3.l1.e5', kind: 'true_false', conceptIds: ['sd.idempotency'], difficulty: 'hard',
            claim: 'Checking "have I seen this ID?" and then saving the ID in a separate step is safe when two workers get the same message at once.',
            isTrue: false,
            explanation: 'Both workers can check before either saves, so both see "new" and both do the work. The check and the save must be one atomic step, such as an insert that fails on a unique constraint for the message ID.',
            flow: {
              show: 'after',
              actors: [
                { id: 'w1', label: 'Worker 1', icon: '⚙️' },
                { id: 'w2', label: 'Worker 2', icon: '⚙️' },
                { id: 'db', label: 'Database', icon: '🗄️' },
              ],
              steps: [
                { from: 'w1', to: 'db', label: 'Seen m1? No' },
                { from: 'w2', to: 'db', label: 'Seen m1? No', together: true },
                { from: 'w1', to: 'w1', label: 'Charges card' },
                { from: 'w2', to: 'w2', label: 'Charges card again', tone: 'bad', together: true },
              ],
            },
          },
          {
            id: 'sd.u3.l1.e7', kind: 'multi_choice', conceptIds: ['sd.idempotency', 'sd.async'], difficulty: 'hard',
            prompt: 'Which make a queue consumer safe to run twice on the same message? Select all that apply.',
            options: opts(
              'A unique constraint on the message ID',
              'Upsert (insert, or update if it exists)',
              'Running only one worker',
              'Setting a value instead of adding to it',
            ),
            correctOptionIds: ['a', 'b', 'd'],
            explanation: 'Each of the right answers makes a repeat land on the same final state. One worker does not help: it can still crash after the work and before acknowledging, and the queue will hand it the same message again.',
          },
        ], [
          'An operation is idempotent if doing it twice leaves the same result as doing it once, like pressing a lift button twice.',
          'Replies get lost, so clients retry. An idempotency key (unique ID per action) lets the server spot a repeat and resend its saved result.',
          'Queues deliver at least once. Consumers record processed message IDs; a unique constraint makes the database reject a second insert of one ID.',
          'A dead-letter queue parks a message that keeps failing, so it stops blocking the others.',
        ]),

        lesson('sd.u3.l2', 'Timeouts and retries', [
          {
            id: 'sd.u3.l2.e1', kind: 'true_false', conceptIds: ['sd.timeout'], difficulty: 'easy',
            claim: 'A network call with no timeout can wait forever if the other service hangs.',
            isTrue: true,
            explanation: 'Many clients default to no timeout at all. A hung service never answers and never closes the connection, so your thread waits indefinitely. Every remote call needs a deadline.',
          },
          {
            id: 'sd.u3.l2.e2', kind: 'choice', conceptIds: ['sd.timeout'], difficulty: 'medium',
            prompt: 'The payments service hangs. Minutes later your whole API stops responding, even pages that never touch payments. Why?',
            options: opts(
              'Every worker thread is stuck waiting on payments',
              'Payments crashed your database',
              'The load balancer blocked your API',
              'Users sent too many requests',
            ),
            correctOptionId: 'a',
            explanation: 'Each checkout grabs a thread and waits with no deadline. Soon every thread in the pool is waiting, and nothing is left to serve any page. One slow dependency took down everything: a cascading failure. A timeout would have freed those threads.',
            flow: {
              show: 'before',
              actors: [
                { id: 'users', label: 'Users', icon: '👥' },
                { id: 'api', label: 'Your API', icon: '🖥️' },
                { id: 'pay', label: 'Payments', icon: '💳' },
              ],
              steps: [
                { from: 'users', to: 'api', label: 'Checkout' },
                { from: 'api', to: 'pay', label: 'Charge card' },
                { from: 'pay', to: 'pay', label: 'Hangs, never answers', tone: 'bad' },
                { from: 'users', to: 'api', label: 'More requests arrive' },
                { from: 'api', to: 'api', label: 'Stops answering anything', tone: 'bad' },
              ],
            },
          },
          {
            id: 'sd.u3.l2.e3', kind: 'choice', conceptIds: ['sd.timeout'], difficulty: 'medium',
            prompt: 'How should you choose the timeout for calls to a dependency?',
            options: opts(
              'A bit above its normal slowest responses (p99)',
              'Its average response time',
              'As long as possible, to avoid errors',
              'As short as possible, like 1 ms',
            ),
            correctOptionId: 'a',
            explanation: 'Just above the 99th-percentile latency lets healthy slow calls finish and cuts off ones that are truly stuck. The average is tempting but would cut off every normal call slower than average, a large share of healthy traffic. Very long timeouts bring back the stuck threads.',
          },
          {
            id: 'sd.u3.l2.e4', kind: 'code_write', conceptIds: ['sd.retry'], difficulty: 'medium',
            prompt: 'Write backoff(attempt, base, cap): the wait before retry number attempt (from 0) is base x 2^attempt, but never more than cap.',
            language: 'python',
            starter: 'def backoff(attempt, base, cap):\n    return base\n',
            entryPoint: 'backoff',
            tests: [
              { expression: 'backoff(0, 1, 30)', expected: '1' },
              { expression: 'backoff(3, 1, 30)', expected: '8' },
              { expression: 'backoff(10, 1, 30)', expected: '30', hidden: true },
              { expression: 'backoff(2, 0.5, 30)', expected: '2.0', hidden: true },
            ],
            examples: [
              { call: 'backoff(3, 1, 30)', returns: '8' },
              { call: 'backoff(10, 1, 30)', returns: '30' },
            ],
            solution: 'def backoff(attempt, base, cap):\n    return min(cap, base * 2 ** attempt)\n',
            explanation: 'Doubling the wait gives a struggling service more room each time instead of hammering it at a fixed rate. The cap stops waits growing to hours after many failures. Real clients add random jitter on top, which the next question explains.',
          },
          {
            id: 'sd.u3.l2.e5', kind: 'choice', conceptIds: ['sd.retry'], difficulty: 'hard',
            prompt: 'A server blips and 1,000 clients fail at once. All retry after exactly 1 s, then 2 s, then 4 s. What goes wrong?',
            options: opts(
              'They retry in waves that knock it down again',
              'Nothing; the backoff spreads them out',
              'They give up too early',
              'The server runs out of disk',
            ),
            correctOptionId: 'a',
            explanation: 'Backoff spaces out each client\'s attempts, but all 1,000 clients still fire together, so every retry is another spike. Jitter, a random wait such as anywhere between 0 and the backoff, spreads them out so the server sees a trickle it can handle.',
            flow: {
              show: 'after',
              actors: [
                { id: 'clients', label: 'Clients', icon: '👥' },
                { id: 'server', label: 'Server', icon: '🖥️' },
              ],
              steps: [
                { from: 'clients', to: 'server', label: '1,000 requests at once' },
                { from: 'server', to: 'server', label: 'Overloaded, fails all', tone: 'bad' },
                { from: 'clients', to: 'server', label: 'All retry at 1 s', tone: 'bad' },
                { from: 'clients', to: 'server', label: 'With jitter: a trickle', tone: 'ok' },
                { from: 'server', to: 'clients', label: 'Recovers and answers', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u3.l2.e6', kind: 'multi_choice', conceptIds: ['sd.retry', 'sd.idempotency'], difficulty: 'hard',
            prompt: 'Which failures should a client NOT retry automatically? Select all that apply.',
            options: opts(
              '400 Bad Request',
              '503 Service Unavailable',
              'A timed-out payment sent without an idempotency key',
              'A dropped connection on a read',
            ),
            correctOptionIds: ['a', 'c'],
            explanation: 'A 400 means the request itself is wrong, so it will fail the same way every time. Retrying a payment without a key risks charging twice. A 503 and a dropped read are temporary and harmless to repeat, so those are worth retrying.',
          },
          {
            id: 'sd.u3.l2.e8', kind: 'hotspot', conceptIds: ['sd.retry', 'sd.idempotency'], difficulty: 'hard',
            prompt: 'Customers are charged twice when the payment provider is slow. Tap the line that must send an idempotency key to fix it.',
            code: py(`
              def checkout(order):
                  for attempt in range(3):
                      try:
                          return payments.charge(order.card, order.total)
                      except TimeoutError:
                          time.sleep(2 ** attempt + random.random())
                  raise CheckoutFailed()
            `),
            correctLine: 4,
            explanation: 'A timeout does not mean the charge failed; it may have gone through after you stopped waiting. Retrying a charge with no idempotency key can then charge again. The backoff with jitter on line 6 is good practice. Pass a key such as the order ID with every attempt.',
          },
          {
            id: 'sd.u3.l2.e7', kind: 'numeric', conceptIds: ['sd.retry'], difficulty: 'hard',
            prompt: 'A request goes A → B → C → database. The database is failing, and A, B and C each try their call 4 times (1 + 3 retries). How many calls reach the database per user request?',
            answer: 64,
            tolerance: 0,
            unit: 'calls',
            explanation: 'Retries multiply through layers: A makes 4 calls to B, each makes 4 to C (16), and each of those makes 4 to the database: 4 x 4 x 4 = 64 calls, all aimed at the service that is already struggling. Retry at one layer only, or give each service a retry budget, such as retries capped at 10% of its traffic.',
          },
        ], [
          'A timeout is a deadline on a remote call. Without one, a hung service holds your waiting thread forever, and servers have limited threads.',
          'Set a timeout just above the dependency\'s p99: the time within which 99% of its normal calls finish.',
          'Retry only temporary failures, and only calls safe to repeat. Exponential backoff doubles the wait each retry; jitter adds randomness to spread clients out.',
          'HTTP 4xx codes, like 400 Bad Request, mean the request itself is wrong. 5xx codes, like 503, mean the server is struggling.',
        ]),

        chest('sd.u3.c1'),

        lesson('sd.u3.l3', 'Rate limiting', [
          {
            id: 'sd.u3.l3.e1', kind: 'choice', conceptIds: ['sd.ratelimit'], difficulty: 'easy',
            prompt: 'A client goes over its rate limit. What should your API send back?',
            options: opts(
              '429 Too Many Requests, with Retry-After',
              '500 Internal Server Error',
              '200 with an empty body',
              '404 Not Found',
            ),
            correctOptionId: 'a',
            explanation: '429 tells the client it is going too fast, not that anything is broken, and Retry-After says when to come back. A 500 is the trap: it looks like a server fault, so well-meaning clients retry at once and make it worse.',
          },
          {
            id: 'sd.u3.l3.e5', kind: 'true_false', conceptIds: ['sd.ratelimit'], difficulty: 'easy',
            claim: 'Rate limits only matter against attackers; well-behaved clients never hit them.',
            isTrue: false,
            explanation: 'The most common offender is a friendly client with a bug, like a retry loop with no backoff. Limits also keep one big customer from starving everyone else. They protect fairness as much as security.',
          },
          {
            id: 'sd.u3.l3.e2', kind: 'match_pairs', conceptIds: ['sd.ratelimit'], difficulty: 'medium',
            prompt: 'Match each rate-limiting algorithm to how it behaves',
            pairs: [
              { id: 'a', left: 'Fixed window', right: 'Counter per minute; bursts at the edges' },
              { id: 'b', left: 'Sliding window', right: 'Counts the last 60 seconds, smoothly' },
              { id: 'c', left: 'Token bucket', right: 'Allows short bursts up to the bucket size' },
              { id: 'd', left: 'Leaky bucket', right: 'Lets requests out at a steady rate' },
            ],
            explanation: 'A fixed window can let through double the limit around a boundary: 100 at 0:59 and 100 more at 1:00. Token bucket is the common default because it allows natural bursts while holding the long-run rate.',
          },
          {
            id: 'sd.u3.l3.e3', kind: 'predict_output', conceptIds: ['sd.ratelimit'], difficulty: 'medium',
            prompt: 'A token bucket holds 3 tokens and gains 1 each second. 5 requests arrive in second 0, then 2 in second 1. How many are rejected?',
            code: py(`
              tokens, rejected = 3, 0   # bucket holds 3; +1 token each second
              for burst in [5, 2]:      # requests in second 0, then second 1
                  served = min(tokens, burst)
                  rejected += burst - served
                  tokens = min(3, tokens - served + 1)
              print(rejected)
            `),
            options: opts('0', '2', '3', '4'),
            correctOptionId: 'c',
            explanation: 'The full bucket absorbs a burst of 3, then rejects 2. After that the client is held to the refill rate: second 1 has only 1 token, so 1 of its 2 requests is rejected. Bursts are allowed, but only up to the bucket size.',
          },
          {
            id: 'sd.u3.l3.e4', kind: 'numeric', conceptIds: ['sd.ratelimit'], difficulty: 'hard',
            prompt: 'Ten API servers each count requests in their own memory, limit 100 per minute per user. Requests spread evenly. How many per minute can one user really get?',
            answer: 1000,
            tolerance: 0,
            unit: 'requests',
            explanation: 'Each server sees only its tenth of the user\'s traffic, so all ten allow 100 each: 1,000, not the 100 you meant. Keep the count in one shared place, like an atomic counter in Redis, or route each user to the same server.',
            flow: {
              show: 'after',
              actors: [
                { id: 'user', label: 'User', icon: '🙋' },
                { id: 'lb', label: 'Load balancer', icon: '⚖️' },
                { id: 's1', label: 'Server 1', icon: '🖥️' },
                { id: 's2', label: 'Server 2', icon: '🖥️' },
              ],
              steps: [
                { from: 'user', to: 'lb', label: '200 requests this minute' },
                { from: 'lb', to: 's1', label: '100 to server 1' },
                { from: 'lb', to: 's2', label: '100 to server 2', together: true },
                { from: 's1', to: 's1', label: 'My count: 100. Allow', tone: 'bad' },
                { from: 's2', to: 's2', label: 'My count: 100. Allow', tone: 'bad', together: true },
              ],
            },
          },
          {
            id: 'sd.u3.l3.e7', kind: 'fill_blank', conceptIds: ['sd.ratelimit'], difficulty: 'hard',
            prompt: 'Complete this shared per-minute limiter so ten servers enforce one limit together',
            template: py(`
              def allow(user_id, limit=100):
                  key = f"rate:{user_id}:{current_minute()}"
                  count = redis.___(key)
                  if count == 1:
                      redis.___(key, 60)
                  return count ___ limit
            `),
            bank: ['incr', 'expire', '<=', 'get', 'set', '>=', 'delete'],
            solution: ['incr', 'expire', '<='],
            explanation: 'INCR adds one and returns the new count in a single atomic step, so two servers can never both read 99 and both allow. A get-then-set would have exactly that race. EXPIRE deletes each minute\'s key so old counters do not pile up.',
          },
          {
            id: 'sd.u3.l3.e6', kind: 'choice', conceptIds: ['sd.backpressure'], difficulty: 'hard',
            prompt: 'Your service is at full capacity and requests keep pouring in. Which keeps it healthy?',
            options: opts(
              'Reject extra requests fast, so accepted ones finish',
              'Accept everything into a big in-memory queue',
              'Raise every timeout',
              'Retry failed requests internally',
            ),
            correctOptionId: 'a',
            explanation: 'Queueing everything feels kinder, but each request then waits behind the others until they all time out: busy, yet nothing useful gets done. Shedding load early keeps accepted requests fast and tells the rest to come back later.',
          },
        ], [
          'A rate limit caps requests per client per time window. Over it, reply 429 Too Many Requests, with Retry-After saying when to return.',
          'A fixed window counts requests per clock minute. A sliding window counts the last 60 seconds from now.',
          'Token bucket: holds up to N tokens and refills at a steady rate; each request spends one, so bursts up to N pass.',
          'Redis INCR adds 1 to a counter and returns the new value in one atomic step. EXPIRE deletes a key after some seconds.',
        ]),

        practice('sd.u3.p1'),

        lesson('sd.u3.l4', 'Failing gracefully', [
          {
            id: 'sd.u3.l4.e1', kind: 'choice', conceptIds: ['sd.health'], difficulty: 'easy',
            prompt: 'The load balancer\'s health check finds that one server keeps failing. What does the balancer do?',
            options: opts(
              'Stops sending it traffic until it passes again',
              'Sends it more traffic to test it',
              'Restarts the database',
              'Deletes the server',
            ),
            correctOptionId: 'a',
            explanation: 'The balancer polls each server, often at a path like /health, and takes failing ones out of rotation. Users are served by the healthy servers while the bad one recovers or is replaced.',
            flow: {
              show: 'after',
              actors: [
                { id: 'lb', label: 'Load balancer', icon: '⚖️' },
                { id: 'a', label: 'Server A', icon: '🖥️' },
                { id: 'b', label: 'Server B', icon: '🖥️' },
              ],
              steps: [
                { from: 'lb', to: 'a', label: 'GET /health' },
                { from: 'a', to: 'lb', label: '503: not ready', tone: 'bad' },
                { from: 'lb', to: 'b', label: 'GET /health' },
                { from: 'b', to: 'lb', label: '200 OK', tone: 'ok' },
                { from: 'lb', to: 'b', label: 'Send users here', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u3.l4.e3', kind: 'true_false', conceptIds: ['sd.circuit'], difficulty: 'medium',
            claim: 'When a dependency is down, the safest move is to keep calling it and wait out the full timeout each time.',
            isTrue: false,
            explanation: 'Waiting 2 seconds per doomed call ties up your threads and keeps load on a service that is trying to restart. Failing instantly, without calling, protects both sides. It feels careful to keep trying, but it is what turns one outage into two.',
          },
          {
            id: 'sd.u3.l4.e2', kind: 'order_lines', conceptIds: ['sd.circuit'], difficulty: 'medium',
            prompt: 'Order the life of a circuit breaker around a flaky service',
            solution: [
              'Closed: calls pass through normally',
              'Failures cross a threshold',
              'Open: calls fail instantly',
              'After a cooldown, half-open: one trial call',
              'Trial succeeds: close again',
            ],
            explanation: 'Like a fuse in your house, the breaker trips to stop damage spreading. The half-open trial is the clever part: it tests recovery with one call instead of flooding the service the moment the cooldown ends.',
            flow: {
              show: 'after',
              actors: [
                { id: 'api', label: 'Your API', icon: '🖥️' },
                { id: 'br', label: 'Breaker', icon: '🔌' },
                { id: 'dep', label: 'Flaky service', icon: '🐢' },
              ],
              steps: [
                { from: 'api', to: 'br', label: 'Call' },
                { from: 'br', to: 'dep', label: 'Pass through (closed)' },
                { from: 'dep', to: 'br', label: 'Errors pile up', tone: 'bad' },
                { from: 'br', to: 'br', label: 'Trips open' },
                { from: 'br', to: 'api', label: 'Fail fast, no call' },
                { from: 'br', to: 'dep', label: 'Trial call after cooldown' },
                { from: 'dep', to: 'br', label: 'Success: close again', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u3.l4.e5', kind: 'multi_choice', conceptIds: ['sd.degrade'], difficulty: 'medium',
            prompt: 'The recommendations service is down. How should the product page cope? Select all that apply.',
            options: opts(
              'Show cached bestsellers instead',
              'Hide the recommendations section',
              'Return an error for the whole page',
              'Keep retrying until it answers',
            ),
            correctOptionIds: ['a', 'b'],
            explanation: 'Recommendations are nice to have; the product and Buy button are what matter. Degrade by showing a fallback or hiding the section. Failing the whole page or waiting on retries lets a minor feature take down a core one.',
          },
          {
            id: 'sd.u3.l4.e4', kind: 'true_false', conceptIds: ['sd.health'], difficulty: 'hard',
            claim: 'If every server\'s liveness check also tests the database, a short database blip can restart all your servers at once.',
            isTrue: true,
            explanation: 'Liveness answers "is this process stuck?" and failing it means restart. Restarting cannot fix the database, and every server restarting together adds an outage of its own. Keep liveness about the process; handle dependencies with readiness and fallbacks.',
          },
          {
            id: 'sd.u3.l4.e6', kind: 'design_build', conceptIds: ['sd.circuit', 'sd.degrade'], difficulty: 'hard',
            prompt: 'Checkout calls a flaky fraud-check service. Keep checkout working when it fails. Tap what you need.',
            palette: [
              C.app,
              { id: 'breaker', label: 'Circuit breaker', icon: '🔌' },
              { id: 'fraud', label: 'Fraud service', icon: '🕵️' },
              { id: 'review', label: 'Manual review queue', icon: '📋' },
              { id: 'forever', label: 'Retry until it answers', icon: '🔁' },
              { id: 'notimeout', label: 'No timeout', icon: '⏳' },
            ],
            requiredIds: ['app', 'breaker', 'fraud', 'review'],
            trapIds: ['forever', 'notimeout'],
            explanation: 'The breaker stops checkout waiting on a dead fraud service, and the fallback sends unchecked orders to a review queue instead of rejecting them. Endless retries and no timeout are how one flaky dependency stalls every checkout.',
          },
          {
            id: 'sd.u3.l4.e7', kind: 'explain', conceptIds: ['sd.circuit', 'sd.retry', 'sd.timeout', 'sd.degrade'], difficulty: 'hard',
            prompt: 'Your service calls three others. How do you keep it up when one of them fails?',
            keyPoints: [
              'A timeout on every remote call',
              'Retries with backoff and jitter, only for safe or idempotent calls',
              'A circuit breaker to fail fast while a dependency is down',
              'A fallback so the feature degrades instead of erroring',
              'Separate thread or connection pools per dependency (bulkheads)',
              'Health checks and alerts so someone knows',
            ],
            modelAnswer: 'First, every call gets a timeout set just above its normal slow case, so a hung dependency cannot hold my threads. I retry only temporary failures on idempotent calls, with exponential backoff and jitter, and at one layer only. A circuit breaker per dependency trips after repeated failures so I fail fast and give it room to recover. Each dependency gets its own small pool, so one slow service cannot use up every thread. When a call fails I degrade: cached data, a hidden section, or a queue for later. Health checks remove bad instances, and alerts on error rates and breaker trips tell a human.',
            followUp: 'How would you prove this works before a real outage?',
            explanation: 'Strong answers go in layers: stop waiting (timeouts), retry carefully, stop calling (breakers), contain the damage (bulkheads), and keep serving something (fallbacks). Naming jitter and idempotency shows you know how retries backfire.',
          },
        ], [
          'Health checks: failing liveness means "restart this process"; failing readiness means "send it no traffic". Load balancers skip servers that fail.',
          'A circuit breaker starts closed, passing calls. After too many failures it opens, failing calls instantly; after a cooldown, one trial call tests recovery.',
          'Graceful degradation: when an optional feature fails, show a fallback (cached data, a hidden section, a queue for later) instead of an error.',
        ]),

        trophy('sd.u3.t', 'Reliability complete'),
      ],
    }),

    // =====================================================================
    unit({
      id: 'sd.u4',
      index: 4,
      title: 'Design Walkthroughs',
      description: 'Chat, feeds, notifications and a voice assistant',
      color: 'purple',
      nodes: [
        lesson('sd.u4.l1', 'The 45-minute answer', [
          {
            id: 'sd.u4.l1.e1', kind: 'choice', conceptIds: ['sd.interview'], difficulty: 'easy',
            prompt: 'The interviewer says "Design Instagram." What do you do first?',
            options: opts(
              'Ask questions to pin down scope and scale',
              'Draw the database schema',
              'Pick a NoSQL database',
              'Explain how you would shard it',
            ),
            correctOptionId: 'a',
            explanation: '"Instagram" could mean photo upload, feeds, stories or messaging, for a thousand users or a billion. Jumping to a schema or sharding means designing something nobody asked for. A few minutes of questions decide everything after.',
          },
          {
            id: 'sd.u4.l1.e7', kind: 'true_false', conceptIds: ['sd.interview'], difficulty: 'easy',
            claim: 'You should design for a billion users even when the interviewer says to expect 10,000.',
            isTrue: false,
            explanation: 'Over-building for scale you were told you do not have shows you missed the requirements. Design for the stated numbers, then explain what you would change at 10x and 100x. That shows judgment, not just patterns.',
          },
          {
            id: 'sd.u4.l1.e3', kind: 'match_pairs', conceptIds: ['sd.interview'], difficulty: 'medium',
            prompt: 'Match each clarifying question to what it decides',
            pairs: [
              { id: 'a', left: 'How many daily users?', right: 'Sizes traffic and storage' },
              { id: 'b', left: 'More reads or writes?', right: 'Where to cache and replicate' },
              { id: 'c', left: 'Is slightly stale data OK?', right: 'Consistency versus availability' },
              { id: 'd', left: 'Which features are in scope?', right: 'What not to build' },
            ],
            explanation: 'Every good question changes a design decision. If you cannot say what an answer would change, it is not worth asking in a 45-minute interview.',
          },
          {
            id: 'sd.u4.l1.e2', kind: 'order_lines', conceptIds: ['sd.interview'], difficulty: 'medium',
            prompt: 'Order the phases of a strong 45-minute design answer',
            solution: [
              'Clarify requirements and scale',
              'Estimate load and storage',
              'Sketch the high-level design',
              'Deep-dive the hardest part',
              'Discuss bottlenecks and trade-offs',
            ],
            explanation: 'Roughly 5 minutes of questions, 5 of estimates, 10 to 15 on the big picture, and the rest on depth. Starting deep, before the big picture exists, is the most common way to run out of time.',
            flow: {
              show: 'after',
              actors: [
                { id: 'you', label: 'You', icon: '🙋' },
                { id: 'int', label: 'Interviewer', icon: '🧑‍💼' },
              ],
              steps: [
                { from: 'you', to: 'int', label: 'Clarifying questions' },
                { from: 'int', to: 'you', label: 'Scope and scale' },
                { from: 'you', to: 'you', label: 'Back-of-envelope numbers' },
                { from: 'you', to: 'int', label: 'High-level diagram' },
                { from: 'int', to: 'you', label: 'Probe the hard part' },
                { from: 'you', to: 'int', label: 'Trade-offs and bottlenecks', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u4.l1.e4', kind: 'numeric', conceptIds: ['sd.interview', 'sd.estimate.qps'], difficulty: 'medium',
            prompt: '100 million daily users each open their feed 10 times a day. Average feed requests per second? (Round a day to 100,000 seconds.)',
            answer: 10000,
            tolerance: 1600,
            unit: 'QPS',
            explanation: '100M x 10 = 1 billion a day, / 100,000 s = 10,000 QPS, and peaks a few times higher. Say the number out loud: it tells the interviewer one server will not do and that caching the feed is worth it.',
          },
          {
            id: 'sd.u4.l1.e5', kind: 'choice', conceptIds: ['sd.interview'], difficulty: 'medium',
            prompt: 'The interviewer questions your choice of a SQL database. What is the strongest reply?',
            options: opts(
              'Name the requirement that drove it and its trade-off',
              'Switch to whatever they suggest',
              'Insist SQL is always better',
              'Say both would work and move on',
            ),
            correctOptionId: 'a',
            explanation: 'Pushback is usually a test of reasoning, not a sign you are wrong. Switching instantly suggests you were guessing. "I chose SQL for transactions on orders; the cost is harder write scaling, and here is when I would revisit it" is the answer they want.',
          },
          {
            id: 'sd.u4.l1.e6', kind: 'multi_choice', conceptIds: ['sd.interview'], difficulty: 'medium',
            prompt: 'Which are signs of a strong design interview? Select all that apply.',
            options: opts(
              'States assumptions with numbers',
              'Covers every component in equal depth',
              'Names what breaks first under load',
              'Drives the conversation with a plan',
            ),
            correctOptionIds: ['a', 'c', 'd'],
            explanation: 'Equal depth everywhere sounds thorough but wastes the time you need for the hard part. Strong candidates move quickly through the routine pieces and spend their minutes where the real trade-offs are.',
          },
        ], [
          'Ask clarifying questions first: which features, how many users, more reads or writes. A good question changes a design decision.',
          'Then estimate load and storage, sketch the big picture, deep-dive the hardest part, and finish with bottlenecks and trade-offs.',
          'Design for the scale you are given, say what changes at 10x, and justify each choice by the requirement behind it.',
        ]),

        lesson('sd.u4.l2', 'Design a chat app', [
          {
            id: 'sd.u4.l2.e1', kind: 'choice', conceptIds: ['sd.websocket'], difficulty: 'easy',
            prompt: 'Why do chat apps keep a WebSocket open instead of asking the server for new messages every few seconds?',
            options: opts(
              'The server can push each message the moment it arrives',
              'WebSockets have stronger encryption',
              'HTTP cannot carry text messages',
              'WebSockets need no servers',
            ),
            correctOptionId: 'a',
            explanation: 'Polling either adds delay (ask rarely) or wastes millions of empty requests (ask often). An open connection lets the server push the instant a message exists. Encryption is the same either way: both run over TLS.',
          },
          {
            id: 'sd.u4.l2.e2', kind: 'choice', conceptIds: ['sd.websocket', 'sd.chat'], difficulty: 'medium',
            prompt: 'Alice is connected to chat server 1, Bob to chat server 2. How does Alice\'s message reach Bob?',
            options: opts(
              'Server 1 publishes it; server 2 pushes it to Bob',
              'Server 1 opens a connection to Bob\'s phone',
              'Bob polls server 1 for messages',
              'The load balancer forwards it to Bob',
            ),
            correctOptionId: 'a',
            explanation: 'Only the server holding Bob\'s socket can push to him. Servers share messages through pub/sub, or look up "Bob is on server 2" in a registry and forward. Servers cannot dial into phones, and the balancer does not understand chat messages.',
            flow: {
              show: 'before',
              actors: [
                { id: 'alice', label: 'Alice', icon: '🙋' },
                { id: 's1', label: 'Server 1', icon: '🖥️' },
                { id: 's2', label: 'Server 2', icon: '🖥️' },
                { id: 'bob', label: 'Bob', icon: '🙋‍♂️' },
              ],
              steps: [
                { from: 'alice', to: 's1', label: '"Hi Bob"' },
                { from: 's1', to: 's1', label: 'Bob is not here' },
              ],
              caption: 'Bob\'s open connection lives on server 2.',
            },
          },
          {
            id: 'sd.u4.l2.e3', kind: 'order_lines', conceptIds: ['sd.chat'], difficulty: 'medium',
            prompt: 'Order what happens when Alice sends a message to Bob',
            solution: [
              'Alice\'s app sends it over her socket',
              'Server saves it with a sequence number',
              'Server confirms to Alice: sent',
              'Server pushes it to Bob\'s connection',
              'Bob\'s app confirms: delivered',
            ],
            explanation: 'Saving before confirming is the key rule: if the server crashed after saying "sent" but before saving, the message would vanish. The second confirmation from Bob\'s phone is what drives the "delivered" tick.',
            flow: {
              show: 'after',
              actors: [
                { id: 'alice', label: 'Alice', icon: '🙋' },
                { id: 'srv', label: 'Chat server', icon: '🖥️' },
                { id: 'db', label: 'Store', icon: '🗄️' },
                { id: 'bob', label: 'Bob', icon: '🙋‍♂️' },
              ],
              steps: [
                { from: 'alice', to: 'srv', label: 'Send message' },
                { from: 'srv', to: 'db', label: 'Save with sequence number' },
                { from: 'srv', to: 'alice', label: 'Sent', tone: 'ok' },
                { from: 'srv', to: 'bob', label: 'Push message' },
                { from: 'bob', to: 'srv', label: 'Delivered', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u4.l2.e4', kind: 'choice', conceptIds: ['sd.chat', 'sd.notify'], difficulty: 'medium',
            prompt: 'Bob\'s phone is offline, so he has no open connection. What should happen to Alice\'s message?',
            options: opts(
              'Save it, send a push notification, sync when he reconnects',
              'Drop it',
              'Retry Bob\'s socket every second',
              'Hold it in the chat server\'s memory',
            ),
            correctOptionId: 'a',
            explanation: 'The message is already saved, so nothing is lost. A push notification through Apple or Google wakes the phone, and on reconnect the app asks "everything after message 812?". Holding it in server memory loses it on the next restart.',
            flow: {
              show: 'after',
              actors: [
                { id: 'srv', label: 'Chat server', icon: '🖥️' },
                { id: 'db', label: 'Store', icon: '🗄️' },
                { id: 'push', label: 'Push service', icon: '🔔' },
                { id: 'bob', label: 'Bob', icon: '🙋‍♂️' },
              ],
              steps: [
                { from: 'srv', to: 'db', label: 'Save message' },
                { from: 'srv', to: 'push', label: 'Notify Bob\'s phone' },
                { from: 'push', to: 'bob', label: 'New message from Alice' },
                { from: 'bob', to: 'srv', label: 'Reconnect: after #812?' },
                { from: 'srv', to: 'bob', label: 'Missed messages', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u4.l2.e6', kind: 'numeric', conceptIds: ['sd.websocket'], difficulty: 'medium',
            prompt: '50 million users are online at once. Each chat server holds 100,000 open WebSockets. How many servers, at minimum?',
            answer: 500,
            tolerance: 0,
            unit: 'servers',
            explanation: '50,000,000 / 100,000 = 500. Idle open connections cost memory and file handles more than CPU, so connection count is what you size chat servers by. Add headroom, so a failed server\'s users have somewhere to reconnect.',
          },
          {
            id: 'sd.u4.l2.e5', kind: 'choice', conceptIds: ['sd.chat'], difficulty: 'hard',
            prompt: 'Messages in a group chat sometimes appear in different orders on different phones. What is the reliable fix?',
            options: opts(
              'The server numbers each chat\'s messages; apps sort by it',
              'Sort by each phone\'s clock',
              'Send messages more slowly',
              'Switch to UDP',
            ),
            correctOptionId: 'a',
            explanation: 'Phone clocks drift by seconds, so their timestamps cannot order messages sent close together. One authority, the server owning that chat, hands out increasing numbers, and every phone sorts by them. Ordering per chat is enough; nobody needs a global order.',
          },
          {
            id: 'sd.u4.l2.e7', kind: 'true_false', conceptIds: ['sd.websocket'], difficulty: 'hard',
            claim: 'When you add chat servers, existing users spread onto them right away.',
            isTrue: false,
            explanation: 'A WebSocket stays on the server it opened on, possibly for hours. New servers only get new connections, so old ones stay crowded. Teams drain servers slowly or ask clients to reconnect in small batches, never all at once.',
          },
        ], [
          'Polling asks the server for news every few seconds. A WebSocket stays open, so the server can push a message instantly.',
          'Each open connection lives on one chat server, and only that server can push to that user. Servers cannot call into phones.',
          'Save each message, numbered in order per chat, before confirming "sent". Phone clocks drift, so never order messages by them.',
          'An offline phone has no open connection. A push notification through Apple or Google wakes it, and the app fetches what it missed.',
        ]),

        chest('sd.u4.c1'),

        lesson('sd.u4.l3', 'News feeds and notifications', [
          {
            id: 'sd.u4.l3.e1', kind: 'match_pairs', conceptIds: ['sd.feed'], difficulty: 'easy',
            prompt: 'Match each feed strategy to how it works',
            pairs: [
              { id: 'a', left: 'Fan-out on write', right: 'Copy each new post into followers\' feeds' },
              { id: 'b', left: 'Fan-out on read', right: 'Gather posts from followed accounts on open' },
              { id: 'c', left: 'Hybrid', right: 'Copy for most; fetch celebrities on open' },
            ],
            explanation: 'Fan-out on write does the work when someone posts; fan-out on read does it when someone looks. Which is cheaper depends on how many followers each author has.',
          },
          {
            id: 'sd.u4.l3.e2', kind: 'true_false', conceptIds: ['sd.feed'], difficulty: 'easy',
            claim: 'With fan-out on write, opening your feed can be a single cache read.',
            isTrue: true,
            explanation: 'Your feed was built when each post was published, so opening it just reads the list. Fan-out on read must ask about every account you follow and merge the results while you wait. The work moved to posting time.',
          },
          {
            id: 'sd.u4.l3.e8', kind: 'rank', conceptIds: ['sd.feed'], difficulty: 'medium',
            prompt: 'Rank these feed strategies by how much work happens when someone posts',
            axis: { low: 'Least work at post time', high: 'Most work at post time' },
            solution: ['Fan-out on read', 'Hybrid', 'Fan-out on write'],
            explanation: 'Fan-out on read just saves the post; fan-out on write copies it to every follower. Hybrid sits between: it copies for normal authors and skips the few with millions of followers. Work at post time buys speed at read time.',
          },
          {
            id: 'sd.u4.l3.e3', kind: 'numeric', conceptIds: ['sd.feed', 'sd.estimate.qps'], difficulty: 'medium',
            prompt: 'Users publish 1,000 posts per second, and the average author has 200 followers. With fan-out on write, how many feed inserts per second?',
            answer: 200000,
            tolerance: 0,
            unit: 'inserts/s',
            explanation: '1,000 x 200 = 200,000 inserts a second, done by background workers fed from a queue. That is the price of instant feed reads, and why the average follower count is the number to ask for.',
          },
          {
            id: 'sd.u4.l3.e4', kind: 'choice', conceptIds: ['sd.feed'], difficulty: 'medium',
            prompt: 'With fan-out on write, most posts spread in a second, but a celebrity\'s takes many minutes. Why?',
            options: opts(
              'Their one post becomes millions of feed inserts',
              'Celebrities upload larger photos',
              'Their account row is locked',
              'Their followers poll more often',
            ),
            correctOptionId: 'a',
            explanation: 'A post by someone with 50M followers means 50M feed writes, and the last followers wait minutes. The hybrid fix skips copying for those few huge accounts and merges their latest posts in when a follower opens the feed.',
            flow: {
              show: 'after',
              actors: [
                { id: 'celeb', label: 'Celebrity', icon: '⭐' },
                { id: 'svc', label: 'Fan-out workers', icon: '⚙️' },
                { id: 'feeds', label: 'Feed cache', icon: '⚡' },
              ],
              steps: [
                { from: 'celeb', to: 'svc', label: 'New post' },
                { from: 'svc', to: 'feeds', label: 'Insert into follower 1' },
                { from: 'svc', to: 'feeds', label: 'Insert into follower 2' },
                { from: 'svc', to: 'feeds', label: '... 50 million more', tone: 'bad' },
              ],
            },
          },
          {
            id: 'sd.u4.l3.e5', kind: 'design_build', conceptIds: ['sd.feed', 'sd.async'], difficulty: 'hard',
            prompt: 'Design posting for a fan-out-on-write feed: posting stays fast, feeds stay fast to open. Tap the components you need.',
            palette: [
              C.app,
              C.sql,
              C.queue,
              { id: 'fanout', label: 'Fan-out workers', icon: '⚙️' },
              { id: 'feedcache', label: 'Feed cache', icon: '⚡' },
              { id: 'live', label: 'Join followees on every open', icon: '🐢' },
            ],
            requiredIds: ['app', 'sql', 'queue', 'fanout', 'feedcache'],
            trapIds: ['live'],
            explanation: 'The app saves the post and drops a job on a queue, so the author is not kept waiting. Workers copy the post ID into each follower\'s feed in the cache. Joining on every open is fan-out on read, the very cost this design avoids.',
          },
          {
            id: 'sd.u4.l3.e6', kind: 'multi_choice', conceptIds: ['sd.notify'], difficulty: 'medium',
            prompt: 'You must send a flash-sale alert to 20 million users. What belongs in the design? Select all that apply.',
            options: opts(
              'A queue with workers sending in batches',
              'Respecting opt-outs and quiet hours',
              'Sending all 20M from the triggering request',
              'Dedupe so a retry never notifies twice',
            ),
            correctOptionIds: ['a', 'b', 'd'],
            explanation: 'One request cannot send 20M messages before timing out, so queue the work and let workers pace themselves within the push providers\' limits. Opt-outs are a legal and trust issue, and since workers retry, a dedupe key stops double alerts.',
            flow: {
              show: 'after',
              actors: [
                { id: 'mkt', label: 'Campaign', icon: '📣' },
                { id: 'queue', label: 'Queue', icon: '📬' },
                { id: 'workers', label: 'Workers', icon: '⚙️' },
                { id: 'push', label: 'Push provider', icon: '🔔' },
              ],
              steps: [
                { from: 'mkt', to: 'queue', label: 'Enqueue 20M jobs' },
                { from: 'queue', to: 'workers', label: 'Batches of 1,000' },
                { from: 'workers', to: 'workers', label: 'Skip opted-out users' },
                { from: 'workers', to: 'push', label: 'Send batch', tone: 'ok' },
                { from: 'push', to: 'workers', label: '429: slow down', tone: 'bad' },
                { from: 'workers', to: 'push', label: 'Back off, resend batch', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u4.l3.e7', kind: 'true_false', conceptIds: ['sd.feed'], difficulty: 'hard',
            claim: 'With fan-out on write, a deleted post can linger in followers\' feeds until it is cleaned up.',
            isTrue: true,
            explanation: 'The copies already sit in millions of feeds. You either fan out a delete as well, or check each post still exists when the feed is read. Most systems store only post IDs in feeds and look up the post itself, so a deleted post is easy to drop.',
          },
        ], [
          'Fan-out on write copies each new post into every follower\'s stored feed, so opening a feed is one quick read.',
          'Fan-out on read saves each post once and gathers posts from everyone you follow when you open the feed.',
          'Hybrid: copy posts for normal authors, but fetch celebrities\' posts on open, because one celebrity post means millions of copies.',
        ]),

        practice('sd.u4.p1'),

        lesson('sd.u4.l4', 'Design a voice assistant', [
          {
            id: 'sd.u4.l4.e1', kind: 'order_lines', conceptIds: ['sd.voice'], difficulty: 'easy',
            prompt: 'Order the stages of a voice assistant answering a question',
            solution: [
              'Microphone captures the user\'s speech',
              'Speech-to-text turns it into words',
              'A language model writes a reply',
              'Text-to-speech turns the reply into audio',
              'The speaker plays it',
            ],
            explanation: 'Each stage needs something from the one before, which is why voice feels slow when stages wait for each other. Some newer systems merge stages into one speech-to-speech model, but the pipeline is the clearest way to reason about it.',
            flow: {
              show: 'after',
              actors: [
                { id: 'user', label: 'User', icon: '🗣️' },
                { id: 'stt', label: 'Speech-to-text', icon: '📝' },
                { id: 'llm', label: 'Language model', icon: '🧠' },
                { id: 'tts', label: 'Text-to-speech', icon: '🔊' },
              ],
              steps: [
                { from: 'user', to: 'stt', label: 'Audio' },
                { from: 'stt', to: 'llm', label: 'Transcript' },
                { from: 'llm', to: 'tts', label: 'Reply text' },
                { from: 'tts', to: 'user', label: 'Spoken reply', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u4.l4.e4', kind: 'match_pairs', conceptIds: ['sd.websocket', 'sd.voice', 'sd.notify'], difficulty: 'easy',
            prompt: 'Match each need to the connection that fits it',
            pairs: [
              { id: 'a', left: 'Live two-way audio', right: 'One long-lived WebRTC or WebSocket link' },
              { id: 'b', left: 'Loading a profile page', right: 'A single HTTP request' },
              { id: 'c', left: 'Waking an offline phone', right: 'A push notification' },
            ],
            explanation: 'A new HTTP request for every 20 ms of audio would pay setup costs constantly, so live audio keeps one connection open. A page load is one question and one answer. An offline phone has no open connection at all, so only the platform\'s push service can reach it.',
          },
          {
            id: 'sd.u4.l4.e2', kind: 'numeric', conceptIds: ['sd.latency.budget', 'sd.voice'], difficulty: 'medium',
            prompt: 'Stages run in sequence: transcript 300 ms, model\'s first words 500 ms, speech start 200 ms, network 100 ms. How many ms until the user hears anything?',
            answer: 1100,
            tolerance: 0,
            unit: 'ms',
            explanation: 'Stages in a row add up: 300 + 500 + 200 + 100 = 1,100 ms. People expect a reply within a few hundred milliseconds in conversation, so over a second feels sluggish. Writing a budget per stage shows where to attack.',
          },
          {
            id: 'sd.u4.l4.e3', kind: 'choice', conceptIds: ['sd.voice', 'sd.latency.budget'], difficulty: 'medium',
            prompt: 'Without faster models, what cuts the time until the user hears the reply the most?',
            options: opts(
              'Stream: each stage starts on partial output',
              'Run every stage on bigger servers',
              'Wait for the full reply, then speak faster',
              'Cache every possible reply',
            ),
            correctOptionId: 'a',
            explanation: 'What users feel is the time to the first sound, not the total. If speech synthesis starts on the model\'s first sentence while the rest is still being written, the stages overlap instead of adding up. Waiting for the full reply is the slowest choice.',
            flow: {
              show: 'after',
              actors: [
                { id: 'user', label: 'User', icon: '🗣️' },
                { id: 'stt', label: 'Speech-to-text', icon: '📝' },
                { id: 'llm', label: 'Language model', icon: '🧠' },
                { id: 'tts', label: 'Text-to-speech', icon: '🔊' },
              ],
              steps: [
                { from: 'user', to: 'stt', label: 'Audio streams in' },
                { from: 'stt', to: 'llm', label: 'Final transcript' },
                { from: 'llm', to: 'tts', label: 'First sentence' },
                { from: 'tts', to: 'user', label: 'Starts speaking', tone: 'ok' },
                { from: 'llm', to: 'tts', label: 'Rest of reply', together: true },
              ],
            },
          },
          {
            id: 'sd.u4.l4.e5', kind: 'choice', conceptIds: ['sd.voice'], difficulty: 'medium',
            prompt: 'The user starts talking while the assistant is still speaking. What should the system do?',
            options: opts(
              'Stop playback and cancel the rest of the reply',
              'Finish the reply, then listen',
              'Ignore the user\'s audio',
              'Restart the reply from the beginning',
            ),
            correctOptionId: 'a',
            explanation: 'People interrupt each other all the time; an assistant that talks over you feels broken. A voice detector notices speech, playback stops, and the unfinished reply is cancelled so no compute is wasted. Echo cancellation keeps it from mistaking its own voice for yours.',
            flow: {
              show: 'after',
              actors: [
                { id: 'user', label: 'User', icon: '🗣️' },
                { id: 'vad', label: 'Voice detector', icon: '🎙️' },
                { id: 'asst', label: 'Assistant', icon: '🤖' },
              ],
              steps: [
                { from: 'asst', to: 'user', label: 'Speaking a long answer' },
                { from: 'user', to: 'vad', label: 'Starts talking' },
                { from: 'vad', to: 'asst', label: 'Speech detected: interrupt', tone: 'bad' },
                { from: 'asst', to: 'asst', label: 'Stops audio, cancels reply', tone: 'ok' },
              ],
            },
          },
          {
            id: 'sd.u4.l4.e6', kind: 'multi_choice', conceptIds: ['sd.latency.budget', 'sd.voice'], difficulty: 'hard',
            prompt: 'In a streaming voice pipeline, which add delay before the user hears the first word? Select all that apply.',
            options: opts(
              'Waiting to be sure the user has finished',
              'The model producing its first words',
              'Network hops between stages',
              'The length of the full reply',
            ),
            correctOptionIds: ['a', 'b', 'c'],
            explanation: 'With streaming, a long reply only affects when speech ends, not when it starts. The hidden cost is end-of-turn detection: waiting for, say, half a second of silence before answering. Tune it too short and the assistant cuts people off mid-sentence.',
          },
          {
            id: 'sd.u4.l4.e7', kind: 'design_build', conceptIds: ['sd.voice', 'sd.websocket'], difficulty: 'hard',
            prompt: 'Build a real-time voice assistant. Tap the components in order, from the user\'s voice to the spoken reply.',
            palette: [
              { id: 'phone', label: 'Phone app', icon: '📱' },
              { id: 'gateway', label: 'Realtime gateway', icon: '🔌' },
              { id: 'stt', label: 'Speech-to-text', icon: '📝' },
              { id: 'llm', label: 'Language model', icon: '🧠' },
              { id: 'tts', label: 'Text-to-speech', icon: '🔊' },
              { id: 'batch', label: 'Nightly batch job', icon: '🌙' },
              C.search,
            ],
            requiredIds: ['phone', 'gateway', 'stt', 'llm', 'tts'],
            trapIds: ['batch'],
            orderedSolution: ['phone', 'gateway', 'stt', 'llm', 'tts'],
            explanation: 'The gateway holds each user\'s live connection and streams audio between the phone and the model stages, then streams speech back. A batch job belongs to offline work like transcript analysis, never to a conversation happening right now.',
          },
          {
            id: 'sd.u4.l4.e8', kind: 'explain', conceptIds: ['sd.voice', 'sd.latency.budget', 'sd.interview'], difficulty: 'hard',
            prompt: 'Design a real-time voice assistant that answers spoken questions.',
            keyPoints: [
              'Pipeline: speech-to-text, language model, text-to-speech (or one speech-to-speech model)',
              'Stream between stages to cut time to first audio',
              'A latency budget per stage, including end-of-turn detection',
              'A persistent WebSocket or WebRTC connection for audio',
              'Handle interruptions: voice detection and cancelling the reply',
              'Scale: sessions are stateful and model capacity is the bottleneck',
            ],
            modelAnswer: 'I would clarify scale and the latency target first, since conversation needs a reply in well under a second. The phone holds one WebRTC or WebSocket connection to a realtime gateway. Audio streams into speech-to-text; once a voice detector decides the user has finished, the transcript goes to the language model, and its output streams sentence by sentence into text-to-speech, so audio starts before the reply is complete. I would write a latency budget per stage and measure time to first audio. If the user interrupts, I stop playback and cancel generation. Sessions are long-lived and stateful, so I scale gateways by connection count and model servers by compute, with a fallback when capacity runs out.',
            followUp: 'How would you handle a user on a weak mobile connection?',
            explanation: 'The interviewer listens for latency thinking: streaming, a per-stage budget, and time to first audio rather than total time. Interruptions and long-lived stateful connections separate a real-time design from an ordinary web request.',
          },
        ], [
          'A voice assistant is a pipeline: speech-to-text, then a language model writes a reply, then text-to-speech speaks it.',
          'Users feel the time to first sound. Stages run in sequence add their times; streaming partial output lets them overlap.',
          'Before answering, the system waits for a short silence to be sure the user finished (end-of-turn detection), which adds delay.',
          'The phone keeps one live connection (WebSocket or WebRTC) to a realtime gateway, which streams audio to and from the stages.',
        ]),

        trophy('sd.u4.t', 'Design Walkthroughs complete'),
      ],
    }),
  ],
};
