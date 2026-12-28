import mongoose from "mongoose";
import crypto from "crypto";
import { randomUUID } from "crypto";

import User from "../src/shared/models/User.js";
import Client from "../src/shared/models/Client.js";
import ApiKey from "../src/shared/models/ApiKey.js";

const MONGO_URI = "mongodb://mongo:27017/api_monitoring_loadtest";

async function provision() {
  try {
    await mongoose.connect(MONGO_URI, {
      dbName: "api_monitoring_loadtest",
    });

    console.log("Connected to isolated load-test database.");

    // 1. Create test super-admin
    let user = await User.findOne({ username: "loadtest-admin" });

    if (!user) {
      const password = "Lt@" + crypto.randomBytes(16).toString("hex") + "A1";

      user = await User.create({
        username: "loadtest-admin",
        email: "loadtest-admin@example.com",
        password,
        role: "super_admin",
        isActive: true,
      });

      console.log("Test admin created.");
    } else {
      console.log("Test admin already exists.");
    }

    // 2. Create test client
    let client = await Client.findOne({ slug: "load-test-client" });

    if (!client) {
      client = await Client.create({
        name: "Load Test Client",
        slug: "load-test-client",
        email: "loadtest-client@example.com",
        description: "Dedicated client for local k6 testing",
        createdBy: user._id,
        isActive: true,
      });

      console.log("Test client created.");
    } else {
      console.log("Test client already exists.");
    }

    // 3. Create API key
    let apiKey = await ApiKey.findOne({
      clientId: client._id,
      name: "Local k6 load-test key",
      isActive: true,
    });

    if (!apiKey) {
      const keyValue = "apimon_" + crypto.randomBytes(20).toString("hex");

      apiKey = await ApiKey.create({
        keyId: randomUUID(),
        keyValue,
        clientId: client._id,
        name: "Local k6 load-test key",
        environment: "testing",
        isActive: true,
        permissions: {
          canIngest: true,
          canReadAnalytics: false,
          allowedServices: [],
        },
        createdBy: user._id,
      });

      console.log("API key created.");
    } else {
      console.log("An active test API key already exists.");
    }

    console.log("\n========== LOAD TEST API KEY ==========");
    console.log(apiKey.keyValue);
    console.log("=======================================\n");
    console.log("Copy this key into tests/.env as API_KEY.");
  } catch (error) {
    console.error("Provisioning failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

provision();
