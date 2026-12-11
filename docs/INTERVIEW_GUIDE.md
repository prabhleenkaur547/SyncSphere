# Real-Time Collaborative Workspace: Placement Interview Guide

This guide answers the core conceptual and technical interview questions highlighted in the project rubric.

---

### Q1: What problem do CRDTs solve that Last-Write-Wins (LWW) cannot? Give a concrete lost-update example.

**Answer:**
**Last-Write-Wins (LWW)** relies on timestamps to resolve concurrent conflicts. The write with the latest timestamp overwrites all earlier writes. This causes catastrophic **lost updates** when multiple users edit concurrently or work offline.

**Concrete Lost-Update Example:**
- Consider a shared paragraph: `"The cat sat on the mat."`
- User A (fixing a typo) changes `"mat"` to `"rug"`. Local timestamp: $T_1$.
- User B (adding detail) changes `"The cat"` to `"The black cat"`. Local timestamp: $T_2$ ($T_2 > T_1$).
- Under **Last-Write-Wins**:
  - The server receives User B's update last and overwrites the entire text.
  - User A's correction (`"rug"`) is completely wiped out without notice.
- Under **CRDTs (Conflict-free Replicated Data Types)**:
  - Edits are modeled as commutative and associative operations with Lamport timestamps and unique client IDs.
  - Both User A's and User B's changes are applied deterministically: `"The black cat sat on the rug."`
  - Neither edit is lost, and all clients mathematically converge to the identical state without centralized locking.

---

### Q2: How does Yjs represent text so concurrent inserts converge?

**Answer:**
Yjs represents text and sequences as a **doubly linked list of Item structs** (`Item { id: ID(client, clock), origin: ID, left: Item, right: Item, content: ContentString }`).

1. **Unique Identifiers:** Every inserted character (or continuous chunk) receives an immutable identifier consisting of `(clientID, clock)`.
2. **Deterministic Tie-Breaking:** If two clients insert text at the exact same position (i.e. having the exact same left/right neighbors `origin`), Yjs breaks the tie deterministically using `clientID`:
   $$\text{If } \text{clock}_A = \text{clock}_B, \text{ prioritize by } \text{clientID}_A > \text{clientID}_B$$
3. **Deletions as Tombstones:** Deleting text does not remove the node from memory; it marks the item as deleted (`deleted: true` / tombstone) so relative positions and causality remain mathematically preserved for concurrent peers.
4. **Result:** Operations are commutative: applying updates in any order produces the exact same document string on every client.

---

### Q3: Why is awareness data kept out of the persisted document state?

**Answer:**
1. **Ephemerality:** Awareness data (mouse cursor position $(x, y)$, text selection ranges, typing indicators, active color) is transient and only meaningful during an active real-time session. Once a user closes their tab, their cursor is irrelevant.
2. **High Frequency & Overhead:** Cursors update on every mouse move ($60\text{Hz}$ or more). Persisting these hundreds of times per second to disk or database would cause massive I/O bloat, database contention, and unbounded disk consumption.
3. **Storage Separation:** Document edits represent permanent business data that must survive restarts. Awareness represents temporary ephemeral peer state.
4. **Architectural Purity:** Yjs decouples document CRDT updates from awareness protocol updates. Awareness messages are encoded separately (`MESSAGE_AWARENESS = 1`) and broadcast to live WebSocket peers in memory only, never written to disk or snapshot logs.

---

### Q4: Two sync server instances hold the same document room. What breaks, and how does Redis Pub/Sub fix it?

**Answer:**
**What Breaks Without Pub/Sub:**
- If User A connects to `Server Instance 1` and User B connects to `Server Instance 2` (due to round-robin load balancing or multi-region routing):
- User A sends an edit to Instance 1.
- Instance 1 only has a local WebSocket connection to User A, so only Instance 1 updates its in-memory room.
- User B on Instance 2 never receives User A's update. The room state bifurcates, creating a "split-brain" desync where users in the same document cannot see each other's live edits or cursors.

**How Redis Pub/Sub Fixes It:**
- Each sync instance subscribes to a Redis channel keyed by document ID: `room:${documentId}`.
- When Instance 1 receives a Yjs update or awareness message from User A, it persists the update and publishes it to Redis `room:${documentId}`.
- Instance 2 (subscribed to the same Redis channel) immediately receives the message and broadcasts it out to User B over User B's WebSocket connection.
- This provides seamless horizontal scaling across $N$ stateless server instances without sticky routing constraints.

---

### Q5: How do you stop the update log growing forever, and what is a snapshot?

**Answer:**
**The Problem of Unbounded Growth:**
Every keystroke produces a binary incremental CRDT update. Over weeks of collaboration, millions of updates accumulate. Loading millions of individual update files from disk on room startup would take minutes and consume huge amounts of memory.

**What is a Snapshot?**
A **Snapshot** is a compacted binary representation of the document's entire accumulated state at a specific point in time, computed by merging all previous updates using `Y.encodeStateAsUpdate(ydoc)`.

**Compaction Algorithm:**
1. When updates exceed a threshold (e.g. 50 updates or scheduled 60s timer), the server loads the latest snapshot plus all pending updates into a temporary `Y.Doc`.
2. It calls `Y.encodeStateAsUpdate(ydoc)` to produce a single, deduplicated, compacted binary buffer.
3. It saves the buffer as a new snapshot version (e.g. `snap_doc123_v3.bin`) in storage.
4. It safely deletes or archives all incremental updates preceding that snapshot timestamp.
5. Future client joins only need to load the single compacted snapshot rather than millions of historical operations.

---

### Q6: A user edits offline for an hour. Describe exactly what happens on reconnect.

**Answer:**
1. **Offline Phase:**
   - When the user loses internet connection, the UI immediately displays the Amber/Red `Offline (IndexedDB active)` indicator.
   - The user continues typing in TipTap or drawing on the whiteboard.
   - All mutations are captured locally by `y-indexeddb` and committed to the browser's IndexedDB storage.
2. **Reconnection Phase:**
   - The network returns. `y-websocket` reconnects to the WebSocket server using exponential backoff.
   - The HTTP upgrade handshake verifies the user's JWT token.
3. **State Vector Exchange (2-Step Sync Protocol):**
   - **Step 1:** The server and client exchange their **State Vectors** (`Y.encodeStateVector(ydoc)`), which are compact maps of `(clientID -> highest_clock)`. This tells each side exactly which operations the other side already has.
   - **Step 2:**
     - The server calculates the delta of updates the client missed while offline and sends them to the client.
     - The client calculates the delta of offline updates the server missed and sends them to the server.
4. **Deterministic Convergence:**
   - Both sides apply the respective update deltas via `Y.applyUpdate`.
   - Because Yjs CRDT operations are conflict-free, commutative, and idempotent, both the server and the client converge to the identical mathematical state with zero lost characters.
   - The UI status badge updates to Green `Online (Synced)`.
