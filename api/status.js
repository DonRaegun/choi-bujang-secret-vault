import { handleStatus } from '../src/status-api.mjs';

export default function handler(request, response) {
  return handleStatus(request, response);
}
