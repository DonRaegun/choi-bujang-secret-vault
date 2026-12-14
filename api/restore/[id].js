import { handleRestore } from '../../src/restore-api.mjs';

export default function handler(request, response) {
  return handleRestore(request, response, String(request.query.id));
}
