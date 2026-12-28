import http from "k6/http";
import { check, sleep } from "k6";
import { Counter } from "k6/metrics";

const acceptedRequests = new Counter("accepted_requests");
const rejectedRequests = new Counter("rejected_requests");
const rateLimitedRequests = new Counter("rate_limited_requests");

const API_KEY = __ENV.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is missing");
}

export const options = {
  vus: 75,
  duration: "60s",

  thresholds: {
    http_req_duration: ["p(95)<1000"],
    http_req_failed: ["rate<0.01"],
    checks: ["rate>0.99"],
  },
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

  const response = http.post(`${BASE_URL}/api/hit`, payload, {
    headers: {
      "Content-Type": "application/json",
      "x-api-key": API_KEY,
    },
    timeout: "5s",
    tags: {
      endpoint: "ingest",
      workload: "baseline",
    },
  });

  const accepted = check(response, {
    "request accepted (202)": (r) => r.status === 202,
  });

  if (accepted) {
    acceptedRequests.add(1);
  } else {
    rejectedRequests.add(1);

    if (response.status === 429) {
      rateLimitedRequests.add(1);
    }

    console.log(`Rejected: HTTP ${response.status}`);
    console.log(`Body: ${response.body}`);
  }

  sleep(0.2);
}
