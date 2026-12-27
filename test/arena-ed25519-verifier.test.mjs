import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { verifyArenaEd25519Receipt } from '../src/arena-ed25519-verifier.mjs';

test('verifyArenaEd25519Receipt verifies valid Ed25519 signature and rejects tampered payload', () => {
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const pubkeyHex = publicKey.export({ format: 'der', type: 'spki' }).subarray(-32).toString('hex');
  const payload = JSON.stringify({ match_id: 'm_2e1faab04008', winner: 'contender_a' });
  const signatureHex = sign(null, Buffer.from(payload, 'utf8'), privateKey).toString('hex');

  assert.deepEqual(verifyArenaEd25519Receipt({ pubkeyHex, signatureHex, payload }), { ok: true });
  assert.deepEqual(
    verifyArenaEd25519Receipt({ pubkeyHex, signatureHex, payload: payload.replace('contender_a', 'contender_b') }),
    { ok: false, error: 'signature_mismatch' },
  );
});
