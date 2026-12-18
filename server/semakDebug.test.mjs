import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createSemakDebugLogger,
  isSemakDebugEnabled,
} from './semakDebug.mjs';
import {
  buildSemakReferenceGeminiRequest,
} from './semakReference.mjs';

test('diagnostics are disabled by default and in production', () => {
  assert.equal(isSemakDebugEnabled({ env: {}, isProduction: false }), false);
  assert.equal(
    isSemakDebugEnabled({
      env: { SEMAK_DEBUG: 'true' },
      isProduction: true,
    }),
    false
  );
  assert.equal(
    isSemakDebugEnabled({
      env: { SEMAK_DEBUG: 'true' },
      isProduction: false,
    }),
    true
  );
});

test('logs audio hashes, sequence and response fields without audio data', () => {
  const logs = [];
  const logger = createSemakDebugLogger({
    enabled: true,
    requestId: 'request-123',
    logFn: (...args) => logs.push(args),
  });

  const request = buildSemakReferenceGeminiRequest({
    prompt: 'prompt',
    userAudio: {
      mimeType: 'audio/webm',
      audioBase64: Buffer.from('user').toString('base64'),
    },
    correctAudio: {
      audioBase64: Buffer.from('correct').toString('base64'),
    },
    wrongAudio: {
      audioBase64: Buffer.from('wrong').toString('base64'),
    },
  });

  logger.logRequest({
    referenceId: 'ha-pedas',
    target: 'ح (Ha (Pedas))',
    request,
    userAudio: {
      mimeType: 'audio/webm',
      audioBase64: Buffer.from('user').toString('base64'),
    },
    correctAudio: {
      audioBase64: Buffer.from('correct').toString('base64'),
    },
    wrongAudio: {
      audioBase64: Buffer.from('wrong').toString('base64'),
    },
  });

  logger.logRawResponse({
    score: 85,
    classification: 'accurate',
    evidence: 'raw evidence',
    feedback: 'raw feedback',
    suggestion: 'raw suggestion',
  });

  logger.logFinalDecision({
    score: 85,
    classification: 'accurate',
    evidence: 'final evidence',
    feedback: 'final feedback',
    suggestion: 'final suggestion',
  });

  assert.equal(logs.length, 3);

  const requestLog = JSON.parse(logs[0][1]);
  assert.equal(requestLog.event, 'request');
  assert.equal(requestLog.requestId, 'request-123');
  assert.equal(requestLog.referenceId, 'ha-pedas');
  assert.equal(requestLog.target, 'ح (Ha (Pedas))');
  assert.equal(requestLog.userAudio.size, 4);
  assert.equal(requestLog.correctReferenceAudio.size, 7);
  assert.equal(requestLog.wrongReferenceAudio.size, 5);
  assert.equal(requestLog.userDiffersFromReferences, true);
  assert.deepEqual(
    requestLog.audioSequence.map((item) => item.label),
    [
      'Rakaman pengguna:',
      'Audio rujukan betul (rujukan utama):',
      'Contoh audio salah (bahan sokongan; belum disahkan):',
    ]
  );

  const rawLog = JSON.parse(logs[1][1]);
  assert.equal(rawLog.event, 'raw-gemini-response');
  assert.equal(rawLog.score, 85);
  assert.equal(rawLog.evidence, 'raw evidence');

  const finalLog = JSON.parse(logs[2][1]);
  assert.equal(finalLog.event, 'final-decision');
  assert.equal(finalLog.evidence, 'final evidence');

  const serialized = logs.map((args) => args.join(' ')).join('\n');
  assert.equal(serialized.includes('dXNlcg=='), false);
  assert.equal(serialized.includes('Y29ycmVjdA=='), false);
  assert.equal(serialized.includes('d3Jvbmc='), false);
  assert.equal(serialized.includes('Authorization'), false);
  assert.equal(serialized.includes('token'), false);
});
