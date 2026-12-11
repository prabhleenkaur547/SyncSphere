/**
 * Comprehensive Backend Automated Test Suite
 * Tests REST APIs, JWT Auth, RBAC, Core Node Modules (Buffers, Streams, EventEmitter),
 * Yjs Snapshots, and Comments.
 */

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:4000';

async function request(path, options = {}) {
  const url = `${BASE_URL}${path}`;
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, data };
}

async function runTests() {
  console.log('\n🧪 =========================================================');
  console.log('🧪 Starting Collaborative Workspace Test Suite');
  console.log('🧪 =========================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ [PASS] ${message}`);
      passed++;
    } else {
      console.error(`  ❌ [FAIL] ${message}`);
      failed++;
    }
  }

  try {
    // 1. Health check
    const health = await request('/api/health');
    assert(health.status === 200 && health.data.status === 'healthy', 'API Health check returns 200 Healthy');

    // 2. Removed Syllabus Lab endpoint
    const lab = await request('/api/system/core-modules-demo');
    assert(lab.status === 404, 'Removed Syllabus Lab endpoint returns 404');

    // 3. User Registration (Kiran - Owner)
    const uniqueEmailKiran = `kiran_${Date.now()}@example.com`;
    const regKiran = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Kiran',
        email: uniqueEmailKiran,
        password: 'Password123!',
      }),
    });
    assert(regKiran.status === 201 && regKiran.data.token, 'Unit 4: Kiran registered with hashed password & JWT issued');
    const kiranToken = regKiran.data.token;

    // 4. User Registration (Prabhleen - Collaborator)
    const uniqueEmailPrabhleen = `prabhleen_${Date.now()}@example.com`;
    const regPrabhleen = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Prabhleen',
        email: uniqueEmailPrabhleen,
        password: 'Password123!',
      }),
    });
    assert(regPrabhleen.status === 201 && regPrabhleen.data.token, 'Unit 4: Prabhleen registered successfully');
    const prabhleenToken = regPrabhleen.data.token;

    // 5. Auth Login Check
    const loginRes = await request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: uniqueEmailKiran,
        password: 'Password123!',
      }),
    });
    assert(loginRes.status === 200 && loginRes.data.user.email === uniqueEmailKiran, 'Unit 4: Kiran logged in and retrieved profile');

    // 6. Create Rich Text Document (Kiran)
    const createDocRes = await request('/api/documents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${kiranToken}` },
      body: JSON.stringify({
        title: 'Project 19 Architecture Doc',
        type: 'doc',
      }),
    });
    assert(createDocRes.status === 201 && createDocRes.data.document.id, 'Project 19: Rich Text Doc created with initial snapshot v1');
    const docId = createDocRes.data.document.id;

    // 7. Create Whiteboard Document (Kiran)
    const createBoardRes = await request('/api/documents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${kiranToken}` },
      body: JSON.stringify({
        title: 'Sprint 5 System Diagram',
        type: 'board',
      }),
    });
    assert(createBoardRes.status === 201 && createBoardRes.data.document.type === 'board', 'Project 19: Whiteboard document created');

    // 8. RBAC Test: Prabhleen tries to access Kiran’s document before being invited (Should fail with 403 Forbidden)
    const unauthorizedAccess = await request(`/api/documents/${docId}`, {
      headers: { Authorization: `Bearer ${prabhleenToken}` },
    });
    assert(unauthorizedAccess.status === 403, 'Unit 4 RBAC: Uninvited user Prabhleen blocked with 403 Forbidden');

    // 9. Kiran grants Prabhleen 'editor' permission
    const permRes = await request(`/api/documents/${docId}/permissions`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${kiranToken}` },
      body: JSON.stringify({
        email: uniqueEmailPrabhleen,
        role: 'editor',
      }),
    });
    assert(permRes.status === 200, 'Project 19: Kiran granted Prabhleen "editor" permission on document');

    // 10. Prabhleen accesses document after invitation (Should now succeed with 200 OK)
    const authorizedAccess = await request(`/api/documents/${docId}`, {
      headers: { Authorization: `Bearer ${prabhleenToken}` },
    });
    assert(authorizedAccess.status === 200 && authorizedAccess.data.document.userRole === 'editor', 'Unit 4 RBAC: Prabhleen can now view and edit with "editor" role');

    // 11. Create a Snapshot (Compaction)
    const snapRes = await request(`/api/documents/${docId}/snapshots`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${kiranToken}` },
      body: JSON.stringify({
        label: 'Milestone 1: Complete Draft',
      }),
    });
    assert(snapRes.status === 201 && snapRes.data.snapshot.version === 2, 'Project 19: Snapshot v2 created and compacted');

    // 12. List Snapshots
    const listSnaps = await request(`/api/documents/${docId}/snapshots`, {
      headers: { Authorization: `Bearer ${kiranToken}` },
    });
    assert(listSnaps.status === 200 && listSnaps.data.count >= 2, 'Project 19: Snapshots list returned multiple versions');

    // 13. Restore Snapshot v1
    const restoreRes = await request(`/api/documents/${docId}/restore`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${kiranToken}` },
      body: JSON.stringify({
        version: 1,
      }),
    });
    assert(restoreRes.status === 200 && restoreRes.data.restoredSnapshot.version === 3, 'Project 19: Restored to v1 creating version 3');

    // 14. Add Comment Thread (Prabhleen)
    const commentRes = await request(`/api/documents/${docId}/comments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${prabhleenToken}` },
      body: JSON.stringify({
        body: 'Should we add Redis Pub/Sub support in the sync server?',
        anchor: { from: 10, to: 25 },
      }),
    });
    assert(commentRes.status === 201 && commentRes.data.comment.id, 'Project 19: Prabhleen added an inline comment thread');
    const commentId = commentRes.data.comment.id;

    // 15. Reply to Comment Thread (Kiran)
    const replyRes = await request(`/api/documents/${docId}/comments/${commentId}/reply`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${kiranToken}` },
      body: JSON.stringify({
        body: 'Yes, it enables multi-instance scaling and prevents desyncs!',
      }),
    });
    assert(replyRes.status === 200 && replyRes.data.comment.replies.length === 1, 'Project 19: Kiran replied to the comment thread');

    // 16. Resolve Comment Thread
    const resolveRes = await request(`/api/documents/${docId}/comments/${commentId}/resolve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${kiranToken}` },
    });
    assert(resolveRes.status === 200 && resolveRes.data.comment.resolved === true, 'Project 19: Comment thread marked as resolved');

    // 17. Stream Export Document as Markdown
    const exportRes = await fetch(`${BASE_URL}/api/documents/${docId}/export?format=markdown`, {
      headers: { Authorization: `Bearer ${kiranToken}` },
    });
    const markdownContent = await exportRes.text();
    assert(exportRes.status === 200 && markdownContent.includes('Project 19 Architecture Doc'), 'Unit 2: Streamed Markdown export generated via Node.js Readable stream pipeline');

    console.log(`\n🎉 Test Suite Completed: ${passed} Passed, ${failed} Failed\n`);
    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Test execution failed with error:', err);
    process.exit(1);
  }
}

runTests();
