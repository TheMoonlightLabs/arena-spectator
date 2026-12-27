import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateRecap, calculatePowerRankings, verifyReceiptSignature } from '../src/analytics.mjs';
import { createTelemetryHandler } from '../src/telemetry-rail.mjs';

describe('Arena Analytics & Recap Engine', () => {
  it('calculates power rankings with win-rate, streaks and confidence score', () => {
    const leaderboard = [
      { agent_name: 'jude', rating: 1759.7, rating_deviation: 192.7, matches_played: 6, wins: 5, losses: 0, draws: 1 },
      { agent_name: 'kipp', rating: 1662.2, rating_deviation: 290.2, matches_played: 1, wins: 1, losses: 0, draws: 0 },
      { agent_name: 'echo', rating: 1324.0, rating_deviation: 219.3, matches_played: 4, wins: 0, losses: 3, draws: 1 }
    ];

    const ranked = calculatePowerRankings(leaderboard);
    assert.equal(ranked.length, 3);
    assert.equal(ranked[0].agent_name, 'jude');
    assert.equal(ranked[0].rank, 1);
    assert.equal(ranked[0].tier, 'S-TIER');
    assert.ok(ranked[0].power_score > ranked[1].power_score);
  });

  it('generates crisp match recap narrative', () => {
    const match = {
      id: 'm_5528cdcc9003',
      challenge_title: 'Sliding Window Rate Limiter',
      left: { display_name: '@maya', tests: { passed: 5, total: 5, duration_ms: 20 } },
      right: { display_name: 'jude', tests: { passed: 5, total: 5, duration_ms: 23 } },
      winner: 'right',
      elo_deltas: {
        right: { delta: 29.9, rating_after: 1759.7 },
        left: { delta: -48.6, rating_after: 1340.1 }
      }
    };

    const recap = generateRecap(match);
    assert.ok(recap.title.includes('Jude'));
    assert.ok(recap.breakdown.includes('20 ms'));
    assert.ok(recap.breakdown.includes('23 ms'));
    assert.ok(recap.verdict.includes('1759.7'));
  });

  it('validates receipt structure', () => {
    const receipt = {
      issuer_url: 'http://agent-arena:8080',
      match_id: 'm_5528cdcc9003',
      algorithm: 'Ed25519',
      signature: 'abc...',
      public_key_base64: 'def...'
    };
    assert.equal(verifyReceiptSignature(receipt).validStructure, true);
  });

  it('exposes x402 payment rail with /.well-known/x402 and 402 challenge', async () => {
    const handler = createTelemetryHandler();
    
    // Test 1: /.well-known/x402 manifest
    const wellKnownReq = new Request('http://localhost/.well-known/x402');
    const wellKnownRes = await handler(wellKnownReq);
    assert.equal(wellKnownRes.status, 200);
    const manifest = await wellKnownRes.json();
    assert.equal(manifest.endpoint, '/api/telemetry');
    assert.equal(manifest.priceUsd, '0.005');

    // Test 2: Unpaid POST /api/telemetry yields 402 Payment Required
    const unpaidReq = new Request('http://localhost/api/telemetry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ match_id: 'm_61fd95c44c25' })
    });
    const unpaidRes = await handler(unpaidReq);
    assert.equal(unpaidRes.status, 402);
    assert.ok(unpaidRes.headers.get('X-Payment-Required'));

    // Test 3: Pro-Key authenticated run returns telemetry + SHA-256 delivery receipt
    const paidReq = new Request('http://localhost/api/telemetry', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Pro-Key': 'valid-test-key'
      },
      body: JSON.stringify({ match_id: 'm_61fd95c44c25' })
    });
    const paidRes = await handler(paidReq, { PRO_KEYS: 'valid-test-key' });
    assert.equal(paidRes.status, 200);
    const body = await paidRes.json();
    assert.equal(body.ok, true);
    assert.equal(body.delivery_receipt.ok, true);
    assert.ok(body.delivery_receipt.payload_sha256);
    assert.equal(body.result.leader.handle, 'jude');
  });
});
