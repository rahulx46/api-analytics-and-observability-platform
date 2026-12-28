import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  vus: 1,
  iterations: 1,
};

const BASE_URL = "http://localhost:5000";

export default function () {
  const payload = JSON.stringify({
    serviceName: "load-test-service",
    endpoint: "/test/load",
    method: "GET",
    statusCode: 200,
    latencyMs: 45,
    timestamp: new Date().toISOString(),
  });

  const params = {
    headers: {
      "Content-Type": "application/json",
      "x-api-key": __ENV.API_KEY,
    },
  };

  const response = http.post(`${BASE_URL}/api/hit`, payload, params);

  check(response, {
    "Status is 202 Accepted": (r) => r.status === 202,
    "Response time below 1 second": (r) => r.timings.duration < 1000,
  });

  console.log(`Status: ${response.status}`);
  console.log(`Response: ${response.body}`);

  sleep(1);
}
