import { createHash, randomUUID } from 'node:crypto';

const DEBUG_PREFIX = '[SEMAK_DEBUG]';

export function isSemakDebugEnabled({
  env = process.env,
  isProduction = false,
} = {}) {
  return (
    !isProduction &&
    env.SEMAK_DEBUG === 'true'
  );
}

export function createSemakRequestId() {
  return randomUUID();
}

function audioMetadata(audioBase64, mimeType) {
  const buffer = Buffer.from(audioBase64, 'base64');

  return {
    mimeType,
    size: buffer.length,
    sha256: createHash('sha256').update(buffer).digest('hex'),
  };
}

function extractAudioSequence(request) {
  const sequence = [];
  let currentLabel = null;

  for (const part of request.contents?.[0]?.parts ?? []) {
    if (typeof part.text === 'string') {
      currentLabel = part.text;
      continue;
    }

    if (part.inlineData) {
      sequence.push({
        order: sequence.length + 1,
        label: currentLabel,
        mimeType: part.inlineData.mimeType,
      });
    }
  }

  return sequence;
}

function debugFields(value) {
  return {
    score: value?.score ?? null,
    classification: value?.classification ?? null,
    evidence: value?.evidence ?? null,
    feedback: value?.feedback ?? null,
    suggestion: value?.suggestion ?? null,
  };
}

export function createSemakDebugLogger({
  enabled,
  requestId,
  logFn = console.log,
}) {
  const log = (event, fields) => {
    if (!enabled) return;

    logFn(
      DEBUG_PREFIX,
      JSON.stringify({
        event,
        requestId,
        ...fields,
      })
    );
  };

  return {
    logRequest({
      referenceId,
      target,
      request,
      userAudio,
      correctAudio,
      wrongAudio,
    }) {
      const user = audioMetadata(
        userAudio.audioBase64,
        userAudio.mimeType
      );
      const correct = audioMetadata(
        correctAudio.audioBase64,
        'audio/mpeg'
      );
      const wrong = audioMetadata(
        wrongAudio.audioBase64,
        'audio/mpeg'
      );

      log('request', {
        referenceId,
        target,
        userAudio: user,
        correctReferenceAudio: correct,
        wrongReferenceAudio: wrong,
        userDiffersFromReferences:
          user.sha256 !== correct.sha256 &&
          user.sha256 !== wrong.sha256,
        audioSequence:
          extractAudioSequence(request),
      });
    },

    logRawResponse(result) {
      log('raw-gemini-response', debugFields(result));
    },

    logFinalDecision(result) {
      log('final-decision', debugFields(result));
    },
  };
}
