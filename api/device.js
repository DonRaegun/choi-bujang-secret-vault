import { handleDevice } from '../src/device-api.mjs';

export default function handler(request, response) {
  return handleDevice(request, response);
}
